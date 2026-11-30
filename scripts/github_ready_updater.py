"""GitHub Ready Updater — dual-mode ZTW job and CLI branch sync/push tool.

Syncs only the clean runtime codebase (`index.html`, `src/`, `assets/`,
`.gitignore`, `.nojekyll`, `README.md`) from `strip-core-loop` into the
`github-ready` branch via an isolated temporary git worktree, commits the
update, and pushes `github-ready` to GitHub without leaving `strip-core-loop`.

Works in two modes:
1. ZTW read-only job (`analyze(root)`):
   python -X utf8 "<ztw-skill>\\scripts\\ztw.py" run .ztw\\jobs\\github_ready_updater.py
2. Direct CLI (invoked on `strip-core-loop`):
   - Preview diff & validate:
     python -X utf8 scripts/github_ready_updater.py --dry-run
   - Sync, commit to `github-ready`, and push to GitHub:
     python -X utf8 scripts/github_ready_updater.py --apply
   - Sync & commit locally without pushing:
     python -X utf8 scripts/github_ready_updater.py --apply --no-push
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

TASK_ID = "github-ready-updater"

CONFIG = {
    "source_branch": "strip-core-loop",
    "target_branch": "github-ready",
    "remote_name": "origin",
    "remote_url": "https://github.com/Rafi-1405/MATHGIC.git",
    "include_files": ("index.html", "README.md", ".gitignore", ".nojekyll"),
    "include_dirs": ("src", "assets"),
    "skip_names": (".DS_Store", "Thumbs.db", "__pycache__"),
    "skip_suffixes": (".tmp", ".bak", ".log"),
    "worktree_rel": ".ztw/worktree_github_ready",
    "validate_js_syntax": True,
}

_HTML_REF_RE = re.compile(r'(?:src|href)="([^"]+)"', re.I)
_CSS_URL_RE = re.compile(r"""url\(['"]([^'"]+)['"]\)""", re.I)


def _sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _collect_runtime_files(root: Path, cfg: dict | None = None) -> list[str]:
    c = {**CONFIG, **(cfg or {})}
    root = root.resolve()
    skip_names = set(c["skip_names"])
    skip_suffixes = tuple(c["skip_suffixes"])
    found: list[str] = []

    for rel in c["include_files"]:
        p = root / rel
        if p.is_file() and not p.is_symlink():
            found.append(rel)

    for dir_name in c["include_dirs"]:
        base = root / dir_name
        if not base.is_dir():
            continue
        for dirpath, dirnames, filenames in os.walk(base):
            dirnames[:] = sorted(d for d in dirnames if d not in skip_names)
            dp = Path(dirpath)
            for fn in sorted(filenames):
                if fn in skip_names or fn.endswith(skip_suffixes):
                    continue
                fp = dp / fn
                if fp.is_file() and not fp.is_symlink():
                    found.append(fp.resolve().relative_to(root).as_posix())

    return sorted(set(found))


def _validate_runtime_tree(root: Path, runtime_files: list[str]) -> dict:
    root = root.resolve()
    file_set = set(runtime_files)
    errors: list[str] = []
    html_refs_checked = 0
    css_urls_checked = 0

    def _check_exact(base_dir: Path, rel_url: str, source_label: str) -> None:
        if rel_url.startswith(("http://", "https://", "data:", "blob:", "#")):
            return
        if rel_url.startswith("/"):
            errors.append(f"Leading slash breaks GitHub Pages subpath ({source_label}): {rel_url}")
            return
        clean = rel_url.split("?", 1)[0].split("#", 1)[0]
        try:
            resolved = (base_dir / clean).resolve().relative_to(root).as_posix()
        except ValueError:
            errors.append(f"Path escapes workspace ({source_label}): {rel_url}")
            return
        if resolved not in file_set:
            errors.append(f"Missing or case-mismatched asset ({source_label}): {rel_url} -> {resolved}")

    if "index.html" not in file_set:
        errors.append("Missing required entry file: index.html")
    else:
        html_text = (root / "index.html").read_text(encoding="utf-8")
        for ref in _HTML_REF_RE.findall(html_text):
            html_refs_checked += 1
            _check_exact(root, ref, "index.html")

    if "src/css/main.css" in file_set:
        css_text = (root / "src/css/main.css").read_text(encoding="utf-8")
        for u in _CSS_URL_RE.findall(css_text):
            css_urls_checked += 1
            _check_exact(root / "src/css", u, "src/css/main.css")

    for rel in runtime_files:
        if rel.endswith((".html", ".css", ".js")):
            txt = (root / rel).read_text(encoding="utf-8")
            if "DEVELOPING.html" in txt:
                errors.append(f"Stale DEVELOPING.html reference in {rel}")
            if "Fonts/" in txt:
                errors.append(f"Stale Fonts/ reference in {rel}")

    return {
        "ok": len(errors) == 0,
        "html_refs_checked": html_refs_checked,
        "css_urls_checked": css_urls_checked,
        "errors": errors,
    }


def analyze(root: Path) -> dict:
    """ZTW read-only readiness audit for syncing strip-core-loop -> github-ready."""
    root = Path(root).resolve()
    runtime_files = _collect_runtime_files(root)
    validation = _validate_runtime_tree(root, runtime_files)
    total_bytes = 0
    manifest_hashes: dict[str, str] = {}
    for rel in runtime_files:
        raw = (root / rel).read_bytes()
        total_bytes += len(raw)
        manifest_hashes[rel] = _sha256_bytes(raw)[:12]

    return {
        "task_id": TASK_ID,
        "source_branch": CONFIG["source_branch"],
        "target_branch": CONFIG["target_branch"],
        "remote_url": CONFIG["remote_url"],
        "runtime_file_count": len(runtime_files),
        "runtime_total_kb": round(total_bytes / 1024.0, 1),
        "validation": validation,
        "manifest_digest": _sha256_bytes(
            json.dumps(manifest_hashes, sort_keys=True).encode("utf-8")
        )[:16],
        "files": runtime_files,
        "next_commands": {
            "dry_run": "python -X utf8 scripts/github_ready_updater.py --dry-run",
            "apply_and_push": "python -X utf8 scripts/github_ready_updater.py --apply",
            "apply_local_only": "python -X utf8 scripts/github_ready_updater.py --apply --no-push",
        },
    }


def _git(root: Path, args: list[str], *, check: bool = True, capture: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["git", *args],
        cwd=str(root),
        text=True,
        encoding="utf-8",
        errors="replace",
        capture_output=capture,
        check=check,
    )


def _check_js_syntax(root: Path, runtime_files: list[str]) -> list[str]:
    errs: list[str] = []
    for rel in runtime_files:
        if not rel.endswith(".js"):
            continue
        proc = subprocess.run(
            ["node", "--check", str(root / rel)],
            cwd=str(root),
            text=True,
            encoding="utf-8",
            errors="replace",
            capture_output=True,
        )
        if proc.returncode != 0:
            msg = (proc.stderr or proc.stdout or "syntax error").strip()
            errs.append(f"{rel}: {msg}")
    return errs


def _diff_against_target_branch(root: Path, target_branch: str, runtime_files: list[str]) -> dict:
    ls = _git(root, ["ls-tree", "-r", "--name-only", target_branch], check=False)
    if ls.returncode != 0:
        raise RuntimeError(f"Target branch '{target_branch}' does not exist locally.")
    target_files = sorted(line.strip() for line in ls.stdout.splitlines() if line.strip())
    src_set = set(runtime_files)
    tgt_set = set(target_files)

    added = sorted(src_set - tgt_set)
    deleted = sorted(tgt_set - src_set)
    modified: list[str] = []
    unchanged: list[str] = []

    for rel in sorted(src_set & tgt_set):
        blob = subprocess.run(
            ["git", "show", f"{target_branch}:{rel}"],
            cwd=str(root),
            capture_output=True,
            check=True,
        ).stdout
        cur = (root / rel).read_bytes()
        # Normalize CRLF vs LF for accurate text diff detection
        if blob == cur or blob.replace(b"\r\n", b"\n") == cur.replace(b"\r\n", b"\n"):
            unchanged.append(rel)
        else:
            modified.append(rel)

    return {
        "added": added,
        "modified": modified,
        "deleted": deleted,
        "unchanged_count": len(unchanged),
    }


def _ensure_remote(root: Path, remote_name: str, remote_url: str) -> dict:
    existing = _git(root, ["remote", "get-url", remote_name], check=False)
    if existing.returncode != 0:
        _git(root, ["remote", "add", remote_name, remote_url])
        return {"action": "added", "remote": remote_name, "url": remote_url}
    cur_url = existing.stdout.strip()
    if cur_url != remote_url:
        _git(root, ["remote", "set-url", remote_name, remote_url])
        return {"action": "updated", "remote": remote_name, "url": remote_url, "previous_url": cur_url}
    return {"action": "kept", "remote": remote_name, "url": cur_url}


def _run_cli(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Sync clean runtime files from strip-core-loop to github-ready and push to GitHub."
    )
    parser.add_argument("--apply", action="store_true", help="Apply sync to github-ready, commit, and push.")
    parser.add_argument("--dry-run", action="store_true", help="Preview changes without modifying branches (default).")
    parser.add_argument("--no-push", action="store_true", help="Commit to github-ready locally without pushing to remote.")
    parser.add_argument("-m", "--message", default="", help="Custom commit message for github-ready.")
    parser.add_argument("--source-branch", default=CONFIG["source_branch"])
    parser.add_argument("--target-branch", default=CONFIG["target_branch"])
    parser.add_argument("--remote", default=CONFIG["remote_name"])
    parser.add_argument("--remote-url", default=CONFIG["remote_url"])
    parser.add_argument("--allow-any-branch", action="store_true", help="Allow running outside source_branch.")
    args = parser.parse_args(argv)

    root = Path.cwd().resolve()
    cur_branch = _git(root, ["branch", "--show-current"]).stdout.strip()
    if not args.allow_any_branch and cur_branch != args.source_branch:
        print(json.dumps({
            "status": "error",
            "error": f"Expected branch '{args.source_branch}', currently on '{cur_branch}'. Pass --allow-any-branch to override.",
        }, indent=2))
        return 1

    runtime_files = _collect_runtime_files(root)
    validation = _validate_runtime_tree(root, runtime_files)
    syntax_errors = _check_js_syntax(root, runtime_files) if CONFIG["validate_js_syntax"] else []
    diff = _diff_against_target_branch(root, args.target_branch, runtime_files)

    if not validation["ok"] or syntax_errors:
        print(json.dumps({
            "status": "validation_failed",
            "branch": cur_branch,
            "validation": validation,
            "syntax_errors": syntax_errors,
        }, indent=2))
        return 1

    if not args.apply:
        print(json.dumps({
            "status": "dry_run",
            "source_branch": cur_branch,
            "target_branch": args.target_branch,
            "remote": args.remote,
            "remote_url": args.remote_url,
            "runtime_file_count": len(runtime_files),
            "validation_ok": True,
            "diff": diff,
            "would_commit": bool(diff["added"] or diff["modified"] or diff["deleted"]),
            "would_push": not args.no_push,
        }, indent=2))
        return 0

    remote_info = _ensure_remote(root, args.remote, args.remote_url)
    src_sha = _git(root, ["rev-parse", "--short", "HEAD"]).stdout.strip()
    src_subject = _git(root, ["log", "-1", "--pretty=%s"]).stdout.strip()
    worktree_dir = (root / CONFIG["worktree_rel"]).resolve()

    # Clean up any leftover worktree from an interrupted previous run
    if worktree_dir.exists():
        _git(root, ["worktree", "remove", "--force", str(worktree_dir)], check=False)
        if worktree_dir.exists():
            shutil.rmtree(worktree_dir, ignore_errors=True)
    _git(root, ["worktree", "prune"], check=False)

    commit_sha = None
    committed = False
    try:
        worktree_dir.parent.mkdir(parents=True, exist_ok=True)
        _git(root, ["worktree", "add", str(worktree_dir), args.target_branch])

        # Remove every tracked/non-git item in the worktree except .git
        for entry in list(worktree_dir.iterdir()):
            if entry.name == ".git":
                continue
            if entry.is_dir():
                shutil.rmtree(entry)
            else:
                entry.unlink()

        # Copy clean runtime files from source checkout into worktree
        for rel in runtime_files:
            src_fp = root / rel
            dst_fp = worktree_dir / rel
            dst_fp.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src_fp, dst_fp)

        _git(worktree_dir, ["add", "-A"])
        status_out = _git(worktree_dir, ["status", "--porcelain"]).stdout.strip()
        if status_out:
            msg = args.message.strip() or f"sync({args.source_branch}@{src_sha}): {src_subject}"
            _git(worktree_dir, ["commit", "-m", msg])
            committed = True
        commit_sha = _git(worktree_dir, ["rev-parse", "--short", "HEAD"]).stdout.strip()
    finally:
        _git(root, ["worktree", "remove", "--force", str(worktree_dir)], check=False)
        if worktree_dir.exists():
            shutil.rmtree(worktree_dir, ignore_errors=True)
        _git(root, ["worktree", "prune"], check=False)

    push_result = {"pushed": False, "skipped": args.no_push}
    if not args.no_push:
        push_proc = _git(
            root,
            ["-c", "http.postBuffer=524288000", "push", "-u", args.remote, args.target_branch],
            check=False,
        )
        push_result = {
            "pushed": push_proc.returncode == 0,
            "returncode": push_proc.returncode,
            "output": (push_proc.stderr or push_proc.stdout).strip(),
        }
        if push_proc.returncode != 0:
            print(json.dumps({
                "status": "push_failed",
                "source_branch": cur_branch,
                "target_branch": args.target_branch,
                "committed": committed,
                "target_commit": commit_sha,
                "remote": remote_info,
                "push": push_result,
            }, indent=2))
            return 1

    print(json.dumps({
        "status": "ok",
        "source_branch": cur_branch,
        "source_commit": src_sha,
        "target_branch": args.target_branch,
        "target_commit": commit_sha,
        "committed": committed,
        "diff": diff,
        "remote": remote_info,
        "push": push_result,
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(_run_cli())
