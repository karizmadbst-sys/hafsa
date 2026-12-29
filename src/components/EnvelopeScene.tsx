import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, Edit3, Heart } from "lucide-react";
import type { Language } from "../types";

interface EnvelopeSceneProps {
  language: Language;
  senderName: string;
  onOpenSettings: () => void;
  onEnvelopeOpened: () => void;
  onRestart: () => void;
}

export function EnvelopeScene({
  language,
  senderName,
  onOpenSettings,
  onEnvelopeOpened,
  onRestart,
}: EnvelopeSceneProps) {
  const [isOpen, setIsOpen] = useState(false);
  const isAr = language === "ar";

  const handleToggleOpen = () => {
    if (!isOpen) {
      setIsOpen(true);
      onEnvelopeOpened();
    }
  };

  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-center px-4 pt-24 pb-16 bg-gradient-to-b from-[#FDF8F9] via-[#F7E5EC] to-[#F1D5DF] overflow-hidden">
      <div className="pointer-events-none absolute top-16 right-12 w-72 h-72 rounded-full bg-[#C9A461]/12 blur-3xl" />
      <div className="pointer-events-none absolute bottom-12 left-12 w-80 h-80 rounded-full bg-[#C23B5A]/12 blur-3xl" />

      <div className="relative z-10 text-center max-w-xl mx-auto mb-10 sm:mb-12">
        <p className="text-xs font-medium tracking-wider text-[#8F223D]">
          {isAr ? "المفاجأة الأخيرة" : "The Final Surprise"}
        </p>
        <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#2D1A22] mt-2">
          {isOpen
            ? isAr
              ? "رسالةٌ لكِ يا حفصة"
              : "A Letter Just For You"
            : isAr
              ? "اضغطي على الظرف لفتحه"
              : "Tap the Pink Envelope to Open"}
        </h2>
      </div>

      {/* Interactive 3D Blush-Pink Envelope Stage */}
      <div className="relative z-10 w-full max-w-[560px] flex flex-col items-center">
        <div
          className={`relative w-full transition-all duration-700 ${
            isOpen ? "min-h-[480px] pb-12" : "h-[280px] sm:h-[310px]"
          }`}
        >
          {/* Letter card rising out smoothly when envelope opens */}
          <motion.div
            initial={false}
            animate={
              isOpen
                ? { y: -12, scale: 1, opacity: 1 }
                : { y: 40, scale: 0.92, opacity: 0 }
            }
            transition={{ duration: 0.85, delay: isOpen ? 0.25 : 0, ease: [0.22, 1, 0.36, 1] }}
            className={`${
              isOpen ? "relative mx-3 sm:mx-6 pointer-events-auto" : "absolute left-3 right-3 sm:left-6 sm:right-6 top-0 pointer-events-none"
            } z-30 rounded-2xl paper-surface border border-[#C9A461]/45 shadow-[0_24px_60px_rgba(45,26,34,0.18)] p-6 sm:p-9`}
          >
            <div className="flex items-center justify-between text-xs text-[#C9A461] mb-4">
              <span>{isAr ? "لحفصة" : "For Hafsa"}</span>
              <span aria-hidden="true">✦</span>
            </div>

            {isAr ? (
              <div
                dir="rtl"
                className="text-[#2D1A22] font-arabic text-[15px] sm:text-[17px] leading-[1.9] space-y-3.5 text-right"
              >
                <p className="font-semibold text-[#8F223D] text-base sm:text-lg">
                  إلى حفصة الجميلة ❤️
                </p>
                <p>
                  أردت أن أكون من أوائل من يهنئونك بعيد ميلادك، حتى وإن كان موعده لم يحن بعد.
                </p>
                <p>
                  أتمنى لكِ عامًا جديدًا مليئًا بالسعادة والنجاح، وأيامًا تشبه جمال قلبك، وضحكات لا تغيب عن وجهك، وأحلامًا تتحقق واحدة تلو الأخرى.
                </p>
                <p>
                  أسأل الله أن يحفظكِ، ويكتب لكِ الخير في كل خطوة، وأن يجعل القادم من عمرك أجمل مما مضى.
                </p>
                <p className="font-medium text-[#2D1A22]">
                  عيد ميلاد سعيد مقدمًا يا حفصة، وكل عام وأنتِ بألف خير. ❤️🎂
                </p>
              </div>
            ) : (
              <div
                dir="ltr"
                className="text-[#2D1A22] font-display italic text-lg sm:text-[20px] leading-[1.7] space-y-3 text-left"
              >
                <p className="not-italic font-semibold text-[#8F223D] text-base sm:text-lg">
                  To the beautiful Hafsa ❤️
                </p>
                <p>
                  I wanted to be one of the first to wish you a happy birthday, even though the day hasn't arrived yet.
                </p>
                <p>
                  I wish you a new year filled with happiness and success, days as lovely as your heart, laughter that never leaves your face, and dreams that come true one after another.
                </p>
                <p>
                  May God protect you, bless every step you take, and make what lies ahead in your life even more beautiful than what has passed.
                </p>
                <p className="font-medium text-[#2D1A22]">
                  Happy early birthday, Hafsa, and may every year bring you endless goodness. ❤️🎂
                </p>
              </div>
            )}

            <div className="mt-7 pt-5 border-t border-[#C9A461]/25 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-display italic text-xl text-[#8F223D]">
                  {isAr ? "مع كل الحب ❤️" : "With love ❤️"}
                </p>
                {senderName.trim().length > 0 && (
                  <p className="text-base font-semibold text-[#2D1A22] mt-1">
                    {senderName.trim()}
                  </p>
                )}
              </div>

              <button
                onClick={onOpenSettings}
                className="flex items-center gap-1.5 text-xs font-medium text-[#6E4F5B] hover:text-[#8F223D] transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>
                  {senderName.trim()
                    ? isAr
                      ? "تعديل اسم المرسل"
                      : "Edit sender name"
                    : isAr
                      ? "إضافة اسم المرسل"
                      : "Add sender name"}
                </span>
              </button>
            </div>
          </motion.div>

          {/* Envelope Base (bottom half stays grounded below letter) */}
          <button
            type="button"
            onClick={handleToggleOpen}
            aria-label={isOpen ? "Envelope opened" : "Open pink wax-sealed envelope"}
            className={`absolute left-0 right-0 bottom-0 h-[250px] sm:h-[280px] rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C23B5A] ${
              isOpen ? "cursor-default" : "cursor-pointer group"
            }`}
            style={{ perspective: "1200px" }}
          >
            {/* Envelope inner back lining */}
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-[#E6B1C4] to-[#F3CFD9] border border-[#C9A461]/40 shadow-[0_22px_50px_rgba(88,36,56,0.2)]" />

            {/* Subtle champagne foil border lining */}
            <div className="absolute inset-2.5 rounded-xl border border-[#C9A461]/30 pointer-events-none" />

            {/* Front lower pocket folds */}
            <svg
              viewBox="0 0 500 280"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full rounded-2xl z-20 pointer-events-none"
            >
              {/* Left wing */}
              <polygon points="0,0 260,150 0,280" fill="#F6CDD9" />
              {/* Right wing */}
              <polygon points="500,0 240,150 500,280" fill="#F2C3D2" />
              {/* Bottom triangle */}
              <polygon points="0,280 250,126 500,280" fill="#FAE0E8" stroke="#E4B3C3" strokeWidth="1" />
            </svg>

            {/* Top Flap rotating open in 3D */}
            <motion.div
              initial={false}
              animate={{
                rotateX: isOpen ? 180 : 0,
              }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              style={{
                transformOrigin: "top center",
                transformStyle: "preserve-3d",
              }}
              className={`absolute top-0 left-0 right-0 h-[156px] ${
                isOpen ? "z-10" : "z-30"
              }`}
            >
              <svg viewBox="0 0 500 156" preserveAspectRatio="none" className="w-full h-full drop-shadow-md">
                <polygon points="0,0 250,152 500,0" fill="#F3C4D3" stroke="#C9A461" strokeWidth="1.2" />
              </svg>
            </motion.div>

            {/* Wax Seal button in the center */}
            <AnimatePresence>
              {!isOpen && (
                <motion.div
                  initial={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.3, opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 z-40 flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-[#C23B5A] to-[#8F223D] shadow-[0_6px_20px_rgba(143,34,61,0.45)] border-2 border-[#E5CEA0] group-hover:scale-105 transition-transform"
                >
                  <Heart className="w-6 h-6 text-[#FFF4F6] fill-[#FFF4F6]" />
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </div>

        {/* Footer Actions */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {!isOpen && (
            <button
              onClick={handleToggleOpen}
              className="px-7 py-2.5 rounded-full bg-[#C23B5A] text-white text-sm font-medium hover:bg-[#A62E4A] transition-colors cursor-pointer whitespace-nowrap shadow-md"
            >
              {isAr ? "افتحي الظرف" : "Open Envelope"}
            </button>
          )}

          <button
            onClick={onRestart}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#FFFDFB] border border-[#C9A461]/30 text-[#6E4F5B] text-sm font-medium hover:text-[#2D1A22] hover:bg-[#F9EDF1] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isAr ? "إعادة القصة من البداية" : "Start From Beginning"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
