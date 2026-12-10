import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DemoFlowHub } from "./demo-flow-hub";
import { NextIntlClientProvider } from "next-intl";
import viMessages from "../../messages/vi.json";

const push = vi.fn();
const refresh = vi.fn();
const signInWithPassword = vi.fn();
const signOut = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signInWithPassword,
      signOut,
      signInWithOAuth: vi.fn(),
    },
  }),
}));

describe("DemoFlowHub", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    signOut.mockResolvedValue({ error: null });
    signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    global.fetch = vi.fn().mockImplementation(async (url: string | URL | Request) => {
      const target = String(url);
      if (target.startsWith("/api/demo/setup")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ ok: true, serviceKeyConfigured: false }),
        } as Response;
      }
      if (target.startsWith("/api/auth/me")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ authenticated: false, role: "guest" }),
        } as Response;
      }
      return { ok: true, status: 200, json: async () => ({ ok: true }) } as Response;
    });
  });

  it("renders all 4 demo flow steps in order: Người dùng -> Bác sĩ -> Người bán hàng -> Admin", async () => {
    render(
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <DemoFlowHub />
      </NextIntlClientProvider>,
    );

    expect(await screen.findByText("Bước 1: Người dùng (Bệnh nhân)")).toBeInTheDocument();
    expect(screen.getByText("Bước 2: Bác sĩ Da liễu")).toBeInTheDocument();
    expect(screen.getByText("Bước 3: Người bán hàng (Shop)")).toBeInTheDocument();
    expect(screen.getByText("Bước 4: Quản trị viên (Admin)")).toBeInTheDocument();
    expect(screen.getByText(/bun run demo:seed/)).toBeInTheDocument();
  });

  it("signs in as the selected role and activates DemoFlowBar state when clicking step CTA", async () => {
    render(
      <NextIntlClientProvider locale="vi" messages={viMessages}>
        <DemoFlowHub />
      </NextIntlClientProvider>,
    );

    const enterDoctorBtn = await screen.findByRole("button", {
      name: /Đăng nhập & Mở Bác sĩ \(\/specialist\)/i,
    });
    fireEvent.click(enterDoctorBtn);

    await waitFor(() => {
      expect(signInWithPassword).toHaveBeenCalledWith({
        email: "bacsi.demo@laviem.vn",
        password: "LaviemDemo@2026",
      });
      expect(push).toHaveBeenCalledWith("/specialist");
    });
    expect(window.localStorage.getItem("laviem_demo_flow_active")).toBe("1");
    expect(window.localStorage.getItem("laviem_demo_flow_step")).toBe("2");
  });
});
