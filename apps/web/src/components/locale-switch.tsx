"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

export function LocaleSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations("Locale");
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div
      className={`inline-flex h-10 items-center gap-1 rounded-full border border-border/80 bg-card/75 px-1.5 backdrop-blur-md shadow-2xs transition-colors hover:border-foreground/25 ${className ?? ""}`}
    >
      {/* Language Switcher: VI | EN */}
      <div
        role="group"
        aria-label={t("label")}
        className="flex items-center gap-0.5"
      >
        {(["vi", "en"] as const).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={locale === l}
            onClick={() => {
              document.cookie = `locale=${l}; path=/; max-age=31536000; samesite=lax`;
              router.refresh();
            }}
            className="flex h-7 min-w-8 items-center justify-center rounded-full px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground transition-all duration-200 cursor-pointer hover:text-foreground aria-pressed:bg-emerald-900 dark:aria-pressed:bg-emerald-600 aria-pressed:text-white aria-pressed:shadow-xs"
          >
            {l}
          </button>
        ))}
      </div>

      <div className="mx-0.5 h-3.5 w-px bg-border/80" aria-hidden="true" />

      {/* Theme Switcher: Sun (Light) | Moon (Dark) */}
      <div
        role="group"
        aria-label={locale === "vi" ? "Chuyển chế độ sáng/tối" : "Toggle light/dark theme"}
        className="flex items-center gap-0.5"
      >
        <button
          type="button"
          title={locale === "vi" ? "Giao diện Sáng" : "Light theme"}
          aria-label={locale === "vi" ? "Giao diện Sáng" : "Light theme"}
          aria-pressed={mounted && resolvedTheme === "light"}
          onClick={() => setTheme("light")}
          className="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-all duration-200 cursor-pointer hover:text-foreground aria-pressed:bg-amber-700/15 aria-pressed:text-amber-800 dark:aria-pressed:text-amber-300"
        >
          <Sun className="size-3.5" strokeWidth={1.8} />
        </button>
        <button
          type="button"
          title={locale === "vi" ? "Giao diện Tối" : "Dark theme"}
          aria-label={locale === "vi" ? "Giao diện Tối" : "Dark theme"}
          aria-pressed={mounted && resolvedTheme === "dark"}
          onClick={() => setTheme("dark")}
          className="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-all duration-200 cursor-pointer hover:text-foreground aria-pressed:bg-emerald-700/15 aria-pressed:text-emerald-800 dark:aria-pressed:text-emerald-300"
        >
          <Moon className="size-3.5" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
