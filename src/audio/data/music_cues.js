// src/audio/data/music_cues.js
// Mathgic Adaptive Multi-Stem Music Cues Manifest (Phase 2 SoundCraft Overhaul)
// Every cue maps directly to an editable SoundCraft session in src/audio/scraft/music/<id>.scraft
// and lossless wrap-tail loop stems in src/audio/music/<id>__<stem>.flac.
(function (root) {
  'use strict';

  function stem(cueId, name, bus, gain, rule) {
    return {
      name: name,
      bus: bus,
      file: 'music/' + cueId + '__' + name,
      gain: gain != null ? gain : 1.0,
      rule: rule || { type: 'always' },
    };
  }

  function makeContinentCue(id, name, bpm, rootNote, mode) {
    return {
      id: id,
      name: name,
      group: 'continent',
      bpm: bpm,
      bars: 4,
      beats: 4,
      key: { root: rootNote, mode: mode },
      scraft: 'scraft/music/' + id + '.scraft',
      stems: [
        stem(id, 'pad', 'pad', 0.9),
        stem(id, 'lead', 'melody', 0.95),
        stem(id, 'bass', 'bass', 0.9),
        stem(id, 'perc', 'drums', 0.85, { type: 'intensityRange', min: 0.55, max: 1.0 }),
      ],
    };
  }

  function makeDungeonCue(id, name, bpm, rootNote) {
    return {
      id: id,
      name: name,
      group: 'dungeon',
      bpm: bpm,
      bars: 4,
      beats: 4,
      key: { root: rootNote, mode: 'aeolian' },
      scraft: 'scraft/music/' + id + '.scraft',
      stems: [
        stem(id, 'drone', 'pad', 0.9, { type: 'always' }),
        stem(id, 'arp', 'melody', 0.9, { type: 'smoothstep', param: 'intensity', e0: 0.1, e1: 0.35 }),
        stem(id, 'pulse', 'drums', 0.9, { type: 'smoothstep', param: 'intensity', e0: 0.35, e1: 0.65 }),
        stem(id, 'tension', 'harmony', 0.85, { type: 'smoothstep', param: 'intensity', e0: 0.6, e1: 0.9 }),
      ],
    };
  }

  function makeBattleCue(id, name, bpm, rootNote) {
    return {
      id: id,
      name: name,
      group: 'battle',
      bpm: bpm,
      bars: 4,
      beats: 4,
      key: { root: rootNote, mode: 'minor' },
      scraft: 'scraft/music/' + id + '.scraft',
      stems: [
        stem(id, 'core_drums', 'drums', 0.95),
        stem(id, 'bass', 'bass', 0.92),
        stem(id, 'stabs', 'harmony', 0.88),
        stem(id, 'colour_grunt', 'colour', 0.9, { type: 'enemyColor', match: 'grunt' }),
        stem(id, 'colour_cepat', 'colour', 0.9, { type: 'enemyColor', match: 'cepat' }),
        stem(id, 'colour_brute', 'colour', 0.95, { type: 'enemyColor', match: 'brute' }),
        stem(id, 'colour_caster', 'colour', 0.9, { type: 'enemyColor', match: 'caster' }),
      ],
    };
  }

  function makeCutsceneCue(id, name, bpm, beats, rootNote, mode) {
    return {
      id: id,
      name: name,
      group: 'cutscene',
      bpm: bpm,
      bars: 4,
      beats: beats,
      key: { root: rootNote, mode: mode },
      scraft: 'scraft/music/' + id + '.scraft',
      stems: [
        stem(id, 'base', 'pad', 0.9, { type: 'always' }),
        stem(id, 'accent', 'melody', 0.92, { type: 'cutsceneAccent' }),
        stem(id, 'climax', 'drums', 0.9, { type: 'cutsceneClimax' }),
      ],
    };
  }

  const cues = {
    // ---- Menu & World Map ----
    menu_aksara: {
      id: 'menu_aksara',
      name: 'Aksara (Menu)',
      group: 'menu',
      bpm: 76,
      bars: 4,
      beats: 4,
      key: { root: 'D', mode: 'dorian' },
      scraft: 'scraft/music/menu_aksara.scraft',
      stems: [
        stem('menu_aksara', 'pad', 'pad', 0.9),
        stem('menu_aksara', 'arp', 'melody', 0.92),
        stem('menu_aksara', 'perc', 'drums', 0.8),
        stem('menu_aksara', 'pillar_p1', 'pillar', 0.85, { type: 'pillar', index: 0 }),
        stem('menu_aksara', 'pillar_p2', 'pillar', 0.85, { type: 'pillar', index: 1 }),
        stem('menu_aksara', 'pillar_p3', 'pillar', 0.85, { type: 'pillar', index: 2 }),
        stem('menu_aksara', 'pillar_p4', 'pillar', 0.85, { type: 'pillar', index: 3 }),
        stem('menu_aksara', 'pillar_p5', 'pillar', 0.85, { type: 'pillar', index: 4 }),
      ],
    },
    peta_benua: {
      id: 'peta_benua',
      name: 'Peta Benua',
      group: 'menu',
      bpm: 84,
      bars: 4,
      beats: 4,
      key: { root: 'D', mode: 'dorian' },
      scraft: 'scraft/music/peta_benua.scraft',
      stems: [
        stem('peta_benua', 'pad', 'pad', 0.88),
        stem('peta_benua', 'harp', 'melody', 0.92),
        stem('peta_benua', 'perc', 'drums', 0.82),
        stem('peta_benua', 'restored', 'harmony', 0.85, { type: 'sectionOrAllPillars', match: 'restored' }),
      ],
    },

    // ---- Hub Yggdrasil (8-Layer Vitality Smoothstep) ----
    hub_yggdrasil: {
      id: 'hub_yggdrasil',
      name: 'Yggdrasil Altar (Vitality)',
      group: 'hub',
      bpm: 60,
      bars: 4,
      beats: 4,
      key: { root: 'D', mode: 'dorian' },
      scraft: 'scraft/music/hub_yggdrasil.scraft',
      stems: [
        stem('hub_yggdrasil', 'drone', 'pad', 0.85, { type: 'always' }),
        stem('hub_yggdrasil', 'dead_pad', 'harmony', 0.88, { type: 'invSmoothstep', param: 'vitality', e0: 0.38, e1: 0.56 }),
        stem('hub_yggdrasil', 'neutral_piano', 'melody', 0.9, { type: 'bell', param: 'vitality', e0: 0.22, e1: 0.48, e2: 0.55, e3: 0.82 }),
        stem('hub_yggdrasil', 'strings', 'harmony', 0.82, { type: 'smoothstep', param: 'vitality', e0: 0.2, e1: 0.45 }),
        stem('hub_yggdrasil', 'alive_pad', 'harmony', 0.88, { type: 'smoothstep', param: 'vitality', e0: 0.48, e1: 0.68 }),
        stem('hub_yggdrasil', 'harp', 'melody', 0.9, { type: 'smoothstep', param: 'vitality', e0: 0.58, e1: 0.78 }),
        stem('hub_yggdrasil', 'perc', 'drums', 0.78, { type: 'smoothstep', param: 'vitality', e0: 0.74, e1: 0.92 }),
        stem('hub_yggdrasil', 'choir', 'pillar', 0.85, { type: 'smoothstep', param: 'vitality', e0: 0.88, e1: 1.0 }),
      ],
    },

    // ---- 5 Continent Overworlds ----
    map_x: makeContinentCue('map_x', 'Lembah Rasio (Kelas X)', 96, 'G', 'mixolydian'),
    map_xi: makeContinentCue('map_xi', 'Ngarai Identitas (Kelas XI)', 104, 'E', 'dorian'),
    map_xii: makeContinentCue('map_xii', 'Gletser Harmonik (Kelas XII)', 112, 'C', 'aeolian'),
    map_campuran: makeContinentCue('map_campuran', 'Labyrinth Sudut (3:4:5)', 108, 'A', 'dorian'),
    map_puncak: makeContinentCue('map_puncak', 'Menara Mistik (Puncak)', 116, 'D', 'aeolian'),

    // ---- 5 Dungeons (Intensity-Driven) ----
    dun_x: makeDungeonCue('dun_x', 'Dungeon X', 88, 'G'),
    dun_xi: makeDungeonCue('dun_xi', 'Dungeon XI', 96, 'E'),
    dun_xii: makeDungeonCue('dun_xii', 'Dungeon XII', 104, 'C'),
    dun_campuran: makeDungeonCue('dun_campuran', 'Dungeon Campuran', 100, 'A'),
    dun_puncak: makeDungeonCue('dun_puncak', 'Dungeon Puncak', 108, 'D'),

    // ---- 5 Battles (4 Enemy Colour Stems) ----
    battle_x: makeBattleCue('battle_x', 'Battle X', 120, 'G'),
    battle_xi: makeBattleCue('battle_xi', 'Battle XI', 130, 'E'),
    battle_xii: makeBattleCue('battle_xii', 'Battle XII', 140, 'C'),
    battle_campuran: makeBattleCue('battle_campuran', 'Battle Campuran', 135, 'A'),
    battle_puncak: makeBattleCue('battle_puncak', 'Battle Puncak', 145, 'D'),

    // ---- Overlays ----
    review_kodeks: {
      id: 'review_kodeks',
      name: 'Kodeks & Revisi',
      group: 'overlay',
      bpm: 68,
      bars: 4,
      beats: 4,
      key: { root: 'F', mode: 'lydian' },
      scraft: 'scraft/music/review_kodeks.scraft',
      stems: [
        stem('review_kodeks', 'pad', 'pad', 0.85),
        stem('review_kodeks', 'piano', 'melody', 0.9),
      ],
    },
    wardrobe_lemari: {
      id: 'wardrobe_lemari',
      name: 'Lemari Arjuna',
      group: 'overlay',
      bpm: 90,
      bars: 4,
      beats: 4,
      key: { root: 'Bb', mode: 'major' },
      scraft: 'scraft/music/wardrobe_lemari.scraft',
      stems: [
        stem('wardrobe_lemari', 'kalimba', 'melody', 0.92),
        stem('wardrobe_lemari', 'bass', 'bass', 0.88),
        stem('wardrobe_lemari', 'perc', 'drums', 0.82),
      ],
    },
    results: {
      id: 'results',
      name: 'Hasil Ekspedisi',
      group: 'overlay',
      bpm: 80,
      bars: 4,
      beats: 4,
      key: { root: 'D', mode: 'major' },
      scraft: 'scraft/music/results.scraft',
      stems: [
        stem('results', 'pad', 'pad', 0.88),
        stem('results', 'piano', 'melody', 0.92),
        stem('results', 'kit', 'drums', 0.82, { type: 'sectionNot', match: 'gentle' }),
      ],
    },

    // ---- 9 Cutscene Acts ----
    cs_act1: makeCutsceneCue('cs_act1', 'Babak I: Asal Mula', 72, 4, 'D', 'dorian'),
    cs_act2: makeCutsceneCue('cs_act2', 'Babak II: Kekacauan', 80, 4, 'D', 'minor'),
    cs_act3: makeCutsceneCue('cs_act3', 'Babak III: Panggilan Takdir', 64, 4, 'C', 'major'),
    cs_act4: makeCutsceneCue('cs_act4', 'Babak IV: Kompas Bintang', 96, 4, 'G', 'mixolydian'),
    cs_act5: makeCutsceneCue('cs_act5', 'Babak V: Lima Monolit (5/4)', 66, 5, 'D', 'minor'),
    cs_act6: makeCutsceneCue('cs_act6', 'Babak VI: Kodeks Purba', 68, 4, 'F', 'lydian'),
    cs_act7: makeCutsceneCue('cs_act7', 'Babak VII: Samudra Isometrik', 140, 4, 'C', 'minor'),
    cs_act8: makeCutsceneCue('cs_act8', 'Babak VIII: Sumpah (61.8 BPM)', 61.8, 4, 'D', 'lydian'),
    cs_act9: makeCutsceneCue('cs_act9', 'Babak IX: Fajar Kelima Pohon', 72, 4, 'D', 'major'),
  };

  root.MATHGIC_MUSIC_CUES = {
    version: '2.0.0',
    cues: cues,
  };
})(typeof window !== 'undefined' ? window : globalThis);
