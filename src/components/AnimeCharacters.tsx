import { useEffect, useState, type CSSProperties } from "react";
import { motion } from "framer-motion";

export type BoyPose = "walk" | "stand" | "reveal" | "kneel" | "accepted";
export type GirlPose = "idle" | "surprise" | "accepted" | "celebrate";

/** Reusable soft eye-blink hook */
function useBlink(intervalMs = 3900): boolean {
  const [blinking, setBlinking] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 140);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return blinking;
}

/** Upright crimson rose centered at the hand grip point (0, 0) */
function RoseProp({ glowing = false }: { glowing?: boolean }) {
  return (
    <g>
      {glowing && (
        <circle cx="0" cy="-40" r="24" fill="url(#roseGlowAura)" opacity="0.82" />
      )}
      {/* Stem gripped strictly at (0, 0): protrudes cleanly below pinky (+14) and rises straight up to blossom (-40) */}
      <path
        d="M0 14 Q -1 -10 0 -40"
        stroke="#2D6A43"
        strokeWidth="3.6"
        fill="none"
        strokeLinecap="round"
      />
      {/* Leaves positioned clear above the hand */}
      <path d="M-0.5 -17 Q -12 -23 -16 -14 Q -8 -10 -0.5 -17 Z" fill="#3B8253" />
      <path d="M1 -23 Q 12 -29 16 -20 Q 8 -16 1 -23 Z" fill="#2E6B42" />
      {/* Delicate pink silk bow tied cleanly ABOVE the gripping fingers */}
      <path
        d="M0 -11 Q -10 -16 -10 -8 Q -5 -5 0 -11 Z M0 -11 Q 10 -16 10 -8 Q 5 -5 0 -11 Z"
        fill="#F4A8BD"
        stroke="#CF7892"
        strokeWidth="0.7"
      />
      <path
        d="M0 -10 Q -5 -3 -4 2 M0 -10 Q 5 -2 4 3"
        stroke="#F4A8BD"
        strokeWidth="1.9"
        fill="none"
        strokeLinecap="round"
      />
      {/* Lush crimson velvet rose blossom */}
      <g transform="translate(0, -42)">
        <ellipse cx="0" cy="3" rx="11" ry="8.5" fill="#8C1732" />
        <path
          d="M-11 2 C-13 -9, 2 -14, 10 -3 C13 4, 2 10, -11 2 Z"
          fill="#C23B5A"
        />
        <path
          d="M-7 0 C-7 -9, 6 -9, 7 0 C5 6, -5 6, -7 0 Z"
          fill="#E15575"
        />
        <path
          d="M-3.5 -1 C-3 -6, 3.5 -6, 3.5 -1 C3 2.5, -3 2.5, -3.5 -1 Z"
          fill="#7E132C"
        />
        <circle cx="-3.5" cy="-3.5" r="1.4" fill="#FFE6EE" opacity="0.82" />
      </g>
    </g>
  );
}

interface AnimeYoungManProps {
  pose: BoyPose;
  className?: string;
}

/**
 * Fully rigged anime young man (matches generated art: black hair, ivory jacket, blush-pink vest, rose tie).
 * Every rotating joint uses an explicit local (0, 0) pivot via parent <g transform="translate(px, py)">
 * so limbs can NEVER detach or skew in any browser.
 */
