# Mathgic — Game Quality Audit (Thesis Presentation Readiness)

> [!IMPORTANT]
> **Audit Mode:** Analysis only. This audit inspects game quality across source code and live Obscura renders. No project files changed.

## Executive Verdict

`node test.js` reports **`PASS 96/96`**, and [PROGRESS.md](file:///c:/.Skripsi/game/Auto_improve/PROGRESS.md) marks Phases 0–15 complete.
However, **Mathgic is not ready to present as a final game yet.**
The unit tests run against mocked DOM stubs and miss live runtime bugs, dead integrations, and feature sprawl.

Four root problems weaken the final game:
1. **Unfinished and placebo meta-systems:** Several unlockable systems promise combat or economy bonuses that execute zero code at runtime.
2. **Feature sprawl without a unified direction:** Five progression layers, three currencies, three settings UIs, and six navigation surfaces compete for attention.
3. **Live presentation hazards:** softlocks occur on `Esc` or `Kodeks`, and save import corrupts saves.
4. **Visual, audio, and packaging friction:** Four art styles clash, 22 UI slots silently drop icons, and the intro cutscene locks players for 3.5+ minutes.

````carousel
![Title Screen: 100% English sci-fi compass ](/C:/Users/Rafi/.gemini/antigravity/brain/98f20b35-e8fc-4c41-ac20-fa1d92b58e5f/01_title.png)
<!-- slide -->
![World Map Overlay: paint-order stroke turns all five continent labels into unreadable black smudges](/C:/Users/Rafi/.gemini/antigravity/brain/98f20b35-e8fc-4c41-ac20-fa1d92b58e5f/06_world_map.png)
<!-- slide -->
![Relic Shop: corrupted dot glyph renders as U-circumflex and middle tab clips on the left](/C:/Users/Rafi/.gemini/antigravity/brain/98f20b35-e8fc-4c41-ac20-fa1d92b58e5f/07_shop_modal.png)
<!-- slide -->
![Mobile Combat (390x844): top HUD clips, spotlight band dims question, KABUR text shifts up](/C:/Users/Rafi/.gemini/antigravity/brain/98f20b35-e8fc-4c41-ac20-fa1d92b58e5f/11_mobile_combat.png)
````

---

## 1. Features Without Clear Direction (Cut, Merge, or Finish)

The game layers 22 scripts in `updateJS/` onto [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html).
Many features exist only to check a taxonomy box rather than strengthen the core adventure.

| Feature / System | Current State & Weakness | Why Direction Is Unclear | Recommended Action |
|---|---|---|---|
| **Hero Archetypes** (`geometer`, `trigonist`, `waveweaver`) | Pure placebo UI ([49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L737-L774)). Zero gameplay code reads `S.bartle.archetype`. | Promises buffs that do not exist. Overlaps with Relics, Skills, and Wardrobe perks. | **Cut** (or wire 3 simple passive effects and remove overlapping perks). |
| **Pillar Affinity Passive Bonus** | `getPillarRelicBonus()` ([55_affinity.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/55_affinity.js#L49-L60)) has zero callers. UI claims `Maks +20%`, while tiers sum to `18%`. | Runs beside Yggdrasil Altar levels and Tree Energy with zero gameplay impact. | **Cut** or wire directly into Yggdrasil Energy gain. |
| **Offline "Social" Suite** (Ghost Leaderboard, Clan Hall, Titles, Share Card) | Week hardcodes to `1` ([49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L851)). Spending Serpihan lowers rank (`:856`). Share Card hardcodes `rank: 4` (`:930`) and leaks `PID` (`:922`). Only 4 of 10 titles display, with no unlock checks (`:945`). Clan Hall allows self-liking for infinite Serpihan ([65_social_guild.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/65_social_guild.js#L99-L158)). | Simulates multiplayer in a single-player offline game. Feels fake and breaks economy. | **Cut** Clan Hall and Ghost Leaderboard, or reframe as a read-only **Historical Mathematician Codex**. |
| **Dual 7-Day Daily Systems** | `MCoinWardrobe` 7-Day Login ([66_mcoin_wardrobe.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/66_mcoin_wardrobe.js#L458-L522)) stacks directly above `QuestsEngine` 7-Day Streak ([54_quests.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/54_quests.js#L72-L147)) in one modal. Streak date math breaks after 19:00 WIB (`:105-106`). | Two competing `H-1..H-7` bars with conflicting reset rules in an offline game. | **Merge** into one simple Daily Quests strip, or **Cut** streak login for thesis demo. |
| **Wardrobe vs Relic & Skill Shops** | Both use M-Coin and sell identical combat stats (`moveSpeedMult`, `timeBonus`, `damageMult`, `dashMult`) across parallel slots ([66_mcoin_wardrobe.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/66_mcoin_wardrobe.js#L25-L136) vs [63_economy_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/63_economy_progression.js#L6-L71)). | Splits player build identity across two M-Coin stores. | **Separate clearly:** make Wardrobe purely cosmetic, and keep all combat stats in Relics/Skills. |
| **Yggdrasil Idle Tools** | All 5 tools at Lv. 1 generate `2.04/s` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1799)) against targets up to `2,400,000` (`:2840`). One Tier 5 dungeon gives `200K–2M` (`:3297`). | Idle mechanic is mathematically obsolete (~0.01% of goal), yet Theta tells players to buy upgrades. | **Rebalance** so tools grant meaningful dungeon/passive bonuses, or **Cut** tool levels. |
| **Three Overlapping Guidance Systems** | `getActiveMission` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1802-L1835)), `ThetaCompanion` 12 steps ([68_theta_companion.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/68_theta_companion.js#L152-L291)), and `ProgressionUnlocks` 8-stage Forced Spotlights ([67_progression_unlocks.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/67_progression_unlocks.js#L87-L215)) give contradictory orders. | Competing tutors confuse players and chain unskippable spotlight modals out of order. | **Unify** into one single mission state machine shared by HUD and Theta. |
| **Dead Legacy Subsystems** | Dead `JournalHub` ([overlay.js](file:///c:/.Skripsi/game/Auto_improve/overlay.js#L531-L618)), dead 1-Tap Rematch ([57_killer.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/57_killer.js#L83-L108)), dead Explorer tool branches ([56_explorer.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/56_explorer.js#L74-L109)), dead `createEnhancedShareCard` ([65_social_guild.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/65_social_guild.js#L164-L249)), dead `hairline.js` (214 KB), and legacy `openSettings('wardrobe')` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1199-L1266)). | Old iterations remain loaded and partially reachable, causing backdoors and confusion. | **Delete** all dead code and unreachable routes. |

---

## 2. Critical Gaps & Presentation Blockers

Fix these issues first. Any one of them can break a live thesis demonstration.

### 2.1 

### 2.2 Three Live UI Softlocks & Vanishing Modals
1. **`Kodeks [x2]` confirmation softlock:** `togHint()` calls `pause()` (`#pause-overlay`, `z-index: 25`), then `pn()` (`#pn`, `z-index: 18`) ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L488), [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L3059), [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L3231-L3235)). `#pause-overlay` covers the dialog and blocks clicks.
2. **Dungeon Shrine / Riddle Chest `Esc` freeze:** `openShrineModal()` and `openRiddleChestModal()` set `d.pause = 1` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2914), [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2935)). Pressing `Esc` closes `#pn` without clearing `DG.pause` (`:2164`), silently freezing the dungeon with no pause screen.
3. **180ms `cl()` async race:** `dgQx()` (`:3387`) and `jumpToKodeksTopic()` ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L212-L215)) call `cl()` before opening a new modal. `Overlay.closePanel()` ([overlay.js](file:///c:/.Skripsi/game/Auto_improve/overlay.js#L397)) hides `#pn` 180ms later, erasing the dungeon quit summary and `"Lihat Rumus Terkait"`.

### 2.3 Broken Save Import, `file://` Crash, and Unconfirmed `New Game` Wipe
- **Corrupted Title Import:** `exportSave()` wraps `{ payload, signature }` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1353)). Title `Select Save File` ([main_menu.js](file:///c:/.Skripsi/game/Auto_improve/main_menu.js#L3293-L3298)) skips `importSave()` and runs `Object.assign(S, parsed)`. That fails to unpack `payload.save` and pollutes `S` while claiming `"Save loaded"`.
- **`file://` Crash:** `hashPayload()` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1348-L1363)) calls `crypto.subtle.digest` with no fallback. Opening [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) locally crashes Export/Import.
- **No-Confirm `New Game`:** Clicking `New Game` ([main_menu.js](file:///c:/.Skripsi/game/Auto_improve/main_menu.js#L3114-L3122)) overwrites save data immediately without confirmation, keeps old paid cosmetics equipped, and keeps `LOG` (causing `startG()` at [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1648) to skip the intro cutscene).

### 2.4 7 of 14 Achievements Are Permanently Unobtainable
- **Location:** [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2633-L2648)
- **Evidence:** Only 7 IDs (`ach_a1..a3`, `ach_k2..k3`, `ach_mc1`, `ach_wd1`) have `unlockAch()` calls. The other 7 (`ach_e1..e3`, `ach_s1..s3`, `ach_k1` — 33–34 M-Coin of listed rewards) never trigger anywhere.

### 2.5 Broken Active Guidance & Out-of-Order Spotlight Spam
- **Locations:** [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1802-L1835), [68_theta_companion.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/68_theta_companion.js#L180-L248), [67_progression_unlocks.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/67_progression_unlocks.js#L123-L154)
- **Evidence:**
  - Theta Steps 3 & 5 tell players to enter Gerbang 1, but their CTA calls `runActiveMission()`, which falls through to `talk(0)` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1834)) and opens Kaelen's dialogue remotely from anywhere.
  - Theta Step 7 directs players to upgrade tools after Tier 1, but the first tool only unlocks at Tier 3 (`CF.tt[0] = 2` at `:1483`).
  - Claiming Day 1 Daily Login (`+3 M-Coin`) triggers Stage 3 (`wardrobe`) and Stage 5 (`relic_shop`) at once, skipping Stage 4 (`achievements`) and chaining unskippable Forced Spotlights. Spotlights also fail to block keyboard shortcuts (`M`, `B`, movement).

### 2.6 Severe Combat & Economy Exploits
1. **Unlimited freeze exploit:** `"Langkah (+3s)"` ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L247-L267)) adds `+3s` to the enemy timer with zero limit, cooldown, or `x2` penalty.
2. **Wrong-answer copy-and-retry exploit:** `#wrong-exp` prints the exact final answer (`p.x`), and `"Coba Lagi Soal Ini"` ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L164-L178)) restores the identical problem for full points and M-Coin.
3. **Infinite Serpihan + XSS:** Posting reflections and liking your own post ([65_social_guild.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/65_social_guild.js#L99-L158)) yields infinite `+5 Serpihan`, and `p.content` injects raw HTML into `innerHTML` ([49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L1023)).
4. **Infinite `S.mcoinTotal` & unlimited `Ramuan Waktu`:** Selling relics or respeccing skills increments `S.mcoinTotal` ([63_economy_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/63_economy_progression.js#L298), `:440`), unlocking late milestones early. `useTimePotion` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2968-L2978)) stacks `+5s` permanently with no cap.

### 2.7 Missing Icons Across 22 UI Locations & Unreadable World Map Labels
- **Dead icon API:** [mathgic_ui_icons.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_ui_icons.js#L580-L612) exports `MathgicIcons.get` and `window.ico`, **not** `MathgicIcons.ico`. Twenty-two UI locations in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2413-L3570) check `MathgicIcons.ico` and render empty strings.
- **Unreadable map text:** `.wm text` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L508)) puts a `3px` black stroke over `11px` text using `paint-order: stroke`. In Obscura (`06_world_map.png`), every continent name renders as a solid black smudge.
- **Wrong island altar:** Clicking a tree on the Map Overlay (`[M]`) calls `pilOpen(1)` without setting `S.cur = i` ([overlay.js](file:///c:/.Skripsi/game/Auto_improve/overlay.js#L704)), always opening the current continent's altar.

---

## 3. Core Gameplay, Combat & Progression Weaknesses

### 3.1 Broken Combat Feedback & Mid-Combat Blocker
- **Double kill streak + fullscreen combat block:** [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L3023) calls `KillerEngine.onCorrectKill()` directly and again via `InfiniteProgression.onEnemyDefeated()`. Kill #1 jumps straight to `DOUBLE KILL`, and streaks never reset between dungeons. Killing any regular Golem triggers a fullscreen blocking `"FATALITY"` overlay ([59_pixelfx_vfx.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/59_pixelfx_vfx.js#L105-L142)) while `DG` stays unpaused and other enemies keep attacking.
- **False point popups:** Multi-HP enemies float `+{ptGain} Poin` on every hit ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L3023)), even though points only award on death.
- **Shifted combat telegraphs:** `drawAttackTether()` and `drawTargetReticle()` ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L282-L306)) add `+16px` X and `+16px/+30px` Y to already centered coordinates, drawing indicators on empty floor tiles.
- **Lost end-of-dungeon notices:** `endDG()` builds message `m` for tier cap, tool unlocks, and wardrobe synergy ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L3302-L3310)), then never inserts `m` into the summary HTML (`:3346`). Clicking `"Aktifkan Pohon!"` (`:3337`) leaves `#pn` stuck over the Pillar Altar.

