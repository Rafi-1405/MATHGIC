# Mathgic UI Element Audit (`UI_ELEMENT_AUDIT.md`)

Complete element-by-element inventory of every visible UI element across all modules, scenes, HUDs, modals, and `ASSETS_DEBUG` debuggers. Each entry maps 1:1 to `CONFIG.ELEMENTS[moduleKey][elementId]` and DOM/SVG `data-ui-el="<moduleKey>.<elementId>"`.

> **Note on `test.js` & `DEVELOPING.html`**: `test.js` is the automated headless Node unit test runner (`PASS 94/94`) with mock DOM stubs and renders no visual UI. All in-game HUDs (`#hud`, `#dh`) and core modals (`openSettings`, `openAchievements`, `cdx`, `reviewBook`, `pilUI`) live in `DEVELOPING.html`, and their `CONFIG.ELEMENTS` live in `ui_layout_config.js` (`overworldHud`, `dungeonHud`, `coreModals`).

---

## 1. `mainMenu` — `main_menu.js` (Compass Main & Pause Menus)

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `menuHeader` | all `pause_*`, `title_*` | box | Top bar container inside compass shell | Full-width top header with hairline underline |
| `brandMark` | all `pause_*`, `title_*` | badge | Diamond/square monogram logo badge | Rotated diamond frame with bold letter `M` |
| `brandText` | all `pause_*`, `title_*` | text | Logo title and subtitle block | Stacked `EXPEDITION` / `NAVIGASI EKSPEDISI` + `MATHGIC` |
| `quickSfx` | `pause_*` | button | Quick audio SFX toggle chip | Outlined pill button `SFX: ON/OFF` |
| `quickBgm` | `pause_*` | button | Quick music BGM toggle chip | Outlined pill button `BGM: ON/OFF` |
| `quickKeys` | `pause_*` | button | Quick keyboard control shortcut button | Outlined pill button `KONTROL` |
| `pauseCurrency` | `pause_*` | text | Active continent and resource readout | Inline monospace readout `LEMBAH RASIO · 85 M-COIN · 50 SERPIHAN` |
| `pauseClose` | `pause_*` | button | Resume game / close pause overlay button | Gold/slate rectangular button `KEMBALI [ESC]` |
| `signalDot` | `title_*` | icon | Animated teal telemetry pulse indicator | Glowing circular cyan dot beside status text |
| `signalStatus` | `title_*` | text | Bearing status label (+ optional PID button) | Monospace status `CONSTELLATION BEARING ONLINE` |
| `camera` | all `pause_*`, `title_*` | box | Square centered compass zoom container | Square stage wrapper holding dial, stars, needle, nodes |
| `radarSweep` | all `pause_*`, `title_*` | ring | Conical rotating scanner glow overlay | Soft faint cyan/gold rotating conic gradient sweep |
| `constellationOrbit` | all `pause_*`, `title_*` | ring | Outer dashed circle and tilted orbital ellipses | Subtle slate/gold elliptical celestial orbit strokes |
| `constellationStars` | all `pause_*`, `title_*` | canvas | 36 seeded background starfield points | Dim small cyan and warm cream star dots |
| `constellationWeb` | all `pause_*`, `title_*` | ring | 5-vertex pentagram lines and star vertices | Dashed cyan star chords linking 5 gold sector nodes |
| `dialOuterCircle` | all `pause_*`, `title_*` | ring | Outer calibrated compass stroke circle | Thin warm gold SVG ring at `r=144` |
| `dialInnerCircle` | all `pause_*`, `title_*` | ring | Inner cyan calibration ring | Fine translucent cyan SVG circle at `r=128` |
| `dialTicks` | all `pause_*`, `title_*` | ring | 72 radial degree ticks (every 5°) | Alternating short/medium/major gold radial tick marks |
| `dialDegreeLabels` | all `pause_*`, `title_*` | text | 8 cardinal/ordinal bearing numbers (`000`..`315`) | Tiny monospace degree numerals along inner perimeter |
| `outerRing` | all `pause_*`, `title_*` | ring | CSS outer compass border & glow | Crisp hairline outer bezel framing the compass |
| `innerRing` | all `pause_*`, `title_*` | ring | Dashed middle CSS structural ring | Inset dashed slate-gold ring inside bezel |
| `coordTop` | all `pause_*`, `title_*` | text | North bearing coordinate readout | Monospace text `N 00°00'00` above hub |
| `coordBottom` | all `pause_*`, `title_*` | text | South bearing coordinate readout | Monospace text `S 42°19'08` below hub |
| `needle` | all `pause_*`, `title_*` | needle | Rotating magnetic pointer container | Elongated diamond spire rotating toward selected bearing |
| `needleNorth` | all `pause_*`, `title_*` | needle | Bright tapered gold half of compass needle | Glowing warm brass upper needle blade |
| `needleSouth` | all `pause_*`, `title_*` | needle | Darker cyan counterweight half of needle | Translucent steel-cyan lower needle blade |
| `pivotHub` | all `pause_*`, `title_*` | icon | Central circular brass/navy needle axle | Dark circular disc with gold ring and bright pin |
| `centerReadout` | all `pause_*`, `title_*` | box | Central hub text stack container | Centered dark radial scrim holding index/title/subtitle |
| `readoutIndex` | all `pause_*`, `title_*` | text | Current two-digit sector index | Small cyan tabular digits (`00`..`05`) |
| `readoutTitle` | all `pause_*`, `title_*` | text | Active hub headline | Gold uppercase title (`KOMPAS EKSPEDISI` / `MAIN MENU`) |
| `readoutSub` | all `pause_*`, `title_*` | text | Hub instruction subtitle | Monospace muted prompt (`PILIH SEKTOR NAVIGASI`) |
| `sector_map` | `pause_*` | button | Compass node `01 Navigasi` | Top (0°) bearing button + gold diamond marker |
| `sector_journal` | `pause_*` | button | Compass node `02 Misi & Prestasi` | Upper-right (72°) bearing button + marker |
| `sectorBadge_journal` | `pause_*` | badge | Unclaimed rewards red counter pill on `02` | Circular red pill with gold border and number |
| `sector_codex` | `pause_*` | button | Compass node `03 Cendekiawan` (`pillar_hub`, `social_hub`) | Lower-right (144°) bearing button + marker |
| `sector_relic` | `pause_*` | button | Compass node `04 Tantangan` (`boss_rematch`, `expedition_records`) | Lower-left (216°) bearing button + marker |
| `sector_system` | `pause_*` | button | Compass node `05 Pengaturan` | Upper-left (288°) bearing button + marker |
| `title_start` | `title_*` | button | Title node `01 Start Game` | Top (0°) radial sector button |
| `title_settings` | `title_*` | button | Title node `02 Settings` | Upper-right (72°) radial sector button |
| `title_credit` | `title_*` | button | Title node `03 Credit` | Lower-right (144°) radial sector button |
| `title_import` | `title_*` | button | Title node `04 Import Save` | Lower-left (216°) radial sector button |
| `title_load` | `title_*` | button | Title node `05 Load Save` | Upper-left (288°) radial sector button |
| `subPanel` | `*_depth2`, `pause_nav_*`, `pause_journal_*`, `pause_relic_*`, `pause_sys_*` | box | Active sub-menu panel overlay card | Translucent dark navy bordered card holding submenu content |
| `subBreadcrumb` | depth >= 1 scenes | text | Hierarchical breadcrumb path line | Small cyan uppercase path `05 · BEARING 288° · PENGATURAN` |
| `subRoomTitle` | depth >= 1 scenes | text | Sub-panel section headline | Gold title above menu buttons or inline view |
| `subBtnList` | depth 1 menu | box | Vertical button list of sector options | Full-width bordered sub-menu rows with lock pills/chevrons |
| `subLeafBox` | `pause_sys_audio`, `title_depth2` | box | Leaf setting controls stack | Compact key/value toggles, range sliders, and steppers |
| `mmInlineHost` | `pause_nav_route`, `pause_journal_social`, `pause_relic_shop` | box | Inline embedded feature container | Full-height frame hosting embedded Shop/Social/Route UI |
| `subPrevBtn` | depth >= 1 scenes | button | Compact left-arrow step back button | Square chevron button `[<]` beside back text button |
| `subBackBtn` | depth >= 1 scenes | button | Step back one menu level button | Footed `KEMBALI SATU TINGKAT [ESC]` button |
| `subRootBtn` | depth >= 1 scenes | button | Return to top compass wheel button | Text button `KOMPAS UTAMA` beside back button |
| `subGhost` | depth >= 2 scenes | box | Previous-depth faded column preview | Narrow bordered preview column beside wide panel |
| `subGhostEyebrow` | depth >= 2 scenes | text | Parent level title above ghost options | Tiny cyan eyebrow header (`PENGATURAN` / `PERLENGKAPAN`) |
| `subGhostItems` | depth >= 2 scenes | box | Clickable sibling entries from prior depth | Stacked muted list items highlighting the active branch |
| `menuFooter` | all `pause_*`, `title_*` | box | Bottom bar container inside compass shell | Full-width bottom strip separated by hairline divider |
| `footerLeft` | all `pause_*`, `title_*` | text | Left compass calibration instruction | Muted monospace hint text |
| `footerCenter` | all `pause_*`, `title_*` | text | Center click/shortcut prompt | Pale gold centered hint text |
| `footerVersion` | all `pause_*`, `title_*` | text | Build version readout | Muted right-aligned `V 2.5.00` |

