import React, { useEffect, useMemo, useState } from "react";
import "./PomodoroPage.css";
import confetti from "canvas-confetti"; // Konfeti kütüphanesini dahil ettik

import { Ring, fmt } from "../components/CommonUI/CommonUI";
import { useGlobal } from "../context/GlobalContext";
import { useTimer } from "../hooks/useTimer";

export default function PomodoroPage({ scene }) {
  const { 
    durations, 
    sessions, 
    careerData,
    audioEngine, 
    completeSession,
    activeBadgePopup, 
    setActiveBadgePopup,
    settings
  } = useGlobal();

  const MODES = {
    pomodoro: { label: "Odak", color: "#e8735a", emoji: "🍅" },
    short: { label: "Kısa Mola", color: "#5a9e8f", emoji: "☕" },
    long: { label: "Uzun Mola", color: "#5a7dbf", emoji: "🌙" },
  };

  const [modeKey, setModeKey] = useState("pomodoro");
  const mode = MODES[modeKey];

  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState("");

  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [isYoutubePlaying, setIsYoutubePlaying] = useState(false);
  const [showInput, setShowInput] = useState(false);

  const [isMouseMoving, setIsMouseMoving] = useState(false);
  
  // Otomatik başlamayı yöneten koruma durumu
  const [isAutoStarting, setIsAutoStarting] = useState(false);

  // XP Animasyonunu ekranda göstermek için yerel durum
  const [floatingXp, setFloatingXp] = useState(null);

  const total = durations[modeKey] * 60;
  const { timeLeft, isActive, toggle, reset } = useTimer(total);

  // Otomatik başlatma tetikleyicisi
  useEffect(() => {
    if (isAutoStarting && !isActive && timeLeft === total) {
      setIsAutoStarting(false);
      toggle();
    }
  }, [timeLeft, total, isActive, isAutoStarting]);

  // Zen mod fare hareket kontrolü
  useEffect(() => {
    if (!isActive || !settings?.zenMode) {
      setIsMouseMoving(false);
      return;
    }

    let timeoutId;
    const handleMouseMove = () => {
      setIsMouseMoving(true);
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setIsMouseMoving(false);
      }, 2500);
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      clearTimeout(timeoutId);
    };
  }, [isActive, settings?.zenMode]);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token") || "";
    return {
      "Content-Type": "application/json",
      ...(token ? { "Authorization": `Bearer ${token}` } : {})
    };
  };

  const fetchActiveTasks = async () => {
    try {
      const res = await fetch("http://127.0.0.1:8000/api/v1/tasks/", {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (e) {
      console.error("Sayaç sayfası görevleri çekemedi:", e);
    }
  };

  useEffect(() => {
    fetchActiveTasks();
  }, []);

  const todayStr = new Date().toLocaleDateString("tr-TR");
  
  const todaySessions = sessions.filter((s) => s.date === todayStr);
  const todayCount = todaySessions.length;
  const todayFocus = todaySessions.reduce((a, s) => a + (s.duration || 25), 0);

  const totalXP = careerData?.xp !== undefined ? careerData.xp : (todayFocus * 2 + todayCount * 15);
  const level = careerData?.level !== undefined ? careerData.level : (Math.floor(totalXP / 500) + 1);
  const progress = ((totalXP % 500) / 500) * 100;

  const activeTasks = useMemo(() => tasks.filter((t) => !t.done), [tasks]);

  useEffect(() => {
    if (timeLeft === 0) {
      handleSessionComplete();
    }
  }, [timeLeft]);

  const handleSessionComplete = async () => {
    audioEngine?.playDoneSound?.();

    // 1. KANVAS KONFETİ EFEKTİ (Eğer Ayarlarda Açıksa)
    if (settings?.confetti) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: [mode.color, "#8b5cf6", "#10b981"]
      });
    }

    // 2. XP ANİMASYONU EFEKTİ (Eğer Ayarlarda Açıksa)
    if (settings?.xpAnimation) {
      // Pomodoro ise daha yüksek XP, mola ise daha az XP mantığı
      const gainedXp = modeKey === "pomodoro" ? 50 : 15;
      setFloatingXp(`+${gainedXp} XP`);
      setTimeout(() => setFloatingXp(null), 1500); // 1.5 saniye sonra ekrandan sil
    }

    const taskIdParam = selectedTaskId ? parseInt(selectedTaskId) : null;
    await completeSession(modeKey, durations[modeKey], taskIdParam);

    if (modeKey === "pomodoro" && selectedTaskId) {
      const currentTask = tasks.find(t => t.id === parseInt(selectedTaskId));
      if (currentTask) {
        try {
          const nextCompletedCount = (currentTask.completed_pomodoros || 0) + 1;
          
          const res = await fetch(`http://127.0.0.1:8000/api/v1/tasks/${selectedTaskId}`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify({
              completed_pomodoros: nextCompletedCount
            })
          });

          if (res.ok) {
            fetchActiveTasks();
          }
        } catch (e) {
          console.error("Görev pomodoro sayısı güncellenemedi:", e);
        }
      }
    }

    if (modeKey === "pomodoro") {
      setTimeout(() => {
        setModeKey("short");
        reset(durations["short"] * 60);
        if (settings?.autoBreak) {
          setIsAutoStarting(true);
        }
      }, 1000);
    } else if (modeKey === "short" || modeKey === "long") {
      setTimeout(() => {
        setModeKey("pomodoro");
        reset(durations["pomodoro"] * 60);
        if (settings?.autoPomodoro) {
          setIsAutoStarting(true);
        }
      }, 1000);
    }
  };

  const switchMode = (k) => {
    setModeKey(k);
    reset(durations[k] * 60);
    if (k === "pomodoro" && settings?.autoPomodoro) {
      setIsAutoStarting(true);
    } else if ((k === "short" || k === "long") && settings?.autoBreak) {
      setIsAutoStarting(true);
    }
  };

  const ringProgress = 1 - timeLeft / total;

  const handleYoutubeToggle = () => {
    if (!youtubeUrl) {
      setShowInput(!showInput);
    } else {
      setIsYoutubePlaying(!isYoutubePlaying);
    }
  };

  const videoId = useMemo(() => {
    if (!youtubeUrl) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = youtubeUrl.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  }, [youtubeUrl]);

  const isZenActive = isActive && settings?.zenMode && !isMouseMoving;

  return (
    <div className={`pomodoro-page ${isZenActive ? "zen-mode-active" : ""}`} style={{ position: "relative" }}>
      
      {/* Uçuşan XP Efekt Alanı */}
      {floatingXp && (
        <div className="xp-floating-text" style={{ top: "40%", left: "50%" }}>
          {floatingXp}
        </div>
      )}

      <div className="header hide-in-zen">
        <h1>Focus Session</h1>
        <p>Bugün {todayCount} seans · {todayFocus} dakika</p>
      </div>

      <div className="level-card hide-in-zen">
        <div className="level-info">
          <div>
            <div className="label">LEVEL</div>
            <div className="level-number">{level}</div>
          </div>
          <div className="xp-box">
            <div>Total XP</div>
            <div>{totalXP}</div>
          </div>
        </div>
        <div className="progress-bar">
          <div style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="mode-switch hide-in-zen">
        {Object.entries(MODES).map(([k, m]) => (
          <button
            key={k}
            className={modeKey === k ? "active" : ""}
            onClick={() => switchMode(k)}
          >
            {m.emoji} {m.label}
          </button>
        ))}
      </div>

      <select
        className="task-select hide-in-zen"
        value={selectedTaskId}
        onChange={(e) => setSelectedTaskId(e.target.value)}
      >
        <option value="" className="task-option">Üzerinde çalışılacak görevi seçin...</option>
        {activeTasks.map((t) => (
          <option key={t.id} value={t.id} className="task-option">
            {t.text} (🍅 {t.completed_pomodoros || 0}/{t.pomodoros || 1})
          </option>
        ))}
      </select>

      <div className="timer-wrapper">
        {/* 3. IŞIMA EFEKTİ KONTROLÜ (settings?.glowEffects durumuna bağlandı) */}
        {settings?.glowEffects !== false && (
          <div
            className="glow"
            style={{
              background: mode.color,
              opacity: isActive ? 0.2 : 0.08,
            }}
          />
        )}
        <Ring
          progress={ringProgress}
          color={isActive ? mode.color : "rgba(255,255,255,0.25)"}
        >
          <div className="timer">
            <div className="time">{fmt(timeLeft)}</div>
            <div className="mode">{mode.label}</div>
          </div>
        </Ring>
      </div>

      <div className="controls">
        <button
          className="start"
          style={{ background: mode.color }}
          onClick={toggle}
        >
          {isActive ? "Duraklat" : "Başlat"}
        </button>
        <button className="reset hide-in-zen" onClick={() => reset(durations[modeKey] * 60)}>
          Reset
        </button>
      </div>

      <div className="music-controls hide-in-zen">
        <button 
          className={`music-btn ${isYoutubePlaying ? "active" : ""}`}
          onClick={handleYoutubeToggle}
        >
          {isYoutubePlaying 
            ? "🔇 Odak Müziğini Kapat" 
            : youtubeUrl 
              ? "🎧 Odak Müziği Başlat" 
              : "🎧 Odak Müziği Aç"}
        </button>

        {showInput && (
          <div className="youtube-input-box">
            <input
              type="text"
              placeholder="YouTube video veya müzik linki yapıştırın..."
              value={youtubeUrl}
              onChange={(e) => {
                setYoutubeUrl(e.target.value);
                if(e.target.value) setIsYoutubePlaying(true);
              }}
            />
            {youtubeUrl && (
              <button className="clear-link-btn" onClick={() => {
                setYoutubeUrl("");
                setIsYoutubePlaying(false);
              }}>
                Temizle
              </button>
            )}
          </div>
        )}

        {isYoutubePlaying && videoId && (
          <div style={{ display: "none" }}>
            <iframe
              width="200"
              height="200"
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1&loop=1&playlist=${videoId}`}
              title="YouTube background player"
              allow="autoplay; encrypted-media"
            />
          </div>
        )}
      </div>

      <div className="mini-stats hide-in-zen">
        <div>
          <span>{todayCount}</span>
          Bugünkü Seans
        </div>
        <div>
          <span>{todayFocus}</span>
          Odak Dakikası
        </div>
        <div>
          <span>{activeTasks.length}</span>
          Aktif Görev
        </div>
      </div>

      {/* 4. ROZET BİLDİRİMİ KONTROLÜ (settings?.badgePopup durumuna bağlandı) */}
      {settings?.badgePopup !== false && activeBadgePopup && (
        <div style={{
          position: "fixed", top: "0", left: "0", width: "100vw", height: "100vh",
          backgroundColor: "rgba(0, 0, 0, 0.75)", display: "flex", justifyContent: "center",
          alignItems: "center", zIndex: 9999, backdropFilter: "blur(6px)"
        }}>
          <div style={{
            backgroundColor: "#111827", border: "2px solid #8b5cf6", padding: "2.5rem",
            borderRadius: "20px", color: "white", textAlign: "center", maxWidth: "400px",
            width: "90%", boxShadow: "0 0 30px rgba(139, 92, 246, 0.4)",
            animation: "scaleUp 0.3s ease-out"
          }}>
            <span style={{ fontSize: "3.5rem" }}>🏆</span>
            <h2 style={{ color: "#a78bfa", marginTop: "1rem", fontSize: "1.8rem" }}>Yeni Rozet Açıldı!</h2>
            <div style={{
              margin: "1.5rem 0", padding: "1rem", backgroundColor: "rgba(139, 92, 246, 0.1)",
              borderRadius: "12px", border: "1px dashed #8b5cf6"
            }}>
              <p style={{ fontSize: "1.4rem", fontWeight: "bold", margin: 0 }}>{activeBadgePopup.name}</p>
              <span style={{
                display: "inline-block", marginTop: "0.5rem", fontSize: "0.8rem",
                padding: "0.2rem 0.6rem", borderRadius: "20px", fontWeight: "bold",
                backgroundColor: activeBadgePopup.rarity === "legendary" ? "#f59e0b" : "#3b82f6",
                color: "white"
              }}>
                {activeBadgePopup.rarity?.toUpperCase()}
              </span>
            </div>
            <p style={{ color: "#10b981", fontWeight: "bold", fontSize: "1.1rem" }}>
              ✨ +{activeBadgePopup.xp_reward} Ödül XP Kazandın!
            </p>
            <button 
              onClick={() => setActiveBadgePopup(null)}
              style={{
                marginTop: "1.5rem", backgroundColor: "#8b5cf6", color: "white",
                border: "none", padding: "0.75rem 2rem", borderRadius: "10px",
                fontSize: "1rem", fontWeight: "bold", cursor: "pointer", width: "100%",
                transition: "background 0.2s"
              }}
              onMouseEnter={(e) => e.target.style.background = "#7c3aed"}
              onMouseLeave={(e) => e.target.style.background = "#8b5cf6"}
            >
              Harika, Devam Et!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}