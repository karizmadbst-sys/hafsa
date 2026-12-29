import { X, Volume2, VolumeX, Globe } from "lucide-react";
import type { Language } from "../types";

interface SettingsModalProps {
  open: boolean;
  language: Language;
  senderName: string;
  musicPlaying: boolean;
  volume: number;
  onClose: () => void;
  onChangeLanguage: (lang: Language) => void;
  onChangeSenderName: (name: string) => void;
  onToggleMusic: () => void;
  onChangeVolume: (vol: number) => void;
}

export function SettingsModal({
  open,
  language,
  senderName,
  musicPlaying,
  volume,
  onClose,
  onChangeLanguage,
  onChangeSenderName,
  onToggleMusic,
  onChangeVolume,
}: SettingsModalProps) {
  if (!open) return null;
  const isAr = language === "ar";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1b1019]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? "إعدادات الكتاب" : "Book Settings"}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#FFFDFB] border border-[#C9A461]/40 shadow-2xl p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#C9A461]/25">
          <h3 className="font-display text-2xl font-semibold text-[#2D1A22]">
            {isAr ? "إعدادات الكتاب" : "Book Settings"}
          </h3>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#6E4F5B] hover:bg-[#F9EDF1] hover:text-[#2D1A22] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6 mt-5">
          {/* Editable sender name (never invented!) */}
          <div>
            <label className="block text-sm font-medium text-[#2D1A22] mb-2">
              {isAr ? "اسم المرسل (يظهر أسفل الرسالة)" : "Sender Name (shown below letter)"}
            </label>
            <input
              type="text"
              value={senderName}
              onChange={(e) => onChangeSenderName(e.target.value)}
              maxLength={60}
              placeholder={isAr ? "اتركه فارغاً أو أدخل اسمك" : "Optional — leave blank or enter your name"}
              className="w-full rounded-xl border border-[#DFC7D0] bg-[#FDF8F9] px-4 py-2.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-[#C23B5A]"
            />
            <p className="text-xs text-[#6E4F5B] mt-1.5">
              {isAr
                ? "يُحفظ محلياً في متصفحك فقط، ويظهر تحت عبارة «مع كل الحب ❤️»."
                : "Saved locally in this browser and displayed beneath “With love ❤️”."}
            </p>
          </div>

          {/* Language Switch */}
          <div>
            <span className="flex items-center gap-1.5 text-sm font-medium text-[#2D1A22] mb-2">
              <Globe className="w-4 h-4 text-[#C9A461]" />
              <span>{isAr ? "لغة الكتاب" : "Book Language"}</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onChangeLanguage("en")}
                className={`py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors ${
                  language === "en"
                    ? "bg-[#C23B5A] text-white border-[#C23B5A]"
                    : "bg-[#FDF8F9] text-[#6E4F5B] border-[#DFC7D0] hover:text-[#2D1A22]"
                }`}
              >
                English
              </button>
              <button
                onClick={() => onChangeLanguage("ar")}
                className={`py-2 rounded-xl text-sm font-medium border cursor-pointer transition-colors ${
                  language === "ar"
                    ? "bg-[#C23B5A] text-white border-[#C23B5A]"
                    : "bg-[#FDF8F9] text-[#6E4F5B] border-[#DFC7D0] hover:text-[#2D1A22]"
                }`}
              >
                العربية
              </button>
            </div>
          </div>

          {/* Music & Volume */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-[#2D1A22]">
                {isAr ? "الموسيقى الهادئة" : "Romantic Music Box"}
              </span>
              <button
                onClick={onToggleMusic}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F9EDF1] text-[#8F223D] text-xs font-medium hover:bg-[#F2D5DF] transition-colors cursor-pointer"
              >
                {musicPlaying ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{musicPlaying ? (isAr ? "إيقاف" : "Mute") : (isAr ? "تشغيل" : "Play")}</span>
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              className="w-full accent-[#C23B5A]"
              aria-label="Music volume"
            />
          </div>
        </div>

        <div className="mt-7 pt-4 border-t border-[#C9A461]/20 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-full bg-[#2D1A22] text-white text-sm font-medium hover:bg-[#422632] transition-colors cursor-pointer"
          >
            {isAr ? "حفظ وإغلاق" : "Done"}
          </button>
        </div>
      </div>
    </div>
  );
}