---

## 2. `overworldHud` — `ui_layout_config.js` & `DEVELOPING.html`

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `energyPanel` | `overworld`, `hud_theta` | box | Top-left Yggdrasil Tree Energy panel | Parchment wood-framed horizontal plaque |
| `energyIcon` | `overworld`, `hud_theta` | icon | Golden lightning emblem container | Square brass-bordered box with lightning polygon |
| `energyLabel` | `overworld`, `hud_theta` | text | `POHON`, `+rate/dtk`, and energy fraction | Crisp dark-ink row above the fill bar |
| `energyBar` | `overworld`, `hud_theta` | bar | Segmented horizontal energy fill bar | Dark brown track with green-to-gold gradient fill + stripes |
| `questPanel` | `overworld`, `hud_theta` | box | Top-center Active Mission clickable plaque | Wood-framed parchment card showing current goal |
| `questIcon` | `overworld`, `hud_theta` | icon | Concentric bullseye mission emblem | Square forest-tinted box with target icon |
| `questText` | `overworld`, `hud_theta` | text | `MISI AKTIF` eyebrow + mission title | Truncated Cinzel headline describing next objective |
| `questBadge` | `overworld`, `hud_theta` | badge | Forest-green CTA action pill on quest card | Dark green bordered pill (`Mulai Quest` / `Lanjut`) |
| `menuPanel` | `overworld`, `hud_theta` | box | Top-right currency & Kompas action cluster | Wood-framed parchment bar holding M-Coin, Shards, Kompas |
| `mcoinBox` | `overworld`, `hud_theta` | badge | Golden clickable M-Coin counter pill | Warm gold box with coin emblem + tabular count |
| `shardBox` | `overworld`, `hud_theta` | badge | Green Serpihan Kristal counter pill | Wood-tinted box with crystal icon + tabular count |
| `fieldBookBtn` | `overworld`, `hud_theta` | button | `Buku [B]` launcher for Outside-Compass Field Window | Walnut pixel button opening Kodeks / Revisi / Lemari / Relik / Theta |
| `compassBtn` | `overworld`, `hud_theta` | button | `Kompas [Esc]` menu launcher button | Dark walnut button with compass rose icon + `Esc` keycap |
| `collapseBtn` | `overworld`, `hud_theta` | button | Collapse / expand HUD toggle button | Square chevron button toggling compact `#hud.hud-collapsed` mode |
| `compassNotifBadge` | `overworld`, `hud_theta` | badge | Red unclaimed rewards badge on Kompas | Square crimson notification badge with gold border |
| `worldCtrlHint` | `overworld`, `hud_theta` | box | Bottom control hint bar (`#world-ctrl-hint`) | Compact brown-paper pixel strip showing movement & B / C / Esc keys |
| `overworldToast` | `overworld` | box | Top-center transient status message (`#tst`) | Dark bordered notification pill with gold border (`#tst`) |

