# Graph Report - Auto_improve  (2026-11-23)

## Corpus Check
- 61 files · ~310,362 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .ttf 8, .css 1, .TTF 1)

## Summary
- 615 nodes · 999 edges · 43 communities (25 shown, 18 thin omitted)
- Extraction: 83% EXTRACTED · 17% INFERRED · 0% AMBIGUOUS · INFERRED: 172 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `29cedd96`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- 31_to_47_qol.js
- 51_event_log.js
- test_and_screenshot.js
- mathgic_ui_icons.js
- Gate results
- mk
- 54_quests.js
- 57_killer.js
- 26_corrupt_save_recovery.js
- 55_affinity.js
- 24_colorblind_cues.js
- ansR
- hairline.js
- pixelfx_cutscene.js
- 59_pixelfx_vfx.js
- pick
- 61_audio_synth.js
- paintOrder
- main_menu.js
- 63_economy_progression.js
- 64_boss_rematch.js
- mathgic_map_tilemap.js
- anime.min.js
- verify_config_coverage.mjs
- 65_social_guild.js
- Silabus Kurikulum Matematika: Trigonometri SMA
- 66_mcoin_wardrobe.js
- hull
- register
- retarget
- Mathgic UI Element Audit (`UI_ELEMENT_AUDIT.md`)
- hit
- draw
- overlay.js
- 67_progression_unlocks.js
- 1. Art
- 68_theta_companion.js
- UIDebugger

