// updateJS/65_social_guild.js
// Socializer Clan Hall, Ghost Scholars Discussion, and Student Reflection Engine
// Adheres to Global Code Architecture: Centralized CONFIG, Zero Magic Numbers, Dynamic Modularity.

const SocialGuild = (() => {
  const CONFIG = {
    DEFAULT_GUILD_NAME: 'Akademi Para Cendekiawan Mathgic',
    MAX_PLAYER_REFLECTIONS: 20,
    APPRECIATION_SHARD_BONUS: 5,
    GHOST_POSTS: [
      {
        id: 'post_aryabhata',
        author: 'Aryabhata',
        title: 'Maha Guru Sudut',
        avatar: 'triangleRuler',
        date: 'Hari ini',
        content: 'Ingatlah bahwa rasio sinus dan cosinus selalu berada di antara −1 dan +1. Bila hasilmu melebihi itu pada segitiga nyata, periksalah kembali sisi miringmu.',
        likes: 42,
        topic: 'Dasar Trigonometri'
      },
      {
        id: 'post_hypatia',
        author: 'Hypatia',
        title: 'Filsuf Geometri',
        avatar: 'temple',
        date: 'Kemarin',
        content: 'Kuadran II sering mengecoh kita. Di sana, sinus tetap bertanda positif sementara cosinus dan tangen menjadi negatif. Berhati-hatilah dengan tanda!',
        likes: 38,
        topic: 'Kuadran Sudut'
      },
      {
        id: 'post_khwarizmi',
        author: 'Al-Khwarizmi',
        title: 'Master Aljabar',
        avatar: 'scroll',
        date: '2 hari lalu',
        content: 'Ketika menghadapi aturan cosinus a² = b² + c² − 2bc cos A, selalu hitung perkalian 2bc terlebih dahulu sebelum mengurangkannya.',
        likes: 55,
        topic: 'Aturan Cosinus'
      },
      {
        id: 'post_fibonacci',
        author: 'Fibonacci',
        title: 'Penenun Spiral',
        avatar: 'compassRose',
        date: '3 hari lalu',
        content: 'Pola spiral cangkang nautilus mengikuti fungsi tangen dan lingkaran kosmik. Matematika adalah bahasa alam semesta yang teratur.',
        likes: 29,
        topic: 'Spiral Harmoni'
      },
      {
        id: 'post_ada',
        author: 'Ada Lovelace',
        title: 'Penenun Algoritma',
        avatar: 'gear',
        date: '4 hari lalu',
        content: 'Setiap kesalahan hitung adalah data berharga. Tinjau kembali di panel salah, pahami polanya, lalu taklukkan soal serupa berikutnya.',
        likes: 61,
        topic: 'Refleksi Belajar'
      }
    ]
  };

  /**
   * Ensures socializer state exists on the save object S.
   */
  function ensureSocialState() {
    if (typeof S === 'undefined' || !S) return null;
    if (!S.bartle) S.bartle = {};
    if (!S.bartle.reflections) S.bartle.reflections = [];
    if (!S.bartle.likedPosts) S.bartle.likedPosts = {};
    if (!S.bartle.scholarAlias) S.bartle.scholarAlias = 'Arjuna Aksara';
    return S.bartle;
  }

  /**
   * Retrieves all scholar posts including simulated ghost posts and player reflections.
   */
  function getClanFeed() {
    const b = ensureSocialState();
    const playerPosts = (b ? b.reflections : []).map(r => ({
      id: r.id,
      author: b.scholarAlias || 'Arjuna Aksara',
      title: 'Murid Akademi',
      avatar: 'sparkle',
      date: r.dateStr || 'Baru saja',
      content: r.text,
      likes: r.likes || 1,
      isPlayer: true
    }));

    return [...playerPosts, ...CONFIG.GHOST_POSTS];
  }

  /**
   * Appreciates (likes) a post and awards a small Serpihan bonus on first like.
   * @param {string} postId
   */
  function likePost(postId) {
    const b = ensureSocialState();
    if (!b) return { success: false, reason: 'Data save tidak tersedia' };
    if (b.likedPosts[postId]) {
      return { success: false, reason: 'Sudah diapresiasi sebelumnya' };
    }

    b.likedPosts[postId] = true;
    S.mat = (S.mat || 0) + CONFIG.APPRECIATION_SHARD_BONUS;

    const ghost = CONFIG.GHOST_POSTS.find(p => p.id === postId);
    if (ghost) ghost.likes++;

    if (typeof logEvent === 'function') {
      try {
        logEvent('social_post_like', { post_id: postId });
      } catch (e) {}
    }

    if (typeof save === 'function') save();
    return {
      success: true,
      bonus: CONFIG.APPRECIATION_SHARD_BONUS,
      remainingShards: S.mat
    };
  }

  /**
   * Adds a player self-reflection entry to the clan hall.
   * @param {string} reflectionText
   */
  function postReflection(reflectionText) {
    if (!reflectionText || reflectionText.trim().length < 4) {
      return { success: false, reason: 'Catatan refleksi terlalu pendek' };
    }
    const b = ensureSocialState();
    if (!b) return { success: false, reason: 'Data save tidak tersedia' };

    const newEntry = {
      id: `ref_${Date.now()}`,
      text: reflectionText.trim(),
      timestamp: Date.now(),
      dateStr: new Date().toLocaleDateString('id-ID'),
      likes: 1
    };

    b.reflections.unshift(newEntry);
    if (b.reflections.length > CONFIG.MAX_PLAYER_REFLECTIONS) {
      b.reflections.pop();
    }

    if (typeof logEvent === 'function') {
      try {
        logEvent('player_reflection_posted', { length: newEntry.text.length });
      } catch (e) {}
    }

    if (typeof save === 'function') save();
    return { success: true, entry: newEntry };
  }

  /**
   * Generates a high-resolution canvas share card (600x340) with zero research PID exposure.
   * @param {object} playerStats - { alias, title, stars, rank }
   */
  function createEnhancedShareCard(playerStats) {
    if (typeof document === 'undefined') return null;
    const stats = playerStats || {};
    const alias = stats.alias || (typeof S !== 'undefined' && S.bartle && S.bartle.scholarAlias) || 'Arjuna Aksara';
    const title = stats.title || 'Penjelajah Rasio Sudut';
    const stars = stats.stars !== undefined ? stats.stars : 5;
    const rank = stats.rank !== undefined ? stats.rank : 1;

    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 340;
    const ctx = canvas.getContext('2d');

    // Parchment texture
    ctx.fillStyle = '#f8f1e5';
    ctx.fillRect(0, 0, 600, 340);

    // Ornate gold border
    ctx.strokeStyle = '#5a3d28';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 584, 324);

    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, 568, 308);

    // Header banner
    ctx.fillStyle = '#2d1b10';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('∿ PIAGAM PENGHARGAAN MATHGIC ∿', 300, 48);

    ctx.fillStyle = '#7a5a3a';
    ctx.font = 'italic 12px sans-serif';
    ctx.fillText('Atas Dedikasi Pemulihan Harmoni Trigonometri Dunia', 300, 68);

    // Divider line
    ctx.strokeStyle = '#c5a059';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(80, 80);
    ctx.lineTo(520, 80);
    ctx.stroke();

    // Scholar Name & Title
    ctx.fillStyle = '#1a1008';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(alias, 300, 120);

    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`[ ${title} ]`, 300, 146);

    // Metrics Box
    ctx.fillStyle = '#fffbf2';
    ctx.strokeStyle = '#e0cfb8';
    ctx.lineWidth = 1;
    ctx.fillRect(80, 170, 440, 85);
    ctx.strokeRect(80, 170, 440, 85);

    // Metric items
    ctx.fillStyle = '#5c4033';
    ctx.font = '12px sans-serif';
    ctx.fillText('Peringkat Cendekiawan', 160, 198);
    ctx.fillText('Total Bintang Benua', 300, 198);
    ctx.fillText('Status Kehormatan', 440, 198);

    ctx.fillStyle = '#22140c';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`#${rank}`, 160, 232);
    ctx.fillText(`${stars} Bintang`, 300, 232);
    ctx.fillText('TERAKREDITASI', 440, 232);

    // Decorative Seal
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(300, 290, 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('VERIFIKASI', 300, 294);

    return canvas;
  }

  return {
    CONFIG,
    ensureSocialState,
    getClanFeed,
    likePost,
    postReflection,
    createEnhancedShareCard
  };
})();

if (typeof window !== 'undefined') {
  window.SocialGuild = SocialGuild;
}
if (typeof globalThis !== 'undefined') {
  globalThis.SocialGuild = SocialGuild;
}
if (typeof global !== 'undefined') {
  global.SocialGuild = SocialGuild;
}