---

## 3. `dungeonHud` — `ui_layout_config.js` & `DEVELOPING.html`

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `topBar` | `dungeon_explore`, `dungeon_combat` | box | Top flex bar hosting vitals, scroll, buttons | Full-width top overlay strip at `top:6px` |
| `vitalsPanel` | `dungeon_explore`, `dungeon_combat` | box | Left HP & Dash wooden plaque (`#vitals`) | Dark wood 3-column grid plaque with HP & Dash meters |
| `hpBar` | `dungeon_explore`, `dungeon_combat` | bar | Player HP fill bar (`#hpb` + `#hpTxt`) | Dark recess track with emerald green bar & `85/100` |
| `dashBar` | `dungeon_explore`, `dungeon_combat` | bar | Dash stamina cooldown bar (`#dsb`) | Dark recess track with cyan bar & Shift icon |
| `statusBanner` | `dungeon_explore`, `dungeon_combat` | box | Center horizontal parchment scroll | Rolled parchment scroll with wooden endcaps |
| `targetStat` | `dungeon_explore`, `dungeon_combat` | text | Points vs dungeon target (`#cpt / #goal`) | Bold monospace score above `Target` caption |
| `timerStat` | `dungeon_explore`, `dungeon_combat` | text | Dungeon timer readout (`#tmv`) | Tabular `0:42` stopwatch display above `Waktu` caption |
| `threatMeter` | `dungeon_explore`, `dungeon_combat` | bar | Tempo difficulty & threat fill (`#tempo`, `#thb`) | Orange progress bar under `Ancaman Normal` label |
| `actionMenu` | `dungeon_explore`, `dungeon_combat` | box | Top-right `Kodeks (H)`, `Jeda (P)`, `Keluar` buttons | Row of 3 dark wooden utility buttons |
| `minimapBox` | `dungeon_explore`, `dungeon_combat` | box | Wooden frame wrapping `#mm` minimap (`#dg-mm-box`) | Dark wood bezel anchored at `(8px, 58px)` by default |
| `minimapCanvas` | `dungeon_explore`, `dungeon_combat` | canvas | Live dungeon radar `<canvas id="mm">` | Dark slate/teal `120x90` procedural minimap canvas |
| `codexDrawer` | `dungeon_explore` | box | Slide-out `Bisikan Kodeks` scroll (`#cx`) | Vertical scrolled parchment sheet on top-right edge |
| `combatPanel` | `dungeon_combat` | box | Centered combat question + enemy card deck (`#dg-combat`) | Brass-bordered parchment battle console at bottom center |
| `enemyCardsHeader` | `dungeon_combat` | text | `Musuh Menyerang` bar + hotkey hint | Header line above engaged enemy cards |
| `enemyCardsRow` | `dungeon_combat` | box | Engaged monster selector cards (`#cards`) | Horizontal cards showing HP dots, countdown, M-Coin drop, `Kabur` |
| `answerPrompt` | `dungeon_combat` | box | Question title, angle, prompt text, answer input | Left half of `#ans` with parchment input field |
| `answerKeypad` | `dungeon_combat` | box | 3x3 numeric pad + fraction keys + `KIRIM JAWABAN` | Right half of `#ans` with wooden calculator keys + brass CTA |
| `hintBanner` | `dungeon_explore` | box | Bottom exploration control reminder (`#dg-hint-banner`) | Dark pill with gold text `[E] Kuil/Peti · [F] Kabur` |

