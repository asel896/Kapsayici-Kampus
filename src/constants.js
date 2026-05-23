/* =========================================================================
   1. CONSTANTS & SYSTEM CONFIG (constants.js)
   ========================================================================= */

export const DEFAULT_DURATIONS = { pomodoro: 25, short: 5, long: 15 };

export const SCENES = [
  { 
    name: "Orman", 
    gradient: "radial-gradient(ellipse at 20% 20%, #064e3b 0%, #022c22 40%, #061f17 75%, #020604 100%)", 
    accent: "#4ade80", // Canlı Orman Yeşili
    sym: "🌿" // Havada uçuşan yapraklar
  },
  { 
    name: "Okyanus", 
    gradient: "radial-gradient(ellipse at 80% 15%, #1e3a8a 0%, #172554 35%, #0c1a30 70%, #030712 100%)", 
    accent: "#38bdf8", // Su Mavisi
    sym: "🫧" // Dipten yukarı çıkan su baloncukları
  },
  { 
    name: "Gece", 
    gradient: "radial-gradient(ellipse at 50% 10%, #311042 0%, #1e1b4b 45%, #0f112a 80%, #020208 100%)",  
    accent: "#fef08a", // Gece parlayan yumuşak yıldız sarısı
    sym: "★" // Klasik gece yıldızları
  },
  { 
    name: "Şafak", 
    gradient: "radial-gradient(ellipse at 15% 85%, #7c2d12 0%, #451a03 35%, #291003 70%, #0c0400 100%)", 
    accent: "#fdba74", // Güneşin ilk ışıkları, turuncu parıltı
    sym: "✨" // Işıltılar
  },
  { 
    name: "Dağ", 
    gradient: "radial-gradient(ellipse at 50% 25%, #334155 0%, #1e293b 45%, #0f172a 75%, #030712 100%)", 
    accent: "#e2e8f0", // Kar ve sis beyazı
    sym: "❄️" // Hafif kar taneleri
  },
  { 
    name: "Çöl", 
    gradient: "radial-gradient(ellipse at 85% 85%, #78350f 0%, #451a03 40%, #240c02 75%, #070200 100%)", 
    accent: "#fde047", // Altın rengi çöl kumu parıltısı
    sym: "☀️" // Sıcak çöl esintisi parıltıları
  },
  { 
    name: "Lavanta Evi",
    gradient: "radial-gradient(ellipse at 25% 20%, #4c1d95 0%, #2e1065 40%, #170933 75%, #05020c 100%)", 
    accent: "#e9d5ff", // Yumuşak lavanta pembesi
    sym: "✿" // Lavanta çiçekleri
  },
  { 
    name: "Siber Punk", 
    gradient: "radial-gradient(ellipse at 50% 15%, #4c0519 0%, #270026 40%, #12001a 75%, #030008 100%)", 
    accent: "#f43f5e", // Neon Pembe/Kırmızı
    sym: "⚡" // Neon elektrik akımları
  },
  { 
    name: "Kuzey Işıkları", 
    gradient: "radial-gradient(ellipse at 35% 15%, #115e59 0%, #064e3b 35%, #042f2e 70%, #010a0a 100%)", 
    accent: "#2dd4bf", // Turkuaz aurora ışığı
    sym: "✧" // Mistik parıltılar
  },
  { 
    name: "Altın Vaha", 
    gradient: "radial-gradient(ellipse at 50% 35%, #78350f 0%, #2d1a04 45%, #1c0f01 75%, #050300 100%)", 
    accent: "#fbbf24", // Saf altın ışıltısı
    sym: "✦" // Keskin parıltılar
  },
  { 
    name: "Galaksi", 
    gradient: "radial-gradient(ellipse at 75% 25%, #2e1065 0%, #1e1b4b 40%, #0f172a 75%, #020617 100%)", 
    accent: "#a5b4fc", // Kozmik mavi/mor ışık taneleri
    sym: "🛸" // Ufak uzay detayları (veya istersen "☄️" kuyruklu yıldız yapabilirsin)
  },
  { 
    name: "Sakura", 
    gradient: "radial-gradient(ellipse at 20% 25%, #500732 0%, #310019 40%, #1c000e 75%, #050002 100%)", 
    accent: "#fbcfe8", // Toz pembe sakura yaprakları
    sym: "🌸" // Sakura çiçekleri
  },
  { 
    name: "Bambu", 
    gradient: "radial-gradient(ellipse at 50% 50%, #064e3b 0%, #022c22 45%, #021e14 80%, #000503 100%)", 
    accent: "#86efac", // Taze bambu yeşili
    sym: "🎋" // Bambu filizleri
  }
];

