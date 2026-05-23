import React, { useMemo, useEffect, useRef, useState, useCallback } from "react";
import { useLottie } from "lottie-react";
import { BADGE_DEFS } from "../constants";
import { PageTitle, Card } from "../components/CommonUI/CommonUI";
import { useGlobal } from "../context/GlobalContext";

/* ANIMATIONS */
import stepAnim    from "../assets/animations/step.json";
import fireAnim    from "../assets/animations/fire.json";
import boltAnim    from "../assets/animations/bolt.json";
import targetAnim  from "../assets/animations/target.json";
import rocketAnim  from "../assets/animations/rocket.json";
import trophyAnim  from "../assets/animations/trophy.json";
import crownAnim   from "../assets/animations/crown.json";
import starAnim    from "../assets/animations/star.json";
import sunAnim     from "../assets/animations/sun.json";
import runAnim     from "../assets/animations/run.json";
import galaxyAnim  from "../assets/animations/galaxy.json";
import diamondAnim from "../assets/animations/diamond.json";

const animationMap = {
  "step.json":    stepAnim.default    || stepAnim,
  "fire.json":    fireAnim.default    || fireAnim,
  "bolt.json":    boltAnim.default    || boltAnim,
  "target.json":  targetAnim.default  || targetAnim,
  "rocket.json":  rocketAnim.default  || rocketAnim,
  "trophy.json":  trophyAnim.default  || trophyAnim,
  "crown.json":   crownAnim.default   || crownAnim,
  "star.json":    starAnim.default    || starAnim,
  "sun.json":     sunAnim.default     || sunAnim,
  "run.json":     runAnim.default     || runAnim,
  "galaxy.json":  galaxyAnim.default  || galaxyAnim,
  "diamond.json": diamondAnim.default || diamondAnim,
};

/* RARITY SYSTEM */
const RARITY = {
  common: {
    glow:    "none",
    border:  "rgba(255,255,255,0.09)",
    shine:   "rgba(255,255,255,0.08)",
    label:   "#a1a1aa",
    gradient:"#a1a1aa",
    glowClass: "",
  },
  rare: {
    glow:    "0 0 0 1px rgba(59,130,246,0.5), 0 0 24px rgba(59,130,246,0.35)",
    border:  "rgba(59,130,246,0.55)",
    shine:   "rgba(96,165,250,0.3)",
    label:   "#60a5fa",
    gradient:"linear-gradient(135deg, #60a5fa, #93c5fd)",
    glowClass: "",
  },
  epic: {
    glow:    "0 0 0 1px rgba(168,85,247,0.55), 0 0 28px rgba(168,85,247,0.4)",
    border:  "rgba(168,85,247,0.6)",
    shine:   "rgba(192,132,252,0.35)",
    label:   "#c084fc",
    gradient:"linear-gradient(135deg, #c084fc, #e879f9)",
    glowClass: "epic-glow",
  },
  legendary: {
    glow:    "0 0 0 1px rgba(251,191,36,0.75), 0 0 36px rgba(251,191,36,0.55)",
    border:  "rgba(251,191,36,0.85)",
    shine:   "rgba(253,224,71,0.4)",
    label:   "#fde047",
    gradient:"linear-gradient(135deg, #fde047, #fb923c)",
    glowClass: "legendary-glow",
  },
};

// Büyük-küçük harf uyumu
Object.keys(RARITY).forEach((k) => {
  RARITY[k.toUpperCase()] = RARITY[k];
});

/* BADGE META */
const badgeMeta = {
  first:    { rarity: "common",    xp: 50,   progressMax: 1   },
  focus5:   { rarity: "rare",      xp: 120,  progressMax: 5   },
  focus25:  { rarity: "epic",      xp: 300,  progressMax: 25  },
  focus100: { rarity: "legendary", xp: 1000, progressMax: 100 },
};

/* LOTTIE ICON */
const LottieIcon = ({ animData, isHovered }) => {
  const { View, animationItem } = useLottie(
    { animationData: animData, loop: true, autoplay: false },
    { width: 68, height: 68, pointerEvents: "none" }
  );

  useEffect(() => {
    if (!animationItem) return;
    if (isHovered) {
      animationItem.play();
    } else {
      animationItem.pause();
      animationItem.goToAndStop(0, true);
    }
  }, [isHovered, animationItem]);

  return View;
};

/* XP COUNTER */
const AnimatedNumber = ({ value }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let start = null;
    const from = display;
    const duration = 900;
    const step = (ts) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.floor(from + (value - from) * ease));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [value]); // eslint-disable-line
  return display.toLocaleString();
};