### 3.2 Broken Boss Rematch Flow & Modifiers
- **Locations:** [64_boss_rematch.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/64_boss_rematch.js#L12-L183), [49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L1122), [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2842-L3343)
- **Evidence:**
  - `inverted_quadrant` has zero gameplay code (free currency).
  - `blind_angle` only masks SVG labels, leaving exact angles printed in question text.
  - Unchecking all modifiers silently forces `speed_run` (`49:1122`).
  - Rematch leaves `EXIT` active (`:2995`), reuses the Golem sprite (`:2897`), skips Boss Fatality VFX (`:3016-3020`), pollutes Tier 4 normal progress (`:3305-3321`), leaves stale `activeRematch` on defeat, and breaks the post-match `"Ulangi"` button (`dm(3)` opens normal Tier 4 instead of Rematch).

### 3.3 Mis-Wired Relics, Skills & Low Enemy Variety
- **Mis-wired items:** `rel_cos_lens` checks `'d3'` instead of `'3d'` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L3099)); `rel_pyth_bow` checks `'ratio'` only (`:3023`); `rel_angle_charm` wastes its block on floor spikes (`:2979,2994`); `sin_3` never hits 1-HP enemies (`:3023`); `tan_3` skips Guardian Rematch bosses (`:3020`); `respecSkills()` charges 15 M-Coin even with 0 skills invested ([63_economy_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/63_economy_progression.js#L424-L446)).
- **Low combat variety:** All five continents reuse the same 4 enemies and `40x30` generator ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2839-L2980)). Enemy `C` (`Penyihir Kosinus`) only spawns after 150 seconds, so short runs rarely see it.
- **Unbalanced scholars:** Scholar puzzles allow zero-penalty brute-forcing ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L3516)), and Expedition Records show `0/3` scholars for Continents 4–5 where 0 scholars spawn ([main_menu.js](file:///c:/.Skripsi/game/Auto_improve/main_menu.js#L458)).

### 3.4 Control & Input Bugs
- **Fake `1–4` target switching:** Controls and combat UI advertise `1–4` to switch targets ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1144), `:3196`), but `1–6` only answers questions or types digits (`:2250-2253`). Only undocumented `Q`/`E` cycle targets (`:2243-2244`).
- **Movement kills & stuck keys:** Any mouse click fires `onPointerEnd()` ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L102-L107)) and zeroes keyboard movement `K.l/r/u/d`. Alt-tabbing (`window.blur` at [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2441)) leaves keys stuck.
- **Dungeon input gaps:** `Space` does not dash in dungeons (`:2242`); physical keyboards cannot type `pi` or `sqrt` (`:2253`); `SETTINGS.handMode` does nothing ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L7)); and touch D-pad shows two adjacent buttons both labeled **`E`** ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L519)).

