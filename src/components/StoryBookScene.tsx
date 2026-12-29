import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Film, Sparkles } from "lucide-react";
import { BOOK_PAGES } from "../data/content";
import type { Language } from "../types";

interface StoryBookSceneProps {
  language: Language;
  onBackToRose: () => void;
  onContinueToBirthday: () => void;
}

export function StoryBookScene({
  language,
  onBackToRose,
  onContinueToBirthday,
}: StoryBookSceneProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const isAr = language === "ar";
  const page = BOOK_PAGES[pageIndex];
  const isLastPage = pageIndex === BOOK_PAGES.length - 1;

  const goNext = () => {
    if (isLastPage) {
      onContinueToBirthday();
      return;
    }
    setDirection(1);
    setPageIndex((i) => Math.min(BOOK_PAGES.length - 1, i + 1));
  };

  const goPrev = () => {
    if (pageIndex === 0) {
      onBackToRose();
      return;
    }
    setDirection(-1);
    setPageIndex((i) => Math.max(0, i - 1));
  };

  const jumpToPage = (idx: number) => {
    if (idx === pageIndex) return;
    setDirection(idx > pageIndex ? 1 : -1);
    setPageIndex(idx);
  };

  return (
    <section className="relative w-full min-h-screen flex flex-col items-center justify-center px-4 sm:px-8 pt-24 pb-16 bg-gradient-to-b from-[#FDF8F9] via-[#F9EDF1] to-[#F4DFE6] overflow-hidden">
      {/* Subtle botanical corner ornaments */}
      <div className="pointer-events-none absolute top-0 left-0 w-72 h-72 rounded-full bg-[#C9A461]/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 w-96 h-96 rounded-full bg-[#C23B5A]/10 blur-3xl" />

      {/* Section Heading */}
      <div className="relative z-10 text-center mb-6 sm:mb-8">
        <p className="text-xs font-medium tracking-wider text-[#8F223D]">
          {isAr ? "صفحات من القلب · " : "Chapters of the Heart · "}
          <span className="tabular-nums">
            {pageIndex + 1} / {BOOK_PAGES.length}
          </span>
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2D1A22] mt-1">
          {isAr ? "كتاب عيد ميلاد حفصة" : "A Keepsake Book for Hafsa"}
        </h2>
      </div>

      {/* Physical Hardcover 3D Book Spread */}
      <div className="relative z-10 w-full max-w-5xl book-perspective">
        {/* Decorative linen cover rim shadow */}
        <div className="rounded-3xl p-2 sm:p-3 bg-gradient-to-br from-[#D8B97F] via-[#B98F49] to-[#E3C997] shadow-[0_28px_70px_rgba(74,30,48,0.24)]">
          <div className="relative rounded-[20px] overflow-hidden bg-[#FFFDFB] border border-[#C9A461]/30">
            {/* Subtle center spine crease on desktop */}
            <div
              className="hidden md:block pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-10 z-30"
              style={{
                background:
                  "linear-gradient(90deg, rgba(84,48,60,0) 0%, rgba(84,48,60,0.09) 46%, rgba(84,48,60,0.16) 50%, rgba(84,48,60,0.09) 54%, rgba(84,48,60,0) 100%)",
              }}
            />

            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={page.id}
                custom={direction}
                initial={{
                  opacity: 0,
                  rotateY: direction > 0 ? 18 : -18,
                  x: direction > 0 ? 32 : -32,
                }}
                animate={{
                  opacity: 1,
                  rotateY: 0,
                  x: 0,
                }}
                exit={{
                  opacity: 0,
                  rotateY: direction > 0 ? -22 : 22,
                  x: direction > 0 ? -36 : 36,
                }}
                transition={{
                  duration: 0.55,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformOrigin: direction > 0 ? "left center" : "right center" }}
                className="grid grid-cols-1 md:grid-cols-2 min-h-[440px] sm:min-h-[500px] items-stretch"
              >
                {/* Illustration Page */}
                <div className="relative bg-[#F9EDF1] p-5 sm:p-8 flex items-center justify-center border-b md:border-b-0 md:border-r border-[#C9A461]/25">
                  <div className="relative w-full h-full min-h-[260px] rounded-2xl overflow-hidden shadow-[0_12px_32px_rgba(45,26,34,0.14)] bg-gradient-to-br from-[#F9EDF1] to-[#F2D5DF]">
                    <img
                      src={page.imageUrl}
                      alt={page.imageAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.45)",
                      }}
                    />
                  </div>
                </div>

                {/* Written Letter Page */}
                <div className="paper-surface p-7 sm:p-12 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#8F223D] font-medium">
                      <span>{isAr ? page.chapterLabelAr : page.chapterLabelEn}</span>
                      <span aria-hidden="true" className="text-[#C9A461]">✦</span>
                    </div>

                    <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#2D1A22] mt-4 leading-tight [text-wrap:balance]">
                      {isAr ? page.titleAr : page.titleEn}
                    </h3>

                    <div className="w-12 h-px bg-[#C9A461] my-5" />

                    <p
                      className={`text-[#3E242E] leading-[1.85] whitespace-pre-line ${
                        isAr ? "text-lg sm:text-xl font-arabic" : "text-lg sm:text-[21px] font-display italic"
                      }`}
                    >
                      {isAr ? page.bodyAr : page.bodyEn}
                    </p>
                  </div>

                  <div className="mt-8 pt-5 border-t border-[#C9A461]/25 flex items-center justify-between gap-4 text-xs text-[#6E4F5B]">
                    <span>{isAr ? page.footnoteAr : page.footnoteEn}</span>
                    <span className="font-display text-sm italic text-[#C23B5A]">
                      {page.id === 4 ? "With warmth" : "For Hafsa"}
                    </span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Book Navigation Controls */}
      <div className="relative z-10 mt-8 flex flex-wrap items-center justify-center gap-4">
        <button
          onClick={goPrev}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFFDFB] border border-[#C9A461]/40 text-[#2D1A22] text-sm font-medium hover:bg-[#F9EDF1] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
        >
          <ChevronLeft className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`} />
          <span>
            {pageIndex === 0
              ? isAr
                ? "مشهد الوردة"
                : "Back to Rose Scene"
              : isAr
                ? "الصفحة السابقة"
                : "Previous Page"}
          </span>
        </button>

        {/* Page indicator tabs */}
        <div className="flex items-center gap-1.5 bg-[#FFFDFB] border border-[#C9A461]/30 rounded-full p-1">
          {BOOK_PAGES.map((p, idx) => (
            <button
              key={p.id}
              onClick={() => jumpToPage(idx)}
              className={`w-9 h-8 rounded-full text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                idx === pageIndex
                  ? "bg-[#C23B5A] text-white"
                  : "text-[#6E4F5B] hover:bg-[#F9EDF1]"
              }`}
              aria-label={`Go to page ${idx + 1}`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <button
          onClick={goNext}
          className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C23B5A] text-white text-sm font-medium hover:bg-[#A62E4A] transition-colors cursor-pointer whitespace-nowrap shadow-md"
        >
          {isLastPage ? (
            <>
              <Film className="w-4 h-4" />
              <span>{isAr ? "المشاهد الرومانسية 3D" : "3D Romantic Scenes"}</span>
            </>
          ) : (
            <>
              <span>{isAr ? "الصفحة التالية" : "Next Page"}</span>
              <ChevronRight className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`} />
            </>
          )}
        </button>
      </div>

      {/* Subtle hint */}
      <p className="relative z-10 mt-4 text-xs text-[#6E4F5B] flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-[#C9A461]" />
        <span>
          {isAr
            ? "انقري في أي مكان على الشاشة لإرسال القلوب الطائرة"
            : "Tap anywhere on the screen to send floating hearts"}
        </span>
      </p>
    </section>
  );
}
