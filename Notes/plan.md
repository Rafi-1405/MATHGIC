# Mathgic Remediation & Polish Plan

**Target Workspace:** `c:/.Skripsi/game/Auto_improve`  
**Critique Reference:** [critique.md](file:///c:/.Skripsi/game/Auto_improve/Notes/critique.md)

This plan executes in five ordered phases. Each phase solves fatal blockers before moving to aesthetic and optional upgrades.

---

## Phase 1: Fix Fatal Integration, Input, & Integrity Blockers
*Resolves: Mechanic #2/#3/#4/#5, Art #3, QoL #3/#5*

1. **Fix script load order & event chaining**
   - Move `<script src="updateJS/31_to_47_qol.js"></script>` in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) to load **after** the main inline `<script>` (together with the other runtime hooks).
   - Replace global `window.onkeydown = ...` assignment in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1385) with `window.addEventListener('keydown', ...)` or delegate cleanly so `31_to_47_qol.js` hooks (`Tab`, `kp`, `kc`, `dgSel`) wrap live functions.

2. **Fix world pointer math & VFX camera coordinates**
   - Change `EX.w` and `EX.h` in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1826) `pointerdown` handler to `EX.W` and `EX.H`.
   - Convert all `CombatJuice` and `PixelVFX` spawn calls in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1814) to pass raw world coordinates (`e.x * TS`, `e.y * TS`), and verify [62_combat_juice.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/62_combat_juice.js) and [59_pixelfx_vfx.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/59_pixelfx_vfx.js) subtract `cam` exactly once during render.
   - Check `CombatJuice.isPaused()` inside `loop()` and `upd()` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html)) so hit-stop pauses motion cleanly.

3. **Close exploits & destructive hazards**
   - Replace the instant `"Klaim"` button in [49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L119-L121) with tracked counters (`S.bartle.questProgress[q.id]`) updated inside `fin()` and `endDG()`. Enable `"Klaim"` only when `progress >= q.target`.

4. **Fix affinity key mismatch & room discovery**
   - Standardize [49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L161) to keep the `p${pillarIdx}` object (`{ xp, level }`) from `AffinityStars.addPillarXp` ([55_affinity.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/55_affinity.js)) instead of overwriting numeric key `affinity[pillarIdx]`.
   - Copy `m.Rs` onto `DG.Rs` inside `newDG` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html)) so `checkRoomDiscovery(d)` works. Populate `DG.lastWrong` in `fin()` so `retryProblem()` works.

**Phase 1 Acceptance Check:** All 85 sandbox tests pass, plus live browser clicks on world NPCs, combat floating text on scrolled cameras, disabled unready quest claims, and working `retryProblem()`.

---

## Phase 2: Unify Economy, Progression, Combat, & Audio
*Resolves: Mechanic #1/#2/#6/#7/#8*

1. **Merge Shop & Inventory into one canonical system**
   - Consolidate `InfiniteProgression.SHOP_ITEMS` ([49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js)) and `EconomyProgression.RELIC_CATALOG` ([63_economy_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/63_economy_progression.js)) into one schema (`S.bartle.owned`, `S.bartle.equipment`, `S.bartle.skills`) with backward-compatible migration in `load()`.
   - Render both consumables, relics (equip/unequip), and the 3x3 Skill Tree inside a tabbed Shop/Build modal.
   - Wire equipped relic and skill bonuses into [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html): `+delay` enemy timers, wrong-answer shield absorption, crit/heal triggers, and `KillerEngine.onCorrectKill()` shard bonus.

2. **Wire Boss Rematch & Explorer Exploration**
   - Update `"Tantang"` in `openRematch()` ([49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L580)) to launch a special timed Guardian dungeon (`newDG(g.continent, 3, { rematch: g })`) and route answers through `BossRematch.submitRematchAnswer()` ([64_boss_rematch.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/64_boss_rematch.js)).
   - Spawn `ExplorerEngine` ([56_explorer.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/56_explorer.js)) shrines and riddle chests inside `genDG()`/`newDG()`, draw them with custom icons, and trigger choices on player interaction (`E` or overlap).

