// updateJS/58_social.js
// P5.1, P5.2, P5.3: 8 Labeled Ghost Rivals, 10 Earnable Titles, and Share Card Canvas PNG

(function () {
  const GHOST_RIVALS = [
    { name: 'Aryabhata', baseScore: 60000, weeklyGrowth: 8000, title: 'Maha Guru Sudut' },
    { name: 'Hypatia', baseScore: 54000, weeklyGrowth: 7500, title: 'Filsuf Geometri' },
    { name: 'Al-Khwarizmi', baseScore: 48000, weeklyGrowth: 7000, title: 'Master Aljabar' },
    { name: 'Brahmagupta', baseScore: 42000, weeklyGrowth: 6500, title: 'Penjaga Angka Nol' },
    { name: 'Fibonacci', baseScore: 36000, weeklyGrowth: 6000, title: 'Penenun Spiral' },
    { name: 'Pythagoras', baseScore: 30000, weeklyGrowth: 5500, title: 'Penemu Siku-Siku' },
    { name: 'Euclid', baseScore: 24000, weeklyGrowth: 5000, title: 'Bapak Aksioma' },
    { name: 'Ada Lovelace', baseScore: 18000, weeklyGrowth: 4500, title: 'Penenun Algoritma' }
  ];

  const TITLES_CATALOG = [
    { id: 't0', name: 'Pelajar Rasio Sudut', req: 'Gelar Awal' },
    { id: 't1', name: 'Penembak Sinus', req: '25 Jawaban Sinus Benar' },
    { id: 't2', name: 'Penjelajah Cosinus', req: '25 Jawaban Cosinus Benar' },
    { id: 't3', name: 'Penguasa Tangen', req: '25 Jawaban Tangen Benar' },
    { id: 't4', name: 'Penakluk Gema', req: 'Selesaikan Ngarai Identitas' },
    { id: 't5', name: 'Kartografer Bintang', req: 'Selesaikan Gletser Harmonik' },
    { id: 't6', name: 'Penenun Gelombang', req: 'Afinitas Pilar Lv 5' },
    { id: 't7', name: 'Sang Legenda', req: 'Raih 10 Bintang' },
    { id: 't8', name: 'Dewa Trigonometri', req: 'Selesaikan Seluruh Benua' },
    { id: 't9', name: 'Master Tanpa Cacat', req: 'Run Sempurna Akurasi 100%' }
  ];

  function getGhostLeaderboard(weekNumber) {
    if (typeof getFlag === 'function' && !getFlag('ghostBoard')) return [];
    const w = Math.max(1, Math.min(4, weekNumber || 1));

    return GHOST_RIVALS.map((g, idx) => ({
      rank: idx + 1,
      name: g.name,
      badge: 'Gema Para Cendekiawan',
      isGhost: true,
      score: g.baseScore + (g.weeklyGrowth * (w - 1)),
      title: g.title
    }));
  }

  function getEarnedTitles(stats) {
    if (typeof getFlag === 'function' && !getFlag('titles')) return [];
    // Returns list of unlocked title objects
    return TITLES_CATALOG.slice(0, 4); // Starter pack unlocked
  }

  function renderShareCardCanvas(data) {
    if (typeof getFlag === 'function' && !getFlag('shareCard')) return null;
    const { alias, title, stars, rank } = data;

    // Safety: Ensure no PID or personal research codes are on card
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 340;
    const ctx = canvas.getContext('2d');

    // Parchment background
    ctx.fillStyle = '#f5ead6';
    ctx.fillRect(0, 0, 600, 340);

    // Frame
    ctx.strokeStyle = '#633a18';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 580, 320);

    // Inner border
    ctx.strokeStyle = '#d49819';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 564, 304);

    // Header
    ctx.fillStyle = '#2b1a0d';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('∿ AKADEMI TRIGONOMETRI MATHGIC ∿', 300, 55);

    // Alias & Title
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#5a2c0c';
    ctx.fillText(alias || 'Cendekiawan', 300, 110);

    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillStyle = '#d49819';
    ctx.fillText(`~ ${title || 'Pelajar Rasio Sudut'} ~`, 300, 140);

    // Stats Grid
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#1e6b2c';
    ctx.fillText(`Total Bintang: ${stars || 0}`, 300, 200);

    ctx.fillStyle = '#1a3a68';
    ctx.fillText(`Peringkat: #${rank || '-'}`, 300, 235);

    // Footer
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#7a5423';
    ctx.fillText('Kartu Prestasi Belajar Mandiri · Bebas Data Pribadi', 300, 290);

    return canvas;
  }

  const SocialEngine = {
    GHOST_RIVALS,
    TITLES_CATALOG,
    getGhostLeaderboard,
    getEarnedTitles,
    renderShareCardCanvas
  };

  if (typeof window !== 'undefined') {
    window.SocialEngine = SocialEngine;
  }
  if (typeof globalThis !== 'undefined') {
    globalThis.SocialEngine = SocialEngine;
  }
})();
