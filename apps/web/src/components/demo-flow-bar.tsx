"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Loader2,
  Presentation,
  X,
} from "lucide-react";
import {
  DEMO_FLOW_EVENT,
  DEMO_FLOW_STEPS,
  getDemoStepByNumber,
  getNextDemoStep,
} from "@/lib/demo-flow";
import { readDemoFlowState, setDemoFlowState, switchToDemoStep } from "@/lib/demo-flow-client";

function inferStepFromPathname(pathname: string, savedStep: number): number {
  if (pathname.startsWith("/admin")) return 4;
  if (pathname.startsWith("/shop") || pathname.startsWith("/seller")) {
    if (pathname === "/shop/checkout") return savedStep;
    return 3;
  }
  if (pathname.startsWith("/specialist")) return 2;
  if (
    pathname.startsWith("/app") ||
    pathname.startsWith("/demo") ||
    pathname.startsWith("/user") ||
    pathname.startsWith("/products") ||
    pathname.startsWith("/pay-demo")
  ) {
    return 1;
  }
  return savedStep;
}

export function DemoFlowBar() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [active, setActive] = useState(false);
  const [stepNumber, setStepNumber] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const [switchingRole, setSwitchingRole] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const state = readDemoFlowState();
      setActive(state.active);
      setStepNumber(inferStepFromPathname(pathname, state.stepNumber));
    };
    sync();
    window.addEventListener(DEMO_FLOW_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(DEMO_FLOW_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [pathname]);

  if (!active || pathname === "/demo-flow") return null;

  const currentStep = getDemoStepByNumber(stepNumber);
  const nextStep = getNextDemoStep(stepNumber);

  async function handleJump(targetStepNumber: number, targetHref?: string) {
    const target = getDemoStepByNumber(targetStepNumber);
    setSwitchingRole(target.role);
    try {
      await switchToDemoStep(target, router, targetHref);
    } finally {
      setSwitchingRole(null);
    }
  }

  return (
    <aside
      aria-label="Thanh điều phối luồng demo báo cáo"
      className="fixed right-4 bottom-20 z-50 w-[min(390px,calc(100vw-2rem))] rounded-2xl border border-border bg-card text-card-foreground shadow-xl md:bottom-4"
    >
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
          aria-expanded={expanded}
        >
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${currentStep.badgeClass}`}>
            {currentStep.stepNumber}/4
          </span>
          <span className="truncate text-xs font-bold text-foreground">
            {currentStep.shortLabel}
          </span>
          {expanded ? (
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
          )}
        </button>

        <div className="flex items-center gap-1.5">
          {nextStep ? (
            <button
              type="button"
              disabled={switchingRole !== null}
              onClick={() => handleJump(nextStep.stepNumber)}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-2.5 text-[11px] font-bold text-primary-foreground shadow-xs transition hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {switchingRole === nextStep.role ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <>
                  <span>Qua {nextStep.shortLabel}</span>
                  <ArrowRight className="size-3" />
                </>
              )}
            </button>
          ) : (
            <Link
              href="/demo-flow"
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-purple-700 px-2.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-purple-800 whitespace-nowrap"
            >
              <Presentation className="size-3" />
              <span>Tổng kết</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setDemoFlowState(false)}
            aria-label="Đóng thanh demo"
            title="Tắt thanh trình diễn"
            className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3 border-t border-border px-3.5 py-3 text-xs">
          <div className="grid grid-cols-4 gap-1">
            {DEMO_FLOW_STEPS.map((s) => {
              const isCurrent = s.stepNumber === currentStep.stepNumber;
              return (
                <button
                  key={s.role}
                  type="button"
                  disabled={switchingRole !== null}
                  onClick={() => handleJump(s.stepNumber)}
                  className={`flex flex-col items-center rounded-lg border px-1.5 py-1.5 text-center transition cursor-pointer ${
                    isCurrent
                      ? "border-primary bg-primary/10 font-bold text-primary"
                      : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <span className="text-[10px]">B{s.stepNumber}</span>
                  <span className="truncate w-full text-[10.5px]">{s.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <p className="font-semibold text-foreground">{currentStep.title}</p>
            <p className="text-[11px] leading-relaxed text-muted-foreground">{currentStep.summary}</p>
            <ul className="space-y-1 pt-0.5">
              {currentStep.checklist.map((item) => (
                <li key={item} className="flex items-start gap-1.5 text-[11px] text-foreground/90">
                  <CheckCircle2 className="mt-0.5 size-3 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {currentStep.subRoutes.map((sub) => (
              <Link
                key={sub.href}
                href={sub.href}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-2 px-2 py-1 text-[11px] font-medium text-foreground hover:border-primary transition"
              >
                <Compass className="size-3 text-primary" />
                <span>{sub.label}</span>
              </Link>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-2 text-[11px]">
            <span className="font-mono text-muted-foreground">{currentStep.account.email}</span>
            <Link href="/demo-flow" className="font-semibold text-primary hover:underline">
              Mở trang Kịch bản →
            </Link>
          </div>
        </div>
      )}
    </aside>
  );
}