---

## 4. `shop` — `updateJS/49_bartle_infinite_progression.js`

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `panel` | `shop`, `bag`, `skills`, `pause_relic_shop` | box | Shop `.ui-fixed-panel` wrapper | Fixed-height dark navy & gold bordered panel |
| `title` | `shop`, `bag`, `skills`, `pause_relic_shop` | text | `Toko Relik & Bakat` heading | Gold heading with relic emblem |
| `mcoinBadge` | `shop`, `bag`, `skills`, `pause_relic_shop` | badge | Player M-Coin balance chip | Dark gold-bordered currency pill (`85M`) |
| `shardBadge` | `shop`, `bag`, `skills`, `pause_relic_shop` | badge | Player Serpihan balance chip | Dark cyan-bordered crystal counter pill (`50`) |
| `tabBar` | `shop`, `bag`, `skills`, `pause_relic_shop` | box | `Toko Relik` / `Tas & Perlengkapan` / `Pohon Keahlian` tabs | Horizontal tab strip highlighting active view |
| `catalogGrid` | `shop`, `pause_relic_shop` | box | 2-column purchasable relic catalog grid | Cards with slot tag, quantity badge, description, `Beli` button |
| `slotGrid` | `bag` | box | 3 equipped relic slots (`Kepala/Tubuh/Aksesori`) | Top row of gold-framed equipment slot cards |
| `bagGrid` | `bag` | box | Owned inventory items grid with `Pakai`/`Jual` | 2-column grid of owned items with sell M-Coin values |
| `skillGrid` | `skills` | box | 3 passive skill trees (`Sinus/Cosinus/Tangen`) | 3 vertical cards listing tiers 1-3 and `Naik` buttons |
| `pager` | `shop`, `bag`, `pause_relic_shop` | box | Page stepper `< 1/3 >` inside footer | Compact prev/page/next cluster |
| `resetSkillBtn` | `skills` | button | `Reset Keahlian` respec button | Wooden footer action button |
| `backBtn` | `shop`, `bag`, `skills`, `pause_relic_shop` | button | Back button when entered from Route | Conditional left-arrow navigation button |
| `closeBtn` | `shop`, `bag`, `skills`, `pause_relic_shop` | button | Footer `Tutup` button | Standard modal close button |

