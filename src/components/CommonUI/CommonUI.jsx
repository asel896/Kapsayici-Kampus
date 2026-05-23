import React, { useMemo } from 'react';

export const fmt = s => {
  const safeS = Math.max(0, s);
  return `${String(Math.floor(safeS / 60)).padStart(2, "0")}:${String(safeS % 60).padStart(2, "0")}`;
};

// ARKA PLAN PARÇACIK BİLEŞENİ 
export function Particle({ accent, sym, i }) {
  const backupEmojis = ["✦", "✨", "🌸", "★", "⚡", "🫧", "🌿", "🌌", "☀️"];
  const safeSym = sym || backupEmojis[i % backupEmojis.length];
  const safeAccent = accent || "#ffffff";


  const randomLeft = useMemo(() => 5 + ((i * 23) % 90), [i]);
  const randomDelay = useMemo(() => -((i * 2.5) % 25), [i]); 
  const randomDuration = useMemo(() => 15 + (i % 4) * 5, [i]); 
  const randomSize = useMemo(() => 1 + (i % 3) * 0.5, [i]); 

  return (
    <span style={{
      position: "absolute", 
      left: `${randomLeft}%`,
      fontSize: `${randomSize}rem`, 
      color: safeAccent,
      textShadow: `0 0 12px ${safeAccent}, 0 0 4px rgba(255,255,255,0.4)`, 
      zIndex: 1, 
      pointerEvents: "none", 
      userSelect: "none",
      animation: `floatUpwardsCSS ${randomDuration}s linear infinite`,
      animationDelay: `${randomDelay}s`,
      willChange: "transform, opacity"
    }}>{safeSym}</span>
  );
}

// Pomodoro dairesel ilerleme çubuğu
export function Ring({ progress, color, size = 272, children }) {
  const r = (size - 16) / 2;
  const c = 2 * Math.PI * r;
  const currentProgress = typeof progress === 'number' ? progress : 0;

  return (
    <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto" }}>
      <svg width={size} height={size} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="2.5" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="2.5"
          strokeDasharray={c} strokeDashoffset={c * (1 - currentProgress)} strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.4s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.8s ease" }} />
      </svg>
      <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>{children}</div>
    </div>
  );
}

// Sayfa başlık bileşeni
export function PageTitle({ children, sub }) {
  return (
    <div style={{ marginBottom: 24, textAlign: "center" }}>
      <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 28, color: "white", fontStyle: "italic" }}>{children}</div>
      {sub && <div style={{ fontSize: 13, color: "rgba(255,255,255,0.35)", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

// Kart (Cam efekti taşıyıcı) bileşeni
export function Card({ children, style = {} }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.04)",
      border: "1px solid rgba(255,255,255,0.06)",
      borderRadius: 20, 
      padding: "24px",
      marginBottom: 16, 
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      width: "100%",
      boxSizing: "border-box",
      transition: "all 0.5s cubic-bezier(0.4, 0, 0.2, 1)",
      ...style,
    }}>{children}</div>
  );
}

// Bölüm Etiketi
export function SectionLabel({ children }) {
  return <div style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(255,255,255,0.3)", marginBottom: 14 }}>{children}</div>;
}


if (typeof document !== "undefined") {
  const styleId = "global-particle-animation";
  if (!document.getElementById(styleId)) {
    const styleEl = document.createElement("style");
    styleEl.id = styleId;
    styleEl.innerHTML = `
      @keyframes floatUpwardsCSS {
        0% {
          /* 🛑 SİHİRLİ DOKUNUŞ: Başlangıcı %0 anında direkt ekranın altına kilitliyoruz */
          transform: translateY(105vh) rotate(0deg);
          opacity: 0;
        }
        5% {
          opacity: 0.65;
        }
        95% {
          opacity: 0.55;
        }
        100% {
          /* Ekranın en tepesinden çıkıp gidene kadar yükseltiyoruz (-15vh) */
          transform: translateY(-15vh) rotate(360deg);
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(styleEl);
  }
}

// SAYFALARIN YUMUŞAKÇA AÇILMASINI SAĞLAYAN GLOBAL SARMALAYICI
export function PageWrapper({ children, pageKey }) {
  return (
    <div
      key={pageKey}
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        animation: "smoothPageIn 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards",
        willChange: "transform, opacity"
      }}
    >
      {children}
    </div>
  );
}


if (typeof document !== "undefined") {
  const styleId = "global-page-transition-animation";
  if (!document.getElementById(styleId)) {
    const styleEl = document.createElement("style");
    styleEl.id = styleId;
    styleEl.innerHTML = `
      @keyframes smoothPageIn {
        0% {
          opacity: 0;
          transform: translateY(12px) translateZ(0);
        }
        100% {
          opacity: 1;
          transform: translateY(0) translateZ(0);
        }
      }
    `;
    document.head.appendChild(styleEl);
  }
}