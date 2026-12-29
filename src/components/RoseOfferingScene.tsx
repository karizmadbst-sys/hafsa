import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, ChevronLeft, ChevronRight, Compass } from "lucide-react";
import { AnimeYoungMan, AnimeHafsa, type BoyPose, type GirlPose } from "./AnimeCharacters";
import { SCENE_ASSETS } from "../data/content";
import { FallingPetals } from "./AmbientEffects";
import type { Language } from "../types";

interface RoseOfferingSceneProps {
  language: Language;
  onBack: () => void;
  onContinue: () => void;
  onOpenSanctuary: () => void;
  onRoseAccepted: () => void;
}

const BEAT_TIMINGS_MS = [
  1100, // 0: Young man enters
  2600, // 1: Walks slowly toward Hafsa (rose hidden behind back)
  1400, // 2: Stops & looks tenderly at her
  1700, // 3: Brings the crimson rose out slowly
  1800, // 4: Kneels on one knee & offers the rose
  1600, // 5: Hafsa is surprised & covers face blushing
  1300, // 6: Rose petals cascade heavily
  1400, // 7: "For the most special girl... Hafsa"
  0,    // 8: Final message + Accept CTA (stays here)
];

export function RoseOfferingScene({
  language,
  onBack,
  onContinue,
  onOpenSanctuary,
  onRoseAccepted,
}: RoseOfferingSceneProps) {
  const [beat, setBeat] = useState(0);
  const [accepted, setAccepted] = useState(false);

  const isAr = language === "ar";

  useEffect(() => {
    if (accepted) return;
    if (beat >= BEAT_TIMINGS_MS.length - 1) return;
    const delay = BEAT_TIMINGS_MS[beat];
    if (!delay) return;

    const timer = window.setTimeout(() => {
      setBeat((b) => Math.min(b + 1, BEAT_TIMINGS_MS.length - 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [beat, accepted]);

  const handleAccept = () => {
    setAccepted(true);
    setBeat(8);
    onRoseAccepted();
  };

  // Compute articulated character poses directly from the 10-step story beat
  const boyPose: BoyPose = accepted
    ? "accepted"
    : beat <= 0
      ? "walk"
      : beat === 1
        ? "walk"
        : beat === 2
          ? "stand"
          : beat === 3
            ? "reveal"
            : "kneel";

  const girlPose: GirlPose = accepted
    ? "accepted"
    : beat >= 5
      ? "surprise"
      : "idle";

  const captionList: Array<{ en: string; ar: string }> = [
    { en: "In a quiet golden conservatory...", ar: "في غرفة دافئة مضاءة بالذهب والورود..." },
    { en: "He steps closer, hiding a secret behind his back.", ar: "يتقدم بهدوء، يخفي سراً جميلاً خلف ظهره." },
    { en: "He stops before her, looking softly into her eyes.", ar: "يقف أمامها وينظر إليها بلطف وصدق." },
    { en: "Slowly, he reveals a single crimson rose.", ar: "ببطء، يُخرج الوردة الحمراء من خلف ظهره." },
    { en: "Down on one knee, he offers it to Hafsa.", ar: "ينزل على ركبة واحدة ويقدّم لها الوردة." },
    { en: "A sweet surprise lights up her face.", ar: "تتفاجأ بلطف وتضع يديها على وجهها خجلاً." },
    { en: "Petals fall like quiet music all around them.", ar: "تتساقط بتلات الورود حولهما كالموسيقى الهادئة." },
    { en: "For the most special girl... Hafsa ❤️", ar: "لأميز وأغلى فتاة... حفصة ❤️" },
    { en: "For the most special girl... Hafsa ❤️", ar: "لأميز وأغلى فتاة... حفصة ❤️" },
  ];

  return (
    <section className="relative w-full min-h-screen overflow-hidden flex flex-col justify-between bg-[#26141F]">
      {/* Warm Candlelit Rose Room Background */}
      <div className="absolute inset-0">
        <img
          src={SCENE_ASSETS.roseRoom}
          alt="Warm romantic candlelit conservatory room with crimson roses and golden hour windows"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(36,16,28,0.48) 0%, rgba(42,18,30,0.16) 42%, rgba(28,12,20,0.78) 100%)",
          }}
        />
      </div>

      {/* Intense rose petal cascade starts at step 6+ (or when accepted) */}
      {(beat >= 6 || accepted) && (
        <FallingPetals count={accepted ? 42 : 30} variant="rose" className="z-20" />
      )}

      {/* Top Caption / Cinematic Subtitle Band */}
      <div className="relative z-30 pt-20 sm:pt-24 px-4 flex flex-col items-center text-center">
        <AnimatePresence mode="wait">
          {beat >= 7 || accepted ? (
            <motion.div
              key="headline"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-3xl"
            >
              <h2 className="font-display text-3xl sm:text-5xl md:text-6xl font-semibold text-[#FFF7F9] drop-shadow-[0_4px_20px_rgba(24,8,16,0.8)] [text-wrap:balance]">
                {isAr ? "لأميز وأغلى فتاة... حفصة ❤️" : "For the most special girl... Hafsa ❤️"}
              </h2>
              <AnimatePresence>
                {(beat >= 8 || accepted) && (
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.25 }}
                    className="mt-3 text-base sm:text-xl text-[#FCE5EC] max-w-2xl mx-auto leading-relaxed drop-shadow-[0_2px_12px_rgba(24,8,16,0.85)]"
                  >
                    {accepted
                      ? isAr
                        ? "حفصة فرحت بالوردة وهي الآن في يديها! حان وقت قراءة قصتكِ 🌹❤️"
                        : "Hafsa happily took the rose in her hands! Now let us open your story book 🌹❤️"
                      : isAr
                        ? "هل تقبلين هذه الوردة الصغيرة كرمز لمفاجأة عيد ميلاد جميلة؟ 🌹"
                        : "Would you accept this little flower as a symbol of a beautiful birthday surprise? 🌹"}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.p
              key={`beat-${beat}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.45 }}
              className="font-display italic text-xl sm:text-3xl text-[#FFF5F7] drop-shadow-[0_3px_14px_rgba(24,8,16,0.85)] max-w-2xl"
            >
              {isAr ? captionList[beat].ar : captionList[beat].en}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Main Animated Stage — Locked LTR coordinates so boy walks left-to-right & rose always reaches Hafsa */}
      <div
        dir="ltr"
        className="relative z-20 flex-1 w-full flex items-end justify-center pb-5 sm:pb-9 px-2"
      >
        <div className="relative w-full max-w-[680px] h-[270px] sm:h-[360px] md:h-[420px] flex items-end justify-center">
          {/* Soft golden spotlight glow between them when the rose is offered */}
          <motion.div
            className="pointer-events-none absolute left-1/2 bottom-10 -translate-x-1/2 w-[300px] sm:w-[440px] h-[220px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(255, 214, 153, 0.36) 0%, rgba(235, 118, 148, 0.16) 45%, transparent 72%)",
            }}
            animate={{
              opacity: beat >= 3 ? 1 : 0.25,
              scale: accepted ? 1.25 : beat >= 4 ? 1.08 : 0.9,
            }}
            transition={{ duration: 1.0 }}
          />

          {/* Shared floor-anchored stage row */}
          <div className="relative flex items-end justify-center w-full h-full">
            {/* Young Man enters from left -> walks smoothly right to exact stopping spot beside Hafsa */}
            <motion.div
              className="w-[170px] sm:w-[225px] md:w-[260px] shrink-0 -mr-10 sm:-mr-14 z-20"
              initial={{ x: -160, opacity: 0 }}
              animate={{
                x: beat === 0 ? -120 : beat === 1 ? -10 : 12,
                opacity: 1,
              }}
              transition={{
                x: { duration: beat === 1 ? 2.4 : 0.85, ease: [0.25, 0.1, 0.25, 1] },
                opacity: { duration: 0.7 },
              }}
            >
              <AnimeYoungMan pose={boyPose} className="w-full h-auto block" />
            </motion.div>

            {/* Hafsa standing gracefully on right side on exact same ground line */}
            <motion.div
              className="w-[158px] sm:w-[210px] md:w-[242px] shrink-0 z-10"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            >
              <AnimeHafsa pose={girlPose} className="w-full h-auto block" />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Controls & Timeline Strip */}
      <div className="relative z-30 pb-6 px-4 flex flex-col items-center gap-3">
        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {beat >= 8 && !accepted && (
            <button
              onClick={handleAccept}
              className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C23B5A] text-white text-sm font-medium shadow-lg hover:bg-[#a92f4c] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Heart className="w-4 h-4 fill-white" />
              <span>{isAr ? "أقبل الوردة" : "Accept the Rose"}</span>
            </button>
          )}

          <button
            onClick={onOpenSanctuary}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1f101a]/80 border border-[#e5cea0]/35 text-[#e5cea0] text-xs font-medium hover:bg-[#321929] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{isAr ? "مشاهدة الوردة ثلاثية الأبعاد" : "3D Rose Sanctuary"}</span>
          </button>
        </div>

        {/* Left Previous / Center Progress Dots / Right Next navigation bar */}
        <div
          dir="ltr"
          className={`w-full max-w-4xl flex items-center gap-2 sm:gap-4 ${
            accepted ? "justify-between" : "justify-center"
          }`}
        >
          {accepted && (
            <motion.button
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4 }}
              onClick={onBack}
              className="flex items-center gap-1 sm:gap-1.5 px-3.5 sm:px-5 py-2 rounded-full bg-[#1f101a]/85 border border-white/25 text-[#fff4f7] text-xs sm:text-sm font-medium shadow-md hover:bg-[#321929] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{isAr ? "السابق" : "Previous"}</span>
            </motion.button>
          )}

          <div className="flex items-center gap-1 sm:gap-1.5" aria-label="Scene progress">
            {BEAT_TIMINGS_MS.map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  setBeat(i);
                  if (i < 8) setAccepted(false);
                }}
                aria-label={`Jump to step ${i + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === beat
                    ? "w-5 sm:w-6 bg-[#e5cea0]"
                    : i < beat
                      ? "w-1.5 sm:w-2 bg-[#C23B5A]"
                      : "w-1.5 sm:w-2 bg-white/30 hover:bg-white/55"
                }`}
              />
            ))}
          </div>

          {accepted && (
            <motion.button
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4 }}
              onClick={onContinue}
              className="flex items-center gap-1 sm:gap-1.5 px-3.5 sm:px-5 py-2 rounded-full bg-[#FFFDFB] text-[#2D1A22] text-xs sm:text-sm font-semibold shadow-lg hover:bg-[#F9EDF1] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{isAr ? "التالي" : "Next"}</span>
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </div>
    </section>
  );
}
