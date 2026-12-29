import { motion } from "framer-motion";
import { Heart, Volume2 } from "lucide-react";
import { SCENE_ASSETS } from "../data/content";
import { FallingPetals, TwinklingStars } from "./AmbientEffects";
import type { Language } from "../types";

interface IntroCoverSceneProps {
  language: Language;
  onOpenSurprise: (enableMusic: boolean) => void;
  onSwitchLanguage: (lang: Language) => void;
}

export function IntroCoverScene({
  language,
  onOpenSurprise,
  onSwitchLanguage,
}: IntroCoverSceneProps) {
  const isAr = language === "ar";

  return (
    <section className="relative w-full min-h-screen overflow-hidden flex flex-col items-center justify-center px-6 py-20 bg-[#1B1019]">
      {/* Full-bleed dreamy cherry blossom courtyard backdrop */}
      <div className="absolute inset-0">
        <img
          src={SCENE_ASSETS.coverGarden}
          alt="Twilight cherry blossom garden courtyard with glowing lanterns"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 48%, rgba(42, 18, 30, 0.42) 0%, rgba(24, 10, 20, 0.72) 100%)",
          }}
        />
      </div>

      <TwinklingStars count={32} />
      <FallingPetals count={22} variant="sakura" />

      {/* Quiet language switcher at top right */}
      <div className="fixed top-5 right-5 z-30 flex items-center gap-1 p-1 rounded-full bg-[#1b1019]/70 border border-[#e5cea0]/30">
        <button
          onClick={() => onSwitchLanguage("en")}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
            language === "en" ? "bg-[#e5cea0] text-[#1b1019]" : "text-[#fff5f8] hover:text-[#e5cea0]"
          }`}
        >
          EN
        </button>
        <button
          onClick={() => onSwitchLanguage("ar")}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
            language === "ar" ? "bg-[#e5cea0] text-[#1b1019]" : "text-[#fff5f8] hover:text-[#e5cea0]"
          }`}
        >
          عربي
        </button>
      </div>

      {/* Centered Cinematic Opening Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-30 max-w-2xl text-center flex flex-col items-center"
      >
        <p className="text-xs sm:text-sm font-medium tracking-widest text-[#EBD29D] mb-4">
          {isAr ? "هدية رقمية خاصة" : "A Birthday Surprise for Hafsa"}
        </p>

        <h1 className="font-display text-4xl sm:text-6xl md:text-[64px] font-semibold text-[#FFF8FA] leading-[1.12] drop-shadow-[0_4px_24px_rgba(18,6,14,0.75)] [text-wrap:balance]">
          {isAr
            ? "شيءٌ مميز ينتظركِ يا حفصة... ❤️"
            : "Something special is waiting for you, Hafsa... ❤️"}
        </h1>

        <div className="w-16 h-px bg-[#E5CEA0]/80 my-7" />

        <p className="text-sm sm:text-base text-[#FCEAF0] max-w-lg leading-relaxed mb-9">
          {isAr
            ? "قصة تفاعلية قصيرة تشبه مشاهد الأنمي الهادئة، أُعدّت بحب لترسم ابتسامة قبل يوم ميلادكِ."
            : "A quiet interactive anime story prepared with love to bring a smile before your special day arrives."}
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-3.5">
          <button
            onClick={() => onOpenSurprise(true)}
            className="flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#C23B5A] text-white text-base font-medium shadow-[0_10px_30px_rgba(194,59,90,0.45)] hover:bg-[#A82E4B] transition-all cursor-pointer whitespace-nowrap"
          >
            <Heart className="w-4 h-4 fill-white" />
            <span>{isAr ? "افتحي المفاجأة" : "Open Your Surprise"}</span>
          </button>

          <button
            onClick={() => onOpenSurprise(false)}
            className="flex items-center gap-2 px-5 py-3 rounded-full bg-[#1f101a]/75 border border-[#e5cea0]/35 text-[#FDEFF3] text-sm font-medium hover:bg-[#311828] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-4 h-4 text-[#E5CEA0] opacity-75" />
            <span>{isAr ? "الدخول بدون صوت" : "Open Silently"}</span>
          </button>
        </div>
      </motion.div>
    </section>
  );
}