/* BADGE CARD */
const BadgeCard = React.memo(({ b, has, animData, meta, rarity, sessionCount, index }) => {
  const [hovered, setHovered] = useState(false);

  const progress = useMemo(() => {
    if (!meta?.progressMax) return has ? 100 : 0;
    return Math.min((sessionCount / meta.progressMax) * 100, 100);
  }, [sessionCount, meta, has]);

  return (
    <Card
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`badge-card ${has ? "unlocked" : "locked"} ${has ? rarity.glowClass : ""}`}
      style={{
        position: "relative",
        overflow: "hidden",
        padding: "22px 16px 18px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        background: has
          ? "rgba(255,255,255,0.065)"
          : "rgba(255,255,255,0.022)",
        border: `1px solid ${has ? rarity.border : "rgba(255,255,255,0.06)"}`,
        boxShadow: has ? rarity.glow : "none",
        transition: "border-color 0.35s ease, box-shadow 0.35s ease, background 0.35s ease",
        animationDelay: `${index * 0.06}s`,
      }}
    >
      {/* SHINE */}
      {has && (
        <div
          className="badge-shine"
          style={{
            background: `linear-gradient(
              115deg,
              transparent 20%,
              ${rarity.shine} 50%,
              transparent 80%
            )`,
          }}
        />
      )}

      {/* TOOLTIP */}
      <div className="badge-tooltip">
        {has ? b.desc : `Görev: ${b.task}`}
      </div>

      {/* RARITY LABEL */}
      <div
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          fontSize: 9,
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          background: has ? rarity.gradient : "transparent",
          WebkitBackgroundClip: has ? "text" : undefined,
          WebkitTextFillColor: has ? "transparent" : "rgba(255,255,255,0.2)",
          color: has ? undefined : "rgba(255,255,255,0.2)",
        }}
      >
        {meta?.rarity ?? "common"}
      </div>

      {/* ICON */}
      <div
        style={{
          position: "relative",
          width: 74,
          height: 74,
          borderRadius: 18,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          filter: has
            ? "none"
            : "grayscale(1) brightness(0.3)",
          transition: "filter 0.35s ease",
        }}
      >
        {animData && (
          <LottieIcon
            key={`${b.id}-${hovered}`}
            animData={animData}
            isHovered={hovered}
          />
        )}
        {!has && <div className="badge-lock">🔒</div>}
      </div>

      {/* TITLE */}
      <div
        style={{
          fontSize: 12,
          fontWeight: 800,
          textAlign: "center",
          color: has ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.32)",
          letterSpacing: "-0.01em",
          lineHeight: 1.3,
        }}
      >
        {b.name}
      </div>

      {/* XP */}
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: has ? "#fbbf24" : "rgba(255,255,255,0.2)",
          display: "flex",
          alignItems: "center",
          gap: 3,
        }}
      >
        <span style={{ fontSize: 9, opacity: 0.7 }}>✦</span>
        {meta?.xp ?? 100} XP
      </div>

      {/* PROGRESS */}
      <div style={{ width: "100%", marginTop: 2 }}>
        <div
          style={{
            height: 5,
            borderRadius: 999,
            background: "rgba(255,255,255,0.06)",
            overflow: "hidden",
          }}
        >
          <div
            className="progress-bar-fill"
            style={{
              width: `${progress}%`,
              height: "100%",
              background: has ? rarity.gradient : "rgba(255,255,255,0.22)",
              borderRadius: 999,
              transition: "width 0.8s cubic-bezier(0.4,0,0.2,1)",
            }}
          />
        </div>
        <div
          style={{
            marginTop: 6,
            fontSize: 10,
            color: has ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.28)",
            textAlign: "center",
            fontWeight: 600,
          }}
        >
          {Math.floor(progress)}%
        </div>
      </div>
    </Card>
  );
});