---

## 4. UI/UX, Navigation, Visual & Language Weaknesses

### 4.1 Fractured Navigation & Three Settings Menus
- **Six overlapping hubs:** Title Compass, Pause Compass, Field Book `[B]`, World Map `[M]` (plus duplicate full-screen `mapUI()`), Theta Dock, and Jalur Progresi split features arbitrarily and teleport players between dark navy and beige parchment surfaces.
- **Three Settings UIs:** Title uses a 4-click deep tree ([main_menu.js](file:///c:/.Skripsi/game/Auto_improve/main_menu.js#L220-L425)), Pause uses a 2-click flat tree (`:345-362`), and `openSettings()` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1042-L1258)) keeps a third tabbed modal with an un-gated wardrobe backdoor (`:1199-1232`).
- **Misleading dungeon pause:** Pressing `P` or `Esc` in dungeon opens a box with only `"Lanjut"` (`:3060`)—no volume, settings, controls, or quit.

### 4.2 Visual Theme Clash, Glyph Corruption & Contrast Defects
- **Four incompatible styles:** Sci-fi radar navy Compass (`CONSTELLATION BEARING ONLINE`), medieval pixel wood-and-parchment HUD, forest-green Pillar Altar, and neon violet/cyan VHS-font Cutscenes clash across screens. Three different icon styles (shaded cartoon, 16x16 pixel, 24x24 thin vector) mix inside [mathgic_ui_icons.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_ui_icons.js).
- **Broken pixel font glyphs (confirmed live):** `Pixel Arial 11` restricts `unicode-range: U+0020-007E` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L358-L359)). Non-ASCII separators `·` and `…` corrupt into **`Û`** (`Konsumsi Û T1`, `jalan Û E: interaksi`) and **`÷`** (`urcaci Si÷`).
- **Contrast failures:** `#map-ov-tree` ([overlay.js](file:///c:/.Skripsi/game/Auto_improve/overlay.js#L696-L702)) and `#mt` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2435)) put yellow/pale mint text directly onto light cream `.pb` paper.
- **Layout clipping (confirmed live):** Title `01 START GAME` submenu overlaps `KEMBALI KE KOMPAS [ESC]` onto `N 00°00'00`; Shop tab `Tas & Perlengkapan` clips left; Dungeon `Keluar` and mobile `Ancaman Normal` clip right; mobile overworld wastes >55% of screen height on black letterbox bars; Wardrobe shows a large empty void; and `overflow: hidden` clips panels when users raise font size.

### 4.3 Pervasive English/Indonesian Mixing & Terminology Drift
- **Mixed languages:** Title Compass is English-first (`Start Game`, `Settings`, `Credit`, `Awaiting command`, `Esc to close` on a non-closable title screen) with Indonesian sub-descriptions ([main_menu.js](file:///c:/.Skripsi/game/Auto_improve/main_menu.js#L203-L279,L2698-L2707)). Pause Compass mixes `"Bearing 072°"` and `"SFX: On"` with `"Nyala/Mati"`. Gameplay mixes `"Mulai Quest"`, `"Clear"`, `"run gagal"`, `"EXIT"`, and English tool names (`Resonator`, `Phase Gear`, `Fusion Core`).
- **Naming drift:** Same concepts use 3–4 labels (`Buku` / `Buku Ekspedisi` / `Buku & Tas` / `Jurnal`; `Revisi` / `Buku Kesalahan` / `Review Kesalahan`; `Serpihan` / `Kristal` / `Shard`; `/dtk` vs `/s` on the same altar screen). Continents have **three different sets of names** across [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1477), [mathgic_map_tilemap.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_map_tilemap.js#L564-L570), and [cutsceenes.js](file:///c:/.Skripsi/game/Auto_improve/cutsceenes.js#L1434).

### 4.4 CSS, DOM & Offline Font Fragility
- **External CDN dependency:** [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L355) loads `Cinzel` from Google Fonts CDN, risking offline breaks during classroom/defense demos.
- **Duplicate `#goal` ID & CSS wars:** Both `#hud` (`:518`) and `#dh` (`:3255`) use `id="goal"`. Two `<style>` blocks plus 173 `!important` rules fight across files. `ui_layout_config.js` registers 6 dead elements with zero matching DOM nodes and mutates CSS defaults at boot.

---

## 5. Cutscenes, Audio, Visuals, Performance & Packaging

### 5.1 Cutscene Pacing Lock, Performance Spike & Tone Break
- **3.5–4.5 minute locked intro:** [cutsceenes.js](file:///c:/.Skripsi/game/Auto_improve/cutsceenes.js#L705-L786) blocks advancing passive shots for **136 seconds** total (`minDur`/`camDur` locks), forcing readers to wait behind `"ADEGAN BERLANGSUNG XX%"` across 8 acts / 16 shots.
- **Act VII lag spike:** `isoMesh` (`:571-593`) runs **12,482 canvas draw calls per frame** (`79x79` quads).
- **Ending flaws:** Act IX title `'DUNIA MATHGIC PULIH SEPENUHNYA'` at `66px` overflows the 1280px canvas (`:292,1697`), and subtitle `'OR IS IT...???'` (`:1698`) undercuts the Indonesian finale with an English meme.
- **Visual bugs:** Act II crystal shrinks 40% when shattering (`orbR: 278` vs `ORB.R: 168`, `:195,1236`), hero sprite ignores player gender/wardrobe (`:447-518`), and Act I/VI interaction hitboxes drift during camera pans.

### 5.2 Audio Bugs & Missing Gameplay Feedback
- **Broken sound cues:** `playWaterDrop()` and `playWind()` ([61_audio_synth.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/61_audio_synth.js#L344-L345)) both play `playUiClick()`. Taking damage, opening chests, answering scholars, finding artifacts, and finishing dungeons play **zero SFX**, while enemy kills stack up to 4 dissonant sounds at once.
- **BGM & persistence bugs:** `BGM_TRACKS.map` (`nihilore_lore.mp3`) never plays because `setScr('map')` immediately overwrites it with `'overworld'` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L3650)). `parseFloat("0") || 0.8` (`:562`) resets 0% SFX volume back to 80% on reload. `Sfx` and `MathgicAudio` store separate `localStorage` prefs and create 3 independent `AudioContext`s.

### 5.3 Rendering Performance & Weak Biome Identity
- **Overworld frame bottleneck:** `pilarD` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2267-L2270)) draws `Yggdrasil.draw()` every frame without caching—creating **~4,000 linear gradients and 1,000 arcs per frame** at full vitality ([mathgic_yggdrasyl_sprite.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_yggdrasyl_sprite.js#L843-L973)), twice per frame when walking behind the tree.
- **Tick/loop churn:** `tick()` runs 10 times/sec even on Title/Pause and refreshes badges/dock **20 times/sec** ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1876-L1877)). `drawD()` redraws all 1,200 minimap tiles every frame (`:3294`).
- **Uniform worlds & static enemies:** All 5 overworld islands reuse the same rectangular island, sand beach, wildflowers, and oak trees—even on Glacial Tundra ([mathgic_map_tilemap.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_map_tilemap.js#L200-L562)). Continents 4–5 draw 3 glowing empty scholar workshops. Enemies have no walk cycle, facing flip, hit flash, or enrage visuals ([mathgic_character_sprite.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_character_sprite.js#L928-L960)).

### 5.4 Asset & Packaging Bloat
- **No release package:** Only [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) exists; no `index.html` 
- **Dead weight:** [hairline.js](file:///c:/.Skripsi/game/Auto_improve/hairline.js) (214 KB) is 100% unused at runtime. `Fonts/` holds **620.6 KB (64%)** of unreferenced fonts. [pixelfx_cutscene.js](file:///c:/.Skripsi/game/Auto_improve/pixelfx_cutscene.js#L978-L981) synchronously bakes 24 unused 3D hero frames and 18 unused `waveCrash` frames on startup. `audio/` weighs **39.83 MB** (320 kbps MP3s with cover art).

---

## 6. Prioritized Roadmap to "Final Game" Readiness

### P0 — Must Fix Before Thesis Presentation (Blockers)
1. release build / `index.html`.
2. **Fix all softlocks & save bugs:** Fix `#pn` vs `#pause-overlay` z-index in `togHint()`, clear `DG.pause` on `Esc` in Shrine/Chest, pass `immediate = true` to `cl()` in `dgQx()`/`jumpToKodeksTopic()`, fix Title `Select Save File` to use `importSave()` with a `file://`-safe fallback, and add confirmation + full state reset to `New Game`.
3. **Eliminate placebo/broken promises:** Either cut or wire Hero Archetypes, Pillar Affinity passive bonus, `inverted_quadrant`, and the 7 unobtainable achievements. Fix `rel_cos_lens`, `rel_pyth_bow`, `respecSkills()`, and Boss Rematch EXIT/retry/state cleanup.
4. **Fix guidance & combat exploits:** Align Theta Steps 3/5/7 with `getActiveMission()` and Tier 3 tool unlocks; fix Day 1 dual-spotlight chain; cap `"Langkah (+3s)"` and `Ramuan Waktu`; generate a fresh problem variant on wrong-answer retry; fix double `onCorrectKill()` and stop Golem Fatality from blocking live combat.
5. **Fix visible UI breaks:** Export `MathgicIcons.ico` (or replace calls with `MathgicIcons.get`), replace `.wm text` `paint-order: stroke` with clean pill backdrops, fix `showMapTree(i)` to set `S.cur = i`, fix duplicate `#goal` ID, fix `Pixel Arial 11` non-ASCII separators (`·`/`…`), and fix mobile HUD/combat clipping and duplicate `E` touch button.

### P1 — High-Impact Pruning & Polish (Makes It Feel Like a Final Game)
1. **Prune directionless bloat:** Remove dead code (`hairline.js`, `JournalHub` dead HTML, `openSettings('wardrobe')`, 1-tap rematch, explorer branches, unused `Fonts/`), remove/reframe fake offline Social & Ghost Leaderboard, merge the two 7-day daily bars (fixing UTC+7 streak math), and unify into one Settings menu + two clean surfaces (World HUD + Pause/Book).
2. **Unify language & visual identity:** Localize Title/Pause Compass and gameplay labels cleanly into consistent Indonesian (one name per concept, one set of continent names), bundle `Cinzel` locally (no Google CDN), and harmonize Compass + HUD visual contrast.
3. **Polish presentation & performance:** Allow clicking through cutscene passive shots without 136s wait locks, fix Act IX title width + `'OR IS IT...???'`, cache `Yggdrasil.draw()` offscreen, fix telegraph reticle offsets, add missing combat/reward SFX, and compress `audio/*.mp3` (~75% smaller).

### P2 — Post-Defense / Stretch Polish
- Differentiate overworld/dungeon biome art (glacier pine/ice vs desert stone) and add enemy facing flips + hit-flash animations.
- Rebalance Yggdrasil idle tools or turn them into meaningful active dungeon perks.
- Add `Q`/`E` (or true `1–4`) target-switch clarity and physical keyboard `pi`/`sqrt` support.

---

## Verification Summary

- **Verified:** Static inspection across all 32 runtime JS modules + [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html), `node test.js` (`PASS 96/96`), and 16 live headless Obscura screenshots at `1280x720` and `390x844` (`0` JS runtime exceptions, `0` HTTP 404s).
- **Not verified:** Real speaker audio playback, real touch-screen ergonomics on physical phones, long multi-day `localStorage` persistence sessions, and browser compatibility outside Obscura (e.g., Safari/Firefox).