---

## 5. `socialHub` — `updateJS/49_bartle_infinite_progression.js`

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `panel` | `titles`, `leaderboard`, `hall`, `standalone_board`, `social`, `pause_journal_social` | box | Social Hub `.ui-fixed-panel` wrapper | Fixed-height bordered scholar panel |
| `title` | all social scenes | text | Modal headline (`Gelar & Peringkat Cendekiawan`) | Gold Cinzel/serif heading with trophy/medal icon |
| `tabBar` | `titles`, `leaderboard`, `hall`, `social`, `pause_journal_social` | box | `Gelar` / `Peringkat` / `Aula Cendekiawan` tabs | Centered switcher buttons |
| `titlesGrid` | `titles`, `pause_journal_social` | box | 2-column title selection cards | Cards displaying unlock requirement and `Pakai`/`DIPAKAI` state |
| `leaderboardGrid` | `leaderboard`, `standalone_board`, `social` | box | 2-column scholar ranking list (top 8) | Dense rank `#1..#8` rows highlighting player row in cyan |
| `hallComposer` | `hall` | box | Reflection note `<input>` + `Kirim` button | Horizontal input bar with submit button above feed |
| `hallFeed` | `hall` | box | Paged clan hall reflection posts | Cards showing author, date, message, topic, and `Apresiasi` like button |
| `pager` | `hall` | box | Hall feed `< page/total >` stepper | Footer pagination control |
| `shareCardBtn` | `leaderboard`, `standalone_board`, `social` | button | `Unduh Kartu Prestasi` PNG generator button | Footer button beside Close |
| `backBtn` | all social scenes | button | Route back button when nested | Conditional `Kembali` button |
| `closeBtn` | all social scenes | button | Footer `Tutup` button | Standard panel close button |

---

## 6. `dailyQuests`, `pillarHub`, `rematch` — `updateJS/49_bartle_infinite_progression.js`

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `dailyQuests.panel` | `daily_quests` | box | Daily Quests `.ui-fixed-panel` | Outer panel containing login strip, streak, quests |
| `dailyQuests.title` | `daily_quests` | text | `Misi & Hadiah Harian` header | Gold title with scroll emblem |
| `dailyQuests.streakBox` | `daily_quests` | box | Daily play streak + grace multiplier plaque | Ruin card listing Streak Day and `Pengali Energi` |
| `dailyQuests.streakDays` | `daily_quests` | box | `H-1` through `H-7` streak indicator chips | 7 equal pill blocks lit up through current day |
| `dailyQuests.questsGrid` | `daily_quests` | box | 3-column daily quest cards grid | Cards with mission text, progress bar, M-Coin + Energy reward, `Klaim` |
| `dailyQuests.backBtn` | `daily_quests` | button | Conditional Route back button | Footer back button |
| `dailyQuests.closeBtn` | `daily_quests` | button | Footer `Tutup` button | Panel close button |
| `pillarHub.panel` | `pillar_affinity`, `pillar_archetypes` | box | Pillar & Archetypes `.ui-fixed-panel` | Outer dark-teal panel |
| `pillarHub.title` | `pillar_affinity`, `pillar_archetypes` | text | `Pilar & Profesi Arjuna` title | Gold header with pillar emblem |
| `pillarHub.tabBar` | `pillar_affinity`, `pillar_archetypes` | box | `Afinitas Pilar` / `Profesi & Arketipe` tabs | Dual tab switcher row |
| `pillarHub.affinityGrid` | `pillar_affinity` | box | 5 pillar affinity XP cards + passive bonus card | 3-column grid showing Lv, XP bar, passive bonus legend |
| `pillarHub.archetypesGrid` | `pillar_archetypes` | box | 3 Bartle-math archetypes cards | 3 tall cards with icon emblem, passive perk, `AKTIF`/`Pilih` |
| `pillarHub.backBtn` | `pillar_affinity`, `pillar_archetypes` | button | Conditional back button | Footer back button |
| `pillarHub.closeBtn` | `pillar_affinity`, `pillar_archetypes` | button | Footer `Tutup` button | Footer close button |
| `rematch.panel` | `rematch` | box | Arena Rematch `.ui-fixed-panel` | Outer panel for Guardian boss rematches |
| `rematch.title` | `rematch` | text | `Arena Rematch Guardian` title | Gold header with crossed swords icon |
| `rematch.subtitle` | `rematch` | text | M-Coin bonus rule explanation | Teal caption `+5 M-Coin (+2 per pengubah aktif)` |
| `rematch.modifiersRow` | `rematch` | box | Challenge modifier checkbox pills row | Gold-bordered checkable chips (`speed_run`, etc.) |
| `rematch.guardiansGrid` | `rematch` | box | 2-column guardian cards list | Cards displaying guardian title, HP, win count, and `Tantang` button |
| `rematch.backBtn` | `rematch` | button | Conditional back button | Footer back button |
| `rematch.closeBtn` | `rematch` | button | Footer `Tutup` button | Footer close button |