## God Nodes (most connected - your core abstractions)
1. `create()` - 38 edges
2. `draw()` - 24 edges
3. `Painter` - 24 edges
4. `P()` - 15 edges
5. `L()` - 15 edges
6. `hull()` - 15 edges
7. `C()` - 14 edges
8. `u()` - 12 edges
9. `Mathgic UI Element Audit (`UI_ELEMENT_AUDIT.md`)` - 12 edges
10. `k()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `Log` --references--> `main()`  [INFERRED]
  PROGRESS.md → tools/headless_inspector.js
- `Fatal Flaws` --references--> `retryProblem()`  [INFERRED]
  Notes/critique.md → updateJS/31_to_47_qol.js
- `Phase 1: Fix Fatal Integration, Input, & Integrity Blockers` --references--> `retryProblem()`  [INFERRED]
  Notes/plan.md → updateJS/31_to_47_qol.js
- `UIDebugger` --indirect_call--> `create()`  [INFERRED]
  ASSETS_DEBUG/_ui_debugger_core.js → hairline.js
- `Major Flaws` --references--> `C()`  [INFERRED]
  Notes/critique.md → anime.min.js

## Import Cycles
- None detected.

## Communities (43 total, 18 thin omitted)

### Community 0 - "31_to_47_qol.js"
Cohesion: 0.08
Nodes (20): 4. Quality Of Life (QoL), Fatal Flaws, Major Flaws, Moderate Flaws, Optional Implementation Suggestions, Mathgic Remediation & Polish Plan, Phase 1: Fix Fatal Integration, Input, & Integrity Blockers, Phase 3: Unify Art Direction, Typography, Cutscenes, & Environments (+12 more)

### Community 1 - "51_event_log.js"
Cohesion: 0.26
Nodes (7): exportEventLogJson(), getActiveMinutes(), getStoredEvents(), logEvent(), markExported(), saveStoredEvents(), tickActivity()

### Community 2 - "test_and_screenshot.js"
Cohesion: 0.06
Nodes (23): CDPClient, HTML_FILE, httpGetJson(), runTests(), sleep(), CDPClient, httpGetJson(), run() (+15 more)

### Community 4 - "Gate results"
Cohesion: 0.07
Nodes (34): applyThetaMood(), art(), backify(), CANVAS_CACHE, closeEye(), COS, crown, deco() (+26 more)

### Community 5 - "mk"
Cohesion: 0.50
Nodes (5): fade(), ghost(), mk(), reflect(), solid()

### Community 6 - "54_quests.js"
Cohesion: 0.24
Nodes (5): InfiniteProgression, getDailyQuests(), hashString(), seededRng(), MathgicPRNG

### Community 8 - "26_corrupt_save_recovery.js"
Cohesion: 0.07
Nodes (7): createEnv(), ellipse(), filterIds, isVerbose, rotate(), tests, translate()

### Community 9 - "55_affinity.js"
Cohesion: 0.38
Nodes (3): addPillarXp(), getAffinityLevelFromXp(), getLevelThreshold()

### Community 14 - "24_colorblind_cues.js"
Cohesion: 0.12
Nodes (15): Decision log, Gate results, Known issues, Log, Phase 0 Gate, Phase 14 Gate (Bartle Infinite Progression & Architectural Deepening), Phase 1 Gate, Phase 2 Gate (+7 more)

### Community 16 - "ansR"
Cohesion: 0.14
Nodes (13): 1. Skeptical Architect (Zoom Out) Findings, 2. Inventive Catalyst (TRIZ Contradiction Analysis) Findings, Finding 1.1: Monolithic Global Scope & Tightly Coupled Architecture, Finding 1.2: Cryptographic Save Signature with Hardcoded Salt, Finding 1.3: Dead Fallback Wrappers & Code Duplication Across Modules, Finding 1.4: Cumulative CSS Bloat & Conflicting Stylesheets, Finding 1.5: Premature Dynamic Adaptive Performance Monitor, Finding 1.6: Extraneous Bartle Achievement Taxonomy & Inline Sparkline Generator (+5 more)

### Community 17 - "hairline.js"
Cohesion: 0.05
Nodes (40): basket(), branches(), cabinet(), card(), create(), css(), dish(), drawer() (+32 more)

### Community 18 - "pixelfx_cutscene.js"
Cohesion: 0.07
Nodes (37): blossomMotes(), canBakePixels(), clearFrame(), colorForPart(), compositeToImageData(), createFrame(), cycle(), drawFx() (+29 more)

### Community 19 - "59_pixelfx_vfx.js"
Cohesion: 0.33
Nodes (6): isReducedMotion(), rng(), spawnCollectBurst(), spawnHealAura(), updateAndDraw(), CombatJuice

### Community 20 - "pick"
Cohesion: 0.50
Nodes (4): bases(), inside(), inside2(), pick()

### Community 22 - "paintOrder"
Cohesion: 0.67
Nodes (3): behind(), paintOrder(), scr()

### Community 27 - "anime.min.js"
Cohesion: 0.12
Nodes (41): a(), B(), C(), cn(), d(), E(), en(), f() (+33 more)

### Community 28 - "verify_config_coverage.mjs"
Cohesion: 0.17
Nodes (3): MIME, obscuraProc, UI_PAGES

### Community 31 - "Silabus Kurikulum Matematika: Trigonometri SMA"
Cohesion: 0.07
Nodes (27): Analisis Celah dan Komponen Materi Trigonometri yang Belum Tercakup, Catatan Kurikulum untuk Guru Peninjau, Ketentuan Penulisan dan Penilaian Jawaban, Komponen Materi Trigonometri Kelas X yang Belum Tercakup, Komponen Materi Trigonometri Kelas XI yang Belum Tercakup, Komponen Materi Trigonometri Kelas XII yang Belum Tercakup, Materi Evaluasi Campuran (Lintas Kelas X–XII), Materi Kelas X (+19 more)

### Community 34 - "hull"
Cohesion: 0.16
Nodes (19): bar(), drawAnt(), drawBlade(), drawCol(), drawDoor(), drawKey(), drawLid(), drawPort() (+11 more)

### Community 35 - "register"
Cohesion: 0.15
Nodes (12): Cutscenes, entry(), frame(), leave(), light(), register(), setOpen(), start() (+4 more)

### Community 36 - "retarget"
Cohesion: 0.18
Nodes (11): aim(), aim2(), apply(), drawTile(), inset(), over(), pose(), pose3() (+3 more)

### Community 37 - "Mathgic UI Element Audit (`UI_ELEMENT_AUDIT.md`)"
Cohesion: 0.12
Nodes (16): camera(), fit(), proj(), scene(), 10. `overlay` — `overlay.js`, 11. `coreModals` — `ui_layout_config.js` & `DEVELOPING.html`, 1. `mainMenu` — `main_menu.js` (Compass Main & Pause Menus), 2. `overworldHud` — `ui_layout_config.js` & `DEVELOPING.html` (+8 more)

### Community 38 - "hit"
Cohesion: 0.40
Nodes (5): hit(), onFace(), onPlane(), through(), unproj()

### Community 39 - "draw"
Cohesion: 0.09
Nodes (21): choose(), cross(), cross2(), draw(), frame2(), kick(), lean(), lift() (+13 more)

### Community 42 - "1. Art"
Cohesion: 0.12
Nodes (15): 1. Art, 2. Game Mechanic, 3. Story, Fatal Flaws, Fatal Flaws, Fatal Flaws, Major Flaws, Major Flaws (+7 more)

## Knowledge Gaps
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `draw()` connect `draw` to `hull`, `retarget`, `hairline.js`, `pixelfx_cutscene.js`, `anime.min.js`?**
  _High betweenness centrality (0.136) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `draw()` (e.g. with `d()` and `P()`) actually correct?**
  _`draw()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `31_to_47_qol.js` be split into smaller, more focused modules?**
  _Cohesion score 0.08143939393939394 - nodes in this community are weakly interconnected._
- **Why does `a()` connect `anime.min.js` to `26_corrupt_save_recovery.js`, `draw`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `P()` (e.g. with `a()` and `r()`) actually correct?**
  _`P()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `test_and_screenshot.js` be split into smaller, more focused modules?**
  _Cohesion score 0.06462585034013606 - nodes in this community are weakly interconnected._
- **Why does `rotate()` connect `26_corrupt_save_recovery.js` to `anime.min.js`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._