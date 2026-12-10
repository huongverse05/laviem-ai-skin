"use client";

import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  DEMO_FLOW_ACTIVE_KEY,
  DEMO_FLOW_EVENT,
  DEMO_FLOW_STEP_KEY,
  type DemoFlowStep,
} from "@/lib/demo-flow";

export function readDemoFlowState(): { active: boolean; stepNumber: number } {
  if (typeof window === "undefined") return { active: false, stepNumber: 1 };
  try {
    const active = window.localStorage.getItem(DEMO_FLOW_ACTIVE_KEY) === "1";
    const stepRaw = Number(window.localStorage.getItem(DEMO_FLOW_STEP_KEY) || "1");
    const stepNumber = stepRaw >= 1 && stepRaw <= 4 ? stepRaw : 1;
    return { active, stepNumber };
  } catch {
    return { active: false, stepNumber: 1 };
  }
}

export function setDemoFlowState(active: boolean, stepNumber?: number) {
  if (typeof window === "undefined") return;
  try {
    if (active) {
      window.localStorage.setItem(DEMO_FLOW_ACTIVE_KEY, "1");
      if (stepNumber !== undefined) {
        window.localStorage.setItem(DEMO_FLOW_STEP_KEY, String(stepNumber));
      }
    } else {
      window.localStorage.removeItem(DEMO_FLOW_ACTIVE_KEY);
      window.localStorage.removeItem(DEMO_FLOW_STEP_KEY);
    }
    window.dispatchEvent(new Event(DEMO_FLOW_EVENT));
  } catch {}
}

export async function switchToDemoStep(
  step: DemoFlowStep,
  router: { push: (href: string) => void; refresh: () => void },
  targetHref?: string,
): Promise<{ ok: boolean; error?: string }> {
  const destination = targetHref || step.primaryRoute;
  const supabase = createClient();

  try {
    await supabase.auth.signOut().catch(() => {});
    const { error } = await supabase.auth.signInWithPassword({
      email: step.account.email,
      password: step.account.password,
    });

    if (error) {
      if (step.fallbackRoute && !targetHref) {
        setDemoFlowState(true, step.stepNumber);
        toast.warning(
          `Tài khoản ${step.account.email} chưa được tạo trên Supabase. Đang mở bản xem trước /demo.`,
        );
        router.push(step.fallbackRoute);
        router.refresh();
        return { ok: false, error: error.message };
      }

      toast.error(
        `Chưa đăng nhập được tài khoản ${step.account.email}. Hãy chạy "bun run demo:seed" hoặc tạo tài khoản ở /demo-flow trước.`,
      );
      return { ok: false, error: error.message };
    }

    setDemoFlowState(true, step.stepNumber);
    toast.success(`Đã chuyển sang ${step.title} (${step.account.fullName})`);
    router.push(destination);
    router.refresh();
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể chuyển tài khoản demo.";
    toast.error(message);
    return { ok: false, error: message };
  }
}