export const BADGE_DEFS = [
  { id: "first",  icon: "🌱", name: "İlk Adım",        desc: "İlk seans tamamlandı",        task: "1 seans tamamla",             req: (s) => s >= 1,   anim: "step.json" },
  { id: "s3",     icon: "🔥", name: "Kıvılcım",        desc: "3 seans tamamlandı",          task: "Toplam 3 seans tamamla",      req: (s) => s >= 3,   anim: "fire.json" },
  { id: "s5",     icon: "🌤",  name: "Güneşli",         desc: "5 seans tamamlandı",          task: "Toplam 5 seans tamamla",      req: (s) => s >= 5,   anim: "sun.json" },
  { id: "m50",    icon: "🎯", name: "Keskin",          desc: "50 dakika odaklanıldı",       task: "50 dakika odaklanma yap",     req: (s, m) => m >= 50, anim: "target.json" },
  { id: "s10",    icon: "⚡", name: "Güç",             desc: "10 seans tamamlandı",         task: "Toplam 10 seans tamamla",     req: (s) => s >= 10,  anim: "bolt.json" },
  { id: "m150",   icon: "🏃", name: "Tempo",           desc: "150 dakika odaklanıldı",      task: "Toplam 150 dakika odaklan",   req: (s, m) => m >= 150, anim: "run.json" },
  { id: "s25",    icon: "🌟", name: "Yükselen",        desc: "25 seans tamamlandı",         task: "Toplam 25 seans tamamla",     req: (s) => s >= 25,  anim: "star.json" },
  { id: "m300",   icon: "🚀", name: "Yörünge",         desc: "300 dakika odaklanıldı",      task: "Toplam 300 dakika odaklan",   req: (s, m) => m >= 300, anim: "rocket.json" },
  { id: "s50",    icon: "🏆", name: "Efsane",          desc: "50 seans tamamlandı",         task: "Toplam 50 seans tamamla",     req: (s) => s >= 50,  anim: "trophy.json" },
  { id: "m500",   icon: "🌌", name: "Uzaylı",          desc: "500 dakika odaklanıldı",      task: "Toplam 500 dakika odaklan",   req: (s, m) => m >= 500, anim: "galaxy.json" },
  { id: "s100",   icon: "👑", name: "Pomodoro Kralı",  desc: "100 seans tamamlandı",        task: "Toplam 100 seans tamamla",    req: (s) => s >= 100, anim: "crown.json" },
  { id: "s250",   icon: "💎", name: "Zirve",           desc: "250 seans tamamlandı",        task: "Toplam 250 seans tamamla",    req: (s) => s >= 250, anim: "diamond.json" },
];

export const FRIENDS_DATA = [
  { name: "Ahmet K.",  avatar: "AK", status: "online",  sessions: 12, streak: 4  },
  { name: "Zeynep M.", avatar: "ZM", status: "focus",   sessions: 28, streak: 9  },
  { name: "Can D.",    avatar: "CD", status: "offline", sessions: 7,  streak: 1  },
  { name: "Selin A.",  avatar: "SA", status: "focus",   sessions: 41, streak: 15 },
];

export const NAV_ITEMS = [
  { id: "pomodoro", label: "Pomodoro",    icon: "⏱" },
  { id: "tasks",    label: "Görevler",    icon: "✓"  },
  { id: "stats",    label: "İstatistik",  icon: "◈"  },
  { id: "ai",       label: "AI Koç",      icon: "✧"  },
  { id: "friends",  label: "Arkadaşlar",  icon: "◎"  },
  { id: "settings", label: "Ayarlar",     icon: "⚙"  },
  { id: "badges",   label: "Rozetler",    icon: "✦"  },
];