export function AnimeYoungMan({ pose, className = "" }: AnimeYoungManProps) {
  const blinking = useBlink(4200);
  const isWalking = pose === "walk";
  const isKneeling = pose === "kneel" || pose === "accepted";
  const showRoseBehind = pose === "walk" || pose === "stand";
  const showRoseInFront = pose === "reveal" || pose === "kneel";

  // Hip sits cleanly at y=224 when standing, and lowers cleanly to y=268 when kneeling
  const bodyDropY = isKneeling ? 44 : 0;

  return (
    <svg
      viewBox="0 0 260 360"
      className={`overflow-visible select-none drop-shadow-[0_14px_24px_rgba(32,12,24,0.34)] ${className}`}
      aria-label="Animated anime young man in white and blush-pink suit"
    >
      <defs>
        <radialGradient id="roseGlowAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE8F0" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#F5829D" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#C23B5A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="boySkin" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFEADF" />
          <stop offset="100%" stopColor="#F4CEBF" />
        </linearGradient>
        <linearGradient id="boyJacket" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F0E4E9" />
        </linearGradient>
        <linearGradient id="boyVest" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F3C1CE" />
          <stop offset="100%" stopColor="#DA95AA" />
        </linearGradient>
        <linearGradient id="boyHair" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#2C2536" />
          <stop offset="100%" stopColor="#14101A" />
        </linearGradient>
      </defs>

      {/* Soft grounded floor contact shadow at y=344 */}
      <motion.ellipse
        cx={118}
        cy={344}
        ry={10}
        fill="rgba(34, 15, 25, 0.30)"
        animate={{ rx: isKneeling ? 68 : 44 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* ---------------- LEGS (100% anchored to hip socket & floor y=344) ---------------- */}
      {isKneeling ? (
        <motion.g
          key="legs-kneel"
          initial={{ opacity: 0.85 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          {/* Rear leg (anchored at hip 110,256 -> knee touching floor 88,332 -> foot back 30,336) */}
          <path
            d="M98 250 L124 252 L98 334 L72 332 Z"
            fill="#E3D7DC"
            stroke="#C6B4BC"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Rear shin folded backward along floor */}
          <path
            d="M84 316 L90 340 L28 340 L26 320 Z"
            fill="#E3D7DC"
            stroke="#C6B4BC"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Rear shoe resting on floor */}
          <path
            d="M32 320 L16 338 L28 344 L42 336 Z"
            fill="#3B252E"
          />

          {/* Front leg (anchored at hip 116,250 -> thigh forward to knee 172,262 -> shin straight down to floor 166,336) */}
          <path
            d="M108 248 L128 248 L178 264 L168 292 L106 276 Z"
            fill="#FFFFFF"
            stroke="#D2C0C8"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M152 264 L178 266 L174 334 L150 334 Z"
            fill="#FFFFFF"
            stroke="#D2C0C8"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Front shoe planted flush on floor y=344 */}
          <path
            d="M148 330 L186 332 C192 334 192 344 184 344 L148 344 Z"
            fill="#3B252E"
          />
          <path d="M156 334 L178 335" stroke="#6B4D59" strokeWidth="1.4" strokeLinecap="round" />
        </motion.g>
      ) : (
        <g key="legs-stand">
          {/* Back Leg (exact hip pivot at 108, 224) */}
          <g transform="translate(108, 224)">
            <motion.g
              style={{ transformOrigin: "0px 0px" }}
              animate={isWalking ? { rotate: [16, -16, 16] } : { rotate: 0 }}
              transition={
                isWalking
                  ? { duration: 0.72, repeat: Infinity, ease: "easeInOut" }
                  : { duration: 0.4 }
              }
            >
              <path
                d="M-11 -6 L11 -6 L9 108 L-9 108 Z"
                fill="#E3D7DC"
                stroke="#C6B4BC"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M-11 106 L22 108 C27 110 27 120 20 120 L-12 120 Z"
                fill="#3B252E"
              />
            </motion.g>
          </g>

          {/* Front Leg (exact hip pivot at 124, 224) */}
          <g transform="translate(124, 224)">
            <motion.g
              style={{ transformOrigin: "0px 0px" }}
              animate={isWalking ? { rotate: [-16, 16, -16] } : { rotate: 0 }}
              transition={
                isWalking
                  ? { duration: 0.72, repeat: Infinity, ease: "easeInOut" }
                  : { duration: 0.4 }
              }
            >
              <path
                d="M-11 -6 L11 -6 L10 108 L-10 108 Z"
                fill="#FFFFFF"
                stroke="#D2C0C8"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d="M-11 106 L24 108 C29 110 29 120 22 120 L-12 120 Z"
                fill="#3B252E"
              />
            </motion.g>
          </g>
        </g>
      )}

      {/* ---------------- UPPER BODY (moves smoothly downward onto hip pivot when kneeling) ---------------- */}
      <g transform="translate(116, 224)">
        <motion.g
          style={{ transformOrigin: "0px 0px" }}
          initial={false}
          animate={
            isKneeling
              ? { y: bodyDropY, rotate: 6 }
              : isWalking
                ? { y: [0, -4, 0, -4, 0], rotate: 2 }
                : { y: [0, -2, 0], rotate: 0 }
          }
          transition={
            isWalking
              ? { duration: 0.72, repeat: Infinity, ease: "easeInOut" }
              : isKneeling
                ? { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
                : { duration: 3.1, repeat: Infinity, ease: "easeInOut" }
          }
        >
          {/* Back Arm (pivot at local shoulder -18, -80) */}
          <g transform="translate(-18, -80)">
            <motion.g
              style={{ transformOrigin: "0px 0px" }}
              animate={{
                rotate: showRoseBehind ? 28 : isKneeling ? 16 : -6,
              }}
              transition={{ duration: 0.55 }}
            >
              {/* Sleeve stops at y=48, crisp cuff, slim exposed wrist & distinct palm */}
              <path
                d="M-8.5 -4 L8.5 -4 L6.5 48 L-6.5 48 Z"
                fill="#EAE0E4"
                stroke="#CEBEC5"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <rect x="-6" y="47" width="12" height="4.2" rx="1" fill="#F8F4F6" stroke="#CEBEC5" strokeWidth="0.8" />
              <rect x="-3.5" y="51" width="7" height="7" rx="2.5" fill="url(#boySkin)" />
              <path
                d="M-4 57 L4 57 L6.2 66 C5.8 70.5 -5.8 70.5 -6.2 66 Z"
                fill="url(#boySkin)"
                stroke="#D9A89A"
                strokeWidth="0.85"
                strokeLinejoin="round"
              />
              {/* Hidden crimson rose firmly gripped strictly inside his back hand (0, 64) */}
              {showRoseBehind && (
                <g transform="translate(0, 64) rotate(-84) scale(0.76)">
                  <RoseProp />
                </g>
              )}
              {showRoseBehind && (
                <g>
                  {/* 4 curled fingers stacked vertically perpendicular across the horizontal stem */}
                  <rect x="-4.5" y="59.4" width="2.6" height="7.6" rx="1.3" fill="url(#boySkin)" stroke="#B87B6C" strokeWidth="0.68" />
                  <rect x="-1.8" y="59.2" width="2.7" height="8.2" rx="1.35" fill="url(#boySkin)" stroke="#B87B6C" strokeWidth="0.68" />
                  <rect x="0.9" y="59.4" width="2.6" height="7.8" rx="1.3" fill="url(#boySkin)" stroke="#B87B6C" strokeWidth="0.68" />
                  <rect x="3.5" y="60.0" width="2.4" height="6.8" rx="1.2" fill="url(#boySkin)" stroke="#B87B6C" strokeWidth="0.68" />
                  {/* Thumb pressing gently above the knuckles */}
                  <path d="M-4.6 58.6 C-3.2 56.2, -0.5 56.4, 0.2 58.8" fill="url(#boySkin)" stroke="#B87B6C" strokeWidth="0.68" strokeLinecap="round" />
                </g>
              )}
            </motion.g>
          </g>

          {/* Jacket tail overlapping hips cleanly */}
          <path d="M-24 -6 L-28 24 L-4 8 Z" fill="#EFE4E9" stroke="#CFC0C7" strokeWidth="1.1" />
          <path d="M22 -6 L26 20 L4 8 Z" fill="#EAE0E4" stroke="#CFC0C7" strokeWidth="1.1" />

          {/* Torso — Tailored Ivory Jacket + Blush Pink Vest + Rose Tie */}
          <path
            d="M-24 -88 L24 -88 L28 2 L-28 2 Z"
            fill="url(#boyJacket)"
            stroke="#D2C2CA"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Blush pink vest */}
          <path d="M-11 -86 L16 -86 L12 -4 L-12 -4 Z" fill="url(#boyVest)" />
          {/* Crisp white shirt collar */}
          <path d="M-11 -90 L3 -68 L16 -90 L10 -96 L-6 -96 Z" fill="#FFFFFF" />
          {/* Deep rose tie */}
          <path d="M1 -82 L7 -82 L10 -44 L4 -35 L-2 -44 Z" fill="#B53856" />
          {/* Lapels */}
          <path d="M-16 -88 L2 -48 L-16 -50 L-24 -78 Z" fill="#FFFFFF" stroke="#D2C2CA" strokeWidth="1.1" />
          <path d="M20 -88 L6 -48 L22 -50 L26 -76 Z" fill="#FFFFFF" stroke="#D2C2CA" strokeWidth="1.1" />
          {/* Gold buttons & pocket square */}
          <circle cx="4" cy="-26" r="2.2" fill="#C9A461" />
          <circle cx="4" cy="-14" r="2.2" fill="#C9A461" />
          <path d="M14 -56 L22 -60 L21 -52 Z" fill="#E89CB1" />

          {/* Neck */}
          <rect x="-8" y="-108" width="17" height="22" rx="6" fill="url(#boySkin)" />

          {/* Head (exact neck pivot at 2, -104) */}
          <g transform="translate(2, -104)">
            <motion.g
              style={{ transformOrigin: "0px 0px" }}
              animate={{
                rotate: isKneeling ? -9 : pose === "reveal" ? -3 : 0,
              }}
              transition={{ duration: 0.65 }}
            >
              {/* Soft 3/4 anime face looking gently right toward Hafsa */}
              <path
                d="M-24 -36 C-24 -60, 24 -62, 26 -36 C28 -16, 18 0, 4 2 C-12 2, -24 -14, -24 -36 Z"
                fill="url(#boySkin)"
                stroke="#E2B9AC"
                strokeWidth="1"
              />
              {/* Ear */}
              <ellipse cx="-22" cy="-26" rx="6" ry="8" fill="url(#boySkin)" />
              {/* Gentle rosy blush */}
              <ellipse cx="14" cy="-20" rx="7" ry="3.5" fill="#F29CB1" opacity={isKneeling ? 0.45 : 0.22} />

              {/* Expressive eyes */}
              {blinking ? (
                <g stroke="#2C1A22" strokeWidth="2.2" fill="none" strokeLinecap="round">
                  <path d="M-2 -29 Q3 -26 8 -29" />
                  <path d="M14 -29 Q19 -26 23 -29" />
                </g>
              ) : (
                <g>
                  <ellipse cx="3" cy="-30" rx="4.4" ry="5.5" fill="#4A2E23" />
                  <circle cx="4.2" cy="-30.8" r="2.2" fill="#B67C3E" />
                  <circle cx="2.4" cy="-32.4" r="1.5" fill="#FFFFFF" />
                  <path d="M-3 -35 Q3 -38 9 -35" stroke="#1E1621" strokeWidth="2" fill="none" strokeLinecap="round" />

                  <ellipse cx="19" cy="-30" rx="3.8" ry="5.2" fill="#4A2E23" />
                  <circle cx="20" cy="-30.8" r="1.9" fill="#B67C3E" />
                  <circle cx="18.4" cy="-32.4" r="1.3" fill="#FFFFFF" />
                  <path d="M14 -35 Q19 -37.5 24 -35" stroke="#1E1621" strokeWidth="1.8" fill="none" strokeLinecap="round" />
                </g>
              )}

              {/* Eyebrows, nose & warm smile */}
              <path d="M-4 -41 Q3 -43 9 -41" stroke="#1E1621" strokeWidth="1.6" fill="none" strokeLinecap="round" />
              <path d="M14 -41 Q19 -43 24 -41" stroke="#1E1621" strokeWidth="1.5" fill="none" strokeLinecap="round" />
              <path d="M15 -23 L16.5 -20 L14.5 -19" stroke="#D1A293" strokeWidth="1.2" fill="none" strokeLinecap="round" />
              <path
                d={isKneeling ? "M5 -12 Q12 -7 19 -13" : "M6 -12 Q12 -9 17 -12"}
                stroke="#9E565E"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
              />

              {/* Layered Black Anime Hair */}
              <path
                d="M-30 -32 C-34 -60, -12 -76, 10 -74 C30 -72, 38 -56, 34 -38 C30 -48, 26 -54, 20 -56 C22 -46, 20 -41, 16 -40 C14 -50, 10 -55, 4 -55 C2 -44, -3 -40, -9 -37 C-11 -46, -14 -48, -18 -44 C-19 -32, -21 -22, -26 -18 C-30 -22, -30 -28, -30 -32 Z"
                fill="url(#boyHair)"
              />
              <path d="M-10 -62 Q6 -68 20 -60" stroke="#766284" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.58" />
              <path d="M10 -74 Q16 -82 24 -76" stroke="#1E1826" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            </motion.g>
          </g>

          {/* Front Offering ARM (local shoulder pivot at 18, -80) */}
          <g transform="translate(18, -80)">
            {pose === "walk" || pose === "stand" ? (
              <motion.g
                key="front-arm-swing"
                style={{ transformOrigin: "0px 0px" }}
                initial={false}
                animate={
                  pose === "walk"
                    ? { rotate: [-14, 14, -14] }
                    : { rotate: -6 }
                }
                transition={
                  pose === "walk"
                    ? { duration: 0.72, repeat: Infinity, ease: "easeInOut" }
                    : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
                }
              >
                <circle cx="0" cy="0" r="8.5" fill="#FFFFFF" />
                <path
                  d="M-8 0 L8 0 L6.6 48 L-6.6 48 Z"
                  fill="url(#boyJacket)"
                  stroke="#D2C2CA"
                  strokeWidth="1.3"
                  strokeLinejoin="round"
                />
                <rect x="-6.2" y="47" width="12.4" height="4.8" rx="1.2" fill="#FFFFFF" stroke="#D2C2CA" strokeWidth="0.9" />
                <circle cx="-2.8" cy="42.5" r="1.45" fill="#C9A461" />
                <circle cx="2.8" cy="42.5" r="1.45" fill="#C9A461" />
                <rect x="-3.7" y="51" width="7.4" height="10" rx="3" fill="url(#boySkin)" />
                <path
                  d="M-4 60 L4 60 L5.8 70 C5.2 74.5 -5.2 74.5 -5.8 70 Z"
                  fill="url(#boySkin)"
                  stroke="#C99282"
                  strokeWidth="0.85"
                />
              </motion.g>
            ) : (
              /* Graceful bent-elbow presenting arm drawn directly in torso coords (+x right toward Hafsa, -y up) */
              <motion.g
                key="front-arm-offer"
                initial={{ opacity: 0.85 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.45 }}
              >
                {(() => {
                  const isReveal = pose === "reveal";
                  const elbowX = isReveal ? 22 : 26;
                  const elbowY = isReveal ? 26 : 18;
                  const cuffX = isReveal ? 52 : 60;
                  const cuffY = isReveal ? 8 : 4;
                  const wristEndX = isReveal ? 64 : 73;
                  const wristEndY = isReveal ? 4 : 0;
                  const gripX = isReveal ? 77 : 87;
                  const gripY = isReveal ? 1 : -3;
                  const roseWorldTilt = isReveal ? 4 : 4; // gentle romantic forward offer toward Hafsa

                  return (
                    <g>
                      {/* Jacket sleeve outline (upper arm -> bent elbow -> forearm) */}
                      <path
                        d={`M0 0 L${elbowX} ${elbowY} L${cuffX} ${cuffY}`}
                        stroke="#CBB8C1"
                        strokeWidth="17.2"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {/* Ivory jacket sleeve fill */}
                      <path
                        d={`M0 0 L${elbowX} ${elbowY} L${cuffX} ${cuffY}`}
                        stroke="url(#boyJacket)"
                        strokeWidth="14.4"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {/* Soft inner elbow crease line */}
                      <path
                        d={`M${elbowX - 5} ${elbowY - 3} Q${elbowX} ${elbowY + 2} ${elbowX + 6} ${elbowY - 5}`}
                        stroke="#CFC0C7"
                        strokeWidth="1.2"
                        fill="none"
                        strokeLinecap="round"
                      />
                      {/* Crisp white shirt cuff peeking cleanly out of sleeve */}
                      <g transform={`translate(${cuffX}, ${cuffY}) rotate(${isReveal ? -30 : -20})`}>
                        <rect x="-2" y="-6.2" width="5.5" height="12.4" rx="1.4" fill="#FFFFFF" stroke="#D2C2CA" strokeWidth="0.9" />
                        <circle cx="-5.5" cy="-3.2" r="1.4" fill="#C9A461" />
                        <circle cx="-5.5" cy="3.2" r="1.4" fill="#C9A461" />
                      </g>

                      {/* Clearly visible slender exposed WRIST connecting cuff to palm */}
                      <path
                        d={`M${cuffX + 1} ${cuffY} L${wristEndX} ${wristEndY}`}
                        stroke="#C99282"
                        strokeWidth="8.6"
                        fill="none"
                        strokeLinecap="round"
                      />
                      <path
                        d={`M${cuffX + 1} ${cuffY} L${wristEndX} ${wristEndY}`}
                        stroke="url(#boySkin)"
                        strokeWidth="7.0"
                        fill="none"
                        strokeLinecap="round"
                      />

                      {/* Back of HAND / PALM extending clearly beyond the wrist */}
                      <path
                        d={`M${wristEndX - 1} ${wristEndY - 3.6} C${wristEndX + 4} ${wristEndY - 6.8}, ${gripX - 3} ${gripY - 7.0}, ${gripX - 0.5} ${gripY - 5.5} L${gripX - 1} ${gripY + 6.5} C${gripX - 4} ${gripY + 7.2}, ${wristEndX + 3} ${wristEndY + 5.8}, ${wristEndX - 1} ${wristEndY + 3.6} Z`}
                        fill="url(#boySkin)"
                        stroke="#B87B6C"
                        strokeWidth="0.95"
                        strokeLinejoin="round"
                      />

                      {/* UPRIGHT glowing crimson rose held strictly AT HIS HAND (gripX, gripY), clear of wrist & sleeve */}
                      {showRoseInFront && (
                        <g transform={`translate(${gripX}, ${gripY})`}>
                          <motion.g
                            initial={{ opacity: 0, scale: 0.72, rotate: roseWorldTilt }}
                            animate={{
                              opacity: 1,
                              scale: isKneeling ? 1.1 : 1.02,
                              rotate: isKneeling ? roseWorldTilt - 6 : roseWorldTilt,
                            }}
                            exit={{ opacity: 0, scale: 0.6 }}
                            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                            style={{ transformOrigin: "0px 0px" }}
                          >
                            <RoseProp glowing />
                          </motion.g>
                        </g>
                      )}

                      {/* Individual tapered curled FINGERS & opposing THUMB drawn OVER the green stem */}
                      {showRoseInFront ? (
                        <g>
                          {/* Index finger (top) */}
                          <rect
                            x={gripX - 4.8}
                            y={gripY - 6.8}
                            width="9.8"
                            height="3.3"
                            rx="1.65"
                            fill="url(#boySkin)"
                            stroke="#B87B6C"
                            strokeWidth="0.82"
                          />
                          {/* Middle finger */}
                          <rect
                            x={gripX - 4.5}
                            y={gripY - 3.3}
                            width="10.4"
                            height="3.3"
                            rx="1.65"
                            fill="url(#boySkin)"
                            stroke="#B87B6C"
                            strokeWidth="0.82"
                          />
                          {/* Ring finger */}
                          <rect
                            x={gripX - 4.8}
                            y={gripY + 0.2}
                            width="9.6"
                            height="3.1"
                            rx="1.55"
                            fill="url(#boySkin)"
                            stroke="#B87B6C"
                            strokeWidth="0.82"
                          />
                          {/* Pinky finger (bottom) */}
                          <rect
                            x={gripX - 5.4}
                            y={gripY + 3.5}
                            width="8.1"
                            height="2.9"
                            rx="1.45"
                            fill="url(#boySkin)"
                            stroke="#B87B6C"
                            strokeWidth="0.82"
                          />
                          {/* Knuckle crease highlights for crystal-clear finger separation */}
                          <line x1={gripX + 1.8} y1={gripY - 6.4} x2={gripX + 1.8} y2={gripY - 3.9} stroke="#B87B6C" strokeWidth="0.7" opacity="0.75" />
                          <line x1={gripX + 2.3} y1={gripY - 2.9} x2={gripX + 2.3} y2={gripY - 0.4} stroke="#B87B6C" strokeWidth="0.7" opacity="0.75" />
                          <line x1={gripX + 1.6} y1={gripY + 0.6} x2={gripX + 1.6} y2={gripY + 3.0} stroke="#B87B6C" strokeWidth="0.7" opacity="0.75" />
                          {/* Opposing Thumb wrapping UP from palm edge & pinching the front side of the green stem */}
                          <path
                            d={`M${wristEndX + 2} ${wristEndY - 3.2} C${wristEndX + 4} ${wristEndY - 9.8}, ${gripX - 2} ${gripY - 10.2}, ${gripX + 1.6} ${gripY - 6.8} C${gripX + 2.6} ${gripY - 5.2}, ${gripX + 0.6} ${gripY - 3.6}, ${gripX - 1.2} ${gripY - 5.0} C${gripX - 3.2} ${gripY - 6.6}, ${wristEndX + 5.5} ${wristEndY - 6.0}, ${wristEndX + 5.0} ${wristEndY - 2.8} Z`}
                            fill="url(#boySkin)"
                            stroke="#B87B6C"
                            strokeWidth="0.85"
                            strokeLinejoin="round"
                          />
                        </g>
                      ) : (
                        pose === "accepted" && (
                          /* Graceful open presenting hand & fingers once Hafsa takes the rose */
                          <g>
                            <rect x={gripX - 2.2} y={gripY - 6.2} width="8.6" height="2.8" rx="1.4" fill="url(#boySkin)" stroke="#B87B6C" strokeWidth="0.72" />
                            <rect x={gripX - 1.4} y={gripY - 3.0} width="9.6" height="2.9" rx="1.45" fill="url(#boySkin)" stroke="#B87B6C" strokeWidth="0.72" />
                            <rect x={gripX - 1.8} y={gripY + 0.3} width="8.9" height="2.8" rx="1.4" fill="url(#boySkin)" stroke="#B87B6C" strokeWidth="0.72" />
                            <rect x={gripX - 2.8} y={gripY + 3.5} width="7.2" height="2.6" rx="1.3" fill="url(#boySkin)" stroke="#B87B6C" strokeWidth="0.72" />
                            <path
                              d={`M${wristEndX + 2.5} ${wristEndY - 3.2} C${wristEndX + 4.5} ${wristEndY - 9.2}, ${gripX - 1} ${gripY - 9.6}, ${gripX + 1.4} ${gripY - 6.8}`}
                              fill="url(#boySkin)"
                              stroke="#B87B6C"
                              strokeWidth="0.78"
                              strokeLinecap="round"
                            />
                          </g>
                        )
                      )}
                    </g>
                  );
                })()}
              </motion.g>
            )}
          </g>
        </motion.g>
      </g>
    </svg>
  );
}