3. **Add Player Idle Choice, Enemy Identity, & Unified Audio**
   - Replace automatic `lv()` upgrades with a `"Tingkatkan Alat"` action inside the Continent/Pillar modal so players choose how to invest shards/energy.
   - Give the four enemy classes distinct combat behaviors in `upd()` (e.g., `F` Siluman Radian dashes faster; `B` Golem Hipotenusa has 2+ HP phases; `C` Penyihir Kosinus casts time-pressure debuffs).
   - Unify `Sfx` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html)) and `MathgicAudio` ([61_audio_synth.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/61_audio_synth.js)) volume/mute storage, implement `'victory'` in `Sfx`, and either restore soft opt-in ambient synth or remove dead BGM sliders from `openSettings`.
   - Accept natural `π/2` input strings cleanly for `rad` questions and add contextual symbol keys (`√`, `π`, `/`, `°`) on all radical/fraction prompts.

**Phase 2 Acceptance Check:** Equipped relics alter dungeon combat values; clicking Boss Rematch starts a timed boss fight; shrines/riddle chests spawn in dungeons; audio controls match actual output.

---

## Phase 3: Unify Art Direction, Typography, Cutscenes, & Environments
*Resolves: Art #1/#2/#4/#5/#6/#7*

1. **Establish one coherent visual language & readable typography**
   - Keep `'Morris Roman'` strictly for decorative headers (`h1`, continent banners, chapter titles). Set body text, buttons, HUD counters, and math expressions to legible high-contrast geometric fonts (`Cinzel` / `Inter` / `JetBrains Mono` for formulas).
   - Align [overlay.js](file:///c:/.Skripsi/game/Auto_improve/overlay.js) and [49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js) modals to share the game's dominant dark-obsidian and aged-brass palette (or crisp warm-parchment cards framed cleanly inside dark brass).

2. **Fix Cutscene Act IV collisions & Act VI visual anachronism**
   - Reposition the Act IV interactive prompt (`hint`) in [cutsceenes.js](file:///c:/.Skripsi/game/Auto_improve/cutsceenes.js) to the top margin or floating card clear of `"U"` (`000`) and `"180"` astrolabe markings.
   - Redesign Act VI (`ARSIP FOSFOR KUNO` in [cutsceenes.js](file:///c:/.Skripsi/game/Auto_improve/cutsceenes.js)) from a green CRT computer into a glowing **carved jade monolith / stone rune tablet** covered in drifting dust/mist so scrub interaction (`"usap layar untuk membersihkan kabut"`) fits the world's fantasy rules.

3. **Upgrade Continent Maps, Biome Dungeons, Sprites, & Wardrobe**
   - Replace horizontal scanline sea and polygonal blobs on `mapUI` with organic shoreline coasts and mini `Yggdrasil.draw()` tree previews reflecting each pillar's vitality.
   - Differentiate `drawD()` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html)) and [mathgic_map_tilemap.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_map_tilemap.js) palettes, wall textures, and ambient particles per continent (Meadow -> Canyon -> Frost -> Void -> Astral).
   - Add a **Lemari Arjuna (Wardrobe)** modal inside `Settings` or Hero HUD letting players toggle `heroGender`, `HATS`, and `COS` from [mathgic_character_sprite.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_character_sprite.js).
   - Wire `PixelVFX.spawnHealAura` on potion pickup and `CombatJuice.drawRuneCircle` around engaged enemies. Replace raw modal OS emojis with [mathgic_ui_icons.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_ui_icons.js) SVGs and convert `drawQuestArrow` into pixel-aligned indicator frames.

**Phase 3 Acceptance Check:** Visual screenshot audit confirms zero text overlaps in Cutscene Acts I–VIII, legible math text across desktop and `360x640` mobile, and distinct visual themes per continent.

---

## Phase 4: Align Story, Worldbuilding, & Narrative Payoff
*Resolves: Story #1/#2/#3/#4/#5/#6*

1. **Remove jarring classroom/grade terminology from player-facing lore**
   - Move optional `PID` participant entry into a discreet top-corner badge or researcher link (`?research=1`) instead of gating the mystical title screen.
   - Rename map continents to world lore names (`Lembah Rasio`, `Ngarai Identitas`, `Gletser Harmonik`, `Labyrinth Sudut`, `Menara Mistik`) with subtle small subtitle tags (`Bab X` / `Kelas X`) only on hover or progression tooltips.
   - Replace `CD.E` labels (`Grunt`, `Cepat`, `Brute`, `Caster`) in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) with the sprite names from [mathgic_character_sprite.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_character_sprite.js): `Kurcaci Siku`, `Siluman Radian`, `Golem Hipotenusa`, and `Penyihir Kosinus`.
   - Replace `"Contekan"` in [54_quests.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/54_quests.js) and UI strings with `"Bisikan Kodeks"`.
   - Frame Ghost Rivals (`58_social.js` / `65_social_guild.js`) as *"Gema Para Cendekiawan"* instead of `Ghost (simulated)`.

2. **Build Reactive Dialogue & Act IX Ending Cutscene**
   - Update `ST` and `CF` dialogue lookups in `talk()` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html)) to reflect continent progress (before talking to guardian, after helping scholars, after clearing Tier 1–3, and after Pillar activation).
   - Author an **Ending Sequence (`'ending'`)** in [cutsceenes.js](file:///c:/.Skripsi/game/Auto_improve/cutsceenes.js) triggered when `S.c.every(c => c.act)` becomes true: all five Yggdrasil trees resonate together, Arjuna recovers his identity as the Keeper of Ratios, and the credits/replay state unlocks cleanly.

**Phase 4 Acceptance Check:** New player enters the intro narrative without clinical forms; enemy cards, quests, and continents maintain consistent fantasy voice; clearing Continent 5 plays the full ending cutscene.

---

## Phase 5: Overhaul Quality Of Life (QoL), Mobile Layout, & Verification
*Resolves: QoL #1/#2/#4/#5/#6/#7*

1. **Consolidate navigation into one accessible HUD & non-destructive Map Overlay**
   - Make keyboard `M` call `Overlay.openMap()` by default instead of leaving the world for `mapUI`.
   - Add one clean **Menu / Jurnal** hub drawer (accessible from `#hud` and `Overlay.openMap()`) linking every feature in viewport without scroll hiding: `Misi Harian`, `Afinitas Pilar`, `Toko & Bakat`, `Arena Rematch`, `Balai Cendekiawan`, `Peringkat`, and `Gelar`.
   - Make top-right `MISI AKTIF` (`#goal`) context-aware: point directly to the current Guardian, next uncleared Scholar, Pillar activation screen, or Continent portal based on `S.c[S.cur]`.

2. **Fix portrait mobile support & eliminate UI overlaps**
   - Delete the `#rotate-hint` portrait blocker in [31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L80-L98). Tune `.ov-modal-card` and `#pn` CSS rules so `360x640` portrait frames cleanly without clipping combat controls or answers.
   - Assign dedicated non-overlapping anchor zones for `#tst`, `#savemark`, `#dg-mm-box`, `#dg-hint-banner`, and `#cx`. Move `#savemark` cleanly into the top bar or fading toast queue and hide `#devb` unless `?dev=1`.

3. **Activate in-combat learning helpers & safe persistence**
   - Render a `"🔍 Rumus Terkait"` button inside dungeon combat (`ansR()`) that opens the Codex and runs `highlightCurrentFormula()`, plus wire `stepHint()` onto wrong-answer cards.
   - Add an interactive **Unit Circle toggle** (`renderUnitCircleWidget()`) inside `ansR()` for `trigo`/`rad`/`eq` items.
   - Surface floating `[E] Interaksi` prompts near overworld NPCs/dungeons, and catch `localStorage` `QuotaExceededError` in `save()` with an actionable export warning toast.

4. **Upgrade verification beyond mocked `vm` tests**
   - Retain `node test.js` (`PASS 85/85`) for fast unit checks.
   - Add a **live Playwright / Chromium E2E smoke script** that loads [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) in real DOM (zero mocks), exercises title -> cutscene -> world pointer click -> dungeon enter -> wrong answer (`retryProblem` + `stepHint`) -> equip relic -> rematch -> `360x640` portrait layout, asserts zero `pageerror`/`console.error`, and generates an updated screenshot contact sheet for review.