/* PAGE */
export default function BadgesPage({ scene }) {
  const { sessions } = useGlobal();
  const safeSessions = sessions || [];
  const prevEarnedRef = useRef([]);

  const [popup, setPopup]         = useState(null);
  const [popupExiting, setPopupExiting] = useState(false);

  /* STATS */
  const totalMins    = useMemo(() => safeSessions.reduce((a, s) => a + (s.duration || 25), 0), [safeSessions]);
  const sessionCount = safeSessions.length;

  /* XP / LEVEL */
  const totalXP        = totalMins * 2 + sessionCount * 15;
  const currentLevel   = Math.floor(totalXP / 500) + 1;
  const currentLevelXP = totalXP % 500;
  const levelProgress  = (currentLevelXP / 500) * 100;

  /* BADGES */
  const earned = useMemo(
    () => BADGE_DEFS.filter((b) => b.req(sessionCount, totalMins)),
    [sessionCount, totalMins]
  );

  /* UNLOCK POPUP */
  const dismissPopup = useCallback(() => {
    setPopupExiting(true);
    setTimeout(() => {
      setPopup(null);
      setPopupExiting(false);
    }, 400);
  }, []);

  useEffect(() => {
    const prevIds  = prevEarnedRef.current.map((b) => b.id);
    const newBadge = earned.find((b) => !prevIds.includes(b.id));
    if (newBadge) {
      setPopup(newBadge);
      const timer = setTimeout(dismissPopup, 4200);
      prevEarnedRef.current = earned;
      return () => clearTimeout(timer);
    }
    prevEarnedRef.current = earned;
  }, [earned, dismissPopup]);

  return (
    <>
      {/* POPUP */}
      {popup && (
        <div
          className={`achievement-popup ${popupExiting ? "exiting" : ""}`}
          onClick={dismissPopup}
          style={{ cursor: "pointer" }}
        >
          <div className="achievement-icon">
            {animationMap[popup.anim] ? "🏆" : "🏅"}
          </div>
          <div>
            <div className="achievement-title">Achievement Unlocked</div>
            <div className="achievement-name">{popup.name}</div>
            <div className="achievement-xp">
              +{badgeMeta[popup.id]?.xp ?? 100} XP
            </div>
          </div>
        </div>
      )}

      {/* LAYOUT */}
      <div
        style={{
          width: "100%",
          maxWidth: 980,
          display: "grid",
          gridTemplateColumns: "260px 1fr",
          gap: 24,
          alignItems: "start",
        }}
      >
        {/* LEFT PANEL */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <PageTitle>Kariyer</PageTitle>

          <Card
            style={{
              padding: 24,
              textAlign: "center",
              background: "rgba(255,255,255,0.03)",
              position: "relative",
              overflow: "hidden",
              /* Gradient border efekti */
              borderImage: `linear-gradient(
                180deg,
                rgba(255,255,255,0.12) 0%,
                rgba(255,255,255,0.04) 100%
              ) 1`,
            }}
          >
            <div className="xp-shine" />

            {/* Level ikonu */}
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: "50%",
                background: `radial-gradient(circle at 35% 35%, ${scene.accent}44, ${scene.accent}11)`,
                border: `2px solid ${scene.accent}55`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 32,
                margin: "0 auto 12px",
                boxShadow: `0 0 24px ${scene.accent}33`,
              }}
            >
              ⚡
            </div>

            <div
              style={{
                fontSize: 11,
                color: "rgba(255,255,255,0.38)",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                fontWeight: 700,
              }}
            >
              Level
            </div>

            <div
              style={{
                fontSize: 72,
                fontWeight: 900,
                color: scene.accent,
                lineHeight: 1,
                marginTop: 4,
                letterSpacing: "-0.04em",
                textShadow: `0 0 40px ${scene.accent}66`,
              }}
            >
              {currentLevel}
            </div>

            {/* Progress bar */}
            <div
              style={{
                marginTop: 20,
                height: 8,
                borderRadius: 999,
                background: "rgba(255,255,255,0.07)",
                overflow: "hidden",
                position: "relative",
              }}
            >
              <div
                style={{
                  width: `${levelProgress}%`,
                  height: "100%",
                  background: `linear-gradient(90deg, ${scene.accent}bb, ${scene.accent})`,
                  borderRadius: 999,
                  transition: "width 1s cubic-bezier(0.4,0,0.2,1)",
                  boxShadow: `0 0 10px ${scene.accent}88`,
                }}
              />
              {/* Shimmer üstünde */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.15) 50%, transparent 100%)",
                  animation: "badgeShine 2s linear infinite",
                }}
              />
            </div>

            <div
              style={{
                marginTop: 10,
                fontSize: 12,
                color: "rgba(255,255,255,0.45)",
                fontWeight: 600,
              }}
            >
              <AnimatedNumber value={Math.floor(currentLevelXP)} /> / 500 XP
            </div>

            {/* Mini stats */}
            <div
              style={{
                marginTop: 22,
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
              }}
            >
              <div className="mini-stat">
                <div className="mini-stat-label">Sessions</div>
                <div className="mini-stat-value">{sessionCount}</div>
              </div>
              <div className="mini-stat">
                <div className="mini-stat-label">Total XP</div>
                <div className="mini-stat-value">
                  <AnimatedNumber value={totalXP} />
                </div>
              </div>
            </div>

            {/* Earned count */}
            <div
              style={{
                marginTop: 14,
                padding: "10px 12px",
                borderRadius: 12,
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.05)",
                fontSize: 12,
                color: "rgba(255,255,255,0.5)",
                fontWeight: 600,
              }}
            >
              🏅 {earned.length} / {BADGE_DEFS.length} rozet kazanıldı
            </div>
          </Card>
        </div>

        {/* BADGES */}
        <div>
          <PageTitle
            sub={`${earned.length}/${BADGE_DEFS.length} achievement unlocked`}
          >
            Achievements
          </PageTitle>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 16,
            }}
          >
            {BADGE_DEFS.map((b, index) => {
              const has      = b.req(sessionCount, totalMins);
              const animData = animationMap[b.anim];
              const meta     = badgeMeta[b.id] ?? { rarity: "common", xp: 100, progressMax: 1 };
              const rarity   = RARITY[meta.rarity] ?? RARITY.common;

              return (
                <BadgeCard
                  key={b.id}
                  b={b}
                  has={has}
                  animData={animData}
                  meta={meta}
                  rarity={rarity}
                  sessionCount={sessionCount}
                  index={index}
                />
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}