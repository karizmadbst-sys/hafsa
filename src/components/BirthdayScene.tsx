import { useMemo, useState, type CSSProperties } from "react";
import { motion } from "framer-motion";
import { Sparkles, Mail, RotateCcw } from "lucide-react";
import { AnimeHafsa, AnimeChibiPartyGuest } from "./AnimeCharacters";
import { FallingPetals } from "./AmbientEffects";
import type { Language } from "../types";

interface BirthdaySceneProps {
  language: Language;
  onWishMade: () => void;
  onOpenEnvelope: () => void;
}

const BALLOONS = [
  { left: "6%", bottom: "18%", color: "#F6B4C6", dur: "5.2s", delay: "0s" },
  { left: "14%", bottom: "42%", color: "#FFF3F6", dur: "6.4s", delay: "0.7s" },
  { left: "82%", bottom: "36%", color: "#E7C582", dur: "5.8s", delay: "0.3s" },
  { left: "90%", bottom: "16%", color: "#C23B5A", dur: "6.1s", delay: "1.1s" },
  { left: "22%", bottom: "60%", color: "#DF9EB3", dur: "6.9s", delay: "0.5s" },
  { left: "76%", bottom: "64%", color: "#FAD4DF", dur: "5.5s", delay: "0.9s" },
];

