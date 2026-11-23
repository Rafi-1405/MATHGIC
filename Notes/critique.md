# Mathgic Comprehensive Game Critique

**Workspace:** `c:/.Skripsi/game/Auto_improve`  
**Active Build:** [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html)  
**Test Baseline:** `node test.js` reports `PASS 85/85` in a mocked `vm` sandbox ([test.js](file:///c:/.Skripsi/game/Auto_improve/test.js)). Live browser integration breaks across multiple critical paths.

Each perspective below ranks issues strictly from **Fatal Flaw** down to **Optional Implementation Suggestion**.

---

## 1. Art

### Fatal Flaws

1. **Four conflicting visual languages break aesthetic unity**
   - [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) sets the base font to blackletter `'Morris Roman'`. Small `9px` to `13px` math text, buttons, and IDs become difficult to read ([audit_snap.png](file:///c:/.Skripsi/game/Auto_improve/audit_snap.png), [audit_quests_snap.png](file:///c:/.Skripsi/game/Auto_improve/audit_quests_snap.png)). Characters such as `H-1` render nearly illegibly.
   - Four incompatible styles appear in one game:
     1. Dark neon-purple pixel HUD (`#hud` in [verify_world_trees.png](file:///c:/.Skripsi/game/Auto_improve/verify_world_trees.png)).
     2. Bright beige parchment modals ([overlay.js](file:///c:/.Skripsi/game/Auto_improve/overlay.js), [audit_shop_snap.png](file:///c:/.Skripsi/game/Auto_improve/audit_shop_snap.png)).
     3. Minimalist glowing vector cutscenes ([cutsceenes.js](file:///c:/.Skripsi/game/Auto_improve/cutsceenes.js)), where `figure()` renders a white cloaked stick silhouette instead of pixel-art `arjuna_m`/`arjuna_f`.
     4. Fractal phi-tree Yggdrasil ([mathgic_yggdrasyl_sprite.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_yggdrasyl_sprite.js)) placed next to flat geometric boxes (`dgBD`) and solid `#4a3a5c` dungeon tiles ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html)).

2. **Cutscene typography overlaps interactive UI and breaks period consistency**
   - In Act IV ([verify_cutscene_act4.png](file:///c:/.Skripsi/game/Auto_improve/verify_cutscene_act4.png)), the golden prompt `"seret untuk memutar jarum ke 090°"` collides directly with the compass `"U"` (`000`) marker. `"PANDUAN KARTOGRAFI"` overlaps the bottom ring (`180`).
   - In Act VI ([verify_cutscene_act6.png](file:///c:/.Skripsi/game/Auto_improve/verify_cutscene_act6.png)), `ARSIP FOSFOR KUNO` shows a retro sci-fi CRT terminal (`"terminal fosfor"`) inside a torchlit stone brick dungeon. This sci-fi terminal clashes with fantasy astrolabes and pixel worlds. The prompt also asks to wipe `"kabut"` across green mosaic squares.

3. **Camera double-subtraction breaks combat VFX placement**
   - [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1814) passes **screen coordinates** (`e.x*TS - d.cam[0]`, `e.y*TS - d.cam[1]`) into `CombatJuice.spawnFloatingText`, `CombatJuice.spawnImpactSparks`, and `PixelVFX.spawnCollectBurst`.
   - [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L2022) then calls `CombatJuice.updateAndDraw(X, 0.016, d.cam||[0,0])`, which subtracts `cam[0]` and `cam[1]` a second time inside [62_combat_juice.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/62_combat_juice.js#L161-L188). Camera scrolling pushes combat sparks and damage popups off-screen.
   - `PixelVFX.spawnCollectBurst` receives screen coordinates while [59_pixelfx_vfx.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/59_pixelfx_vfx.js#L165) draws without unified world-to-screen conversion.

### Major Flaws

4. **World map and dungeons lack biome identity and visual depth**
   - [audit_map_snap.png](file:///c:/.Skripsi/game/Auto_improve/audit_map_snap.png) draws all five continents as rough 18-vertex polygons (`blob()`) over flat scanline water. Dormant Yggdrasil icons render as two plain brown rectangles.
   - Overworld generation (`bld(c)` in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html)) lays a straight horizontal dirt strip (`y===12`), five identical box houses (`dgBD`), flat grey rock rectangles, and uniform checkerboard grass ([verify_world_trees.png](file:///c:/.Skripsi/game/Auto_improve/verify_world_trees.png)).
   - Dungeons (`drawD()` in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html)) reuse identical `#4a3a5c` walls across all five continents. Ice, harmonic crystal, and mystic domains look identical inside combat.

5. **Unused hero wardrobe and static enemy sprites**
   - [mathgic_character_sprite.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_character_sprite.js#L766-L768) supports 5 hats (`HATS`), 5 costumes (`COS`), and gender selection (`SETTINGS.heroGender`). No UI in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) lets players preview or equip hats and costumes.
   - `drawEnemy` ([mathgic_character_sprite.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_character_sprite.js#L802-L834)) animates only vertical bobbing and chest breathing. Enemies have zero walk cycles, directional facing, or attack telegraphs.
   - `PixelVFX.spawnHealAura` ([59_pixelfx_vfx.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/59_pixelfx_vfx.js)) and `CombatJuice.drawRuneCircle` ([62_combat_juice.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/62_combat_juice.js)) are never called during gameplay.

### Moderate Flaws

6. **Mixed OS emojis, SVG assets, and antialiased vectors**
   - Modals in [49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L106-L150) use OS emojis (`⏳`, `❤️`, `✨`, `📅`, `🔥`, `💎`) while [mathgic_ui_icons.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_ui_icons.js) defines custom crisp SVGs. Rendered emojis clash with pixel sprites ([audit_shop_snap.png](file:///c:/.Skripsi/game/Auto_improve/audit_shop_snap.png)).
   - `Sprites.drawQuestArrow` ([mathgic_character_sprite.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_character_sprite.js#L835-L918)) draws a smooth antialiased vector triangle beside 2px chunky pixel sprites ([verify_world_trees.png](file:///c:/.Skripsi/game/Auto_improve/verify_world_trees.png)).

### Optional Implementation Suggestions

7. **Atmospheric ambient details per biome**
   - Add seeded drifting pollen, snow, embers, or arcane motes per continent.
   - Animate dungeon torch glow and shoreline water foam in [mathgic_map_tilemap.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_map_tilemap.js).

---

## 2. Game Mechanic

### Fatal Flaws

1. **Duplicate shop systems sell non-functional items**
   - Two conflicting economy systems exist:
     - `InfiniteProgression.SHOP_ITEMS` ([49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js)) defines 4 items (`relic_potion`, `relic_shield`, `relic_heart`, `relic_cloak`) and stores counts in an object (`S.bartle.inventory[id] = count`).
     - `EconomyProgression.RELIC_CATALOG` ([63_economy_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/63_economy_progression.js)) defines 12 completely different IDs (`rel_time_potion`, `rel_angle_charm`, ...) and expects `S.bartle.inventory` to be an **Array**, plus `S.bartle.equipment` and `S.bartle.skills`.
   - Core gameplay in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) (`upd`, `fin`, `dmg`, `calc`, `endDG`) reads **none** of `S.bartle.inventory`, `S.bartle.equipment`, `S.bartle.skills`, or `S.bartle.archetype`. Players spend shards and receive zero combat or idle effects.

2. **Key progression features are unreachable or broken on launch**
   - **Broken Boss Rematch:** Clicking `"Tantang"` inside `openRematch()` ([49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L580)) calls `BossRematch.startRematch(g.id, ['speed_run'])`, then calls `enter(g.continent)`, which loads the normal overworld. `BossRematch.submitRematchAnswer()` ([64_boss_rematch.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/64_boss_rematch.js)) is never called in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html).
   - **Unspawned Exploration:** `ExplorerEngine` ([56_explorer.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/56_explorer.js)) shrines and riddle chests never spawn inside `genDG`/`newDG`, and never draw in `drawD()`.
   - **Dead Hit-Stop:** [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1814) triggers `CombatJuice.triggerHitStop()`, but `loop()` and `upd()` never check `CombatJuice.isPaused()`. Hit-stop freezes nothing.
   - **Unreachable Menus:** `InfiniteProgression.openSkillTree()`, `openClanHall()`, and `openRematch()` have zero buttons linking to them in `#hud`, `mapUI`, or `Overlay.openMap()`.

3. **Daily Quest instant-claim exploit and research cheat leak**
   - `openDailyQuests` ([49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L119-L121), [audit_quests_snap.png](file:///c:/.Skripsi/game/Auto_improve/audit_quests_snap.png)) places an enabled `"Klaim"` button on every uncompleted quest. Clicking `"Klaim"` runs `completeDailyQuest(q.index)` immediately without verifying problem answers or dungeon clears.
   - `SETTINGS.resourceCheat` (`toggleResourceCheat()`) sits inside the player settings tab ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L833-L834)). Players can enable free resources while [51_event_log.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/51_event_log.js) logs experimental research telemetry.

4. **Script load order breaks QoL hooks and affinity persistence**
   - [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L420-L436) loads `updateJS/31_to_47_qol.js` **before** the main inline `<script>`:
     - `31_to_47_qol.js` ([L153-L193](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L153-L193)) checks `typeof kp`, `typeof kc`, and `typeof dgSel` before they exist (`[L1816-L1837](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1816-L1837)`). `_origKp`, `_origKc`, and `_origDgSel` become `null`, so haptic feedback and auto-scroll focus never wrap combat actions.
     - `DEVELOPING.html` (`L1385`) overwrites `window.onkeydown`, erasing `31_to_47_qol.js`'s `Tab` focus trap.
   - `addAffinityXp` ([49_bartle_infinite_progression.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/49_bartle_infinite_progression.js#L161)) writes numeric keys (`S.bartle.affinity[0] = res.xp`), while `openPillarAffinity()` (`L175`) and `AffinityStars` ([55_affinity.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/55_affinity.js#L31-L52)) read object keys (`S.bartle.affinity['p0']`).

### Major Flaws

5. **World tap/click interaction fails with `NaN` clamping**
   - The canvas `pointerdown` listener ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1826)) computes camera clamp bounds using `EX.w` and `EX.h` (lowercase). `bld(c)` sets uppercase `EX.W` and `EX.H`, producing `NaN` click coordinates on the overworld map.

6. **Silenced audio engine and conflicting sound state**
   - `MathgicAudio.playChord` ([61_audio_synth.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/61_audio_synth.js#L110-L113)) returns immediately with BGM permanently silenced, yet `openSettings` presents BGM controls.
   - `Sfx` inside [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) and `MathgicAudio` store volume in separate `localStorage` keys. `Sfx` also lacks a `'victory'` track called by [cutsceenes.js](file:///c:/.Skripsi/game/Auto_improve/cutsceenes.js).

7. **Shallow idle progression and uniform enemy encounters**
   - `lv()` in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html) automatically upgrades the lowest-level idle tool after clearing any dungeon. Players have zero agency over tower builds or idle economy strategy.
   - Inside dungeons, all four monster types (`G`, `F`, `B`, `C`) follow the same chase-and-card-timer pattern. Enemies lack unique mechanics, boss phases, or trig-themed counterplay.
   - [test.js](file:///c:/.Skripsi/game/Auto_improve/test.js) relies heavily on mocked DOM nodes (`createMockEl`), so `PASS 85/85` misses script-load-order failures and uncalled functions.

### Moderate Flaws

8. **Confusing math input conventions for radians and radicals**
   - Radian tasks ask players for `"koefisien π"` instead of accepting natural `π/2` or symbolic input directly.
   - The on-screen symbol keypad restricts `√ π ° ( )` to specific problem tags (`['rad','eq','sp','ratio','d3']`), leaving related numeric items without clean symbols.

### Optional Implementation Suggestions

9. **Endless harmonic spire & adaptive mastery**
   - Add an unlockable post-Act-V "Menara Harmonik" endless spire seeded by [60_prng.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/60_prng.js).
   - Scale problem difficulty or hint nudges using `S.review` accuracy history.

---

## 3. Story

### Fatal Flaws

1. **Abrupt tone and immersion collapse right after the title and intro**
   - [cutsceenes.js](file:///c:/.Skripsi/game/Auto_improve/cutsceenes.js) opens an atmospheric fantasy mythos: **Arjuna Aksara**, **Kristal Frekuensi**, **Gemuruh Anomali**, and **Roh Yggdrasil**.
   - Gameplay immediately breaks this illusion:
     - The title screen blocks entry with a clinical survey gate: `IDENTITAS PESERTA (WAJIB DIISI SEBELUM MULAI)` ([audit_snap.png](file:///c:/.Skripsi/game/Auto_improve/audit_snap.png)).
     - The world map labels continents after Indonesian high-school grades: **`Benua Kelas X`**, **`Benua Kelas XI`**, **`Benua Kelas XII`**, **`Tantangan I (x3)`**, and **`Tantangan II (x5)`** ([audit_map_snap.png](file:///c:/.Skripsi/game/Auto_improve/audit_map_snap.png)).
     - [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1813) displays generic enemy names (`Grunt`, `Cepat`, `Brute`, `Caster`) instead of the lore names already defined in [mathgic_character_sprite.js](file:///c:/.Skripsi/game/Auto_improve/mathgic_character_sprite.js) (`Kurcaci Siku`, `Siluman Radian`, `Golem Hipotenusa`, `Penyihir Kosinus`).

2. **Zero ending cutscene or narrative payoff after restoring all pillars**
   - After an elaborate 8-act, 16-shot interactive prologue ([cutsceenes.js](file:///c:/.Skripsi/game/Auto_improve/cutsceenes.js)), clearing all five continents triggers **no finale cutscene, epilogue, or Arjuna memory resolution**.
   - Restoring all five pillars only adds one HTML heading (`🌟 Semua Pilar aktif — dunia pulih! 🌟`) on the map screen ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html)) and one sentence per pillar (`ST[c].a`).

### Major Flaws

3. **Cutscene sci-fi anachronism and out-of-universe leaderboard framing**
   - Act VI ([verify_cutscene_act6.png](file:///c:/.Skripsi/game/Auto_improve/verify_cutscene_act6.png)) introduces an unexplained phosphor CRT terminal (`ARSIP FOSFOR KUNO`), then never revisits ancient technology anywhere else in the game.
   - `SocialEngine` ([58_social.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/58_social.js)) and [audit_leaderboard_snap.png](file:///c:/.Skripsi/game/Auto_improve/audit_leaderboard_snap.png) tag historical mathematicians (`Aryabhata`, `Hypatia`, `Al-Khwarizmi`) with raw developer text `Ghost (simulated)`, breaking fantasy immersion.

4. **Static NPCs and unresolved protagonist amnesia**
   - Guardians and scholars deliver one-time static lines (`ST`, `CF`). NPCs never react when Arjuna saves scholars, clears dungeons, or awakens neighboring Yggdrasil trees.
   - The title screen's central hook (`"tanpa ingatan tentang dirimu"`) receives zero follow-up scenes across the five continents.

### Moderate Flaws

5. **Academic slang `"Contekan"` undermines educational framing**
   - Quest text ([54_quests.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/54_quests.js#L42)) and UI copy label the formula codex `"Contekan"` ("cheating"). In-world lore should frame trigonometry formulas as sacred knowledge (*"Bisikan Kodeks"* or *"Naskah Rumus"*), not school cheating.

### Optional Implementation Suggestions

6. **Per-Pillar memory vignettes and historical scholar lore**
   - Add short 1-shot interactive memory vignettes in [cutsceenes.js](file:///c:/.Skripsi/game/Auto_improve/cutsceenes.js) when each Pillar awakens.
   - Turn real mathematicians (`Aryabhata`, `Hypatia`, `Al-Khwarizmi`) into discoverable Codex entries explaining how their discoveries shaped each continent's magic.

---

## 4. Quality Of Life (QoL)

### Fatal Flaws

1. **Fragmented navigation hides features and pulls players out of the world**
   - `#hud` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L408)) only surfaces `Peta (M)`, `Toko`, `Pilar`, `Kodeks (C)`, `Suara`, and `Pengaturan`.
   - Pressing `M` opens the full-screen `mapUI` page instead of the non-destructive [overlay.js](file:///c:/.Skripsi/game/Auto_improve/overlay.js) map overlay (`Overlay.openMap()`).
   - On `mapUI` ([audit_map_snap.png](file:///c:/.Skripsi/game/Auto_improve/audit_map_snap.png)), progression buttons (`Misi Harian`, `Afinitas Pilar`, `Toko Relik`, `Peringkat`, `Profesi`, `Gelar`) sit below the viewport fold requiring scroll. `openSkillTree()`, `openClanHall()`, and `openRematch()` are missing from both `mapUI` and `Overlay.openMap()`.
   - Top-right `MISI AKTIF` (`#goal` in [DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L408), [verify_world_trees.png](file:///c:/.Skripsi/game/Auto_improve/verify_world_trees.png)) hardwires `onclick="talk(0)"` regardless of what quest or continent step is active.

2. **Portrait phone block and UI overlay collisions**
   - [31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L80-L98) injects `#rotate-hint` (`"Putar layar ke landscape"`), blocking screens `<=360px` wide in portrait mode even though portrait phones are a primary play target.
   - Multiple fixed/absolute elements collide on screen:
     - Bottom-right legacy `#devb` gear overlaps `#savemark` (`Tersimpan`) in [verify_world_trees.png](file:///c:/.Skripsi/game/Auto_improve/verify_world_trees.png).
     - `#pn` mobile rules (`max-aspect-ratio: 1/1`) conflict with `.ov-modal-card` (`top: 50%` in [overlay.js](file:///c:/.Skripsi/game/Auto_improve/overlay.js)).
     - `#dg-hint-banner`, `#tst`, `#dg-mm-box`, and `#cx` cluster around `top: 10px` to `58px`.

3. **Broken QoL 38/39/42/47 safety/assistance tools and instant-wipe hazard**
   - `retryProblem()` ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L214)) reads `d.lastWrong`, which `fin()` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1815)) never populates.
   - `checkRoomDiscovery(d)` ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L378)) checks `d.Rs`, which `newDG` discards.
   - `wipe()` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1241)) places a `"Langsung Hapus"` button next to `"Hapus Permanen"`. One misclick deletes all saves and research logs without typing `"HAPUS"`.

### Major Flaws

4. **Built combat learning helpers are never rendered**
   - `highlightCurrentFormula()` ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js#L231)) and `stepHint()` ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js)) exist to show the active formula card and step-by-step guidance during combat. Neither `ansR()` nor `cdxD()` calls them.

5. **Opaque persistence failures and exposed dev clutter**
   - `save()` runs every 5 seconds with synchronous cloning and silently ignores `localStorage` quota errors, risking silent progress loss on full storage.
   - Floating `#devb` ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L411)) and settings `Cheat Resource` clutter normal player flows, while active research telemetry mode (`?preset=core|full` in [50_flags.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/50_flags.js)) lacks a clean status badge.

### Moderate Flaws

6. **Overworld interaction prompts and cutscene navigation**
   - World entities show a directional quest triangle ([verify_world_trees.png](file:///c:/.Skripsi/game/Auto_improve/verify_world_trees.png)), but nearby NPCs/dungeons do not display an `[E] Interaksi` floating label when inside trigger range.
   - Cutscene key handling ([DEVELOPING.html](file:///c:/.Skripsi/game/Auto_improve/DEVELOPING.html#L1396-L1400)) supports `ArrowRight`/`ArrowLeft`, while `cutsceenes.js` shows only `LEWATI` in the top-right corner without subtle advance/back cues.

### Optional Implementation Suggestions

7. **Toggleable Unit-Circle Combat Scratchpad & Custom Keybinds**
   - Surface `renderUnitCircleWidget()` ([31_to_47_qol.js](file:///c:/.Skripsi/game/Auto_improve/updateJS/31_to_47_qol.js)) as a collapsible helper during `trigo`/`rad` combat questions.
   - Add a keybind preset selector (WASD / Arrow + custom submit/hint shortcuts) inside `Settings`.
