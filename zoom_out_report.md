# Initial Zoom Out Review Report: DEVELOPING.html

- **Target Document**: [`c:\.Skripsi\game\Auto_improve\DEVELOPING.html`](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) (Lines 1–1488)
- **Review Mode**: Feature Spec Review (Stages 5–8)
- **Reviewers**:
  - `egm-zoom-out` (Skeptical Architect)
  - `egm-inventive-catalyst` (Inventive Contradiction Analyst)
- **Standards Applied**:
  - [Zoom Out Standard](file:///C:/Users/Rafi/.gemini/config/plugins/egm/resources/document_standards/zoom-out-standard.md)
  - Curated Inventive Software Patterns (TRIZ Architecture Framework)

---

## 1. Skeptical Architect (Zoom Out) Findings

### Finding 1.1: Monolithic Global Scope & Tightly Coupled Architecture
- **Severity**: Blocker
- **Affected Scope**: [`DEVELOPING.html` (Lines 283–1488)](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L283-L1488)
- **Simplicity Rationale**:
  The entire application—game loop, canvas rendering, enemy AI state machines, procedural trigonometry generators (`G.ratio`, `G.sine`), audio synthesis (`Sfx`), persistence, Bartle achievement tracking, and UI modal builders—is collapsed into a single 1,200+ line inline `<script>` block. Communication happens exclusively through mutable global variables (`S`, `DG`, `EX`, `K`, `MO`, `LOG`, `SETTINGS`, `PERF`).
  Furthermore, UI rendering across functions like `ansR()`, `cardsR()`, `openSettings()`, and `reviewBook()` continuously rebuilds DOM trees by concatenating massive strings with hardcoded inline styles and inline string event handlers (`onclick="..."`). Every UI transition destroys and recreates DOM elements, dropping keyboard focus and coupling game state directly with presentation.
  This creates an architectural dead-end: no subsystem can be tested, refactored, or extended without running the entire browser canvas context.

---

### Finding 1.2: Cryptographic Save Signature with Hardcoded Salt
- **Severity**: Major
- **Affected Scope**: [`DEVELOPING.html` (Lines 663–734: QoL 19 Save Backup & Restore)](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L663-L734)
- **Simplicity Rationale**:
  Lines 664–674 introduce an asynchronous SHA-256 HMAC-style tamper-check signature (`hashPayload()`, `exportSave()`, `importSave()`) using a hardcoded salt:
  ```javascript
  const SAVE_SALT = "mathgic_salt_v1#2026";
  ```
  In a purely client-side offline educational game, client-side cryptographic hashing against a hardcoded plaintext salt provides zero genuine security; any user can view the salt and hashing logic in DevTools or edit `localStorage` directly. Conversely, it creates failure modes where legitimate cross-device save transfers or minor participant ID edits cause the signature check to fail, locking students out with `"Save file is corrupted or has been modified"`.
  This is security theater and a clear YAGNI violation. Standard schema validation (parsing JSON and validating expected keys and types) solves integrity checking with zero cryptographic overhead.

---

### Finding 1.3: Dead Fallback Wrappers & Code Duplication Across Modules
- **Severity**: Major
- **Affected Scope**: [`DEVELOPING.html` (Lines 910, 923, 927–928, 957–992, 1344, 1384)](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L957-L992)
- **Simplicity Rationale**:
  [`DEVELOPING.html`](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L279-L281) explicitly loads [`mathgic_character_sprite.js`](file:///c:/.Skripsi/game/Auto_improve/mathgic_character_sprite.js), [`mathgic_map_tilemap.js`](file:///c:/.Skripsi/game/Auto_improve/mathgic_map_tilemap.js), and [`mathgic_yggdrasyl_sprite.js`](file:///c:/.Skripsi/game/Auto_improve/mathgic_yggdrasyl_sprite.js). However, rather than consuming their APIs directly, the file duplicates utility functions and maintains dead defensive fallback wrappers:
  - Color interpolation helper `mx()` is duplicated verbatim across four separate files: `DEVELOPING.html`, `mathgic_map_tilemap.js` (L30), `mathgic_yggdrasyl_sprite.js` (L12), and `mathgic_character_sprite.js` (L32).
  - Pixel circle helper `pcirc()` is duplicated across three files: `DEVELOPING.html`, `mathgic_map_tilemap.js` (L36), and `mathgic_yggdrasyl_sprite.js` (L18).
  - Biome foliage palette `TC` is duplicated verbatim between `DEVELOPING.html` (L960) and `mathgic_map_tilemap.js` (L22).
  - Thin wrapper functions (`yggD`, `pilarD`, `treeD`, `tileW`, `chibi`, `enD`) and defensive branches (`if (typeof Sprites !== 'undefined') ... else chibi(...)`) remain littered throughout the rendering loop.
  The code fails the "Leverage Existing" mandate by re-implementing existing primitives instead of establishing clean module dependencies.

---

### Finding 1.4: Cumulative CSS Bloat & Conflicting Stylesheets
- **Severity**: Major
- **Affected Scope**: [`DEVELOPING.html` (Lines 2–43, 44–211, and 213–273)](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2-L273)
- **Simplicity Rationale**:
  The document contains three distinct `<style>` blocks that layer on top of each other without pruning legacy styles:
  - Crucial selectors are declared multiple times with conflicting properties: `#hud` (L10 vs L224), `.pb` (L11 vs L218), `button` (L12 vs L219), `.card` (L16, L34 vs L222), `input[type=text]` (L36 vs L261), `.hp` (L37 vs L259), and `#ov` (L32 vs L258).
  - The HUD v4 "Scroll Blueprint" theme (L44) was appended while leaving older fantasy panel definitions intact, resulting in over 30 instances of `!important` overrides (e.g. Lines 94–110, 166, 197–208) to force visual precedence.
  This violates simplicity and altitude standards. Superseded rules should be pruned into a single canonical stylesheet.

---

### Finding 1.5: Premature Dynamic Adaptive Performance Monitor
- **Severity**: Major
- **Affected Scope**: [`DEVELOPING.html` (Lines 411–419, 1019–1030)](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1019-L1030)
- **Simplicity Rationale**:
  Inside the primary `requestAnimationFrame` loop (`loop(t)`), the code maintains a 120-element rolling array of delta frame times:
  ```javascript
  perfFrameMs.push(frameMs);
  if (perfFrameMs.length > 120) perfFrameMs.shift();
  const avgMs = perfFrameMs.reduce((a, b) => a + b, 0) / perfFrameMs.length;
  ```
  Executing an array reduction 60 times per second creates continuous garbage collection churn solely to toggle a CSS scanline class (`.no-crt`) when frame time exceeds 24ms. In a 640x360 2D canvas retro game, scanlines are not a proven bottleneck, and dynamic throttling introduces unnecessary jitter. A standard static user setting in the Settings modal is simpler and avoids runtime overhead.

---

### Finding 1.6: Extraneous Bartle Achievement Taxonomy & Inline Sparkline Generator
- **Severity**: Nit
- **Affected Scope**: [`DEVELOPING.html` (Lines 1075–1132: `ACH_LIST`, `unlockAch`, `renderTrendSparkline`)](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1075-L1132)
- **Simplicity Rationale**:
  The core purpose of the project is pedagogical trigonometry learning across five biomes. Incorporating a 12-achievement Bartle taxonomy engine (`ACH_LIST` with Achiever, Explorer, Scholar, Killer classifications) alongside procedural SVG completion-time sparkline path generators (`renderTrendSparkline()`) represents scope creep that adds peripheral maintenance burden without strengthening core mathematical engagement.

---

### Finding 1.7: External Google Fonts Dependency in Offline Evaluation Context
- **Severity**: Nit
- **Affected Scope**: [`DEVELOPING.html` (Line 212)](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L212)
- **Simplicity Rationale**:
  Line 212 loads fonts (`Atkinson Hyperlegible`, `Cinzel`, `Pixelify Sans`) from Google CDN via `<link rel="stylesheet" href="https://fonts.googleapis.com/...>`. Local font assets and offline font declarations already exist in the repository (e.g., `google_fonts.css` and `PixelGameFont.woff2`). Maintaining a live external CDN dependency risks layout shifts, slow initial paints, or missing font glyphs when running offline in academic or field test environments. Standardizing on local bundled fonts is more robust and self-contained.

---

## 2. Inventive Catalyst (TRIZ Contradiction Analysis) Findings

### Finding 2.1: Canvas Rendering vs Synchronous DOM Layout Coupling
- **Severity**: Major
- **Affected Scope**: HUD & Rendering Pipeline (`drawD`, `cardsR`, `ansR`, `loop` lines 1013–1049, 1211–1212, 1279–1296, 1348)
- **False Compromise**: The architecture couples 60 FPS HTML5 Canvas rendering directly with synchronous DOM layout and style manipulation (`drawD` queries and mutates `#hpn`, `#hpb`, `#pcd`, `#pbar`, etc., on every animation frame) while repeatedly destroying and recreating the entire `#cards` DOM subtree via `innerHTML` every 200ms. The system accepts DOM layout thrashing and frame jitter as inevitable compromises for a hybrid Canvas+DOM interface, relying on a reactive frame-rate degradation watchdog (`perfHighTime`) to selectively disable CRT and visual effects instead of eliminating the contention.
- **Proposed Resolution**: **Intermediary** (Curated Catalog Pattern 8). Introduce a reactive state intermediary with dirty-flag notifications between the game simulation and the DOM overlay. DOM nodes update only when discrete values transition (e.g., HP change, target switch) rather than polling via DOM queries inside `requestAnimationFrame`. Replace periodic `innerHTML` subtree teardowns in `cardsR` with keyed, retained DOM nodes.
- **Secondary Liabilities**: Adds event listener subscription plumbing, requires node caching in memory, and introduces debug indirection across the simulation-to-DOM boundary.

---

### Finding 2.2: Research Telemetry Logging vs Storage Quota Bounds
- **Severity**: Major
- **Affected Scope**: Telemetry Logging Subsystem (`LOG`, `saveLog`, `lg`, lines 840–844, 1216, 1361)
- **False Compromise**: To preserve detailed research telemetry without server infrastructure, the system appends granular telemetry objects on every question attempt and serializes the entire cumulative history to `localStorage` synchronously. When the browser's 5MB origin storage quota is exhausted, `saveLog()` silently catches and ignores the exception (`try { ... } catch(e) {}`), accepting silent data loss of vital research observations as an unmitigated liability.
- **Proposed Resolution**: **Blessing in Disguise** (Curated Catalog Pattern 7) combined with **Beforehand Cushioning** (Curated Catalog Pattern 4). Transform the `QuotaExceededError` failure signal into an active operational trigger. Monitor storage capacity beforehand; upon approaching quota limits or catching a write failure, activate backpressure by prompting the participant with an immediate data-export download bundle and rolling older banked sessions into a bounded archive or emergency in-memory buffer with an exit-block warning.
- **Secondary Liabilities**: Introduces modal workflow interruption logic during gameplay, requires managing fallback buffer states, and increases queue management complexity.

---

### Finding 2.3: State Persistence Deep-Cloning Stalls on Main Thread
- **Severity**: Nit
- **Affected Scope**: State Persistence & Serialization (`save()`, `mem`, lines 817–836)
- **False Compromise**: For snapshot isolation and data safety, `save()` executes a synchronous deep-clone via `JSON.parse(JSON.stringify(S))` combined with a synchronous `localStorage.setItem` write on the main thread. Because `save()` is invoked synchronously across frequent gameplay events (advancing dialog lines, triggering tips, unlocking achievements, answering questions) alongside a 5-second interval, persistence safety is accepted at the cost of periodic main-thread execution stalls during real-time dungeon navigation.
- **Proposed Resolution**: **Segmentation** (Curated Catalog Pattern 1). Decouple state persistence into hot volatile counters (debounced or flushed during idle slices via `requestIdleCallback`) and cold progression milestones (immediate writes). Replace `JSON.parse(JSON.stringify(S))` with native `structuredClone(S)` or shallow mutation tracking.
- **Secondary Liabilities**: Boundary coordination overhead across partitioned storage keys, edge-case risk of unpersisted volatile energy increments if the browser crashes abruptly, and fallback polyfill requirements for environments lacking `structuredClone`.
