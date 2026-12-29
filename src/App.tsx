import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Volume2, VolumeX, Settings } from "lucide-react";
import { IntroCoverScene } from "./components/IntroCoverScene";
import { RoseOfferingScene } from "./components/RoseOfferingScene";
import { StoryBookScene } from "./components/StoryBookScene";
import { BirthdayScene } from "./components/BirthdayScene";
import { EnvelopeScene } from "./components/EnvelopeScene";
import { RoseSanctuary3D } from "./components/RoseSanctuary3D";
import { Cinema3DViewer } from "./components/Cinema3DViewer";
import { KeepsakeStudio } from "./components/KeepsakeStudio";
import { SettingsModal } from "./components/SettingsModal";
import { ClickHeartBurst } from "./components/AmbientEffects";
import { AnimeChibiGuide } from "./components/AnimeCharacters";
import { SCENE_ORDER } from "./data/content";
import { romanticAudio } from "./utils/romanticAudio";
import type { ClickHeart, Language, SceneId } from "./types";

const STORAGE_SENDER_KEY = "hafsa_book_sender_name";
const STORAGE_LANG_KEY = "hafsa_book_language";

const HEART_COLORS = ["#C23B5A", "#E57A96", "#C9A461", "#F5B8C9"];

export default function App() {
  const [scene, setScene] = useState<SceneId>("intro");
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_LANG_KEY);
      return saved === "ar" ? "ar" : "en";
    } catch {
      return "en";
    }
  });
  const [senderName, setSenderName] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_SENDER_KEY) || "";
    } catch {
      return "";
    }
  });

  const [musicPlaying, setMusicPlaying] = useState(false);
  const [volume, setVolume] = useState(0.28);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showWelcomeChibi, setShowWelcomeChibi] = useState(false);
  const [hearts, setHearts] = useState<ClickHeart[]>([]);
  const heartIdRef = useRef(0);

  const isAr = language === "ar";

  useEffect(() => {
    document.documentElement.dir = isAr ? "rtl" : "ltr";
    document.documentElement.lang = isAr ? "ar" : "en";
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, language);
    } catch {
      // Ignore storage errors in restricted iframes
    }
  }, [language, isAr]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SENDER_KEY, senderName);
    } catch {
      // Ignore storage errors
    }
  }, [senderName]);

  useEffect(() => {
    return () => {
      romanticAudio.stop();
    };
  }, []);

  const spawnHearts = useCallback((x: number, y: number, count = 2) => {
    const newHearts: ClickHeart[] = [];
    for (let i = 0; i < count; i++) {
      heartIdRef.current += 1;
      newHearts.push({
        id: heartIdRef.current,
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 18,
        dx: (Math.random() - 0.5) * 76,
        rot: (Math.random() - 0.5) * 40,
        color: HEART_COLORS[heartIdRef.current % HEART_COLORS.length],
        size: 16 + Math.random() * 14,
      });
    }
    setHearts((prev) => [...prev.slice(-24), ...newHearts]);
    window.setTimeout(() => {
      const ids = new Set(newHearts.map((h) => h.id));
      setHearts((prev) => prev.filter((h) => !ids.has(h.id)));
    }, 1250);
  }, []);

  const handleGlobalClick = (e: MouseEvent<HTMLDivElement>) => {
    // Emit gentle floating hearts wherever Hafsa taps/clicks (except inside form inputs)
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    spawnHearts(e.clientX, e.clientY, 2);
  };

  const handleOpenSurprise = (enableMusic: boolean) => {
    if (enableMusic) {
      const started = romanticAudio.start();
      setMusicPlaying(started);
      romanticAudio.playChime("rose");
    }
    // Petal/heart celebration burst on opening
    spawnHearts(window.innerWidth / 2, window.innerHeight / 2, 8);
    setScene("rose");
    setShowWelcomeChibi(true);
    window.setTimeout(() => {
      setShowWelcomeChibi(false);
    }, 4600);
  };

  const handleToggleMusic = () => {
    const next = romanticAudio.toggle();
    setMusicPlaying(next);
  };

  const handleChangeVolume = (v: number) => {
    setVolume(v);
    romanticAudio.setVolume(v);
  };

  const handleRestart = () => {
    setScene("intro");
    setShowWelcomeChibi(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const storyIndex = SCENE_ORDER.findIndex((s) => s.id === scene);
  const progressPct =
    storyIndex >= 0
      ? ((storyIndex + 1) / SCENE_ORDER.length) * 100
      : 100;

  const isDarkOverlayScene = scene === "rose" || scene === "cinema";
  const showHeader = scene !== "intro" && scene !== "sanctuary";

  return (
    <div
      onClick={handleGlobalClick}
      className="relative min-h-screen w-full overflow-x-hidden bg-[#FDF8F9] text-[#2D1A22]"
    >
      {/* Floating heart clicks */}
      <ClickHeartBurst hearts={hearts} />

      {/* Clean single-row 3-zone header during story chapters */}
      {showHeader && (
        <header
          className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-300 ${
            isDarkOverlayScene
              ? "bg-[#1b1019]/75 border-b border-white/15 text-[#FFF8FA]"
              : "bg-[#FFFDFB]/92 border-b border-[#C9A461]/25 text-[#2D1A22]"
          }`}
        >
          {/* Thin gold/rose story progress bar */}
          <div className="h-[2px] w-full bg-[#C9A461]/15">
            <div
              className="h-full bg-gradient-to-r from-[#C23B5A] to-[#C9A461] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
            {/* Zone 2: Clean single-line chapter links */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
              {SCENE_ORDER.map((item) => {
                const active = scene === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setScene(item.id)}
                    className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
                      active
                        ? isDarkOverlayScene
                          ? "text-[#EBD29D] border-b border-[#EBD29D]"
                          : "text-[#8F223D] border-b border-[#C23B5A]"
                        : isDarkOverlayScene
                          ? "text-white/75 hover:text-white"
                          : "text-[#6E4F5B] hover:text-[#2D1A22]"
                    }`}
                  >
                    {isAr ? item.labelAr : item.labelEn}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Compact functional controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                onClick={handleToggleMusic}
                aria-label={musicPlaying ? "Mute music" : "Play music"}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  isDarkOverlayScene
                    ? "hover:bg-white/15 text-[#FFF8FA]"
                    : "hover:bg-[#F9EDF1] text-[#6E4F5B]"
                }`}
              >
                {musicPlaying ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>

              <button
                onClick={() => setSettingsOpen(true)}
                aria-label="Open settings"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  isDarkOverlayScene
                    ? "hover:bg-white/15 text-[#FFF8FA]"
                    : "hover:bg-[#F9EDF1] text-[#6E4F5B]"
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Welcome Chibi Anime Guide floating softly after opening cover */}
      <AnimatePresence>
        {showWelcomeChibi && scene === "rose" && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.9 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed bottom-20 right-4 sm:right-6 z-40 flex items-end gap-2"
          >
            <div className="mb-12 rounded-2xl bg-[#FFFDFB] border border-[#C9A461]/45 shadow-lg px-4 py-2 text-xs sm:text-sm font-medium text-[#2D1A22] max-w-[190px]">
              {isAr ? "أهلاً بكِ يا حفصة! 🌸" : "Welcome, Hafsa! 🌸"}
            </div>
            <AnimeChibiGuide className="w-20 sm:w-24 h-auto" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Cinematic Scene Router */}
      <main>
        <AnimatePresence mode="wait">
          {scene === "intro" && (
            <motion.div
              key="intro"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
            >
              <IntroCoverScene
                language={language}
                onOpenSurprise={handleOpenSurprise}
                onSwitchLanguage={setLanguage}
              />
            </motion.div>
          )}

          {scene === "rose" && (
            <motion.div
              key="rose"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
            >
              <RoseOfferingScene
                language={language}
                onBack={() => setScene("intro")}
                onContinue={() => setScene("book")}
                onOpenSanctuary={() => setScene("sanctuary")}
                onRoseAccepted={() => {
                  romanticAudio.playChime("rose");
                  spawnHearts(window.innerWidth / 2, window.innerHeight * 0.45, 10);
                }}
              />
            </motion.div>
          )}

          {scene === "book" && (
            <motion.div
              key="book"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
            >
              <StoryBookScene
                language={language}
                onBackToRose={() => setScene("rose")}
                onContinueToBirthday={() => setScene("cinema")}
              />
            </motion.div>
          )}

          {scene === "cinema" && (
            <motion.div
              key="cinema"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Cinema3DViewer
                language={language}
                musicPlaying={musicPlaying}
                onToggleMusic={handleToggleMusic}
                onBackToBook={() => setScene("book")}
                onContinueToBirthday={() => setScene("birthday")}
              />
            </motion.div>
          )}

          {scene === "birthday" && (
            <motion.div
              key="birthday"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
            >
              <BirthdayScene
                language={language}
                onWishMade={() => {
                  romanticAudio.playChime("wish");
                  spawnHearts(window.innerWidth / 2, window.innerHeight * 0.42, 12);
                }}
                onOpenEnvelope={() => setScene("envelope")}
              />
            </motion.div>
          )}

          {scene === "envelope" && (
            <motion.div
              key="envelope"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
            >
              <EnvelopeScene
                language={language}
                senderName={senderName}
                onOpenSettings={() => setSettingsOpen(true)}
                onEnvelopeOpened={() => {
                  romanticAudio.playChime("envelope");
                  spawnHearts(window.innerWidth / 2, window.innerHeight * 0.45, 10);
                }}
                onRestart={handleRestart}
              />
            </motion.div>
          )}

          {scene === "sanctuary" && (
            <motion.div
              key="sanctuary"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
            >
              <RoseSanctuary3D
                language={language}
                onBack={() => setScene("rose")}
              />
            </motion.div>
          )}

          {scene === "studio" && (
            <motion.div
              key="studio"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
            >
              <KeepsakeStudio
                language={language}
                senderName={senderName}
                onBack={() => setScene("envelope")}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <SettingsModal
        open={settingsOpen}
        language={language}
        senderName={senderName}
        musicPlaying={musicPlaying}
        volume={volume}
        onClose={() => setSettingsOpen(false)}
        onChangeLanguage={setLanguage}
        onChangeSenderName={setSenderName}
        onToggleMusic={handleToggleMusic}
        onChangeVolume={handleChangeVolume}
      />
    </div>
  );
}