export function BirthdayScene({
  language,
  onWishMade,
  onOpenEnvelope,
}: BirthdaySceneProps) {
  const [candlesLit, setCandlesLit] = useState(true);
  const [wishBurst, setWishBurst] = useState(false);
  const isAr = language === "ar";

  const confetti = useMemo(() => {
    const colors = ["#C23B5A", "#F6B4C6", "#C9A461", "#FFFDF9", "#E59BB0"];
    return Array.from({ length: 34 }, (_, i) => {
      const seed = (i * 6133 + 12347) % 104729;
      const r1 = seed / 104729;
      const r2 = ((seed * 13 + 7) % 104729) / 104729;
      const r3 = ((seed * 29 + 19) % 104729) / 104729;
      return {
        id: i,
        left: `${(r1 * 100).toFixed(1)}%`,
        color: colors[i % colors.length],
        width: 6 + (i % 4) * 2.5,
        height: 10 + (i % 3) * 4,
        dur: `${(4.5 + r2 * 4).toFixed(2)}s`,
        delay: `${(-r3 * 6).toFixed(2)}s`,
        cx: `${((r2 - 0.5) * 140).toFixed(0)}px`,
        cr: `${(360 + r3 * 480).toFixed(0)}deg`,
      };
    });
  }, []);

  const handleBlowCandles = () => {
    if (!candlesLit) {
      setCandlesLit(true);
      setWishBurst(false);
      return;
    }
    setCandlesLit(false);
    setWishBurst(true);
    onWishMade();
  };

  return (
    <section className="relative w-full min-h-screen overflow-hidden flex flex-col justify-between bg-gradient-to-b from-[#FFF3F6] via-[#FCE7EE] to-[#F4D5DF] pt-20 pb-8 px-4">
      {/* Confetti & Rose Petals */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-10" aria-hidden="true">
        {confetti.map((c) => (
          <span
            key={c.id}
            className="animate-confetti absolute -top-6 rounded-sm"
            style={
              {
                left: c.left,
                width: `${c.width}px`,
                height: `${c.height}px`,
                backgroundColor: c.color,
                opacity: 0.85,
                "--cdur": c.dur,
                "--cdelay": c.delay,
                "--cx": c.cx,
                "--cr": c.cr,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <FallingPetals count={wishBurst ? 36 : 18} variant="mixed" />

      {/* Floating Animated Balloons */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10" aria-hidden="true">
        {BALLOONS.map((b, i) => (
          <div
            key={i}
            className="animate-balloon absolute"
            style={
              {
                left: b.left,
                bottom: b.bottom,
                "--bdur": b.dur,
                "--bdelay": b.delay,
              } as CSSProperties
            }
          >
            <svg width="56" height="96" viewBox="0 0 56 96" className="drop-shadow-md opacity-90">
              <path d="M28 54 Q24 72 30 94" stroke="#C9A461" strokeWidth="1.2" fill="none" />
              <ellipse cx="28" cy="28" rx="22" ry="26" fill={b.color} stroke="rgba(194,59,90,0.2)" />
              <ellipse cx="20" cy="18" rx="5" ry="9" fill="#FFFFFF" opacity="0.45" transform="rotate(-22 20 18)" />
              <polygon points="24,52 32,52 28,58" fill={b.color} />
            </svg>
          </div>
        ))}
      </div>

      {/* Header Celebration Text */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-20 text-center max-w-3xl mx-auto mt-2 sm:mt-4"
      >
        <p className="text-xs font-medium tracking-wider text-[#8F223D]">
          {isAr ? "احتفال خاص مبكر" : "An Early Celebration"}
        </p>
        <h2 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold text-[#8F223D] mt-2 leading-tight [text-wrap:balance]">
          {isAr
            ? "عيد ميلاد سعيد مقدماً يا حفصة! 🎂❤️"
            : "HAPPY EARLY BIRTHDAY, HAFSA! 🎂❤️"}
        </h2>
        <p className="font-display italic text-xl sm:text-3xl text-[#2D1A22] mt-3 max-w-2xl mx-auto">
          {isAr
            ? "أتمنى أن يكون كل يوم في حياتكِ جميلاً بجمال ابتسامتكِ."
            : "May every day of your life be as beautiful as your smile."}
        </p>
      </motion.div>

      {/* Center Celebration Stage: Chibis + Hafsa + Multi-tier Pink & White Cake */}
      <div className="relative z-20 flex-1 w-full max-w-5xl mx-auto flex flex-col items-center justify-end mt-6">
        <div className="relative w-full flex items-end justify-center gap-2 sm:gap-6 md:gap-10">
          {/* Left Chibi Party Guest */}
          <AnimeChibiPartyGuest
            variant="boy"
            delay={0}
            className="hidden sm:block w-20 md:w-28 mb-4"
          />

          {/* Hafsa in the center smiling & celebrating */}
          <div className="w-36 sm:w-48 md:w-56">
            <AnimeHafsa pose="celebrate" className="w-full h-auto" />
          </div>

          {/* Interactive Pink & White Birthday Cake with Flickering Candles */}
          <div className="relative flex flex-col items-center mb-2">
            <button
              onClick={handleBlowCandles}
              aria-label={candlesLit ? "Blow out candles and make a wish" : "Relight birthday candles"}
              className="group relative cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C23B5A] rounded-2xl"
            >
              <svg viewBox="0 0 220 220" className="w-40 sm:w-52 md:w-60 h-auto drop-shadow-[0_18px_28px_rgba(74,30,48,0.2)]">
                {/* Gold scalloped cake stand */}
                <ellipse cx="110" cy="196" rx="86" ry="14" fill="#C9A461" />
                <ellipse cx="110" cy="192" rx="82" ry="12" fill="#FFFDFB" stroke="#C9A461" strokeWidth="1.5" />
                <rect x="96" y="198" width="28" height="14" rx="4" fill="#C9A461" />
                <ellipse cx="110" cy="212" rx="42" ry="6" fill="#B58F4B" />

                {/* Bottom tier (blush pink with ivory frosting drips) */}
                <rect x="38" y="132" width="144" height="58" rx="14" fill="#F5B8C9" stroke="#DC8FA6" strokeWidth="1.2" />
                <path
                  d="M38 142 Q50 162 62 146 Q74 166 86 146 Q98 164 110 144 Q122 164 134 146 Q146 168 158 146 Q170 162 182 142 L182 136 Q182 128 172 128 L48 128 Q38 128 38 136 Z"
                  fill="#FFFDFB"
                />
                {/* Little gold pearls along bottom */}
                {Array.from({ length: 11 }, (_, idx) => (
                  <circle key={idx} cx={50 + idx * 12} cy={186} r="3.4" fill="#E4C687" />
                ))}

                {/* Top tier (ivory white with rose trim) */}
                <rect x="64" y="84" width="92" height="48" rx="12" fill="#FFFDFB" stroke="#E7C2CE" strokeWidth="1.2" />
                <path
                  d="M64 94 Q75 110 86 96 Q98 112 110 96 Q122 112 134 96 Q145 110 156 94 L156 88 Q156 82 148 82 L72 82 Q64 82 64 88 Z"
                  fill="#FAD0DD"
                />
                {/* Mini crimson roses on top tier */}
                <circle cx="78" cy="128" r="5" fill="#C23B5A" />
                <circle cx="110" cy="128" r="5.5" fill="#C23B5A" />
                <circle cx="142" cy="128" r="5" fill="#C23B5A" />

                {/* 5 Birthday Candles */}
                {[78, 94, 110, 126, 142].map((cx, idx) => (
                  <g key={cx}>
                    <rect
                      x={cx - 3.5}
                      y={46 + (idx % 2) * 3}
                      width="7"
                      height={36 - (idx % 2) * 3}
                      rx="2"
                      fill={idx % 2 === 0 ? "#FFFFFF" : "#F8CBD7"}
                      stroke="#D89AAF"
                      strokeWidth="0.9"
                    />
                    {/* Gold spiral stripe */}
                    <path
                      d={`M${cx - 3.5} ${56 + (idx % 2) * 2} L${cx + 3.5} ${52 + (idx % 2) * 2} M${cx - 3.5} ${68} L${cx + 3.5} ${64}`}
                      stroke="#C9A461"
                      strokeWidth="1.2"
                    />
                    <line x1={cx} y1={46 + (idx % 2) * 3} x2={cx} y2={40 + (idx % 2) * 3} stroke="#4A2E2B" strokeWidth="1.4" />

                    {/* Flickering flame or gentle rising smoke */}
                    {candlesLit ? (
                      <g
                        className="animate-candle-flame"
                        style={{ transformOrigin: `${cx}px ${38 + (idx % 2) * 3}px` }}
                      >
                        <ellipse
                          cx={cx}
                          cy={32 + (idx % 2) * 3}
                          rx="5"
                          ry="9"
                          fill="#FFA63D"
                          opacity="0.92"
                        />
                        <ellipse
                          cx={cx}
                          cy={34 + (idx % 2) * 3}
                          rx="2.6"
                          ry="5.2"
                          fill="#FFF6C4"
                        />
                      </g>
                    ) : (
                      <circle
                        cx={cx}
                        cy={36 + (idx % 2) * 3}
                        r="4"
                        fill="#C8B4BC"
                        className="animate-smoke"
                      />
                    )}
                  </g>
                ))}
              </svg>
            </button>
          </div>

          {/* Right Chibi Party Guest */}
          <AnimeChibiPartyGuest
            variant="girl"
            delay={0.35}
            className="hidden sm:block w-20 md:w-28 mb-4"
          />
        </div>

        {/* Status Message After Making a Wish */}
        <div className="h-7 mt-3 flex items-center justify-center">
          {!candlesLit && (
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-sm font-medium text-[#8F223D] flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-[#C9A461]" />
              <span>
                {isAr
                  ? "أُضيئت أمنياتكِ في السماء يا حفصة! أتمنى أن تتحقق جميعاً ✨"
                  : "Your wish has been sent to the stars, Hafsa! May every dream come true ✨"}
              </span>
            </motion.p>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-3 mt-4">
        <button
          onClick={handleBlowCandles}
          className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FFFDFB] border border-[#C9A461]/50 text-[#2D1A22] text-sm font-medium hover:bg-[#F9EDF1] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
        >
          {candlesLit ? (
            <>
              <Sparkles className="w-4 h-4 text-[#C9A461]" />
              <span>{isAr ? "تمنّي أمنية وأطفئي الشموع" : "Make a Wish & Blow Out Candles"}</span>
            </>
          ) : (
            <>
              <RotateCcw className="w-4 h-4 text-[#8F223D]" />
              <span>{isAr ? "أعيدي إشعال الشموع" : "Relight Candles"}</span>
            </>
          )}
        </button>

        <button
          onClick={onOpenEnvelope}
          className="flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#C23B5A] text-white text-sm font-medium hover:bg-[#A62E4A] transition-colors cursor-pointer whitespace-nowrap shadow-md"
        >
          <Mail className="w-4 h-4" />
          <span>{isAr ? "افتحي المفاجأة الأخيرة" : "Open Final Surprise"}</span>
        </button>
      </div>
    </section>
  );
}
