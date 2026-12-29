import { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { CINEMA_SCENES } from "../data/content";
import { buildCinemaScene, type BuiltCinemaScene } from "../three/romanticScenes";
import { romanticAudio } from "../utils/romanticAudio";
import type { CinemaSceneId, Language } from "../types";

interface Cinema3DViewerProps {
  language: Language;
  musicPlaying: boolean;
  onToggleMusic: () => void;
  onBackToBook: () => void;
  onContinueToBirthday: () => void;
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    return /swiftshader|llvmpipe|software|mesa offscreen|subzero/i.test(rendererStr);
  } catch {
    return false;
  }
}

export function Cinema3DViewer({
  language,
  musicPlaying,
  onBackToBook,
  onContinueToBirthday,
}: Cinema3DViewerProps) {
  const isAr = language === "ar";
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [activeSceneId, setActiveSceneId] = useState<CinemaSceneId>("sakura");
  const [isPlaying, setIsPlaying] = useState(true);
  const [cameraMode, setCameraMode] = useState<"cinematic" | "orbit">("cinematic");
  const [lineIndex, setLineIndex] = useState(0);
  const [interactionHintVisible, setInteractionHintVisible] = useState(true);
  const [sceneTransitioning, setSceneTransitioning] = useState(false);
  const [danceState, setDanceState] = useState<"asking" | "refused" | "accepted">("asking");
  const [refusalCount, setRefusalCount] = useState(0);
  const [sakuraState, setSakuraState] = useState<"asking" | "refused" | "accepted">("asking");
  const [sakuraRefusalCount, setSakuraRefusalCount] = useState(0);
  const [sakuraMetReady, setSakuraMetReady] = useState(false);
  const [autoJourneyActive, setAutoJourneyActive] = useState(false);

  const isPlayingRef = useRef(isPlaying);
  const cameraModeRef = useRef(cameraMode);
  const sfxEnabledRef = useRef(true);
  const danceStateRef = useRef(danceState);
  const sakuraStateRef = useRef(sakuraState);
  const builtRef = useRef<BuiltCinemaScene | null>(null);
  const elapsedRef = useRef(0);
  const sceneTimeRef = useRef(0);
  const lineIndexRef = useRef(0);
  const lastUiSyncRef = useRef(0);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const autoJourneyRef = useRef(false);
  const autoElapsedRef = useRef(0);
  const autoTriggeredRef = useRef(false);
  const switchTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const switchSceneRef = useRef<(nextId: CinemaSceneId, keepAuto?: boolean) => void>(() => {});

  const clearTransitionTimers = useCallback(() => {
    if (switchTimerRef.current !== null) {
      window.clearTimeout(switchTimerRef.current);
      switchTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTransitionTimers();
    };
  }, [clearTransitionTimers]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    danceStateRef.current = danceState;
    if (activeSceneId === "dance") {
      builtRef.current?.setState?.(danceState);
    }
  }, [danceState, activeSceneId]);

  useEffect(() => {
    sakuraStateRef.current = sakuraState;
    if (activeSceneId === "sakura") {
      builtRef.current?.setState?.(sakuraState);
    }
  }, [sakuraState, activeSceneId]);

  // Show the walk invitation right after they walk up and meet under the sakura trees
  useEffect(() => {
    if (activeSceneId !== "sakura") {
      setSakuraMetReady(false);
      return;
    }
    setSakuraMetReady(false);
    const timer = window.setTimeout(() => {
      setSakuraMetReady(true);
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [activeSceneId]);

  const activeIdx = CINEMA_SCENES.findIndex((s) => s.id === activeSceneId);
  const meta = CINEMA_SCENES[activeIdx >= 0 ? activeIdx : 0];
  const currentLine = meta.lines[Math.min(lineIndex, meta.lines.length - 1)];

  // Rain ambience strictly synced to One Umbrella scene; Italian mandolin melody synced to Italian Dance scene
  useEffect(() => {
    const shouldRain =
      activeSceneId === "umbrella" && isPlaying && musicPlaying;
    romanticAudio.setRainAmbience(shouldRain);
    romanticAudio.setMusicMood(activeSceneId === "dance" ? "italian" : "default");
    return () => {
      romanticAudio.setRainAmbience(false);
      romanticAudio.setMusicMood("default");
    };
  }, [activeSceneId, isPlaying, musicPlaying]);

  // Smooth fade cue when switching between the 6 3D scenes
  const switchScene = useCallback(
    (nextId: CinemaSceneId, keepAuto = false) => {
      clearTransitionTimers();
      autoTriggeredRef.current = true;
      if (!keepAuto) {
        autoJourneyRef.current = false;
        setAutoJourneyActive(false);
      }
      setSceneTransitioning(true);
      switchTimerRef.current = window.setTimeout(() => {
        switchTimerRef.current = null;
        autoElapsedRef.current = 0;
        autoTriggeredRef.current = false;
        setActiveSceneId(nextId);
        setLineIndex(0);
        lineIndexRef.current = 0;
        setCameraMode("cinematic");
        setIsPlaying(true);
        setInteractionHintVisible(true);
        setDanceState("asking");
        setRefusalCount(0);
        setSakuraState("asking");
        setSakuraRefusalCount(0);
        setSakuraMetReady(false);
      }, 140);
      fadeTimerRef.current = window.setTimeout(() => {
        fadeTimerRef.current = null;
        setSceneTransitioning(false);
      }, 460);
    },
    [clearTransitionTimers]
  );

  useEffect(() => {
    switchSceneRef.current = switchScene;
  }, [switchScene]);

  const handlePrev = useCallback(() => {
    if (activeIdx <= 0) {
      onBackToBook();
      return;
    }
    switchScene(CINEMA_SCENES[activeIdx - 1].id);
  }, [activeIdx, onBackToBook, switchScene]);

  const handleNext = useCallback(() => {
    if (activeIdx >= CINEMA_SCENES.length - 1) {
      onContinueToBirthday();
      return;
    }
    switchScene(CINEMA_SCENES[activeIdx + 1].id);
  }, [activeIdx, onContinueToBirthday, switchScene]);

  const handleAcceptDance = useCallback(() => {
    setDanceState("accepted");
    setCameraMode("cinematic");
    setIsPlaying(true);
    setInteractionHintVisible(false);
    builtRef.current?.setState?.("accepted");
    if (sfxEnabledRef.current) {
      romanticAudio.playChime("rose");
    }
  }, []);

  const handleRefuseDance = useCallback(() => {
    setDanceState("refused");
    setRefusalCount((c) => c + 1);
    setIsPlaying(true);
    builtRef.current?.setState?.("refused");
    if (sfxEnabledRef.current) {
      romanticAudio.playSceneEffect("petal");
    }
  }, []);

  const handleAcceptSakuraWalk = useCallback(() => {
    sakuraStateRef.current = "accepted";
    setSakuraState("accepted");
    setCameraMode("cinematic");
    setIsPlaying(true);
    setInteractionHintVisible(false);
    builtRef.current?.setState?.("accepted");
    if (sfxEnabledRef.current) {
      romanticAudio.playChime("rose");
    }
    // Start frame-driven automatic cinematic journey: Sakura walk -> Moonlight Walk -> Italian Dance
    autoJourneyRef.current = true;
    autoElapsedRef.current = 0;
    autoTriggeredRef.current = false;
    setAutoJourneyActive(true);
  }, []);

  const handleRefuseSakuraWalk = useCallback(() => {
    setSakuraState("refused");
    setSakuraRefusalCount((c) => c + 1);
    setIsPlaying(true);
    builtRef.current?.setState?.("refused");
    if (sfxEnabledRef.current) {
      romanticAudio.playSceneEffect("petal");
    }
  }, []);

  const handleInteract = useCallback(() => {
    setInteractionHintVisible(false);
    const built = builtRef.current;
    if (!built) return;
    built.triggerInteract(elapsedRef.current);
    if (!sfxEnabledRef.current) return;
    if (activeSceneId === "fireworks") {
      romanticAudio.playFireworkPop();
    } else if (activeSceneId === "wish") {
      romanticAudio.playSceneEffect("lantern");
    } else if (activeSceneId === "sakura") {
      romanticAudio.playSceneEffect("petal");
    } else if (activeSceneId === "umbrella") {
      romanticAudio.playSceneEffect("umbrella");
    } else {
      romanticAudio.playSceneEffect("sparkle");
    }
  }, [activeSceneId]);

  // Keyboard shortcuts for smooth desktop navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === "ArrowRight") {
        handleNext();
      } else if (e.code === "ArrowLeft") {
        handlePrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNext, handlePrev]);

  // Main Three.js lifecycle: rebuild cleanly on activeSceneId or replayCount
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    // Detect software GL using a tiny probe context before creating renderer
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement("canvas");
      const probeGl =
        probeCanvas.getContext("webgl2") || probeCanvas.getContext("webgl");
      if (probeGl) {
        isSoftwareGl = detectSoftwareGl(probeGl);
      }
    } catch {
      isSoftwareGl = false;
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Check actual context renderer string too
    const actualGl = renderer.getContext();
    if (!isSoftwareGl && detectSoftwareGl(actualGl)) {
      isSoftwareGl = true;
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
    }

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);

    const onFireworkSound = () => {
      if (sfxEnabledRef.current && isPlayingRef.current) {
        romanticAudio.playFireworkPop();
      }
    };

    const built = buildCinemaScene(activeSceneId, isSoftwareGl, onFireworkSound);
    if (activeSceneId === "dance") {
      built.setState?.(danceStateRef.current);
    } else if (activeSceneId === "sakura") {
      built.setState?.(sakuraStateRef.current);
    }
    builtRef.current = built;

    // Shared RoomEnvironment for crisp reflections & character fabric shading
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    built.scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    camera.position.copy(built.camPos);
    camera.lookAt(built.camTarget);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 15.5;
    controls.maxPolarAngle =
      activeSceneId === "wish" || activeSceneId === "fireworks"
        ? Math.PI * 0.88
        : Math.PI * 0.72;
    controls.minPolarAngle = 0.14;
    controls.target.copy(built.camTarget);
    controls.update();

    const handleControlStart = () => {
      if (cameraModeRef.current !== "orbit") {
        cameraModeRef.current = "orbit";
        setCameraMode("orbit");
      }
    };
    controls.addEventListener("start", handleControlStart);

    // Pointer click vs drag detection for scene interaction
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const start = pointerDownPosRef.current;
      pointerDownPosRef.current = null;
      if (!start) return;
      const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (dist < 6) {
        handleInteract();
      }
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    // Handle container resizing cleanly
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cw = Math.max(entry.contentRect.width, 1);
        const ch = Math.max(entry.contentRect.height, 1);
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch, false);
      }
    });
    resizeObserver.observe(container);

    // Reset animation clocks
    elapsedRef.current = 0;
    sceneTimeRef.current = 0;
    lineIndexRef.current = 0;
    lastUiSyncRef.current = 0;

    // Warm-up single frame immediately
    built.update(0.016, 0, 0);
    renderer.render(built.scene, camera);

    let disposed = false;
    let rafId = 0;
    let fallbackTimer = 0;
    let prevNow = performance.now();
    const duration = meta.durationSec;
    const isWebGL2 = typeof WebGL2RenderingContext !== "undefined" && actualGl instanceof WebGL2RenderingContext;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      if (isWebGL2) {
        const gl2 = actualGl as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl2.flush();
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(sync);
              return;
            }
            const status = gl2.clientWaitSync(sync, 0, 0);
            if (
              status === gl2.ALREADY_SIGNALED ||
              status === gl2.CONDITION_SATISFIED
            ) {
              gl2.deleteSync(sync);
              fallbackTimer = window.setTimeout(cb, 80);
            } else {
              fallbackTimer = window.setTimeout(poll, 16);
            }
          };
          fallbackTimer = window.setTimeout(poll, 16);
          return;
        }
      }
      fallbackTimer = window.setTimeout(cb, 80);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - prevNow) / 1000, 0.05);
      prevNow = now;

      if (isPlayingRef.current) {
        elapsedRef.current += rawDt;
        sceneTimeRef.current += rawDt;
        built.update(rawDt, elapsedRef.current, sceneTimeRef.current);

        // Automatic romantic journey progression synced directly to playback time:
        // Sakura walk (5.0s) -> Moonlight bridge (7.5s) -> stops at Italian Dance invitation
        if (autoJourneyRef.current && !autoTriggeredRef.current) {
          if (activeSceneId === "sakura" && sakuraStateRef.current === "accepted") {
            autoElapsedRef.current += rawDt;
            if (autoElapsedRef.current >= 5.0) {
              autoTriggeredRef.current = true;
              switchSceneRef.current("moonlight", true);
            }
          } else if (activeSceneId === "moonlight") {
            autoElapsedRef.current += rawDt;
            if (autoElapsedRef.current >= 7.5) {
              autoTriggeredRef.current = true;
              switchSceneRef.current("dance", false);
            }
          }
        }

        // Throttled React HUD subtitle & progress update
        if (now - lastUiSyncRef.current > 240) {
          lastUiSyncRef.current = now;
          const looped = sceneTimeRef.current % duration;
          const nextLine = Math.min(
            meta.lines.length - 1,
            Math.floor((looped / duration) * meta.lines.length)
          );
          if (nextLine !== lineIndexRef.current) {
            lineIndexRef.current = nextLine;
            setLineIndex(nextLine);
          }
        }
      }

      if (cameraModeRef.current === "cinematic") {
        const lambda = 3.2;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          built.camPos.x,
          lambda,
          rawDt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          built.camPos.y,
          lambda,
          rawDt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          built.camPos.z,
          lambda,
          rawDt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          built.camTarget.x,
          lambda,
          rawDt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          built.camTarget.y,
          lambda,
          rawDt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          built.camTarget.z,
          lambda,
          rawDt
        );
      }

      controls.update();
      if (camera.position.y < 0.28) {
        camera.position.y = 0.28;
      }
      renderer.render(built.scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fallbackTimer);
      resizeObserver.disconnect();
      controls.removeEventListener("start", handleControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      built.scene.environment = null;
      envTarget.dispose();
      built.dispose();
      builtRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [activeSceneId, meta.durationSec, meta.lines.length, handleInteract]);

  return (
    <section
      aria-label={isAr ? meta.titleAr : meta.titleEn}
      className="relative w-full h-screen min-h-[560px] overflow-hidden bg-[#120d1a] select-none"
    >
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full cursor-pointer"
      />

      {/* Soft cinematic transition veil */}
      <div
        className={`pointer-events-none absolute inset-0 bg-[#120a18] transition-opacity duration-300 z-10 ${
          sceneTransitioning ? "opacity-75" : "opacity-0"
        }`}
      />

      {/* Bottom gradient vignette for crisp subtitle legibility (leaves sky/sun/moon completely unobstructed; no blur over WebGL) */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 z-10"
        style={{
          background:
            "linear-gradient(0deg, rgba(12,8,20,0.88) 0%, rgba(12,8,20,0.42) 52%, rgba(12,8,20,0) 100%)",
        }}
      />

      {/* Bottom Stack: clear readable subtitle + invitation card (when active) + always-visible Left (Previous / السابق) & Right (Next / التالي) */}
      <div className="absolute inset-x-0 bottom-4 sm:bottom-6 z-30 flex flex-col items-center gap-2.5 px-3 sm:px-6 pointer-events-none">
        {/* Bottom-centered clear subtitle caption (hidden while the matching Yes/No card already displays the prompt) */}
        {!(
          (activeSceneId === "sakura" && sakuraMetReady && sakuraState !== "accepted") ||
          (activeSceneId === "dance" && danceState !== "accepted")
        ) && (
          <div
            className="max-w-2xl w-auto rounded-2xl border border-white/15 px-5 py-2.5 text-center shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
            style={{ backgroundColor: "rgba(18, 11, 26, 0.78)" }}
          >
            <p className="text-xs font-medium tracking-wide text-[#F4D9A6]">
              {isAr ? meta.titleAr : meta.titleEn}
            </p>

            <p
              className={`mt-1 text-[15px] sm:text-lg font-medium leading-relaxed text-[#FFFFFF] drop-shadow-[0_1px_6px_rgba(0,0,0,0.75)] transition-opacity duration-500 ${
                isAr ? "font-arabic" : "font-display italic"
              }`}
            >
              {activeSceneId === "sakura"
                ? !sakuraMetReady
                  ? isAr
                    ? "يلتقيان تحت أزهار الكرز المتساقطة..."
                    : "They walk toward each other beneath falling cherry blossoms..."
                  : isAr
                    ? "يمشيان معاً بسعادة تحت أزهار الكرز المتساقطة ❤️"
                    : "Walking side by side happily beneath the drifting sakura petals ❤️"
                : activeSceneId === "dance"
                  ? isAr
                    ? "متقاربان وسط أضواء إيطاليا الدافئة... أجمل رقصة إيطالية لكِ يا حفصة ❤️"
                    : "Held close under warm Italian piazza lights — a dance just for Hafsa ❤️"
                  : isAr
                    ? currentLine.ar
                    : currentLine.en}
            </p>

            {autoJourneyActive && (activeSceneId === "sakura" || activeSceneId === "moonlight") && (
              <p className="mt-1 text-[11px] text-[#F4D9A6]/90">
                {isAr
                  ? activeSceneId === "sakura"
                    ? "الانتقال التلقائي إلى نزهة تحت القمر ثم مشهد الرقصة..."
                    : "الانتقال التلقائي إلى مشهد الرقصة الإيطالية..."
                  : activeSceneId === "sakura"
                    ? "Auto-continuing to Moonlight Walk, then Italian Dance..."
                    : "Auto-continuing to the Italian Dance scene..."}
              </p>
            )}

            {!autoJourneyActive && interactionHintVisible && activeSceneId !== "dance" && activeSceneId !== "sakura" && (
              <p className="mt-1 text-[11px] text-white/75">
                {isAr
                  ? "اضغطي على المشهد للتفاعل أو اسحبي لتدوير الكاميرا"
                  : "Tap scene to interact · Drag to orbit camera"}
              </p>
            )}
          </div>
        )}

        {/* Interactive Sakura Walk Invitation Choice (Yes / No) — appears once they meet */}
        {activeSceneId === "sakura" && sakuraMetReady && sakuraState !== "accepted" && (
          <div
            className="pointer-events-auto flex flex-col items-center gap-2.5 rounded-2xl border border-[#F5B8C9]/60 px-4 sm:px-6 py-3 shadow-[0_14px_38px_rgba(0,0,0,0.5)] max-w-md w-full text-center"
            style={{ backgroundColor: "rgba(32, 18, 30, 0.90)" }}
          >
            <p className="text-sm sm:text-base font-medium text-[#FFF6F9]">
              {sakuraState === "asking"
                ? isAr
                  ? "هل تخرجين معي نتمشّى؟ 🌸"
                  : "Will you go for a walk with me? 🌸"
                : isAr
                  ? sakuraRefusalCount >= 2
                    ? "أنتظركِ بكل حب... هل نتمشّى معاً؟"
                    : "جولة لطيفة فقط تحت أزهار الكرز، هل توافقين؟"
                  : sakuraRefusalCount >= 2
                    ? "Waiting warmly for you — shall we walk together?"
                    : "Just a sweet stroll under the cherry blossoms?"}
            </p>
            <div className="flex items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={handleAcceptSakuraWalk}
                className="flex-1 h-10 rounded-full px-4 text-sm font-semibold bg-[#C23B5A] text-white hover:bg-[#D6496A] border border-[#F5B8C9]/50 shadow-md cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
              >
                {isAr ? "نعم، لنتمشّى" : "Yes, let's walk"}
              </button>
              <button
                type="button"
                onClick={handleRefuseSakuraWalk}
                className="flex-1 h-10 rounded-full px-4 text-sm font-medium text-[#FFF6F9] border border-white/25 hover:bg-white/10 cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
              >
                {isAr ? "لا، ليس الآن" : "No, not now"}
              </button>
            </div>
          </div>
        )}

        {/* Interactive Dance Invitation Choice (Accept / Refuse) — solid/rgba surface, zero backdrop-blur */}
        {activeSceneId === "dance" && danceState !== "accepted" && (
          <div
            className="pointer-events-auto flex flex-col items-center gap-2.5 rounded-2xl border border-[#EBD29D]/55 px-4 sm:px-6 py-3 shadow-[0_14px_38px_rgba(0,0,0,0.55)] max-w-md w-full text-center"
            style={{ backgroundColor: "rgba(26, 15, 36, 0.92)" }}
          >
            <p className="text-sm sm:text-base font-medium text-[#FFF6F9]">
              {danceState === "asking"
                ? isAr
                  ? "هل تقبلين الرقصة الإيطالية معي؟ 🇮🇹💃🕺"
                  : "Will you accept this Italian dance? 🇮🇹💃🕺"
                : isAr
                  ? refusalCount >= 2
                    ? "أنتظركِ بكل حب... هل نرقص الرقصة الإيطالية؟"
                    : "سأطلب بلطف مجدداً: هل تقبلين الرقصة الإيطالية؟"
                  : refusalCount >= 2
                    ? "I will wait warmly — shall we dance the Italian waltz?"
                    : "Asking once more with a smile: will you dance?"}
            </p>
            <div className="flex items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={handleAcceptDance}
                className="flex-1 h-10 rounded-full px-4 text-sm font-semibold bg-[#C23B5A] text-white hover:bg-[#D6496A] border border-[#F5B8C9]/50 shadow-md cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
              >
                {isAr ? "نعم، أقبل الرقصة" : "Yes, let's dance"}
              </button>
              <button
                type="button"
                onClick={handleRefuseDance}
                className="flex-1 h-10 rounded-full px-4 text-sm font-medium text-[#FFF6F9] border border-white/25 hover:bg-white/10 cursor-pointer transition-transform active:scale-95 whitespace-nowrap"
              >
                {isAr ? "لا، ليس الآن" : "No, not now"}
              </button>
            </div>
          </div>
        )}

        {/* Always-visible Left (Previous / السابق) & Right (Next / التالي) navigation row */}
        <div
          dir="ltr"
          className="pointer-events-auto w-full max-w-4xl flex items-center justify-between gap-2 sm:gap-4"
        >
          {/* Left Button: Previous / السابق */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label={
              activeIdx <= 0
                ? isAr
                  ? "السابق: العودة إلى الكتاب"
                  : "Previous: Back to Book"
                : isAr
                  ? `السابق: ${CINEMA_SCENES[activeIdx - 1].titleAr}`
                  : `Previous: ${CINEMA_SCENES[activeIdx - 1].titleEn}`
            }
            className="flex items-center gap-1.5 rounded-full h-10 sm:h-11 px-4 sm:px-6 text-sm font-semibold text-[#FFF6F9] border border-[#EBD29D]/55 hover:border-[#F5E2BC] shadow-[0_8px_24px_rgba(0,0,0,0.45)] cursor-pointer whitespace-nowrap transition-transform active:scale-95"
            style={{ backgroundColor: "rgba(28, 17, 36, 0.92)" }}
          >
            <ChevronLeft className="w-4 h-4 text-[#EBD29D]" />
            <span>{isAr ? "السابق" : "Previous"}</span>
          </button>

          {/* Center: progress dots */}
          <div
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 border border-white/15"
            style={{ backgroundColor: "rgba(22, 13, 30, 0.80)" }}
          >
            {CINEMA_SCENES.map((s) => {
              const active = s.id === activeSceneId;
              return (
                <span
                  key={s.id}
                  className={`rounded-full transition-all duration-300 ${
                    active ? "w-5 h-1.5" : "w-1.5 h-1.5 opacity-45"
                  }`}
                  style={{
                    backgroundColor: active ? s.accentHex : "#FFFFFF",
                  }}
                />
              );
            })}
          </div>

          {/* Right Button: Next / التالي */}
          <button
            type="button"
            onClick={handleNext}
            aria-label={
              activeIdx >= CINEMA_SCENES.length - 1
                ? isAr
                  ? "التالي: الاحتفال بعيد الميلاد"
                  : "Next: Birthday Celebration"
                : isAr
                  ? `التالي: ${CINEMA_SCENES[activeIdx + 1].titleAr}`
                  : `Next: ${CINEMA_SCENES[activeIdx + 1].titleEn}`
            }
            className="flex items-center gap-1.5 rounded-full h-10 sm:h-11 px-4 sm:px-6 text-sm font-semibold bg-[#EBD29D] text-[#1D1120] hover:bg-[#F5E2BC] shadow-[0_8px_24px_rgba(0,0,0,0.45)] cursor-pointer whitespace-nowrap transition-transform active:scale-95"
          >
            <span>{isAr ? "التالي" : "Next"}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