interface AnimeHafsaProps {
  pose: GirlPose;
  className?: string;
}

/**
 * Fully rigged anime Hafsa (matches generated art: long black hair, blush-pink & ivory dress, gold waist bow).
 * Ground line flush at y=344, all joints anchored at local (0, 0).
 */
export function AnimeHafsa({ pose, className = "" }: AnimeHafsaProps) {
  const blinking = useBlink(3600);
  const isSurprised = pose === "surprise";
  const isAccepted = pose === "accepted";
  const isCelebrate = pose === "celebrate";

  return (
    <svg
      viewBox="0 0 240 360"
      className={`overflow-visible select-none drop-shadow-[0_14px_24px_rgba(32,12,24,0.34)] ${className}`}
      aria-label="Animated anime girl Hafsa with long black hair in pink and white dress"
    >
      <defs>
        <linearGradient id="girlSkin" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF0E7" />
          <stop offset="100%" stopColor="#F6D1C4" />
        </linearGradient>
        <linearGradient id="girlDress" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF7F9" />
          <stop offset="38%" stopColor="#FAD2DE" />
          <stop offset="100%" stopColor="#F0ABC0" />
        </linearGradient>
        <linearGradient id="girlHair" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#2B2231" />
          <stop offset="100%" stopColor="#120E17" />
        </linearGradient>
        <linearGradient id="goldRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EBD29D" />
          <stop offset="100%" stopColor="#C19A53" />
        </linearGradient>
      </defs>

      {/* Contact shadow flush at floor y=344 */}
      <ellipse cx="120" cy="344" rx="48" ry="10" fill="rgba(34, 15, 25, 0.30)" />

      {/* Grounded body container pivoted at floor center (120, 344) */}
      <g transform="translate(120, 344)">
        <motion.g
          style={{ transformOrigin: "0px 0px" }}
          animate={
            isCelebrate || isAccepted
              ? { y: [0, -8, 0], rotate: [-1.8, 1.8, -1.8] }
              : isSurprised
                ? { y: [0, -4, 0] }
                : { y: [0, -2, 0] }
          }
          transition={
            isCelebrate || isAccepted
              ? { duration: 1.35, repeat: Infinity, ease: "easeInOut" }
              : isSurprised
                ? { duration: 0.55 }
                : { duration: 3.3, repeat: Infinity, ease: "easeInOut" }
          }
        >
          {/* Long flowing back black hair anchored cleanly behind head (-262) */}
          <g transform="translate(0, -258)">
            <g className="animate-hair-sway" style={{ transformOrigin: "0px 0px" }}>
              <path
                d="M-36 0 C-46 50, -52 108, -46 168 C-30 158, -16 170, 0 168 C18 170, 32 156, 46 166 C52 108, 46 50, 36 0 Z"
                fill="url(#girlHair)"
              />
              <path d="M-34 52 Q-40 96 -36 144" stroke="#5E4B6B" strokeWidth="2.4" fill="none" opacity="0.46" />
              <path d="M34 54 Q40 96 36 144" stroke="#5E4B6B" strokeWidth="2.4" fill="none" opacity="0.46" />
            </g>
          </g>

          {/* Grounded Legs & ribbon slippers flush at y=0 (floor y=344) */}
          <path d="M-16 -96 L-6 -96 L-8 -8 L-18 -8 Z" fill="url(#girlSkin)" />
          <path d="M6 -96 L16 -96 L18 -8 L8 -8 Z" fill="url(#girlSkin)" />
          <ellipse cx="-14" cy="-5" rx="12" ry="6" fill="#C23B5A" />
          <ellipse cx="14" cy="-5" rx="12" ry="6" fill="#C23B5A" />
          <path d="M-20 -7 L-8 -7" stroke="#F8D7E1" strokeWidth="1.4" />
          <path d="M8 -7 L20 -7" stroke="#F8D7E1" strokeWidth="1.4" />

          {/* Flowing Pink & Ivory Chiffon Dress */}
          <path
            d="M-20 -180 L20 -180 L58 -72 Q30 -58 0 -64 Q-30 -58 -58 -72 Z"
            fill="url(#girlDress)"
            stroke="#E5B2C2"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Ivory scalloped lace hem */}
          <path
            d="M-56 -80 Q-38 -64 -20 -76 Q0 -60 20 -76 Q38 -64 56 -80 L58 -68 Q30 -54 0 -60 Q-30 -54 -58 -68 Z"
            fill="#FFFDFD"
            opacity="0.94"
          />
          <path d="M-48 -96 Q0 -80 48 -96" stroke="#C9A461" strokeWidth="1.8" fill="none" opacity="0.72" />

          {/* Ivory bodice */}
          <path d="M-22 -214 Q0 -224 22 -214 L19 -176 L-19 -176 Z" fill="#FFF8FA" stroke="#E5B2C2" strokeWidth="1.2" />

          {/* Signature Champagne-Gold Waist Bow */}
          <rect x="-21" y="-180" width="42" height="7" rx="3.5" fill="url(#goldRibbon)" />
          <path d="M0 -177 Q-16 -187 -14 -173 Q-8 -169 0 -177 Z" fill="url(#goldRibbon)" />
          <path d="M0 -177 Q16 -187 14 -173 Q8 -169 0 -177 Z" fill="url(#goldRibbon)" />
          <path d="M-2 -175 L-12 -151 L-6 -149 L1 -173 Z" fill="url(#goldRibbon)" />
          <path d="M2 -175 L14 -153 L8 -149 L0 -173 Z" fill="url(#goldRibbon)" />

          {/* Neck */}
          <rect x="-8" y="-234" width="16" height="20" rx="5" fill="url(#girlSkin)" />

          {/* Head anchored at neck base (0, -230) */}
          <g transform="translate(0, -230)">
            <motion.g
              style={{ transformOrigin: "0px 0px" }}
              animate={{
                rotate: isSurprised ? 4 : isAccepted || isCelebrate ? -3 : 0,
              }}
              transition={{ duration: 0.55 }}
            >
              {/* Soft face contour */}
              <path
                d="M-26 -34 C-26 -62, 26 -62, 26 -34 C26 -14, 14 2, 0 2 C-14 2, -26 -14, -26 -34 Z"
                fill="url(#girlSkin)"
                stroke="#E5BDB0"
                strokeWidth="1"
              />
              {/* Rosy blush cheeks */}
              <ellipse cx="-16" cy="-20" rx="7.5" ry="4" fill="#F48AA8" opacity={isSurprised || isAccepted ? 0.72 : 0.34} />
              <ellipse cx="14" cy="-20" rx="7.5" ry="4" fill="#F48AA8" opacity={isSurprised || isAccepted ? 0.72 : 0.34} />

              {/* Expressive eyes (looking slightly left toward the young man) */}
              {blinking ? (
                <g stroke="#2C1A22" strokeWidth="2.2" fill="none" strokeLinecap="round">
                  <path d="M-20 -30 Q-14 -27 -8 -30" />
                  <path d="M4 -30 Q10 -27 16 -30" />
                </g>
              ) : (
                <g>
                  <ellipse cx="-14" cy="-31" rx={isSurprised ? 5.2 : 4.8} ry={isSurprised ? 7.2 : 6.4} fill="#3E2520" />
                  <ellipse cx="-14" cy="-29.5" rx="3.4" ry="3.8" fill="#A06B3E" />
                  <circle cx="-15.8" cy="-34" r="2" fill="#FFFFFF" />
                  <circle cx="-12.2" cy="-27.5" r="1.1" fill="#FFEFF4" />
                  <path d="M-21 -37 Q-14 -41 -7 -37" stroke="#1E141C" strokeWidth="2.2" fill="none" strokeLinecap="round" />

                  <ellipse cx="8" cy="-31" rx={isSurprised ? 5.2 : 4.8} ry={isSurprised ? 7.2 : 6.4} fill="#3E2520" />
                  <ellipse cx="8" cy="-29.5" rx="3.4" ry="3.8" fill="#A06B3E" />
                  <circle cx="6.2" cy="-34" r="2" fill="#FFFFFF" />
                  <circle cx="9.8" cy="-27.5" r="1.1" fill="#FFEFF4" />
                  <path d="M1 -37 Q8 -41 15 -37" stroke="#1E141C" strokeWidth="2.2" fill="none" strokeLinecap="round" />
                </g>
              )}

              {/* Eyebrows */}
              <path
                d={isSurprised ? "M-20 -45 Q-14 -49 -8 -45" : "M-20 -43 Q-14 -45 -8 -43"}
                stroke="#1E141C"
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={isSurprised ? "M2 -45 Q8 -49 14 -45" : "M2 -43 Q8 -45 14 -43"}
                stroke="#1E141C"
                strokeWidth="1.5"
                fill="none"
                strokeLinecap="round"
              />

              {/* Pearl earring */}
              <circle cx="25" cy="-22" r="2.6" fill="#FFFDF9" stroke="#C9A461" strokeWidth="0.8" />

              {/* Mouth */}
              {isSurprised ? (
                <ellipse cx="-4" cy="-12" rx="3.6" ry="4.4" fill="#C95971" />
              ) : isAccepted || isCelebrate ? (
                <path d="M-11 -14 Q-3 -5 5 -14 Z" fill="#C95971" stroke="#9B3950" strokeWidth="1" />
              ) : (
                <path d="M-10 -13 Q-3 -8 4 -13" stroke="#9E4B5B" strokeWidth="1.8" fill="none" strokeLinecap="round" />
              )}

              {/* Front bangs & side locks */}
              <path
                d="M-32 -34 C-34 -64, -14 -78, 4 -76 C24 -74, 34 -58, 32 -32 C28 -42, 24 -50, 18 -54 C18 -44, 14 -38, 9 -36 C8 -48, 4 -54, -2 -56 C-4 -46, -8 -40, -14 -38 C-16 -48, -20 -50, -24 -46 C-26 -34, -28 -18, -32 -6 C-36 -18, -34 -28, -32 -34 Z"
                fill="url(#girlHair)"
              />
              <path d="M-18 -62 Q-2 -68 16 -62" stroke="#7A6282" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.58" />

              {/* Blush sakura hairpin */}
              <g transform="translate(18, -54) scale(0.75)">
                <circle cx="0" cy="-6" r="4" fill="#FAD0DD" />
                <circle cx="5.7" cy="-1.8" r="4" fill="#FAD0DD" />
                <circle cx="3.5" cy="4.8" r="4" fill="#FAD0DD" />
                <circle cx="-3.5" cy="4.8" r="4" fill="#FAD0DD" />
                <circle cx="-5.7" cy="-1.8" r="4" fill="#FAD0DD" />
                <circle cx="0" cy="0" r="2.6" fill="#C9A461" />
              </g>
            </motion.g>
          </g>

          {/* ---------------- ARTICULATED ARMS (connected smoothly inside flutter sleeves!) ---------------- */}
          {isSurprised ? (
            /* Both elbows stay naturally beside her waist and forearms bend smoothly up to cup her rosy cheeks */
            <motion.g
              key="hafsa-arms-surprise"
              initial={{ opacity: 0.75 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35 }}
            >
              {/* Left bent arm: shoulder (-21,-206) -> elbow (-39,-192) -> hand touching left cheek (-20,-240) */}
              <path
                d="M-21 -206 L-39 -192 L-20 -240"
                stroke="#F6D1C4"
                strokeWidth="9.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <ellipse cx="-18" cy="-242" rx="6.6" ry="7.4" fill="url(#girlSkin)" stroke="#E3BBAE" strokeWidth="0.9" />
              {/* Right bent arm: shoulder (21,-206) -> elbow (39,-192) -> hand touching right cheek (19,-240) */}
              <path
                d="M21 -206 L39 -192 L19 -240"
                stroke="#F6D1C4"
                strokeWidth="9.5"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <ellipse cx="18" cy="-242" rx="6.6" ry="7.4" fill="url(#girlSkin)" stroke="#E3BBAE" strokeWidth="0.9" />
            </motion.g>
          ) : isAccepted ? (
            /* Hafsa joyfully holds the transferred glowing crimson rose in BOTH hands near her heart! */
            <g key="hafsa-arms-accepted">
              <path
                d="M-21 -204 Q-34 -184 -8 -182"
                stroke="url(#girlSkin)"
                strokeWidth="9.5"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M21 -204 Q34 -184 8 -182"
                stroke="url(#girlSkin)"
                strokeWidth="9.5"
                fill="none"
                strokeLinecap="round"
              />
              {/* Back of her hands clearly extending from slim wrists */}
              <path d="M-12 -184 C-9 -188, -2 -188, -1 -183 C-1 -177, -9 -177, -12 -180 Z" fill="url(#girlSkin)" stroke="#C68C7D" strokeWidth="0.82" />
              <path d="M12 -184 C9 -188, 2 -188, 1 -183 C1 -177, 9 -177, 12 -180 Z" fill="url(#girlSkin)" stroke="#C68C7D" strokeWidth="0.82" />

              {/* TRANSFERRED CRIMSON ROSE held proudly in Hafsa's hands & fingers */}
              <g transform="translate(-1, -182)">
                <motion.g
                  initial={{ opacity: 0, x: -55, y: 12, scale: 0.92, rotate: -14 }}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1.06, rotate: -8 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: "0px 0px" }}
                >
                  <RoseProp glowing />
                </motion.g>
              </g>

              {/* Hafsa's delicate individual curled fingers + thumbs wrapped cleanly over the green stem */}
              <rect x="-9.4" y="-187.4" width="9.2" height="2.7" rx="1.35" fill="url(#girlSkin)" stroke="#B87B6C" strokeWidth="0.72" />
              <rect x="-9.8" y="-184.5" width="9.8" height="2.7" rx="1.35" fill="url(#girlSkin)" stroke="#B87B6C" strokeWidth="0.72" />
              <rect x="-9.0" y="-181.6" width="9.0" height="2.6" rx="1.3" fill="url(#girlSkin)" stroke="#B87B6C" strokeWidth="0.72" />
              <rect x="-8.0" y="-178.8" width="7.4" height="2.4" rx="1.2" fill="url(#girlSkin)" stroke="#B87B6C" strokeWidth="0.72" />
              <path d="M-8.8 -187.2 C-8.2 -191.0, -3.5 -191.0, -1.5 -188.0" fill="url(#girlSkin)" stroke="#B87B6C" strokeWidth="0.72" strokeLinecap="round" />

              <rect x="0.2" y="-186.2" width="9.2" height="2.7" rx="1.35" fill="url(#girlSkin)" stroke="#B87B6C" strokeWidth="0.72" />
              <rect x="0.0" y="-183.3" width="9.6" height="2.7" rx="1.35" fill="url(#girlSkin)" stroke="#B87B6C" strokeWidth="0.72" />
              <rect x="0.2" y="-180.4" width="8.8" height="2.6" rx="1.3" fill="url(#girlSkin)" stroke="#B87B6C" strokeWidth="0.72" />
              <path d="M8.4 -186.0 C7.8 -189.8, 3.2 -189.8, 1.2 -186.8" fill="url(#girlSkin)" stroke="#B87B6C" strokeWidth="0.72" strokeLinecap="round" />
            </g>
          ) : isCelebrate ? (
            /* Happy raised celebrating arms pivoting cleanly from shoulders */
            <g key="hafsa-arms-celebrate">
              <g transform="translate(-21, -206)">
                <motion.g
                  style={{ transformOrigin: "0px 0px" }}
                  animate={{ rotate: [-14, 10, -14] }}
                  transition={{ duration: 0.72, repeat: Infinity, ease: "easeInOut" }}
                >
                  <path d="M0 0 Q-18 -14 -24 -42" stroke="url(#girlSkin)" strokeWidth="9.5" fill="none" strokeLinecap="round" />
                  <circle cx="-24" cy="-42" r="6.4" fill="url(#girlSkin)" />
                </motion.g>
              </g>
              <g transform="translate(21, -206)">
                <motion.g
                  style={{ transformOrigin: "0px 0px" }}
                  animate={{ rotate: [14, -10, 14] }}
                  transition={{ duration: 0.72, repeat: Infinity, ease: "easeInOut" }}
                >
                  <path d="M0 0 Q18 -14 24 -42" stroke="url(#girlSkin)" strokeWidth="9.5" fill="none" strokeLinecap="round" />
                  <circle cx="24" cy="-42" r="6.4" fill="url(#girlSkin)" />
                </motion.g>
              </g>
            </g>
          ) : (
            /* Relaxed graceful idle arms */
            <g key="hafsa-arms-idle">
              <g transform="translate(-21, -206)">
                <motion.g
                  style={{ transformOrigin: "0px 0px" }}
                  animate={{ rotate: [-3, 3, -3] }}
                  transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
                >
                  <path d="M0 0 Q-8 26 -6 52" stroke="url(#girlSkin)" strokeWidth="9.5" fill="none" strokeLinecap="round" />
                  <circle cx="-6" cy="54" r="6.2" fill="url(#girlSkin)" />
                </motion.g>
              </g>
              <g transform="translate(21, -206)">
                <motion.g
                  style={{ transformOrigin: "0px 0px" }}
                  animate={{ rotate: [3, -3, 3] }}
                  transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
                >
                  <path d="M0 0 Q8 26 6 52" stroke="url(#girlSkin)" strokeWidth="9.5" fill="none" strokeLinecap="round" />
                  <circle cx="6" cy="54" r="6.2" fill="url(#girlSkin)" />
                </motion.g>
              </g>
            </g>
          )}

          {/* Flutter ivory sleeves drawn cleanly ON TOP of shoulder sockets */}
          <path d="M-21 -213 Q-38 -204 -40 -188 Q-26 -184 -18 -196 Z" fill="#FFF8FA" stroke="#E5B2C2" strokeWidth="1.2" />
          <path d="M21 -213 Q38 -204 40 -188 Q26 -184 18 -196 Z" fill="#FFF8FA" stroke="#E5B2C2" strokeWidth="1.2" />

          {/* Joyful floating hearts around Hafsa when she accepts the rose */}
          {isAccepted && (
            <g>
              <g transform="translate(0, -312)">
                <motion.g
                  initial={{ opacity: 0, y: 14, scale: 0.4 }}
                  animate={{ opacity: [0, 1, 1, 0], y: [10, -20, -36], scale: [0.6, 1.2, 1.0] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
                  style={{ transformOrigin: "0px 0px" }}
                >
                  <path
                    d="M0 10 C-10 2 -12 -6 -5 -8 C-2 -9 0 -6 0 -4 C0 -6 2 -9 5 -8 C12 -6 10 2 0 10 Z"
                    fill="#C23B5A"
                  />
                </motion.g>
              </g>
              <g transform="translate(-44, -278)">
                <motion.g
                  initial={{ opacity: 0, y: 8, scale: 0.35 }}
                  animate={{ opacity: [0, 1, 0], y: [6, -24], scale: [0.45, 0.9] }}
                  transition={{ duration: 1.9, delay: 0.4, repeat: Infinity, ease: "easeOut" }}
                  style={{ transformOrigin: "0px 0px" }}
                >
                  <path
                    d="M0 10 C-10 2 -12 -6 -5 -8 C-2 -9 0 -6 0 -4 C0 -6 2 -9 5 -8 C12 -6 10 2 0 10 Z"
                    fill="#E16582"
                  />
                </motion.g>
              </g>
              <g transform="translate(46, -282)">
                <motion.g
                  initial={{ opacity: 0, y: 8, scale: 0.35 }}
                  animate={{ opacity: [0, 1, 0], y: [6, -22], scale: [0.4, 0.85] }}
                  transition={{ duration: 2.0, delay: 0.8, repeat: Infinity, ease: "easeOut" }}
                  style={{ transformOrigin: "0px 0px" }}
                >
                  <path
                    d="M0 10 C-10 2 -12 -6 -5 -8 C-2 -9 0 -6 0 -4 C0 -6 2 -9 5 -8 C12 -6 10 2 0 10 Z"
                    fill="#C9A461"
                  />
                </motion.g>
              </g>
            </g>
          )}

          {/* Gentle sparkles when accepted or celebrating */}
          {(isAccepted || isCelebrate) && (
            <g>
              <motion.circle
                cx="-56"
                cy="-262"
                r="4"
                fill="#F4D590"
                animate={{ scale: [0.6, 1.3, 0.6], opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 1.8, repeat: Infinity }}
              />
              <motion.circle
                cx="56"
                cy="-272"
                r="3.5"
                fill="#F9A8C2"
                animate={{ scale: [1.2, 0.6, 1.2], opacity: [0.9, 0.3, 0.9] }}
                transition={{ duration: 1.6, repeat: Infinity }}
              />
            </g>
          )}
        </motion.g>
      </g>
    </svg>
  );
}

