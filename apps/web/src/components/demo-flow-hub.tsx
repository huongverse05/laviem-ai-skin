"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  KeyRound,
  Loader2,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Store,
  Terminal,
  User,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/site-header";
import { AuthModal } from "@/components/auth-modal";
import { DEMO_FLOW_STEPS, DEMO_PASSWORD, type DemoFlowStep } from "@/lib/demo-flow";
import { switchToDemoStep } from "@/lib/demo-flow-client";

const STEP_ICONS = {
  customer: User,
  specialist: Stethoscope,
  shop: Store,
  admin: ShieldCheck,
} as const;

export function DemoFlowHub() {
  const router = useRouter();
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [serviceKeyConfigured, setServiceKeyConfigured] = useState<boolean | null>(null);
  const [currentUser, setCurrentUser] = useState<{
    email?: string;
    role?: string;
    fullName?: string;
  } | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [seedReport, setSeedReport] = useState<string | null>(null);

  async function refreshStatus() {
    try {
      const [setupRes, meRes] = await Promise.all([
        fetch("/api/demo/setup", { cache: "no-store" }),
        fetch("/api/auth/me", { cache: "no-store" }),
      ]);
      if (setupRes.ok) {
        const setupJson = await setupRes.json();
        setServiceKeyConfigured(Boolean(setupJson.serviceKeyConfigured));
      }
      if (meRes.ok) {
        const meJson = await meRes.json();
        setCurrentUser(meJson.authenticated ? meJson.user : null);
      }
    } catch {}
  }

  useEffect(() => {
    refreshStatus();
  }, []);

  async function handleCopy(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success(`Đã sao chép: ${value}`);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast.error("Không thể sao chép vào clipboard.");
    }
  }

  async function handleEnterStep(step: DemoFlowStep, targetHref?: string) {
    setLoadingRole(`${step.role}:${targetHref || step.primaryRoute}`);
    try {
      await switchToDemoStep(step, router, targetHref);
    } finally {
      setLoadingRole(null);
    }
  }

  async function handleProvisionAccounts() {
    setSeeding(true);
    setSeedReport(null);
    try {
      const res = await fetch("/api/demo/setup", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Chưa thể khởi tạo tài khoản.");
        setSeedReport(json.error || "Lỗi khởi tạo tài khoản.");
        return;
      }
      const createdList = Array.isArray(json.report?.accounts)
        ? json.report.accounts
            .map((a: { email: string; action: string }) => `${a.email} (${a.action === "created" ? "tạo mới" : "đồng bộ"})`)
            .join(" • ")
        : "Đã tạo xong 4 tài khoản.";
      toast.success(json.message || "Khởi tạo 4 tài khoản demo thành công!");
      setSeedReport(createdList);
      await refreshStatus();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi kết nối máy chủ.");
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-muted transition"
            >
              <ArrowLeft className="size-3.5" />
              <span>Trang chủ</span>
            </Link>
            <div className="flex items-center gap-2">
              <LogoMark className="size-6 shrink-0" />
              <div>
                <h1 className="text-sm font-bold tracking-tight sm:text-base">
                  Kịch Bản Demo Báo Cáo Đồ Án (4 Bước)
                </h1>
                <p className="text-[11px] text-muted-foreground">
                  Người dùng → Bác sĩ Da liễu → Người bán hàng → Admin
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentUser?.email ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700/30 bg-emerald-700/10 px-3 py-1 text-xs font-semibold text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200">
                <span className="size-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                Đang đăng nhập: {currentUser.email} ({currentUser.role})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-medium text-muted-foreground">
                Chưa đăng nhập phiên
              </span>
            )}
            <button
              type="button"
              disabled={loadingRole !== null}
              onClick={() => handleEnterStep(DEMO_FLOW_STEPS[0])}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-sm hover:opacity-90 disabled:opacity-50 cursor-pointer transition"
            >
              <Play className="size-3.5" />
              <span>Bắt đầu từ Bước 1 (Người dùng)</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        {/* Visual Pipeline Overview */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                <Sparkles className="size-3.5" />
                Luồng dữ liệu khép kín khi trình diễn
              </span>
              <h2 className="mt-1 text-lg font-bold text-foreground sm:text-xl">
                Quy trình 4 vai trò liên kết trực tiếp qua Supabase
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Mật khẩu chung cho cả 4 tài khoản demo:{" "}
              <button
                type="button"
                onClick={() => handleCopy(DEMO_PASSWORD, "shared-pass")}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-2 px-2 py-0.5 font-mono font-bold text-foreground hover:border-primary cursor-pointer"
              >
                {DEMO_PASSWORD}
                {copiedKey === "shared-pass" ? <Check className="size-3 text-emerald-700" /> : <Copy className="size-3" />}
              </button>
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-4">
            {DEMO_FLOW_STEPS.map((step, idx) => {
              const IconC = STEP_ICONS[step.role];
              return (
                <div
                  key={step.role}
                  className="relative flex flex-col justify-between rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${step.badgeClass}`}>
                      Bước {step.stepNumber}
                    </span>
                    <IconC className="size-4 text-muted-foreground" />
                  </div>
                  <div className="mt-2.5">
                    <p className="text-sm font-bold text-foreground">{step.shortLabel}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{step.account.email}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 text-[11px] font-semibold">
                    <span className="text-muted-foreground">{step.primaryRoute}</span>
                    {idx < DEMO_FLOW_STEPS.length - 1 ? (
                      <span className="text-primary">→ Bước {step.stepNumber + 1}</span>
                    ) : (
                      <span className="text-purple-700 dark:text-purple-300">Hoàn tất</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Account Provisioning & Live Registration Section */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-xs lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="size-4 text-primary" />
                <h2 className="text-base font-bold text-foreground">
                  Khởi tạo 4 tài khoản demo mới & dữ liệu mẫu
                </h2>
              </div>
              <button
                type="button"
                onClick={refreshStatus}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              >
                <RefreshCw className="size-3" />
                <span>Kiểm tra lại</span>
              </button>
            </div>

            {serviceKeyConfigured === false ? (
              <div className="rounded-xl border border-amber-700/30 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:border-amber-400/30 dark:text-amber-100 space-y-2">
                <p className="font-bold">
                  Máy chủ hiện tại chưa có <code>SUPABASE_SERVICE_ROLE_KEY</code> trong <code>apps/web/.env.local</code>.
                </p>
                <p className="leading-relaxed">
                  Để tự động tạo cả 4 tài khoản (kể cả Bác sĩ, Shop, Admin có phân quyền <code>app_metadata</code>) cùng bệnh án, sản phẩm và đơn hàng mẫu, hãy dán <code>SUPABASE_SERVICE_ROLE_KEY</code> vào <code>apps/web/.env.local</code> rồi chạy:
                </p>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 font-mono text-[11px] text-foreground">
                  <span className="flex items-center gap-2">
                    <Terminal className="size-3.5 text-primary" />
                    bun run demo:seed
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy("bun run demo:seed", "seed-cmd")}
                    className="inline-flex items-center gap-1 text-primary font-sans font-semibold hover:underline cursor-pointer"
                  >
                    {copiedKey === "seed-cmd" ? "Đã chép" : "Sao chép"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-muted-foreground">
                <p className="leading-relaxed">
                  {currentUser?.role === "admin"
                    ? "Bạn đang đăng nhập với quyền Admin và máy chủ đã sẵn sàng Service Key. Nhấn nút dưới đây để tạo/đồng bộ ngay 4 tài khoản demo mới."
                    : "Khi đăng nhập bằng tài khoản Admin (ví dụ Super Admin), bạn có thể nhấn 1 nút bên dưới để tạo hoặc đặt lại 4 tài khoản demo + bệnh án + đơn hàng mẫu."}
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={seeding || currentUser?.role !== "admin"}
                    onClick={handleProvisionAccounts}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                  >
                    {seeding ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                    <span>Tạo / Đồng bộ 4 tài khoản Demo ngay</span>
                  </button>
                  {currentUser?.role !== "admin" && (
                    <AuthModal
                      defaultTab="sign-in"
                      triggerLabel="Đăng nhập Admin để khởi tạo"
                      triggerClassName="inline-flex h-10 items-center gap-1.5 rounded-xl border border-purple-700/40 bg-purple-700/10 px-3.5 text-xs font-bold text-purple-900 dark:text-purple-200 hover:bg-purple-700/20 cursor-pointer"
                    />
                  )}
                </div>
                {seedReport && (
                  <p className="rounded-lg border border-emerald-700/30 bg-emerald-700/10 px-3 py-2 text-xs font-medium text-emerald-900 dark:text-emerald-200">
                    {seedReport}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-xs lg:col-span-5">
            <div className="flex items-center gap-2">
              <UserPlus className="size-4 text-primary" />
              <h2 className="text-base font-bold text-foreground">
                Hoặc tạo tài khoản mới trực tiếp (Live)
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Nếu giáo viên muốn xem quy trình đăng ký mới từ đầu và Admin xét duyệt ở Bước 4, hãy mở biểu mẫu bên dưới:
            </p>
            <div className="flex flex-col gap-2">
              <AuthModal
                defaultTab="register"
                triggerLabel="1. Đăng ký tài khoản Người dùng mới"
                triggerClassName="inline-flex h-9 w-full items-center justify-between rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-primary cursor-pointer"
              />
              <AuthModal
                defaultTab="doctor-approval"
                triggerLabel="2. Gửi hồ sơ đăng ký Bác sĩ mới (Chờ Admin duyệt)"
                triggerClassName="inline-flex h-9 w-full items-center justify-between rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-primary cursor-pointer"
              />
              <AuthModal
                defaultTab="shop-approval"
                triggerLabel="3. Gửi hồ sơ mở Gian hàng mới (Chờ Admin duyệt)"
                triggerClassName="inline-flex h-9 w-full items-center justify-between rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:border-primary cursor-pointer"
              />
            </div>
          </div>
        </section>

        {/* Detailed 4-Step Cards */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-foreground">Chi tiết kịch bản từng bước báo cáo</h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {DEMO_FLOW_STEPS.map((step) => {
              const IconC = STEP_ICONS[step.role];
              const isBusy = loadingRole?.startsWith(`${step.role}:`);
              return (
                <article
                  key={step.role}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl border ${step.accentClass}`}>
                          <IconC className="size-5" />
                        </div>
                        <div>
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${step.badgeClass}`}>
                            {step.account.badge}
                          </span>
                          <h3 className="mt-1 text-base font-bold text-foreground">{step.title}</h3>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-muted-foreground">{step.summary}</p>

                    {/* Credentials box */}
                    <div className="rounded-xl border border-border bg-surface-2 p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Họ tên / Đơn vị:</span>
                        <span className="font-semibold text-foreground text-right">{step.account.fullName}</span>
                      </div>
                      {step.account.shopName && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground">Tên Gian hàng:</span>
                          <span className="font-semibold text-foreground text-right">{step.account.shopName}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Email đăng nhập:</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(step.account.email, `email-${step.role}`)}
                          className="inline-flex items-center gap-1 font-mono font-bold text-foreground hover:text-primary cursor-pointer"
                        >
                          {step.account.email}
                          {copiedKey === `email-${step.role}` ? (
                            <Check className="size-3 text-emerald-700" />
                          ) : (
                            <Copy className="size-3" />
                          )}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Mật khẩu:</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(step.account.password, `pass-${step.role}`)}
                          className="inline-flex items-center gap-1 font-mono font-semibold text-foreground hover:text-primary cursor-pointer"
                        >
                          {step.account.password}
                          {copiedKey === `pass-${step.role}` ? (
                            <Check className="size-3 text-emerald-700" />
                          ) : (
                            <Copy className="size-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Interactive Presentation Checklist */}
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        Thao tác trình bày với giáo viên:
                      </p>
                      <ul className="space-y-1.5">
                        {step.checklist.map((line, i) => {
                          const key = `${step.role}-${i}`;
                          const done = Boolean(checkedItems[key]);
                          return (
                            <li key={key}>
                              <label className="flex cursor-pointer items-start gap-2 rounded-lg p-1 text-xs hover:bg-muted/60">
                                <input
                                  type="checkbox"
                                  checked={done}
                                  onChange={() =>
                                    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }))
                                  }
                                  className="mt-0.5 size-3.5 rounded border-border accent-primary"
                                />
                                <span className={done ? "line-through text-muted-foreground" : "text-foreground"}>
                                  {line}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-border pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {step.subRoutes.map((sub) => (
                        <button
                          key={sub.href}
                          type="button"
                          disabled={loadingRole !== null}
                          onClick={() => handleEnterStep(step, sub.href)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-primary transition cursor-pointer"
                        >
                          <span>{sub.label}</span>
                          <ExternalLink className="size-3 text-muted-foreground" />
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={loadingRole !== null}
                      onClick={() => handleEnterStep(step)}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      {isBusy ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <>
                          <CheckCircle2 className="size-4" />
                          <span>Đăng nhập & Mở {step.shortLabel} ({step.primaryRoute})</span>
                          <ArrowRight className="size-4" />
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
