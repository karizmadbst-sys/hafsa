import { useState, type ChangeEvent } from "react";
import {
  Film,
  Image as ImageIcon,
  Feather,
  Upload,
  Loader2,
  Download,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { Language } from "../types";

interface KeepsakeStudioProps {
  language: Language;
  senderName: string;
  onBack: () => void;
}

type StudioTab = "image" | "video" | "letter";
type ImageSize = "1K" | "2K" | "4K";
type VideoRatio = "16:9" | "9:16";
type ImageRatio = "1:1" | "4:3" | "3:4" | "16:9" | "9:16";

export function KeepsakeStudio({
  language,
  senderName,
  onBack,
}: KeepsakeStudioProps) {
  const isAr = language === "ar";
  const [tab, setTab] = useState<StudioTab>("image");

  // Image Generation state (gemini-nano-banana-3)
  const [imgPrompt, setImgPrompt] = useState(
    "Romantic anime movie illustration of cherry blossoms glowing at golden twilight around a crystal vase holding one crimson rose, blush pink and champagne gold palette, no text"
  );
  const [imgSize, setImgSize] = useState<ImageSize>("2K");
  const [imgRatio, setImgRatio] = useState<ImageRatio>("4:3");
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState("");
  const [imgResult, setImgResult] = useState<string | null>(null);

  // Video Generation state (gemini-omni-1.2-flash)
  const [vidFile, setVidFile] = useState<{ name: string; mimeType: string; base64: string; preview: string } | null>(null);
  const [vidPrompt, setVidPrompt] = useState(
    "Gentle cherry blossom petals drift softly through warm golden sunlight with a slow cinematic camera push-in."
  );
  const [vidRatio, setVidRatio] = useState<VideoRatio>("16:9");
  const [vidLoading, setVidLoading] = useState(false);
  const [vidError, setVidError] = useState("");
  const [vidResult, setVidResult] = useState<string | null>(null);

  // Deep Poetic Letter state (gemini-4-carbon, thinking_level: high)
  const [letterPrompt, setLetterPrompt] = useState(
    isAr
      ? "اكتب رسالة عيد ميلاد مبكرة شعرية وعميقة ومؤثرة لحفصة تعبّر عن جمال حضورها وأمنيات عام جديد مليء بالسعادة."
      : "Compose a deeply thoughtful, timeless early birthday poem and short letter for Hafsa celebrating her warmth and wishing her a luminous year ahead."
  );
  const [letterLoading, setLetterLoading] = useState(false);
  const [letterError, setLetterError] = useState("");
  const [letterResult, setLetterResult] = useState("");
  const [letterThoughts, setLetterThoughts] = useState("");
  const [showThoughts, setShowThoughts] = useState(false);

  const handleGenerateImage = async () => {
    setImgError("");
    setImgLoading(true);
    try {
      const res = await fetch("/api/gemini/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: imgPrompt,
          imageSize: imgSize,
          aspectRatio: imgRatio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not generate image.");
      }
      setImgResult(`data:${data.mimeType};base64,${data.imageBase64}`);
    } catch (err) {
      setImgError(err instanceof Error ? err.message : "Failed to generate artwork.");
    } finally {
      setImgLoading(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setVidError(isAr ? "يرجى اختيار صورة بصيغة PNG أو JPEG أو WebP." : "Please select a PNG, JPEG, or WebP photo.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setVidError(isAr ? "يجب أن يكون حجم الصورة أقل من 10 ميجابايت." : "Please choose a photo smaller than 10 MB.");
      return;
    }
    setVidError("");
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const base64 = dataUrl.split(",")[1] || "";
      setVidFile({
        name: file.name,
        mimeType: file.type,
        base64,
        preview: dataUrl,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateVideo = async () => {
    if (!vidFile) {
      setVidError(isAr ? "يرجى رفع صورة أولاً." : "Please upload a photo first.");
      return;
    }
    setVidError("");
    setVidLoading(true);
    try {
      const res = await fetch("/api/gemini/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: vidFile.base64,
          mimeType: vidFile.mimeType,
          prompt: vidPrompt,
          aspectRatio: vidRatio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not animate photo.");
      }
      setVidResult(`data:${data.mimeType};base64,${data.videoBase64}`);
    } catch (err) {
      setVidError(err instanceof Error ? err.message : "Failed to animate photo.");
    } finally {
      setVidLoading(false);
    }
  };

  const handleGenerateLetter = async () => {
    setLetterError("");
    setLetterLoading(true);
    setLetterResult("");
    setLetterThoughts("");
    try {
      const res = await fetch("/api/gemini/think", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: letterPrompt,
          language,
          senderName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not write letter.");
      }
      setLetterResult(data.text || "");
      setLetterThoughts(data.thoughts || "");
    } catch (err) {
      setLetterError(err instanceof Error ? err.message : "Failed to generate letter.");
    } finally {
      setLetterLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-[#FDF8F9] pt-24 pb-16 px-4 sm:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Header row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#C9A461]/25">
          <div>
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 text-sm font-medium text-[#8F223D] hover:underline mb-2 cursor-pointer"
            >
              <ArrowLeft className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`} />
              <span>{isAr ? "العودة للقصة" : "Back to Story"}</span>
            </button>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#2D1A22]">
              {isAr ? "استوديو الهدايا التذكارية" : "Keepsake Studio"}
            </h2>
            <p className="text-sm text-[#6E4F5B] mt-1">
              {isAr
                ? "اصنعي لوحات أنمي عالية الدقة، وحوّلي الصور إلى فيديو سينمائي، واكتبي رسائل عميقة مخصصة لحفصة."
                : "Create custom anime keepsake art, animate photos into cinema clips, or draft deeply thoughtful birthday letters for Hafsa."}
            </p>
          </div>
        </div>

        {/* Segmented tabs */}
        <div className="flex flex-wrap items-center gap-2 mt-6 p-1.5 rounded-xl bg-[#F4E3E9] w-fit">
          <button
            onClick={() => setTab("image")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === "image"
                ? "bg-[#FFFDFB] text-[#2D1A22] shadow-sm"
                : "text-[#6E4F5B] hover:text-[#2D1A22]"
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>{isAr ? "توليد لوحات أنمي" : "Anime Art"}</span>
          </button>
          <button
            onClick={() => setTab("video")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === "video"
                ? "bg-[#FFFDFB] text-[#2D1A22] shadow-sm"
                : "text-[#6E4F5B] hover:text-[#2D1A22]"
            }`}
          >
            <Film className="w-4 h-4" />
            <span>{isAr ? "تحويل صورة لفيديو" : "Animate Photo"}</span>
          </button>
          <button
            onClick={() => setTab("letter")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              tab === "letter"
                ? "bg-[#FFFDFB] text-[#2D1A22] shadow-sm"
                : "text-[#6E4F5B] hover:text-[#2D1A22]"
            }`}
          >
            <Feather className="w-4 h-4" />
            <span>{isAr ? "رسالة شعرية عميقة" : "Poetic Letter"}</span>
          </button>
        </div>

        {/* Tab content */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 rounded-2xl bg-[#FFFDFB] border border-[#C9A461]/30 p-6 shadow-sm">
            {tab === "image" && (
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-[#2D1A22] mb-2">
                    {isAr ? "وصف اللوحة" : "Illustration Description"}
                  </label>
                  <textarea
                    value={imgPrompt}
                    onChange={(e) => setImgPrompt(e.target.value)}
                    rows={4}
                    className="w-full rounded-xl border border-[#E2CCD4] bg-[#FDF8F9] px-3.5 py-2.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-[#C23B5A]"
                  />
                </div>

                <div>
                  <span className="block text-sm font-medium text-[#2D1A22] mb-2">
                    {isAr ? "دقة الصورة" : "Image Resolution"}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(["1K", "2K", "4K"] as ImageSize[]).map((size) => (
                      <button
                        key={size}
                        onClick={() => setImgSize(size)}
                        className={`py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer border ${
                          imgSize === size
                            ? "bg-[#C23B5A] text-white border-[#C23B5A]"
                            : "bg-[#FDF8F9] text-[#6E4F5B] border-[#E2CCD4] hover:text-[#2D1A22]"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-sm font-medium text-[#2D1A22] mb-2">
                    {isAr ? "الأبعاد" : "Aspect Ratio"}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(["1:1", "4:3", "3:4", "16:9", "9:16"] as ImageRatio[]).map((ratio) => (
                      <button
                        key={ratio}
                        onClick={() => setImgRatio(ratio)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                          imgRatio === ratio
                            ? "bg-[#2D1A22] text-white border-[#2D1A22]"
                            : "bg-[#FDF8F9] text-[#6E4F5B] border-[#E2CCD4]"
                        }`}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleGenerateImage}
                  disabled={imgLoading || !imgPrompt.trim()}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C23B5A] text-white text-sm font-medium hover:bg-[#A62E4A] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {imgLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isAr ? "جارٍ الرسم..." : `Generating ${imgSize} Art...`}</span>
                    </>
                  ) : (
                    <span>{isAr ? `إنشاء لوحة بدقة ${imgSize}` : `Generate ${imgSize} Artwork`}</span>
                  )}
                </button>

                {imgError && (
                  <p className="text-sm text-[#9E1F3A] bg-[#FDEEF2] border border-[#EABAC6] rounded-xl p-3">
                    {imgError}
                  </p>
                )}
              </div>
            )}

            {tab === "video" && (
              <div className="space-y-5">
                <div>
                  <span className="block text-sm font-medium text-[#2D1A22] mb-2">
                    {isAr ? "رفع صورة للتحريك" : "Upload Starting Photo"}
                  </span>
                  <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#DFB9C7] bg-[#FDF8F9] p-6 text-center cursor-pointer hover:border-[#C23B5A] transition-colors">
                    <Upload className="w-6 h-6 text-[#8F223D]" />
                    <span className="text-sm font-medium text-[#2D1A22]">
                      {vidFile ? vidFile.name : isAr ? "اختاري صورة (PNG / JPEG / WebP)" : "Choose PNG, JPEG, or WebP"}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  {vidFile && (
                    <img
                      src={vidFile.preview}
                      alt="Uploaded preview"
                      className="mt-3 w-full h-36 object-cover rounded-xl border border-[#E2CCD4]"
                    />
                  )}
                </div>

                <div>
                  <span className="block text-sm font-medium text-[#2D1A22] mb-2">
                    {isAr ? "نسبة الفيديو" : "Video Aspect Ratio"}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(["16:9", "9:16"] as VideoRatio[]).map((ratio) => (
                      <button
                        key={ratio}
                        onClick={() => setVidRatio(ratio)}
                        className={`py-2 rounded-lg text-sm font-medium border cursor-pointer transition-colors ${
                          vidRatio === ratio
                            ? "bg-[#C23B5A] text-white border-[#C23B5A]"
                            : "bg-[#FDF8F9] text-[#6E4F5B] border-[#E2CCD4]"
                        }`}
                      >
                        {ratio === "16:9"
                          ? isAr
                            ? "16:9 أفقي"
                            : "16:9 Landscape"
                          : isAr
                            ? "9:16 عمودي"
                            : "9:16 Portrait"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#2D1A22] mb-2">
                    {isAr ? "وصف الحركة" : "Motion Prompt"}
                  </label>
                  <textarea
                    value={vidPrompt}
                    onChange={(e) => setVidPrompt(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-[#E2CCD4] bg-[#FDF8F9] px-3.5 py-2.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-[#C23B5A]"
                  />
                </div>

                <button
                  onClick={handleGenerateVideo}
                  disabled={vidLoading || !vidFile}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C23B5A] text-white text-sm font-medium hover:bg-[#A62E4A] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {vidLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isAr ? "جارٍ تحريك الصورة..." : "Animating Video..."}</span>
                    </>
                  ) : (
                    <span>{isAr ? "تحويل الصورة إلى فيديو" : "Generate Video"}</span>
                  )}
                </button>

                {vidError && (
                  <p className="text-sm text-[#9E1F3A] bg-[#FDEEF2] border border-[#EABAC6] rounded-xl p-3">
                    {vidError}
                  </p>
                )}
              </div>
            )}

            {tab === "letter" && (
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-[#2D1A22] mb-2">
                    {isAr ? "ما نوع الرسالة التي تودّين صياغتها؟" : "What would you like to write?"}
                  </label>
                  <textarea
                    value={letterPrompt}
                    onChange={(e) => setLetterPrompt(e.target.value)}
                    rows={5}
                    className="w-full rounded-xl border border-[#E2CCD4] bg-[#FDF8F9] px-3.5 py-2.5 text-sm text-[#2D1A22] focus:outline-none focus:ring-2 focus:ring-[#C23B5A]"
                  />
                </div>

                <p className="text-xs text-[#6E4F5B]">
                  {isAr
                    ? "يتم تفعيل وضع التفكير العميق لصياغة رسالة أدبية راقية ودافئة."
                    : "Uses deep reasoning mode to craft a thoughtful, sincere message with optional visible notes."}
                </p>

                <button
                  onClick={handleGenerateLetter}
                  disabled={letterLoading || !letterPrompt.trim()}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C23B5A] text-white text-sm font-medium hover:bg-[#A62E4A] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {letterLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isAr ? "جارٍ التفكير والصياغة..." : "Thinking & Writing..."}</span>
                    </>
                  ) : (
                    <span>{isAr ? "صياغة الرسالة" : "Compose Letter"}</span>
                  )}
                </button>

                {letterError && (
                  <p className="text-sm text-[#9E1F3A] bg-[#FDEEF2] border border-[#EABAC6] rounded-xl p-3">
                    {letterError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Result Preview Column */}
          <div className="lg:col-span-7 rounded-2xl bg-[#FFFDFB] border border-[#C9A461]/30 p-6 min-h-[380px] flex flex-col justify-center shadow-sm">
            {tab === "image" && (
              imgResult ? (
                <div className="space-y-4">
                  <img
                    src={imgResult}
                    alt="Generated anime keepsake artwork"
                    className="w-full rounded-xl shadow-md object-contain max-h-[520px] bg-[#F9EDF1]"
                  />
                  <div className="flex items-center justify-between text-xs text-[#6E4F5B]">
                    <span>{imgSize} · {imgRatio}</span>
                    <a
                      href={imgResult}
                      download={`hafsa-keepsake-${imgSize}.png`}
                      className="flex items-center gap-1.5 text-[#8F223D] font-medium hover:underline"
                    >
                      <Download className="w-4 h-4" />
                      <span>{isAr ? "تنزيل الصورة" : "Download Image"}</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="text-center text-[#6E4F5B] py-16">
                  <ImageIcon className="w-10 h-10 mx-auto text-[#C9A461]/70 mb-3" />
                  <p className="text-sm">
                    {isAr
                      ? "ستظهر اللوحة المصمّمة هنا بعد الضغط على زر الإنشاء."
                      : "Your generated high-resolution anime artwork will appear here."}
                  </p>
                </div>
              )
            )}

            {tab === "video" && (
              vidResult ? (
                <div className="space-y-4">
                  <video
                    src={vidResult}
                    controls
                    loop
                    playsInline
                    className={`w-full rounded-xl shadow-md bg-[#1D1018] ${
                      vidRatio === "9:16" ? "max-h-[520px] mx-auto w-auto" : "w-full"
                    }`}
                  />
                  <div className="flex items-center justify-between text-xs text-[#6E4F5B]">
                    <span>{vidRatio}</span>
                    <a
                      href={vidResult}
                      download="hafsa-memory.mp4"
                      className="flex items-center gap-1.5 text-[#8F223D] font-medium hover:underline"
                    >
                      <Download className="w-4 h-4" />
                      <span>{isAr ? "تنزيل الفيديو" : "Download Video"}</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="text-center text-[#6E4F5B] py-16">
                  <Film className="w-10 h-10 mx-auto text-[#C9A461]/70 mb-3" />
                  <p className="text-sm">
                    {isAr
                      ? "ارفعي صورة واختاري الأبعاد لتحويلها إلى لقطة فيديو رومانسية متحركة."
                      : "Upload a photo and choose 16:9 or 9:16 to animate it into a gentle cinema clip."}
                  </p>
                </div>
              )
            )}

            {tab === "letter" && (
              letterResult ? (
                <div className="space-y-5">
                  {letterThoughts && (
                    <div className="rounded-xl border border-[#E2CCD4] bg-[#FDF8F9] overflow-hidden">
                      <button
                        onClick={() => setShowThoughts((v) => !v)}
                        className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-[#6E4F5B] hover:text-[#2D1A22] cursor-pointer"
                      >
                        <span>{isAr ? "ملاحظات التفكير" : "Reasoning Notes"}</span>
                        {showThoughts ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      {showThoughts && (
                        <div className="px-4 pb-4 text-xs text-[#6E4F5B] whitespace-pre-wrap leading-relaxed border-t border-[#E2CCD4] pt-3">
                          {letterThoughts}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="paper-surface rounded-xl border border-[#C9A461]/30 p-7 sm:p-9">
                    <p
                      className={`whitespace-pre-wrap text-[#2D1A22] leading-[1.9] ${
                        isAr ? "text-base sm:text-lg font-arabic" : "font-display italic text-xl"
                      }`}
                    >
                      {letterResult}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center text-[#6E4F5B] py-16">
                  <Feather className="w-10 h-10 mx-auto text-[#C9A461]/70 mb-3" />
                  <p className="text-sm">
                    {isAr
                      ? "ستظهر الرسالة الشعرية المصاغة لحفصة هنا."
                      : "Your custom poetic letter for Hafsa will appear here."}
                  </p>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