---

## 7. `wardrobe` — `updateJS/66_mcoin_wardrobe.js`

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `panel` | `hat`, `cos`, `gender_f`, `wardrobe` | box | Wardrobe `.ui-fixed-panel` wrapper | Fixed-height wardrobe panel |
| `title` | `hat`, `cos`, `gender_f`, `wardrobe` | text | `Lemari Arjuna` header | Gold title with wardrobe emblem |
| `tabHats` | `hat`, `cos`, `gender_f`, `wardrobe` | button | `Topi (X/5)` category tab | Tabular-width button switching to hats |
| `tabCostumes` | `hat`, `cos`, `gender_f`, `wardrobe` | button | `Busana (Y/5)` category tab | Tabular-width button switching to costumes |
| `mcoinBadge` | `hat`, `cos`, `gender_f`, `wardrobe` | badge | Player M-Coin balance badge | Dark gold pill showing current M-Coin balance |
| `heroCard` | `hat`, `cos`, `gender_f`, `wardrobe` | box | Active Arjuna outfit summary banner | Full-width card above item grid showing avatar + stats |
| `heroPreview` | `hat`, `cos`, `gender_f`, `wardrobe` | box | Pixel-art Arjuna SVG preview frame | Radial-teal framed portrait box |
| `genderBtn` | `hat`, `cos`, `gender_f`, `wardrobe` | button | Inline `Putra/Putri` gender toggle (`#wardrobe-gender-btn`) | Compact 20x20 corner icon button on hero preview |
| `equipSummary` | `hat`, `cos`, `gender_f`, `wardrobe` | text | Currently equipped Hat & Costume perk lines | Two concise lines showing name + bonus |
| `synergyBadge` | `hat`, `cos`, `gender_f`, `wardrobe` (when matched) | badge | Set synergy reward banner | Gold pill displayed only when matched theme equipped |
| `itemsGrid` | `hat`, `cos`, `gender_f`, `wardrobe` | box | 3-column hat or costume catalog cards | Cards with mini SVG portrait, rarity, M-Coin price, `Pakai`/`Beli` |
| `backBtn` | `hat`, `cos`, `gender_f`, `wardrobe` | button | Conditional back button | Footer back button |
| `closeBtn` | `hat`, `cos`, `gender_f`, `wardrobe` | button | Footer `Tutup` button | Footer close button |
| `dailyStripBox` | `daily`, `daily_quests` | box | 7-day login reward strip card | Full-width bordered card above streak/quests |
| `dailyStripHeader` | `daily`, `daily_quests` | text | `Login Harian` reward title | Gold headline with gift icon |
| `dailyStripClaimBtn` | `daily`, `daily_quests` | button | `Klaim H-X` button or `Diklaim Hari Ini` pill | Highlighted gold CTA button / teal status text |
| `dailyStripCells` | `daily`, `daily_quests` | box | 7-day `H-1..H-7` reward cells grid | Row of 7 bordered day boxes showing M-Coin & Crystal rewards |

---

