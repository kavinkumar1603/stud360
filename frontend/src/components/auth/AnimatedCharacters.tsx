'use client';
import React, { useEffect, useRef, useState } from 'react';

export type CharacterMood = 'idle' | 'looking' | 'shy' | 'error' | 'loading';

interface AnimatedCharactersProps {
  mood: CharacterMood;
  /** Normalized cursor target (-1 to 1) from parent, optional override */
  isPasswordVisible: boolean;
  isFocusedCredential: boolean;
  isFocusedPassword: boolean;
}

export const AnimatedCharacters: React.FC<AnimatedCharactersProps> = ({
  mood,
  isPasswordVisible,
  isFocusedCredential,
  isFocusedPassword,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [isBlinking, setIsBlinking] = useState(false);

  // Track global pointer for smooth eye & head following
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = (e.clientX - centerX) / (window.innerWidth * 0.5);
      const dy = (e.clientY - centerY) / (window.innerHeight * 0.5);
      setMouseOffset({
        x: Math.max(-1, Math.min(1, dx)),
        y: Math.max(-1, Math.min(1, dy)),
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Occasional natural blink when idle/looking
  useEffect(() => {
    const interval = setInterval(() => {
      setIsBlinking(true);
      const timeout = setTimeout(() => setIsBlinking(false), 140);
      return () => clearTimeout(timeout);
    }, 3800);
    return () => clearInterval(interval);
  }, []);

  // Compute gaze vector based on state
  let gazeX = mouseOffset.x;
  let gazeY = mouseOffset.y;

  if (isPasswordVisible) {
    // Look away to the left shyly when password is visible
    gazeX = -1.15;
    gazeY = -0.2;
  } else if (isFocusedCredential) {
    // Look toward the email/username input on the right
    gazeX = 0.9;
    gazeY = -0.15;
  } else if (isFocusedPassword) {
    // Look toward the password input on the right
    gazeX = 0.9;
    gazeY = 0.15;
  } else if (mood === 'error') {
    gazeX = 0;
    gazeY = 0.35;
  }

  const eyeMoveX = gazeX * 5.5;
  const eyeMoveY = gazeY * 4;
  const bodyLean = isPasswordVisible ? -7 : isFocusedCredential || isFocusedPassword ? 5 : mouseOffset.x * 3.5;

  return (
    <div
      ref={stageRef}
      className="relative w-full max-w-[440px] h-[340px] sm:h-[380px] flex items-end justify-center select-none"
      aria-hidden="true"
    >
      {/* Soft floor shadow */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[340px] h-8 bg-slate-900/10 blur-xl rounded-full pointer-events-none" />

      {/* 1. PURPLE TALL CHARACTER (Back Left) */}
      <div
        className="absolute bottom-4 left-[14%] sm:left-[16%] w-[124px] h-[270px] transition-transform duration-300 ease-out origin-bottom"
        style={{
          transform: `skewX(${bodyLean * -0.55}deg) translateX(${bodyLean * 0.8}px) ${
            mood === 'error' ? 'rotate(-2deg)' : ''
          }`,
        }}
      >
        <div
          className="w-full h-full rounded-t-[28px] rounded-b-[14px] relative overflow-hidden shadow-[0_20px_40px_-15px_rgba(91,33,182,0.4)]"
          style={{
            background: 'linear-gradient(155deg, #8B5CF6 0%, #6D28D9 65%, #5B21B6 100%)',
          }}
        >
          {/* 3D top-left highlight */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/15 pointer-events-none" />

          {/* Face */}
          <div
            className="absolute top-[38px] left-0 right-0 flex flex-col items-center transition-transform duration-200 ease-out"
            style={{
              transform: `translate(${eyeMoveX * 0.8}px, ${eyeMoveY * 0.6}px)`,
            }}
          >
            {/* Eyes */}
            <div className="flex items-center gap-3.5">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-inner overflow-hidden transition-transform duration-150"
                  style={{
                    transform: isBlinking || isPasswordVisible ? 'scaleY(0.15)' : 'scaleY(1)',
                  }}
                >
                  <div
                    className="w-2.5 h-2.5 rounded-full bg-[#1E1B4B] transition-transform duration-150"
                    style={{
                      transform: `translate(${eyeMoveX * 0.65}px, ${eyeMoveY * 0.65}px)`,
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Mouth */}
            <div className="mt-3.5">
              {mood === 'error' ? (
                <svg width="22" height="12" viewBox="0 0 22 12" fill="none">
                  <path
                    d="M3 9C6 3 16 3 19 9"
                    stroke="#1E1B4B"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </svg>
              ) : isPasswordVisible ? (
                <div className="w-3 h-1.5 rounded-full bg-[#1E1B4B]" />
              ) : (
                <svg width="20" height="10" viewBox="0 0 20 10" fill="none">
                  <path
                    d="M3 3C6 8 14 8 17 3"
                    stroke="#1E1B4B"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. PINK / MAGENTA CHARACTER (Center) */}
      <div
        className="absolute bottom-4 left-[40%] sm:left-[41%] w-[96px] h-[205px] transition-transform duration-300 ease-out origin-bottom z-10"
        style={{
          transform: `skewX(${bodyLean * -0.45}deg) translateX(${bodyLean * 0.6}px) ${
            mood === 'loading' ? 'translateY(-4px)' : ''
          }`,
        }}
      >
        <div
          className="w-full h-full rounded-t-[24px] rounded-b-[12px] relative overflow-hidden shadow-[0_18px_36px_-12px_rgba(219,39,119,0.4)]"
          style={{
            background: 'linear-gradient(155deg, #F43F98 0%, #DB2777 60%, #BE185D 100%)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/15 pointer-events-none" />

          {/* Face */}
          <div
            className="absolute top-[28px] left-0 right-0 flex flex-col items-center transition-transform duration-200 ease-out"
            style={{
              transform: `translate(${eyeMoveX * 0.9}px, ${eyeMoveY * 0.6}px)`,
            }}
          >
            {/* Eyes */}
            <div className="flex items-center gap-2.5">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="w-4.5 h-4.5 rounded-full bg-white flex items-center justify-center shadow-inner overflow-hidden transition-transform duration-150"
                  style={{
                    transform: isBlinking ? 'scaleY(0.15)' : 'scaleY(1)',
                  }}
                >
                  <div
                    className="w-2 h-2 rounded-full bg-[#3B0724] transition-transform duration-150"
                    style={{
                      transform: `translate(${eyeMoveX * 0.6}px, ${eyeMoveY * 0.6}px)`,
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Mouth */}
            <div className="mt-3">
              {mood === 'error' ? (
                <div className="w-3 h-3 rounded-full bg-[#3B0724]" />
              ) : isPasswordVisible ? (
                <div className="w-4 h-1 rounded-full bg-[#3B0724]" />
              ) : (
                <svg width="16" height="8" viewBox="0 0 16 8" fill="none">
                  <path
                    d="M2 2.5C5 6.5 11 6.5 14 2.5"
                    stroke="#3B0724"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. ORANGE DOME CHARACTER (Front Left) */}
      <div
        className="absolute bottom-4 left-[4%] sm:left-[6%] w-[190px] h-[112px] transition-transform duration-300 ease-out origin-bottom z-20"
        style={{
          transform: `skewX(${bodyLean * -0.3}deg) translateX(${bodyLean * 0.4}px)`,
        }}
      >
        <div
          className="w-full h-full rounded-t-[110px] rounded-b-[18px] relative overflow-hidden shadow-[0_18px_35px_-10px_rgba(249,115,22,0.45)]"
          style={{
            background: 'linear-gradient(170deg, #FFA34D 0%, #FB7124 55%, #EA580C 100%)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-transparent to-black/10 pointer-events-none" />

          {/* Face */}
          <div
            className="absolute top-[36px] left-0 right-0 flex flex-col items-center transition-transform duration-200 ease-out"
            style={{
              transform: `translate(${eyeMoveX * 1.1}px, ${eyeMoveY * 0.7}px)`,
            }}
          >
            {/* Cute dot eyes */}
            <div className="flex items-center gap-6">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="w-2.5 h-2.5 rounded-full bg-[#2C1003] transition-transform duration-150"
                  style={{
                    transform: isBlinking || isPasswordVisible ? 'scaleY(0.2)' : 'scaleY(1)',
                  }}
                />
              ))}
            </div>

            {/* Mouth */}
            <div className="mt-2.5">
              {mood === 'error' ? (
                <svg width="18" height="10" viewBox="0 0 18 10" fill="none">
                  <path
                    d="M3 8C6 3 12 3 15 8"
                    stroke="#2C1003"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </svg>
              ) : isPasswordVisible ? (
                <div className="w-2.5 h-2.5 rounded-full bg-[#2C1003]" />
              ) : (
                <svg width="20" height="10" viewBox="0 0 20 10" fill="none">
                  <path
                    d="M3 2.5C6.5 8 13.5 8 17 2.5"
                    stroke="#2C1003"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4. YELLOW ARCH CHARACTER (Front Right) */}
      <div
        className="absolute bottom-4 right-[6%] sm:right-[8%] w-[104px] h-[148px] transition-transform duration-300 ease-out origin-bottom z-20"
        style={{
          transform: `skewX(${bodyLean * -0.4}deg) translateX(${bodyLean * 0.7}px)`,
        }}
      >
        <div
          className="w-full h-full rounded-t-[54px] rounded-b-[16px] relative overflow-hidden shadow-[0_18px_35px_-10px_rgba(234,179,8,0.45)]"
          style={{
            background: 'linear-gradient(160deg, #FFE84D 0%, #FACC15 60%, #EAB308 100%)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/35 via-transparent to-black/10 pointer-events-none" />

          {/* Face */}
          <div
            className="absolute top-[36px] left-0 right-0 flex flex-col items-center transition-transform duration-200 ease-out"
            style={{
              transform: `translate(${eyeMoveX * 1.1}px, ${eyeMoveY * 0.7}px)`,
            }}
          >
            {/* Eyes */}
            <div className="flex items-center gap-4">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="w-2.5 h-2.5 rounded-full bg-[#2B2100] transition-transform duration-150"
                  style={{
                    transform: isBlinking ? 'scaleY(0.2)' : 'scaleY(1)',
                  }}
                />
              ))}
            </div>

            {/* Expressive straight/curved mouth */}
            <div className="mt-3.5">
              {mood === 'error' ? (
                <svg width="22" height="8" viewBox="0 0 22 8" fill="none">
                  <path
                    d="M2 6C7 2 15 2 20 6"
                    stroke="#2B2100"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              ) : isPasswordVisible ? (
                <div className="w-5 h-[3px] rounded-full bg-[#2B2100] -rotate-6" />
              ) : (
                <div className="w-6 h-[3px] rounded-full bg-[#2B2100]" />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