/** Cute waving chibi anime welcome mascot after clicking "Open Your Surprise" */
export function AnimeChibiGuide({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 150" className={`overflow-visible ${className}`} aria-hidden="true">
      <ellipse cx="70" cy="140" rx="34" ry="7" fill="rgba(45, 26, 34, 0.2)" />
      {/* Body dress */}
      <path d="M52 88 L88 88 L100 132 L40 132 Z" fill="#FAD2DE" stroke="#E0A5B7" strokeWidth="1.2" />
      <path d="M40 124 Q70 136 100 124 L100 134 Q70 144 40 134 Z" fill="#FFFFFF" />
      <rect x="54" y="88" width="32" height="5" rx="2.5" fill="#C9A461" />
      {/* Waving arm anchored at exact local shoulder (88, 96) */}
      <g transform="translate(88, 96)">
        <motion.g
          style={{ transformOrigin: "0px 0px" }}
          animate={{ rotate: [-18, 22, -18] }}
          transition={{ duration: 0.7, repeat: Infinity, ease: "easeInOut" }}
        >
          <path d="M-2 -4 L26 -24 L31 -16 L2 5 Z" fill="#FFF0E7" stroke="#E5B2C2" strokeWidth="0.8" />
          <circle cx="29" cy="-22" r="6" fill="#FFF0E7" />
        </motion.g>
      </g>
      {/* Back hair */}
      <ellipse cx="70" cy="56" rx="42" ry="38" fill="#1F1724" />
      {/* Cute face */}
      <ellipse cx="70" cy="58" rx="32" ry="27" fill="#FFF0E7" />
      <ellipse cx="52" cy="65" rx="6" ry="3.2" fill="#F493AF" opacity="0.55" />
      <ellipse cx="88" cy="65" rx="6" ry="3.2" fill="#F493AF" opacity="0.55" />
      <ellipse cx="58" cy="56" rx="4.8" ry="6.2" fill="#3B231D" />
      <circle cx="56.5" cy="53.5" r="2" fill="#FFFFFF" />
      <ellipse cx="82" cy="56" rx="4.8" ry="6.2" fill="#3B231D" />
      <circle cx="80.5" cy="53.5" r="2" fill="#FFFFFF" />
      <path d="M64 68 Q70 74 76 68" stroke="#9B4959" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* Bangs */}
      <path d="M36 52 Q50 22 70 24 Q90 22 104 52 Q92 40 82 42 Q76 50 70 40 Q62 48 54 42 Q44 40 36 52 Z" fill="#1F1724" />
      {/* Sakura pin */}
      <circle cx="90" cy="40" r="6" fill="#F8CBD7" />
      <circle cx="90" cy="40" r="2.2" fill="#C9A461" />
    </svg>
  );
}

