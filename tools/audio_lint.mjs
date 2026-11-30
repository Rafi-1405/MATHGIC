// tools/audio_lint.mjs
// Static QA gate for Mathgic Audio Engine (Spec v1.1 Section 10.1)
// Fails when any Phase-1+ static audio rule is violated.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];

function fail(code, msg) {
  errors.push(`[${code}] ${msg}`);
}

function readText(rel) {
  const full = path.join(ROOT, rel);
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
}

function listFiles(dirRel, exts) {
  const dir = path.join(ROOT, dirRel);
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.join(dirRel, ent.name).replace(/\\/g, '/');
    if (ent.isDirectory()) {
      out.push(...listFiles(rel, exts));
    } else if (exts.some(e => ent.name.endsWith(e))) {
      out.push(rel);
    }
  }
  return out;
}

const runtimeFiles = [
  'index.html',
  ...listFiles('src/audio', ['.js']),
  ...listFiles('src/js', ['.js'])
].filter(f => fs.existsSync(path.join(ROOT, f)));

const debuggerFiles = listFiles('ASSETS_DEBUG', ['.html', '.js']);

// 1. Single AudioContext constructor in runtime repo (Spec 10.1 & Rule 9)
const acHits = [];
const acRe = /\bnew\s+(?:\(?\s*(?:window|globalThis)?\.?(?:AudioContext|webkitAudioContext)\b|Ctor\s*\(\))/g;
for (const rel of runtimeFiles) {
  const txt = readText(rel);
  const lines = txt.split(/\r?\n/);
  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;
    // Detect actual `new ...AudioContext` or our single AudioContext factory in audio_manager.js
    if (/\bnew\s+\(?\s*(?:window\.|globalThis\.)?(?:AudioContext|webkitAudioContext)\b/.test(line) ||
        /\bnew\s+AC\s*\(\)/.test(line) ||
        /\bnew\s+AudioCtx\s*\(\)/.test(line) ||
        (rel === 'src/audio/audio_manager.js' && /\bctx\s*=\s*new\s+Ctor\s*\(\)/.test(line))) {
      acHits.push(`${rel}:L${idx + 1}`);
    }
  });
}
if (acHits.length !== 1) {
  fail('SINGLE_AUDIO_CONTEXT', `Expected exactly 1 runtime AudioContext constructor, found ${acHits.length}: ${acHits.join(', ')}`);
}

// 2. No top-level `Audio` declaration (Rule 11)
for (const rel of [...runtimeFiles, ...debuggerFiles]) {
  const txt = readText(rel);
  const lines = txt.split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (/^\s*(?:const|let|var|function|class)\s+Audio\b/.test(line)) {
      fail('NO_TOP_LEVEL_AUDIO', `Top-level Audio declaration shadows window.Audio at ${rel}:L${idx + 1}`);
    }
  });
}

// 3. No absolute '/audio' or "/audio" paths (Rule 10 & Section 9)
for (const rel of [...runtimeFiles, ...debuggerFiles]) {
  const txt = readText(rel);
  const lines = txt.split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (/['"]\/audio(?:\/|['"])/.test(line)) {
      fail('NO_ABSOLUTE_AUDIO_PATH', `Absolute /audio path forbidden at ${rel}:L${idx + 1}`);
    }
  });
}

// 4. Load manifests & hooks into isolated VM to validate IDs, paths, casing, and shims
const sandbox = { window: {}, globalThis: {}, console, Math, Date, Object, Array, Set, Map, Float32Array };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

for (const mod of ['src/audio/data/sfx_manifest.js', 'src/audio/data/music_cues.js', 'src/audio/synth_voices.js', 'src/audio/music_sequencer.js', 'src/audio/audio_manager.js', 'src/audio/hooks.js']) {
  const src = readText(mod);
  if (!src) {
    fail('MISSING_MODULE', `Required audio module missing: ${mod}`);
    continue;
  }
  try {
    vm.runInContext(src, sandbox, { filename: mod });
  } catch (err) {
    fail('MODULE_SYNTAX', `Failed loading ${mod}: ${err.message}`);
  }
}

const manifest = sandbox.MATHGIC_SFX_MANIFEST;
const entries = (manifest && manifest.entries) || {};
const manifestIds = new Set(Object.keys(entries));
if (!manifest || !manifest.version) {
  fail('MANIFEST_VERSION', 'MATHGIC_SFX_MANIFEST.version is required for cache busting (?v=)');
}

// Check manifest path rules (lowercase snake_case, no leading slash, no spaces) and exact-case existence for non-placeholders
function exactFileExists(relFromAudio) {
  const parts = relFromAudio.split('/');
  let cur = path.join(ROOT, 'src', 'audio');
  for (let i = 0; i < parts.length; i++) {
    if (!fs.existsSync(cur)) return false;
    const names = fs.readdirSync(cur);
    if (!names.includes(parts[i])) return false;
    cur = path.join(cur, parts[i]);
  }
  return true;
}