## 8. `progression` — `updateJS/67_progression_unlocks.js`

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `routePanel` | `route`, `pause_nav_route` | box | Jalur Progresi `.ui-fixed-panel` | Outer milestone panel |
| `routeTitle` | `route`, `pause_nav_route` | text | `Jalur Progresi` header | Gold title with route emblem |
| `routeCounter` | `route`, `pause_nav_route` | text | `X/8 Terbuka` progress counter | Cyan monospace counter top-right |
| `routeProgressBar` | `route`, `pause_nav_route` | bar | Horizontal unlock progress bar | Thin cyan-to-gold fill bar beneath title |
| `routeGrid` | `route`, `pause_nav_route` | box | 2-column list of all 8 milestones | Unlocked/Target/Locked milestone cards with `Buka`/`Syarat` buttons |
| `routeBackBtn` | `route`, `pause_nav_route` | button | Conditional back button | Footer back button |
| `routeCloseBtn` | `route`, `pause_nav_route` | button | Footer `Tutup` button | Footer close button |
| `spotlightCard` | `spotlight` | box | Centered Forced Feature Spotlight card | Gold-framed dark modal forcing feature inspection |
| `spotlightKicker` | `spotlight` | text | `PROGRESI BARU TERCAPAI · TAHAP X/8` | Uppercase cyan kicker label |
| `spotlightBadgeIcon` | `spotlight` | icon | Feature badge frame (`.spotlight-badge-icon`) | 48x48 gold-bordered square icon box |
| `spotlightTitle` | `spotlight` | text | Feature title & unlock condition text | Large Cinzel gold headline + requirement subtitle |
| `spotlightThetaRow` | `spotlight` | box | Theta portrait + explanation bubble container | Teal-bordered row combining portrait and speech text |
| `spotlightPortrait` | `spotlight` | icon | Theta 68px portrait box | Framed pixel SVG companion portrait |
| `spotlightSpeech` | `spotlight` | text | `Theta (θ)` speaker header & pitch paragraph | Descriptive explanation paragraph |
| `spotlightHow` | `spotlight` | box | `Cara Kerja Fitur Ini` left-accent strip | Highlighted gold-border instruction banner |
| `spotlightOpenBtn` | `spotlight` | button | `#spotlight-open-btn` gold primary CTA | Full gold gradient button `Buka & Lihat ... Sekarang` |
| `unlockToastStack` | `toast` | box | Bottom-right toast stack container (`#unlock-toast-stack`) | Fixed bottom-right stack holding unlock cards |
| `unlockToastCard` | `toast` | box | `.unlock-ach-toast` achievement card | Gold-rimmed dark toast with icon and 3 text lines |

---

## 9. `theta` — `updateJS/68_theta_companion.js`

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `dockContainer` | `dock_expanded`, `dock_minimized`, `hud_theta` | box | `#theta-dock` bottom-left companion anchor | Container anchored at bottom-left overworld corner |
| `dockCard` | `dock_expanded`, `hud_theta` | box | `.theta-dock-card` clickable guidance card | Parchment wood-framed horizontal strip with green left trim |
| `dockAvatar` | `dock_expanded`, `hud_theta` | icon | `.theta-dock-avatar` pixel Theta portrait box | Dark square teal/brown framed SVG portrait |
| `dockCopy` | `dock_expanded`, `hud_theta` | text | `THETA · X/12`, step title, and short tip | 3-line guidance readout on parchment card |
| `dockMinBtn` | `dock_expanded`, `hud_theta` | button | `.theta-dock-min` `-` collapse toggle button | Compact dark wooden square button top-right of card |
| `dockMiniPill` | `dock_minimized` | button | `.theta-dock-pill` minimized pill badge | Compact pill showing mini Theta SVG + `Theta (X/12)` |
| `guidePanel` | `guide_mcoin`, `guide_relics`, `guide_step_only`, `theta_guide` | box | Panduan Theta `.ui-fixed-panel` / compact panel | Framed guide container |
| `guideTitle` | all `guide_*`, `theta_guide` | text | `Theta (θ) · Pemandu Mathgic` heading | Teal heading with Theta glyph |
| `stepCard` | all `guide_*`, `theta_guide` | box | Active mission recommendation banner | Teal-bordered dark card showing current quest advice |
| `stepPortrait` | all `guide_*`, `theta_guide` | icon | 52x52 Theta portrait inside step card | Framed SVG portrait reflecting current mood |
| `stepDialogue` | all `guide_*`, `theta_guide` | text | Step badge, mission headline, dialogue text | 3-tier mission instruction block |
| `stepActionBtn` | all `guide_*`, `theta_guide` | button | Primary gold CTA button (`Arahkan` / `Buka`) | Solid gold gradient CTA button |
| `stepRouteBtn` | all `guide_*`, `theta_guide` | button | `Jalur Progresi (8)` shortcut button | Dark wooden button beside CTA |
| `topicsBox` | `guide_mcoin`, `guide_relics`, `theta_guide` | box | `Tanya Theta Tentang Sistem Permainan` card | Flex card containing 5 topic buttons + explanation box |
| `topicsTabs` | `guide_mcoin`, `guide_relics`, `theta_guide` | box | 5 topic selector buttons (`M-Coin`, `Aliran Getah`, `Kostum`, `Prestasi`, `Relik`) | Uniform 5-column button grid |
| `topicsContent` | `guide_mcoin`, `guide_relics`, `theta_guide` | box | Selected system rule explanation block | Left teal-bordered explanation box |
| `backBtn` | all `guide_*`, `theta_guide` | button | Conditional back button | Footer back button |
| `closeBtn` | all `guide_*`, `theta_guide` | button | Footer `Tutup` button | Footer close button |

