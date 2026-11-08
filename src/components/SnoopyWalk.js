"use client";

import { useEffect, useRef, useState } from "react";

// Frame indices in /assets/snoopy_walk_12.png (12 frames, each 84x120px):
// 0, 1, 2, 3  (Gambar 1): Urutan putar balik saat mentok kanan -> mau jalan ke kiri
// 4, 5        (Jalan Kiri): Profil jalan ke Kiri (stand, step)
// 6, 7        (Jalan Kanan): Profil jalan ke Kanan (stand, step)
// 8, 9, 10, 11 (Gambar 2): Urutan putar balik saat mentok kiri -> mau jalan ke kanan
const WALK_LEFT_FRAMES = [4, 5];
const WALK_RIGHT_FRAMES = [6, 7];
const TURN_RIGHT_TO_LEFT_FRAMES = [0, 1, 2, 3];
const TURN_LEFT_TO_RIGHT_FRAMES = [8, 9, 10, 11];

const FRAME_WIDTH = 84;
const WALK_FRAME_DURATION = 0.16; // detik per frame saat jalan normal
const TURN_FRAME_DURATION = 0.045; // detik per frame saat putar balik (4 frame = 0.18s, sangat cepat & smooth)

export default function SnoopyWalk() {
  const containerRef = useRef(null);
  const walkerRef = useRef(null);
  const spriteRef = useRef(null);

  const [isBouncing, setIsBouncing] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [showClickHint, setShowClickHint] = useState(true);
  const [fadeClickHint, setFadeClickHint] = useState(false);

  const posRef = useRef(40);
  const dirRef = useRef(1); // 1 = walking right, -1 = walking left
  const modeRef = useRef("walk"); // "walk" | "turn"
  const frameStepRef = useRef(0);
  const frameTimerRef = useRef(0);
  const isBouncingRef = useRef(false);

  // Auto-hide "Click me!" bubble chat after a few seconds on initial load
  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFadeClickHint(true);
    }, 5500);

    const removeTimer = setTimeout(() => {
      setShowClickHint(false);
    }, 6100);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  useEffect(() => {
    let animationFrameId;
    let lastTime = performance.now();
    const walkSpeed = 75; // pixels per second

    const setSpriteFrame = (frameIndex) => {
      if (spriteRef.current) {
        spriteRef.current.style.backgroundPosition = `-${frameIndex * FRAME_WIDTH}px 0px`;
      }
    };

    // Initialize starting frame (walking right)
    setSpriteFrame(WALK_RIGHT_FRAMES[0]);

    const update = (time) => {
      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      if (containerRef.current && walkerRef.current) {
        const parentWidth = containerRef.current.clientWidth || window.innerWidth;
        const snoopyWidth = 97;
        const minX = 20;
        const maxX = Math.max(minX + 40, parentWidth - snoopyWidth - 20);

        if (!isBouncingRef.current) {
          if (modeRef.current === "walk") {
            // Move horizontally
            posRef.current += dirRef.current * walkSpeed * dt;

            // Advance walk cycle frame
            frameTimerRef.current += dt;
            if (frameTimerRef.current >= WALK_FRAME_DURATION) {
              frameTimerRef.current %= WALK_FRAME_DURATION;
              frameStepRef.current = (frameStepRef.current + 1) % 2;
            }

            const activeWalkFrames =
              dirRef.current === 1 ? WALK_RIGHT_FRAMES : WALK_LEFT_FRAMES;
            setSpriteFrame(activeWalkFrames[frameStepRef.current]);

            // Saat mentok kanan -> putar urutan Gambar 1 [0, 1, 2, 3] lalu jalan ke kiri
            if (dirRef.current === 1 && posRef.current >= maxX) {
              posRef.current = maxX;
              modeRef.current = "turn";
              frameStepRef.current = 0;
              frameTimerRef.current = 0;
              setSpriteFrame(TURN_RIGHT_TO_LEFT_FRAMES[0]);
            }
            // Saat mentok kiri -> putar urutan Gambar 2 [8, 9, 10, 11] lalu jalan ke kanan
            else if (dirRef.current === -1 && posRef.current <= minX) {
              posRef.current = minX;
              modeRef.current = "turn";
              frameStepRef.current = 0;
              frameTimerRef.current = 0;
              setSpriteFrame(TURN_LEFT_TO_RIGHT_FRAMES[0]);
            }

            walkerRef.current.style.transform = `translate3d(${posRef.current}px, 0, 0)`;
          } else if (modeRef.current === "turn") {
            const turnFrames =
              dirRef.current === 1
                ? TURN_RIGHT_TO_LEFT_FRAMES
                : TURN_LEFT_TO_RIGHT_FRAMES;

            frameTimerRef.current += dt;
            if (frameTimerRef.current >= TURN_FRAME_DURATION) {
              frameTimerRef.current %= TURN_FRAME_DURATION;
              frameStepRef.current += 1;

              if (frameStepRef.current >= turnFrames.length) {
                // Selesai 4 frame putar balik -> ganti arah dan langsung jalan
                dirRef.current = dirRef.current === 1 ? -1 : 1;
                modeRef.current = "walk";
                frameStepRef.current = 0;
                frameTimerRef.current = 0;
                const nextWalkFrames =
                  dirRef.current === 1 ? WALK_RIGHT_FRAMES : WALK_LEFT_FRAMES;
                setSpriteFrame(nextWalkFrames[0]);
              } else {
                setSpriteFrame(turnFrames[frameStepRef.current]);
              }
            }
          }
        }
      }

      animationFrameId = requestAnimationFrame(update);
    };

    animationFrameId = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const handleClick = () => {
    setShowClickHint(false);
    if (isBouncingRef.current) return;
    setIsBouncing(true);
    isBouncingRef.current = true;
    setShowHeart(true);

    setTimeout(() => {
      setIsBouncing(false);
      isBouncingRef.current = false;
    }, 550);

    setTimeout(() => {
      setShowHeart(false);
    }, 1100);
  };

  return (
    <div
      ref={containerRef}
      className="absolute bottom-8 sm:bottom-10 md:bottom-12 left-0 w-full pointer-events-none z-30 select-none overflow-hidden"
      style={{ height: "215px" }}
    >
      <style>{`
        @keyframes snoopyHop {
          0% { transform: translateY(0); }
          45% { transform: translateY(-22px); }
          100% { transform: translateY(0); }
        }
        @keyframes floatHeart {
          0% { opacity: 0; transform: translateY(4px) scale(0.6); }
          30% { opacity: 1; transform: translateY(-10px) scale(1); }
          100% { opacity: 0; transform: translateY(-26px) scale(1.15); }
        }
        @keyframes clickBubbleBob {
          0%, 100% { transform: translate(-50%, 0px); }
          50% { transform: translate(-50%, -5px); }
        }
        .snoopy-sprite-12 {
          width: 84px;
          height: 120px;
          background-image: url('/assets/snoopy_walk_12.png');
          background-repeat: no-repeat;
          background-size: 1008px 120px;
          background-position: -504px 0px;
          image-rendering: pixelated;
          image-rendering: -moz-crisp-edges;
          image-rendering: crisp-edges;
        }
      `}</style>

      <div
        ref={walkerRef}
        onClick={handleClick}
        className="absolute bottom-0 left-0 cursor-pointer pointer-events-auto will-change-transform"
        style={{
          transform: "translate3d(40px, 0, 0)",
        }}
        title="Click Snoopy!"
      >
        {/* Initial "Click me!" speech bubble */}
        {showClickHint && !showHeart && (
          <div
            className={`absolute -top-9 left-1/2 pointer-events-none select-none z-20 transition-opacity duration-500 ${
              fadeClickHint ? "opacity-0" : "opacity-100"
            }`}
            style={{
              animation: "clickBubbleBob 1.6s ease-in-out infinite",
            }}
          >
            <div className="relative bg-black text-white dark:bg-white dark:text-black text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-md shadow-md whitespace-nowrap">
              Click me!
              <span className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2 h-2 bg-black dark:bg-white rotate-45" />
            </div>
          </div>
        )}

        {/* Heart bubble reaction on click */}
        {showHeart && (
          <div
            className="absolute -top-2 left-1/2 -translate-x-1/2 text-red-500 font-bold text-sm pointer-events-none select-none z-10"
            style={{
              animation: "floatHeart 1s ease-out forwards",
            }}
          >
            ❤
          </div>
        )}

        {/* Outer wrapper handles the vertical hop animation */}
        <div
          style={{
            animation: isBouncing ? "snoopyHop 0.55s ease-in-out" : "none",
          }}
        >
          {/* Inner wrapper handles crisp scaling */}
          <div
            style={{
              width: "97px",
              height: "138px",
              position: "relative",
            }}
          >
            <div
              ref={spriteRef}
              className="snoopy-sprite-12"
              style={{
                transformOrigin: "top left",
                transform: "scale(1.15)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