/** Cute celebrating chibi character for the Birthday Scene */
export function AnimeChibiPartyGuest({
  variant = "boy",
  delay = 0,
  className = "",
}: {
  variant?: "boy" | "girl" | "cat";
  delay?: number;
  className?: string;
}) {
  return (
    <div
      className={`animate-chibi-bounce ${className}`}
      style={{ "--cbdelay": `${delay}s`, "--cbdur": `${1.25 + delay * 0.4}s` } as CSSProperties}
    >
      <svg viewBox="0 0 110 130" className="w-full h-full overflow-visible">
        <ellipse cx="55" cy="122" rx="24" ry="5" fill="rgba(45, 26, 34, 0.2)" />
        {/* Tiny outfit */}
        {variant === "boy" ? (
          <>
            <path d="M40 78 L70 78 L74 116 L36 116 Z" fill="#FFFFFF" stroke="#D2C2CA" strokeWidth="1.2" />
            <rect x="49" y="78" width="12" height="36" fill="#F2C0CF" />
          </>
        ) : (
          <path d="M40 78 L70 78 L80 116 L30 116 Z" fill={variant === "cat" ? "#FFF2E2" : "#F8CBD7"} stroke="#E5B2C2" strokeWidth="1.2" />
        )}
        {/* Cheering hands */}
        <path d="M38 82 L24 62" stroke="#FFF0E7" strokeWidth="7" strokeLinecap="round" />
        <path d="M72 82 L86 62" stroke="#FFF0E7" strokeWidth="7" strokeLinecap="round" />
        {/* Head */}
        <ellipse cx="55" cy="52" rx="28" ry="24" fill={variant === "boy" ? "#1E1621" : "#221826"} />
        <ellipse cx="55" cy="56" rx="22" ry="18" fill="#FFF0E7" />
        <path d="M43 55 Q47 50 51 55" stroke="#2D1A22" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M59 55 Q63 50 67 55" stroke="#2D1A22" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <ellipse cx="42" cy="60" rx="4" ry="2.2" fill="#F493AF" opacity="0.55" />
        <ellipse cx="68" cy="60" rx="4" ry="2.2" fill="#F493AF" opacity="0.55" />
        <path d="M50 62 Q55 67 60 62" stroke="#A64B5E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {/* Party Hat */}
        <polygon points="55,6 38,34 72,34" fill={variant === "boy" ? "#C23B5A" : "#C9A461"} />
        <circle cx="55" cy="6" r="4.5" fill="#FFFDF9" />
        <path d="M42 26 L68 26" stroke="#FFF6E5" strokeWidth="2.2" />
      </svg>
    </div>
  );
}
