import { ZONES } from "@skinsense/domain";
import { ShoppingBag } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { AuthModal } from "@/components/auth-modal";
import { GoogleOAuthButton } from "@/components/google-oauth-button";
import { HeroAiFace } from "@/components/hero-ai-face";
import { ParticleFaceSlot } from "@/components/face/particle-face-loader";
import { LocaleSwitch } from "@/components/locale-switch";
import { CanvasIcon, SiteHeader } from "@/components/site-header";
import { ScrollStage } from "@/components/stage/scroll-stage";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { APK_URL } from "@/lib/utils";

type Item = { title: string; body: string };

// Canvas classes (design-2/build.mjs) as token utilities.
const lbl = "text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground";
const h2 = "font-display text-4xl leading-[1.18] font-light md:text-[48px] md:leading-[1.15]";
const btn = "flex h-[52px] items-center justify-center gap-2.5 rounded-lg bg-primary px-6 text-[15px] font-medium text-primary-foreground";
const btnO = "flex h-[52px] items-center justify-center gap-2.5 rounded-lg border border-foreground/55 px-6 text-[15px]";
const card = "rounded-xl border border-foreground/10 bg-card";
const section = "border-t border-border px-6 py-16 md:px-24 md:py-0";
const yesCell = "font-medium text-success";