---

## 10. `overlay` — `overlay.js`

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `modalCard` | `overlay_card` | box | Overlay modal container (`.ov-modal-card`) | Centered dark obsidian modal dialog card |
| `tutorialRing` | `tutorial` | box | Spotlight target glow outline (`#tut-spotlight-ring`) | Glowing pulsing yellow ring framing highlighted target |
| `tutorialCard` | `tutorial` | box | Guided tutorial popup (`#tut-card`) | Navy/gold card positioned cleanly beside spotlighted element |
| `tutorialBadge` | `tutorial` | badge | `PANDUAN PENTING` badge strip (`#tut-badge`) | Gold uppercase pill tag with target icon |
| `tutorialTitle` | `tutorial` | text | Tutorial step headline (`#tut-title`) | Gold title with icon |
| `tutorialDesc` | `tutorial` | text | Tutorial instruction paragraph (`#tut-desc`) | Body explanation text |
| `tutorialActionBox` | `tutorial` | box | Teal callout instruction strip (`#tut-action-box`) | Translucent cyan box describing action |
| `tutorialNextBtn` | `tutorial` | button | `Lanjut ->` progression CTA (`#tut-next-btn`) | Brass/gold gradient continuation button |
| `mapTopbar` | map overlay | box | `.ov-map-topbar` world map header bar | Top bar holding title, Serpihan count, and Return button |
| `worldMapStage` | map overlay | box | `#map-ov-svg-wrap .wm-stage` continent map | Full world map SVG stage + animated tree canvases |
| `journalHeader` | journal overlay | box | Journal Hub header row | Title + Close `[Esc]` button |
| `journalGrid` | journal overlay | box | 6-card quick feature launcher grid | 2/3-column grid launching Shop, Rematch, Hall, Ranks, Titles, Archetypes |
| `journalFooter` | journal overlay | box | World Map / Mistakes / Achievements row | Centered row of secondary utility buttons |

---

## 11. `coreModals` — `ui_layout_config.js` & `DEVELOPING.html`

| Element ID | Scenes | Kind | Description | What It Looks Like |
|---|---|---|---|---|
| `modalPanel` | `settings`, `achievements`, `codex`, `review` | box | `#pn .ui-fixed-panel` outer fixed container | Centered parchment/navy modal window |
| `modalTitle` | `settings`, `achievements`, `codex`, `review` | text | `.ui-panel-title` modal heading | Centered gold title at top of modal |
| `modalBody` | `settings`, `achievements`, `codex`, `review` | box | `.ui-fixed-body` main content container | Non-scrolling flex area between title and footer |
| `modalFooter` | `settings`, `achievements`, `codex`, `review` | box | `.ui-fixed-footer` button & pager row | Centered action/close bar at bottom of modal |
| `settingsAudioCard` | `settings` | box | Audio & Sound settings block | Left/top settings group card |
| `settingsDisplayCard` | `settings` | box | Font, CRT & A11y display settings card | Right/middle settings group card |
| `settingsKeysCard` | `settings` | box | Control shortcuts summary strip | Bottom settings banner listing keybinds |
| `achievementsGrid` | `achievements` | box | Multi-column achievement cards grid | Grid of completed/claimable/locked achievement badges |
| `codexFormulaList` | `codex` | box | Formula cards container in Kodeks | Paged list of unlocked trigonometry rules |
| `reviewCardsList` | `review` | box | Mistake explanation cards stack | Cards showing player answer, key answer, concept hint |
| `pillarAltarCard` | `pillar` | box | Outer Pillar Altar container | Forest-green/gold bordered card inside `#ov` / `#pn` |
| `pillarAltarHeader` | `pillar` | box | Sap ring SVG, vitality %, continent title, back btn | Flex header bar separated by Sage divider |
| `pillarAltarWave` | `pillar` | box | Animated sap wave canvas, rate, Serpihan, Activate btn | Centered dark green wave box with CTA button |
| `pillarAltarTools` | `pillar` | box | 5-tool upgrade grid (`Resonator..Prism Lens`) | Responsive grid of upgradeable tool cards |
| `pillarAltarNote` | `pillar` | text | Economy vs M-Coin distinction note | Gold left-bordered callout at bottom of Altar |
