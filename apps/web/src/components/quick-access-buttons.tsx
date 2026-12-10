"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { User, Stethoscope, Store, ShieldCheck, Loader2, ArrowRight } from "lucide-react";
import { DEMO_FLOW_STEPS, type DemoFlowStep } from "@/lib/demo-flow";
import { switchToDemoStep } from "@/lib/demo-flow-client";

const ROLE_ICONS = {
  customer: User,
  specialist: Stethoscope,
  shop: Store,
  admin: ShieldCheck,
} as const;

export function QuickAccessButtons() {
  const router = useRouter();
  const [loadingRole, setLoadingRole] = useState<string | null>(null);

  async function handleQuickEnter(step: DemoFlowStep) {
    setLoadingRole(step.role);
    try {
      await switchToDemoStep(step, router);
    } finally {
      setLoadingRole(null);
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex items-center gap-2">
        <span className="size-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
        <span className="text-[12px] font-semibold tracking-wider uppercase text-muted-foreground">
          Luồng trình diễn nhanh (1 → 2 → 3 → 4):
        </span>
      </div>

      <div className="grid w-full max-w-3xl grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {DEMO_FLOW_STEPS.map((step) => {
          const IconC = ROLE_ICONS[step.role];
          const isLoading = loadingRole === step.role;
          const isAdmin = step.role === "admin";

          return (
            <button
              key={step.role}
              type="button"
              disabled={loadingRole !== null}
              onClick={() => handleQuickEnter(step)}
              className={`group relative flex flex-col items-center justify-between gap-2 rounded-xl border p-3.5 text-center shadow-xs backdrop-blur-xs transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer ${
                isAdmin
                  ? "border-purple-700/40 bg-purple-700/10 hover:border-purple-700 hover:bg-purple-700/15 dark:border-purple-400/35 dark:bg-purple-500/15"
                  : "border-border bg-card hover:border-primary hover:shadow-md"
              }`}
            >
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase ${step.badgeClass}`}
              >
                Bước {step.stepNumber}/4
              </span>

              <div
                className={`flex size-10 items-center justify-center rounded-full transition ${
                  isAdmin
                    ? "bg-purple-700/20 text-purple-800 dark:text-purple-200 group-hover:bg-purple-700 group-hover:text-white"
                    : "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground"
                }`}
              >
                {isLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <IconC className="size-4.5" />
                )}
              </div>

              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[13px] font-bold text-foreground">
                  {step.shortLabel}
                </span>
                <span className="text-[11px] text-muted-foreground font-mono">
                  {step.account.email}
                </span>
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                  {isLoading ? "Đang đăng nhập..." : "Mở cổng ngay"}
                  <ArrowRight className="size-3" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
