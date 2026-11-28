"use client";

import { useState, type MouseEvent } from "react";
import { Activity, ShieldCheck, Sparkles } from "lucide-react";

interface HeroAiFaceProps {
  locale: string;
}

const SCAN_ZONES = [
  { id: "forehead", top: "27%", left: "50%", vi: "Trán", en: "Forehead", delay: "0s" },
  { id: "left-cheek", top: "51%", left: "36%", vi: "Má trái", en: "L. Cheek", delay: "0.7s" },
  { id: "right-cheek", top: "51%", left: "64%", vi: "Má phải", en: "R. Cheek", delay: "1.4s" },
  { id: "nose", top: "52%", left: "50%", vi: "Mũi", en: "Nose", delay: "2.1s" },
  { id: "chin", top: "71%", left: "50%", vi: "Cằm", en: "Chin", delay: "2.8s" },
] as const;

export function HeroAiFace({ locale }: HeroAiFaceProps) {
  const isEn = locale === "en";
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 12, ry: x * 14 });
  }

  function handleMouseLeave() {
    setTilt({ rx: 0, ry: 0 });
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative mx-auto flex w-full max-w-[460px] items-center justify-center py-4 lg:max-w-[520px]"
      style={{ perspective: "1200px" }}
    >
      {/* Ambient botanical emerald 3D halo behind the head */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-6 rounded-full opacity-55 blur-3xl"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(16, 185, 129, 0.32), rgba(5, 150, 105, 0.12) 45%, transparent 72%)",
        }}
      />

      {/* Slow rotating holographic radar ring */}
      <div
        aria-hidden
        className="ai-orbit-slow pointer-events-none absolute inset-2 rounded-full border border-dashed border-emerald-500/25"
      />

      {/* 3D Interactive Card Container */}
      <div
        className="ai-float-3d relative w-full transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Main 3D Woman AI Face Visual */}
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[32px] border border-emerald-500/25 bg-[#07090D] shadow-[0_30px_90px_-20px_rgba(5,150,105,0.35)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/hero-ai-face.jpg"
            alt={isEn ? "3D AI facial dermatological skin analysis of a woman" : "Hình ảnh 3D AI đang kiểm tra và phân tích da mặt người phụ nữ"}
            className="size-full object-cover object-center select-none scale-[1.02]"
          />

          {/* Subtle dark vignette for seamless depth */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(75% 75% at 50% 45%, transparent 45%, rgba(7, 9, 13, 0.72) 100%)",
            }}
          />

          {/* Futuristic Biometric Corner Brackets */}
          <div aria-hidden className="pointer-events-none absolute inset-5">
            <span className="absolute top-0 left-0 h-6 w-6 rounded-tl-lg border-t-2 border-l-2 border-emerald-400/75" />
            <span className="absolute top-0 right-0 h-6 w-6 rounded-tr-lg border-t-2 border-r-2 border-emerald-400/75" />
            <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-lg border-b-2 border-l-2 border-emerald-400/75" />
            <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br-lg border-b-2 border-r-2 border-emerald-400/75" />
          </div>

          {/* Animated AI Laser Scan Beam sweeping over the face */}
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="ai-scan-beam absolute inset-x-4 top-0 h-20">
              <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_18px_3px_rgba(16,185,129,0.85)]" />
              <div className="h-16 w-full bg-gradient-to-b from-emerald-400/22 via-emerald-500/8 to-transparent" />
            </div>
          </div>

          {/* 5 Pulsing Clinical Facial Zone Nodes */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {SCAN_ZONES.map((z) => (
              <div
                key={z.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5"
                style={{ top: z.top, left: z.left }}
              >
                <span className="relative flex size-3 items-center justify-center">
                  <span
                    className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75"
                    style={{ animationDelay: z.delay, animationDuration: "2.6s" }}
                  />
                  <span className="relative inline-flex size-2 rounded-full border border-white/80 bg-emerald-400 shadow-[0_0_8px_#10B981]" />
                </span>
                <span className="hidden rounded-full border border-emerald-400/35 bg-[#07090D]/75 px-2 py-0.5 text-[10px] font-medium tracking-wide text-emerald-200 backdrop-blur-md sm:inline-block">
                  {isEn ? z.en : z.vi}
                </span>
              </div>
            ))}
          </div>

          {/* Bottom live status bar inside the scanner frame */}
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-2xl border border-white/12 bg-[#07090D]/75 px-4 py-2.5 text-xs text-white/90 backdrop-blur-md">
            <div className="flex items-center gap-2">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-80" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
              </span>
              <span className="font-medium tracking-wide">
                {isEn ? "LAVIEM AI • Scanning 5 zones" : "LAVIEM AI • Đang phân tích 5 vùng da"}
              </span>
            </div>
            <span className="font-mono text-[11px] text-emerald-400">98.4%</span>
          </div>
        </div>

        {/* Floating 3D Glass Telemetry Card — Top Left */}
        <div
          className="absolute -top-3 -left-3 hidden rounded-2xl border border-emerald-900/20 dark:border-emerald-500/30 bg-card/90 px-3.5 py-2.5 shadow-lg backdrop-blur-md sm:flex sm:items-center sm:gap-2.5"
          style={{ transform: "translateZ(42px)" }}
        >
          <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-900/10 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-400">
            <ShieldCheck className="size-4.5" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              {isEn ? "Skin Barrier" : "Hàng rào da"}
            </p>
            <p className="font-display text-lg font-medium leading-tight text-foreground tabular-nums">
              94<span className="font-sans text-xs font-normal text-muted-foreground">/100</span>
            </p>
          </div>
        </div>

        {/* Floating 3D Glass Telemetry Card — Mid Right */}
        <div
          className="absolute top-1/3 -right-4 hidden rounded-2xl border border-border bg-card/90 px-3.5 py-2.5 shadow-lg backdrop-blur-md md:flex md:items-center md:gap-2.5"
          style={{ transform: "translateZ(52px)" }}
        >
          <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-900/10 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-400">
            <Activity className="size-4.5" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              {isEn ? "Redness Trend" : "Độ mẩn đỏ"}
            </p>
            <p className="text-[13px] font-semibold text-emerald-900 dark:text-emerald-400">
              ↓ 18% {isEn ? "7 days" : "7 ngày"}
            </p>
          </div>
        </div>

        {/* Floating 3D Glass Telemetry Card — Bottom Right */}
        <div
          className="absolute -bottom-3 -right-2 hidden rounded-2xl border border-border bg-card/90 px-3.5 py-2 shadow-lg backdrop-blur-md sm:flex sm:items-center sm:gap-2"
          style={{ transform: "translateZ(36px)" }}
        >
          <Sparkles className="size-3.5 text-emerald-800 dark:text-emerald-400" />
          <span className="text-[12px] font-medium text-foreground">
            {isEn ? "3D Mesh Active" : "Lưới 3D hoạt động"}
          </span>
        </div>
      </div>
    </div>
  );
}