let placeholderCount = 0;
for (const [id, entry] of Object.entries(entries)) {
  if (id !== id.toLowerCase() || !/^[a-z0-9_]+$/.test(id)) {
    fail('MANIFEST_ID_CASE', `Manifest id must be lowercase snake_case: ${id}`);
  }
  if (entry.placeholder) placeholderCount++;
  for (const fp of entry.files || []) {
    if (fp.startsWith('/') || /\s/.test(fp) || fp !== fp.toLowerCase() || !/^[a-z0-9_/]+$/.test(fp)) {
      fail('MANIFEST_PATH_FORMAT', `Invalid path format for ${id}: "${fp}"`);
    }
    if (!entry.placeholder) {
      const hasOgg = exactFileExists(fp + '.ogg');
      const hasM4a = exactFileExists(fp + '.m4a');
      if (!hasOgg && !hasM4a) {
        fail('MANIFEST_MISSING_FILE', `Non-placeholder file missing (or case mismatch) for ${id}: audio/${fp}.ogg|.m4a`);
      }
    }
  }
}

// 5. Verify all shim SFX ids exist in manifest
const shimMap = (sandbox.MathgicAudio && sandbox.MathgicAudio.SHIM_SFX_MAP) || {};
for (const [legacyId, targetId] of Object.entries(shimMap)) {
  if (!manifestIds.has(targetId)) {
    fail('SHIM_MISSING_ID', `Shim "${legacyId}" -> "${targetId}" is missing from sfx_manifest.js`);
  }
}

// 6. Verify all sfx.play / sfx.loop / stinger / amb.set literal IDs in audio/hooks.js & audio_manager.js exist in manifest
const sfxCallRe = /\b(?:sfx\.play|sfx\.loop|music\.stinger|playSfx|loopSfx|amb\.set)\(\s*['"]([a-z0-9_]+)['"]/g;
for (const rel of ['src/audio/hooks.js', 'src/audio/audio_manager.js']) {
  const txt = readText(rel);
  let m;
  while ((m = sfxCallRe.exec(txt)) !== null) {
    const id = m[1];
    if (!manifestIds.has(id)) {
      fail('CODE_MISSING_SFX_ID', `ID "${id}" referenced in ${rel} is missing from sfx_manifest.js`);
    }
  }
}

// 7. Verify all AudioHooks.<name> references in game code exist on AudioHooks
const hookNames = new Set((sandbox.AudioHooks && sandbox.AudioHooks.HOOK_NAMES) || []);
hookNames.add('isEnabled');
hookNames.add('HOOK_NAMES');
const hookCallRe = /\bAudioHooks\.([A-Za-z0-9_]+)\b/g;
for (const rel of runtimeFiles.filter(f => !f.startsWith('src/audio/'))) {
  const txt = readText(rel);
  let m;
  while ((m = hookCallRe.exec(txt)) !== null) {
    const h = m[1];
    if (!hookNames.has(h)) {
      fail('MISSING_HOOK', `Game file ${rel} references AudioHooks.${h} which is not defined in audio/hooks.js`);
    }
  }
}

// 8. Rule 1 check: no synthesized drum recipes inside synth_voices.js
const synthSrc = readText('src/audio/synth_voices.js');
if (/\bcase\s+['"](?:kick|snare|hat_closed|hat_open|hat_pedal|tom_hi|tom_mid|tom_lo|crash|ride|shaker|tambourine|frame_drum|woodblock)\b/.test(synthSrc)) {
  fail('SYNTH_DRUM_FORBIDDEN', 'audio/synth_voices.js must never synthesize drum kit instruments (Rule 1)');
}

// 9. Check cues (when authored in Phases 4-6) have explicit note data on lead/bass/pad layers (Rule 14)
const cues = (sandbox.MATHGIC_MUSIC_CUES && sandbox.MATHGIC_MUSIC_CUES.cues) || {};
for (const [cueId, cue] of Object.entries(cues)) {
  const layers = cue.layers || {};
  for (const [layerId, layer] of Object.entries(layers)) {
    const bus = layer.bus || '';
    if ((bus === 'melody' || bus === 'bass' || bus === 'harmony' || bus === 'pad') &&
        !layer.notes && !layer.pattern && !layer.generator && !layer.chords && !cue.extends) {
      fail('LAYER_NO_NOTES', `Cue ${cueId} layer ${layerId} (${bus}) lacks explicit note/pattern/generator data (Rule 14)`);
    }
  }
}

// 10. Check CREDITS_AUDIO.md and AUDIO_TODO.md exist
if (!fs.existsSync(path.join(ROOT, 'CREDITS_AUDIO.md'))) warnings.push('CREDITS_AUDIO.md not present');
if (!fs.existsSync(path.join(ROOT, 'AUDIO_TODO.md'))) warnings.push('AUDIO_TODO.md not present');

if (errors.length > 0) {
  console.error('AUDIO LINT FAILED (' + errors.length + ' error(s)):');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}

console.log(`AUDIO LINT PASS | AudioContexts=1 (${acHits[0]}) | ManifestIDs=${manifestIds.size} | Placeholders=${placeholderCount} | Hooks=${hookNames.size - 2} | Cues=${Object.keys(cues).length}`);
if (warnings.length) {
  for (const w of warnings) console.warn('  WARN: ' + w);
}
process.exit(0);