// Layout: canvas WebLanding at md and up, PhoneLanding below (spec stories 56, 58–60).
// Sync component (useTranslations / useLocale work in Server Components) so the
// landing test renders it inside NextIntlClientProvider. proxy.ts already sends a
// signed-in visitor to /app.
export function Landing() {
  const t = useTranslations("Landing");
  const tc = useTranslations("Capture");
  const locale = useLocale();
  const steps = t.raw("steps") as Item[];
  const aiSteps = t.raw("aiSteps") as Item[];
  const compareRows = t.raw("compareRows") as { label: string; web: string; android: string }[];
  const faq = t.raw("faq") as { q: string; a: string }[];
  const yes = t("compareYes");
  const cell = (v: string) => <td className={v === yes ? yesCell : v === "—" ? "text-muted-foreground" : ""}>{v}</td>;
  const navLinks = [
    ["#how", t("navHow")],
    ["#ai", t("navAi")],
    ["/products", t("navProducts")],
    ["#faq", t("navFaq")],
    ["#trust", t("navPrivacy")],
  ];

  return (
    <>
      <section className="relative flex min-h-[844px] flex-col overflow-hidden md:min-h-[880px]">
        <div
          className="absolute inset-0"
          aria-hidden
          style={{
            background:
              "radial-gradient(48% 55% at 72% 38%, rgba(16, 185, 129, 0.14), transparent 70%), radial-gradient(50% 60% at 18% 82%, var(--photo-a), transparent 75%), linear-gradient(180deg, var(--photo-b), var(--background))",
          }}
        />
        <div
          className="absolute inset-0"
          aria-hidden
          style={{
            background:
              "linear-gradient(180deg, color-mix(in oklab, var(--background) 32%, transparent), color-mix(in oklab, var(--background) 10%, transparent) 45%, var(--background))",
          }}
        />
        <SiteHeader
          drawMark
          nav={
            <nav className="hidden items-center justify-center gap-7 text-sm font-light lg:flex">
              {navLinks.map(([href, label]) =>
                href.startsWith("/") ? (
                  <Link
                    key={href}
                    href={href}
                    className="flex min-h-11 items-center gap-1.5 px-3 py-1 rounded-full font-medium text-emerald-950 bg-emerald-900/8 hover:bg-emerald-900/14 dark:text-emerald-300 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/20 transition shadow-2xs"
                  >
                    <ShoppingBag className="size-4 text-emerald-900 dark:text-emerald-400" />
                    <span>{label}</span>
                    <span className="rounded-full bg-emerald-900 dark:bg-emerald-600 px-1.5 py-0.2 text-[9px] font-bold text-white uppercase tracking-wider">
                      Mall
                    </span>
                  </Link>
                ) : (
                  <a key={href} href={href} className="flex min-h-11 items-center hover:text-muted-foreground transition">
                    {label}
                  </a>
                )
              )}
            </nav>
          }
        >
          <div className="flex items-center gap-2.5 justify-self-end md:gap-3">
            <Link
              href="/products"
              className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-emerald-900/20 bg-emerald-900/8 px-3 text-xs font-semibold text-emerald-950 hover:bg-emerald-900/14 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20 transition shadow-2xs cursor-pointer whitespace-nowrap"
              title="Mua sắm Dược mỹ phẩm chính hãng"
            >
              <ShoppingBag className="size-3.5 text-emerald-900 dark:text-emerald-400" />
              <span>{t("navProducts")}</span>
            </Link>
            {/* PhoneLanding has no switch: the phone locale comes from Accept-Language (i18n/request.ts). */}
            <span className="hidden md:block">
              <LocaleSwitch />
            </span>
            {/* Header sign-in opens the full AuthModal (Email/Password + Google OAuth). */}
            <AuthModal
              defaultTab="sign-in"
              triggerLabel={t("navSignIn")}
              triggerClassName="flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 text-xs font-semibold text-foreground shadow-xs transition hover:border-foreground/40 hover:bg-muted/50 cursor-pointer whitespace-nowrap"
            />
          </div>
        </SiteHeader>

        {/* Split 2-Column Editorial Hero: Copy & CTAs on Left, Animated 3D AI Woman Face on Right */}
        <div className="relative mx-auto my-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-10 px-6 pt-6 pb-16 lg:grid-cols-12 lg:gap-12 lg:px-14 lg:py-12">
          <div className="flex flex-col items-start gap-6 text-left lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-900/20 bg-emerald-900/8 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 backdrop-blur-xs">
              <span className="size-2 rounded-full bg-emerald-800 dark:bg-emerald-500 animate-pulse" />
              <span>{locale === "vi" ? "LAVIEM AI • Chẩn Đoán Da Liễu 3D" : "LAVIEM AI • 3D Clinical Dermatology"}</span>
            </div>

            <h1 className="font-display text-[40px] leading-[1.1] font-light tracking-[0.01em] text-balance text-foreground sm:text-[52px] lg:text-[clamp(44px,4.2vw,66px)]">
              {t("headline")}
            </h1>

            <p className="max-w-[540px] text-[15.5px] font-light leading-[1.65] text-muted-foreground text-pretty sm:text-[17px]">
              {t("subtitle")}
            </p>

            {/* Primary & Partner CTAs cleanly structured */}
            <div id="cta" className="flex w-full flex-col gap-3.5 pt-1">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <GoogleOAuthButton
                  className="flex h-[54px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-primary px-7 text-[15px] font-semibold text-primary-foreground shadow-lg transition hover:opacity-90 active:scale-[0.98] cursor-pointer"
                  label={t("signInGoogle")}
                />
                <Link
                  href="/products"
                  className="flex h-[54px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-emerald-900/25 bg-emerald-900/8 px-6 text-[15px] font-semibold text-emerald-950 backdrop-blur-xs transition hover:bg-emerald-900 hover:text-white dark:border-emerald-500/40 dark:bg-emerald-500/12 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white active:scale-[0.98] cursor-pointer"
                >
                  <ShoppingBag className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
                  <span>{locale === "vi" ? "Sàn Dược Mỹ Phẩm" : "Skincare store"}</span>
                </Link>
              </div>

              <div className="flex flex-col gap-2 pt-1.5">
                <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  {locale === "vi" ? "Dành cho Đối tác & Chuyên gia" : "For Clinical & Store Partners"}
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <AuthModal
                    defaultTab="doctor-approval"
                    autoOpenApplyParam="doctor"
                    triggerLabel={locale === "vi" ? "Bác sĩ: Gửi hồ sơ duyệt" : "Doctor registration"}
                    triggerClassName="flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-900/20 bg-card/85 px-4 text-[13px] font-medium text-foreground shadow-2xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-900/45 hover:bg-emerald-900/6 dark:border-emerald-500/25 dark:bg-card/75 dark:hover:border-emerald-500/60 dark:hover:bg-emerald-500/10 cursor-pointer"
                  />
                  <AuthModal
                    defaultTab="shop-approval"
                    autoOpenApplyParam="shop"
                    triggerLabel={locale === "vi" ? "Gian hàng: Gửi hồ sơ mở shop" : "Store registration"}
                    triggerClassName="flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-900/20 bg-card/85 px-4 text-[13px] font-medium text-foreground shadow-2xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-900/45 hover:bg-emerald-900/6 dark:border-emerald-500/25 dark:bg-card/75 dark:hover:border-emerald-500/60 dark:hover:bg-emerald-500/10 cursor-pointer"
                  />
                  <Link
                    href="/demo-flow"
                    className="flex h-11 items-center justify-center gap-2 rounded-xl border border-purple-700/35 bg-purple-700/10 px-4 text-[13px] font-semibold text-purple-900 shadow-2xs transition hover:border-purple-700 hover:bg-purple-700/15 dark:border-purple-400/35 dark:bg-purple-500/15 dark:text-purple-200 dark:hover:bg-purple-500/25"
                  >
                    <span>
                      {locale === "vi"
                        ? "Luồng Demo Báo Cáo (4 Bước) →"
                        : "4-Step Demo Flow →"}
                    </span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Clean Clinical Trust Strip */}
            <div className="mt-2 grid w-full max-w-[520px] grid-cols-3 gap-4 border-t border-border/80 pt-5">
              <div>
                <p className="font-display text-2xl font-light text-foreground">5</p>
                <p className="text-[11.5px] font-light text-muted-foreground">
                  {locale === "vi" ? "Phân vùng da mặt" : "Clinical face zones"}
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-light text-emerald-900 dark:text-emerald-400">3D AI</p>
                <p className="text-[11.5px] font-light text-muted-foreground">
                  {locale === "vi" ? "Quét mụn & mẩn đỏ" : "Acne & redness scan"}
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-light text-foreground">100%</p>
                <p className="text-[11.5px] font-light text-muted-foreground">
                  {locale === "vi" ? "Dược mỹ phẩm chuẩn" : "Verified skincare"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[11.5px] tracking-[0.06em] uppercase text-muted-foreground">
              <span>{t("finePrint")}</span>
              <a href={APK_URL} className="flex min-h-9 items-center text-foreground hover:text-emerald-900 dark:hover:text-emerald-400 transition">
                {t("downloadAndroid")} →
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroAiFace locale={locale} />
          </div>
        </div>
      </section>

      <ScrollStage />

      <section id="how" className={`${section} flex flex-col gap-8 md:grid md:min-h-[820px] md:grid-cols-12 md:items-center md:gap-8`}>
        {/* The R3F particle face (scatter → face → five zones as the box scrolls through); the dotted
            placeholder stands in until three.js has loaded near the viewport, and for good without scripts. */}
        <div
          className="relative order-2 h-[342px] rounded-xl md:order-none md:col-span-6 md:h-[600px]"
          style={{ background: "radial-gradient(40% 45% at 50% 48%, color-mix(in oklab, var(--photo-c) 20%, transparent), transparent 72%)" }}
          aria-hidden
        >
          <ParticleFaceSlot labels={ZONES.map((zone) => tc(`zones.${zone}`))}>
            <svg viewBox="0 0 600 600" className="absolute inset-0 size-full stroke-foreground" fill="none" strokeLinecap="round">
              <g className="stroke-[5] [stroke-dasharray:0.1_14] md:stroke-[3] md:[stroke-dasharray:0.1_9]">
                <ellipse cx="300" cy="300" rx="170" ry="225" />
                <path d="M175 200 Q300 130 425 200" />
                <g strokeOpacity="0.7">
                  <ellipse cx="215" cy="320" rx="52" ry="62" />
                  <ellipse cx="385" cy="320" rx="52" ry="62" />
                  <path d="M300 250 L278 350 L322 350 Z" className="hidden md:block" />
                  <ellipse cx="300" cy="455" rx="62" ry="34" />
                </g>
              </g>
            </svg>
          </ParticleFaceSlot>
        </div>
        <div className="contents md:col-span-6 md:flex md:flex-col md:gap-9">
          <div className="order-1 flex flex-col gap-3 md:gap-3.5">
            <span className={lbl}>{t("howEyebrow")}</span>
            <h2 className={h2}>{t("howTitle")}</h2>
          </div>
          <ol className="order-3 flex flex-col gap-6 md:grid md:grid-cols-2 md:gap-x-7 md:gap-y-8">
            {steps.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-1.5 border-t border-border pt-3.5 md:gap-2 md:pt-4">
                <span className="font-display text-base font-light text-muted-foreground md:text-[17px]">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-display text-[21px] md:text-[22px]">{s.title}</h3>
                <p className="text-[15px] font-light leading-[1.6] text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="ai" className={`${section} flex flex-col gap-6 md:grid md:min-h-[700px] md:grid-cols-12 md:items-center md:gap-8`}>
        <div className="flex flex-col gap-6 md:col-span-5 md:gap-[18px]">
          <span className={lbl}>{t("aiEyebrow")}</span>
          <h2 className={`${h2} text-balance`}>{t("aiTitle")}</h2>
          <p className="text-[15.5px] font-light leading-[1.7] text-pretty text-muted-foreground md:text-base">{t("aiBody")}</p>
        </div>
        <ol className="flex flex-col border-b border-border md:col-span-5 md:col-start-8">
          {aiSteps.map((s, i) => {
            const last = i === aiSteps.length - 1;
            return (
              <li key={s.title} className="grid grid-cols-[40px_minmax(0,1fr)] items-baseline border-t border-border py-4 md:grid-cols-[56px_minmax(0,1fr)] md:py-5">
                <span className={`font-display text-[22px] font-light md:text-[26px] ${last ? "" : "text-muted-foreground"}`}>{i + 1}</span>
                <span className="flex flex-col gap-0.5 md:gap-1">
                  <span className="text-[15px] font-medium md:text-base">{s.title}</span>
                  <span className="text-[13.5px] font-light text-muted-foreground md:text-sm">{s.body}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className={`${section} flex flex-col gap-6 md:grid md:min-h-[640px] md:grid-cols-12 md:items-center md:gap-8`}>
        <div className="flex flex-col gap-6 md:col-span-8 md:gap-7">
          <h2 className={h2}>{t("compareTitle")}</h2>
          <div className={`${card} px-4 text-sm font-light md:px-6 md:text-[15px]`}>
            <table className="w-full text-left">
              <thead>
                <tr className={`h-12 md:h-[52px] ${lbl}`}>
                  <td className="w-[40%] md:w-[41%]" />
                  <th className="font-medium">
                    <span className="md:hidden">{t("compareWebShort")}</span>
                    <span className="hidden md:inline">{t("compareWeb")}</span>
                  </th>
                  <th className="font-medium">
                    <span className="md:hidden">{t("compareAndroidShort")}</span>
                    <span className="hidden md:inline">{t("compareAndroid")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {compareRows.map((r) => (
                  <tr key={r.label} className="h-16 border-t border-border md:h-14">
                    <th className="pr-2 font-light">{r.label}</th>
                    {cell(r.web)}
                    {cell(r.android)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className={`${card} flex flex-col gap-3 p-[22px] md:col-span-4 md:mt-20 md:items-center md:gap-3.5 md:p-7 md:text-center`}>
          {/* Static qrencode SVG of APK_URL, checked into public/: no QR library, no runtime request.
              Black on white is what scanners need, so it is not themed. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/apk-qr.svg" alt={t("qrAlt")} width={168} height={168} className="hidden size-[168px] rounded-[10px] md:block" />
          <span className="font-display text-[22px] md:text-2xl">
            <span className="md:hidden">{t("apkTitle")}</span>
            <span className="hidden md:inline">{t("qrTitle")}</span>
          </span>
          <span className="text-sm font-light leading-[1.55] text-muted-foreground">{t("qrBody")}</span>
          <a href={APK_URL} className={`${btnO} h-12`}>
            <CanvasIcon name="download" size={18} />
            {t("downloadAndroid")}
          </a>
        </div>
      </section>

      <section id="faq" className={`${section} flex flex-col gap-6 md:min-h-[780px] md:items-center md:gap-8 md:pt-24`}>
        <div className="flex flex-col gap-6 md:w-[800px] md:gap-8">
          <h2 className={h2}>{t("faqTitle")}</h2>
          <Accordion type="single" collapsible defaultValue={faq[0].q} className="border-b border-border">
            {faq.map((f) => (
              <AccordionItem key={f.q} value={f.q} className="border-t border-border not-last:border-b-0">
                <AccordionTrigger className="min-h-[72px] items-center gap-3 rounded-none border-0 py-0 text-base font-medium hover:no-underline md:text-lg **:data-[slot=accordion-trigger-icon]:size-[18px] md:**:data-[slot=accordion-trigger-icon]:size-5">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="max-w-[700px] pb-5 text-[14.5px] font-light leading-[1.7] text-muted-foreground md:pb-6 md:text-[15px]">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      <section
        id="trust"
        className="flex min-h-[560px] flex-col items-center justify-center gap-4 border-t border-border bg-night px-6 py-16 text-center md:min-h-[440px] md:gap-[18px] md:px-24 md:py-0"
      >
        <span className="rounded-4xl border border-foreground/30 px-3.5 py-1.5 text-[12.5px] font-medium">{t("trustBadge")}</span>
        <h2 className="font-display text-[32px] leading-[1.2] font-light text-balance md:max-w-[760px] md:text-[44px]">{t("trustTitle")}</h2>
        <p className="text-[15px] font-light leading-[1.7] text-pretty md:max-w-[640px] md:text-base">{t("trustBody")}</p>
        <div className="flex flex-col gap-3 self-stretch pt-2 sm:flex-row sm:items-center sm:justify-center md:self-auto md:gap-3.5 md:pt-2.5">
          <GoogleOAuthButton
            className="flex h-[52px] items-center justify-center gap-2.5 rounded-lg border border-foreground/30 bg-card px-6 text-[15px] font-semibold text-foreground shadow-sm transition hover:border-foreground active:scale-[0.98] cursor-pointer"
            label={t("signInGoogle")}
          />
          <AuthModal
            defaultTab="doctor-approval"
            triggerLabel={locale === "vi" ? "Bác sĩ: Gửi hồ sơ duyệt" : "Doctor registration"}
            triggerClassName="flex h-[52px] items-center justify-center gap-2 rounded-xl border border-emerald-900/20 bg-card/85 px-6 text-[14.5px] font-medium text-foreground backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-900/45 hover:bg-emerald-900/6 dark:border-emerald-500/30 dark:bg-card/80 dark:hover:border-emerald-500/60 dark:hover:bg-emerald-500/10 cursor-pointer"
          />
          <AuthModal
            defaultTab="shop-approval"
            triggerLabel={locale === "vi" ? "Gian hàng: Gửi hồ sơ mở shop" : "Store registration"}
            triggerClassName="flex h-[52px] items-center justify-center gap-2 rounded-xl border border-emerald-900/20 bg-card/85 px-6 text-[14.5px] font-medium text-foreground backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-900/45 hover:bg-emerald-900/6 dark:border-emerald-500/30 dark:bg-card/80 dark:hover:border-emerald-500/60 dark:hover:bg-emerald-500/10 cursor-pointer"
          />
        </div>
      </section>

      <footer className="flex flex-col border-t border-border px-6 pt-5 pb-3 text-[13px] font-light md:h-[88px] md:flex-row md:items-center md:justify-between md:px-14 md:py-0">
        <span className="text-muted-foreground">© LAVIEM</span>
        <span className="flex flex-col md:flex-row md:gap-6">
          <Link href="/shop" className="flex min-h-11 items-center text-muted-foreground hover:text-foreground transition">
            {locale === "vi" ? "Kênh Người Bán" : "Seller channel"}
          </Link>
          <Link href="/specialist" className="-mt-2 flex min-h-11 items-center text-muted-foreground hover:text-foreground transition md:mt-0">
            {locale === "vi" ? "Cổng Bác Sĩ" : "Doctor portal"}
          </Link>
          <a href={APK_URL} className="-mt-2 flex min-h-11 items-center text-muted-foreground hover:text-foreground transition md:mt-0">
            {t("downloadAndroid")}
          </a>
          <Link href="/privacy" className="-mt-2 flex min-h-11 items-center text-muted-foreground hover:text-foreground transition md:mt-0">
            {t("privacyPolicy")}
          </Link>
        </span>
      </footer>
    </>
  );
}
