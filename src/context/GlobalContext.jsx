import { createContext, useContext, useEffect, useState } from "react";
import { useSoundEngine } from "../hooks/useSoundEngine";
import { DEFAULT_DURATIONS, SCENES } from "../constants";
import axios from "axios"; 

const GlobalContext = createContext();

export const GlobalProvider = ({ children }) => {
  /* =========================================================
      SESSIONS & DURATIONS
  ========================================================= */
  const [sessions, setSessions] = useState(() => {
    try { return JSON.parse(localStorage.getItem("pomSessions")) || []; }
    catch { return []; }
  });

  const [durations, setDurations] = useState(() => {
    try { return JSON.parse(localStorage.getItem("pomDurations")) || DEFAULT_DURATIONS; }
    catch { return DEFAULT_DURATIONS; }
  });

  const [activeBadgePopup, setActiveBadgePopup] = useState(null);
  const [careerData, setCareerData] = useState(null); 

  /* =========================================================
      📡 BACKENDDEN VERİLERİ ÇEKEN EFFECT (TAMAMEN UYUMLU)
  ========================================================= */
  useEffect(() => {
    const fetchBackendData = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        // 1. Rozetleri ve Kariyer Özetini Çeken İstek
        const badgeResponse = await axios.get("http://localhost:8000/api/v1/tasks/my-badges", {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (badgeResponse.data && badgeResponse.data.career) {
          setCareerData(badgeResponse.data.career);
        }

        // 2. 🌟 DOĞRU ENDPOINT BAĞLANTISI: /api/v1/pomodoro/ adresine GET atıyoruz
        const sessionsResponse = await axios.get("http://localhost:8000/api/v1/pomodoro/", {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (sessionsResponse.data && Array.isArray(sessionsResponse.data)) {
          // Backend'den gelen verileri frontend şemasına (date, duration, mode) map'liyoruz
          const mappedSessions = sessionsResponse.data.map(p => {
            const completedDate = p.completed_at ? new Date(p.completed_at) : new Date();
            return {
              id: p.id,
              user_id: p.user_id,
              duration: p.duration_minutes || p.duration || 25,
              mode: p.mode || "pomodoro",
              hour: completedDate.getHours(),
              // Arayüzün split('.') ile parse edebileceği Gün.Ay.Yıl formatına çeviriyoruz
              date: completedDate.toLocaleDateString("tr-TR") 
            };
          });

          setSessions(mappedSessions);
        }

      } catch (error) {
        console.error("Backend'den oturum geçmişi çekilirken hata oluştu:", error);
      }
    };

    fetchBackendData();
  }, []);

  useEffect(() => {
    localStorage.setItem("pomSessions", JSON.stringify(sessions));
  }, [sessions]);

  const saveDurations = (d) => {
    setDurations(d);
    localStorage.setItem("pomDurations", JSON.stringify(d));
  };

  const completeSession = async (mode, durationMinutes, taskId = null) => {
    const newSessionForLocal = {
      id: Date.now(),
      mode,
      duration: durationMinutes,
      date: new Date().toLocaleDateString("tr-TR"),
      hour: new Date().getHours()
    };
    
    // Önce arayüz hızlı tepki versin diye ekleyelim
    setSessions((prev) => [newSessionForLocal, ...prev]);

    try {
      const token = localStorage.getItem("token"); 
      
      const response = await axios.post(
        "http://localhost:8000/api/v1/pomodoro/save", 
        {
          duration: durationMinutes,
          mode: mode,
          task_id: taskId
        },
        {
          headers: { Authorization: `Bearer ${token}` } 
        }
      );

      // Backend'den dönen yeni rozet kontrolü
      if (response.data && response.data.unlocked_badges && response.data.unlocked_badges.length > 0) {
        const newlyAwardedBadge = response.data.unlocked_badges[0]; 
        
        setActiveBadgePopup({
          id: newlyAwardedBadge.id,
          name: newlyAwardedBadge.name,
          anim: newlyAwardedBadge.anim,
          rarity: newlyAwardedBadge.rarity,
          xp_reward: newlyAwardedBadge.xp_reward
        });
      }

    } catch (error) {
      console.error("Backend'e seans kaydedilirken hata oldu:", error);
    }
  };

  /* =========================================================
      SETTINGS & OTHER SYSTEMS
  ========================================================= */
  const [settings, setSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pomSettings")) || {
        glass: 18, blur: 24, brightness: 70, overlay: 35,
        masterVolume: 80, ambientVolume: 40, soundEffects: true,
        customBackground: null,
        autoBreak: false,
        autoPomodoro: false,
        fullscreen: false,
        zenMode: false,
        badgePopup: true,
        xpAnimation: true,
        confetti: true,
        glowEffects: true,
        aiSummary: true,
        aiMotivation: true,
        aiScore: true,
      };
    } catch { return {}; }
  });

  useEffect(() => {
    localStorage.setItem("pomSettings", JSON.stringify(settings));
  }, [settings]);

  const updateSettings = (newFields) => {
    setSettings((prev) => ({ ...prev, ...newFields }));
  };

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioUrl, setAudioUrl] = useState("https://www.youtube.com/watch?v=4vIQON2fDWM");
  const toggleAudio = () => setIsPlayingAudio(!isPlayingAudio);

  const [sceneIndex, setSceneIndex] = useState(() => {
    try { return Number(localStorage.getItem("pomSceneIndex") || 0); }
    catch { return 0; }
  });

  const currentScene = SCENES?.[sceneIndex] || SCENES?.[0];

  const audioEngine = useSoundEngine({
    masterVolume: settings.masterVolume,
    enabled: settings.soundEffects,
  });

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--accent-color", currentScene?.accent || "#8b5cf6");
  }, [currentScene]);

  const exportData = () => {
    const data = { sessions, durations, settings, sceneIndex };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pomodoro-backup.json";
    a.click();
  };

  const resetAllData = () => {
    localStorage.clear();
    window.location.reload();
  };

  return (
    <GlobalContext.Provider
      value={{
        sessions, setSessions,
        durations, saveDurations,
        settings, setSettings,
        updateSettings, 
        sceneIndex, setSceneIndex, currentScene,
        audioEngine,
        isPlayingAudio, toggleAudio, audioUrl, setAudioUrl,
        exportData,
        importData: async () => true, 
        resetAllData, 
        completeSession,
        activeBadgePopup, setActiveBadgePopup,
        careerData, setCareerData
      }}
    >
      {children}
    </GlobalContext.Provider>
  );
};

export const useGlobal = () => useContext(GlobalContext);