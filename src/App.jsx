import React, { useEffect, useMemo, useState } from "react";
import ReactPlayer from "react-player";
import { GlobalProvider, useGlobal } from "./context/GlobalContext";
import Navbar from "./components/Navbar";
import { Particle, PageWrapper } from "./components/CommonUI/CommonUI";
import { SCENES } from "./constants";

/* PAGES */
import PomodoroPage from "./pages/PomodoroPage";
import TasksPage from "./pages/TasksPage";
import StatsPage from "./pages/StatsPage";
import AIPage from "./pages/AIPage";
import FriendsPage from "./pages/FriendsPage";
import SettingsPage from "./pages/SettingsPage";
import BadgesPage from "./pages/BadgesPage";
import AuthPage from "./pages/AuthPage";

export default function App() {
  return (
    <GlobalProvider>
      <AppContent />
    </GlobalProvider>
  );
}

function AppContent() {
  const [activePage, setActivePage] = useState("pomodoro");
  const [isPlayerReady, setIsPlayerReady] = useState(false);

  const [isAuthenticated, setIsAuthenticated] = useState(
    !!localStorage.getItem("token") || !!localStorage.getItem("buddyocto_user")
  );

  const {
    currentScene,
    sceneIndex,
    setSceneIndex,
    settings,
    isPlayingAudio,
    audioUrl,
  } = useGlobal();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("buddyocto_user");
    setIsAuthenticated(false);
  };

  useEffect(() => {
    const handleAuthError = (event) => {
      if (event.detail?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("buddyocto_user");
        setIsAuthenticated(false);
      }
    };

    window.addEventListener("auth-error", handleAuthError);
    return () => window.removeEventListener("auth-error", handleAuthError);
  }, []);

  // Background hesaplama
  const backgroundStyle = useMemo(() => {
    if (settings?.customBackground) {
      return {
        backgroundImage: `url(${settings.customBackground})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      };
    }
    return {
      background: currentScene?.gradient,
    };
  }, [settings?.customBackground, currentScene]);

  if (!isAuthenticated) {
    return (
      <div
        style={{
          minHeight: "100vh",
          width: "100%",
          ...backgroundStyle,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <AuthPage onLoginSuccess={() => setIsAuthenticated(true)} />
      </div>
    );
  }

  const showTopButtons = !settings?.zenMode;
  const brightnessVal = settings?.brightness !== undefined && settings?.brightness !== null ? Number(settings.brightness) : 100;
  const overlayVal = settings?.overlay ? Number(settings.overlay) / 100 : 0;
  const glassVal = settings?.glass ? Number(settings.glass) / 500 : 0;

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        position: "relative",
      }}
    >
      {/* BACKGROUND WALL */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          overflow: "hidden",
        }}
      >
        {/* BACKGROUND */}
        <div
          style={{
            position: "absolute",
            inset: "-20px",
            ...backgroundStyle,
            filter: `brightness(${brightnessVal}%)`,
            zIndex: 0,
            transition: "background 0.5s ease, filter 0.3s ease",
            willChange: "transform",
            transform: "scale(1.02)",
          }}
        />

        {/* DARK OVERLAY */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `rgba(0, 0, 0, ${overlayVal})`,
            zIndex: 1,
            transition: "background 0.3s ease",
          }}
        />

        
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `rgba(255, 255, 255, ${glassVal})`,
            zIndex: 2,
            pointerEvents: "none",
            transition: "background 0.3s ease",
          }}
        />

        {/* PARTICLES */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 3,
            pointerEvents: "none",
          }}
        >
          {Array.from({ length: 18 }).map((_, i) => {
            const activeSceneData = SCENES[sceneIndex] || currentScene;
            return (
              <Particle
                key={i}
                accent={activeSceneData?.accent || "#fff"}
                sym={activeSceneData?.sym || "✦"}
                i={i}
              />
            );
          })}
        </div>
      </div>

      {/* AUDIO PLAYER */}
      <ReactPlayer
        url={audioUrl}
        playing={isPlayerReady && isPlayingAudio}
        volume={(settings?.ambientVolume ?? 50) / 100}
        loop={true}
        width="0"
        height="0"
        onReady={() => setIsPlayerReady(true)}
      />

      {/* TOP BUTTONS */}
      {showTopButtons && (
        <>
          <button
            onClick={handleLogout}
            style={{
              position: "fixed",
              top: "24px",
              left: "24px",
              zIndex: 9999,
              background: "rgba(239, 68, 68, 0.2)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              borderRadius: "99px",
              color: "#f87171",
              padding: "8px 16px",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
            }}
          >
            🚪 Çıkış Yap
          </button>

          <button
            onClick={() => setSceneIndex((prev) => (prev + 1) % SCENES.length)}
            style={{
              position: "fixed",
              top: "24px",
              right: "24px",
              zIndex: 9999,
              background: "rgba(0, 0, 0, 0.4)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: "99px",
              color: "rgba(255, 255, 255, 0.9)",
              padding: "8px 16px",
              fontSize: "13px",
              fontWeight: "500",
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
            }}
          >
            <span style={{ color: currentScene?.accent, marginRight: "6px" }}>
              {currentScene?.sym}
            </span>
            {currentScene?.name}
          </button>
        </>
      )}

      {/* MAIN CONTENT */}
      <div
        style={{
          width: "100%",
          maxWidth: "600px",
          margin: "0 auto",
          padding: "120px 20px 140px",
          position: "relative",
          zIndex: 10,
        }}
      >
        <ActivePageRenderer page={activePage} />
      </div>

      {/* NAVBAR */}
      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          width: "100%",
          zIndex: 999,
        }}
      >
        <Navbar
          active={activePage}
          setActive={setActivePage}
          scene={currentScene}
        />
      </div>
    </div>
  );
}

function ActivePageRenderer({ page }) {
  const { currentScene, sceneIndex, setSceneIndex } = useGlobal();

  const pages = {
    pomodoro: <PomodoroPage scene={currentScene} />,
    tasks: <TasksPage scene={currentScene} />,
    stats: <StatsPage scene={currentScene} />,
    ai: <AIPage scene={currentScene} />,
    friends: <FriendsPage scene={currentScene} />,
    settings: (
      <SettingsPage
        scene={currentScene}
        sceneIndex={sceneIndex}
        setSceneIndex={setSceneIndex}
      />
    ),
    badges: <BadgesPage scene={currentScene} />,
  };

  const selectedPage = pages[page] || pages.pomodoro;

  return <PageWrapper pageKey={page}> {selectedPage} </PageWrapper>;
}