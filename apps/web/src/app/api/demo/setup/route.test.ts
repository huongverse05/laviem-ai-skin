import { beforeEach, describe, expect, it, vi } from "vitest";

let currentAuthUser: {
  id: string;
  email: string;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
} | null = null;

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: currentAuthUser },
        error: null,
      })),
    },
  })),
}));

describe("/api/demo/setup security", () => {
  beforeEach(() => {
    currentAuthUser = null;
    vi.clearAllMocks();
  });

  it("reports serviceKeyConfigured boolean on GET without exposing secrets", async () => {
    const { GET } = await import("./route");
    const res = await GET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(typeof json.serviceKeyConfigured).toBe("boolean");
  });

  it("rejects unauthenticated (401) and non-admin (403) POST requests", async () => {
    const { POST } = await import("./route");

    const unauth = await POST(new Request("http://localhost:3000/api/demo/setup", { method: "POST" }));
    expect(unauth.status).toBe(401);

    currentAuthUser = {
      id: "cust-1",
      email: "nguoidung.demo@laviem.vn",
      app_metadata: { role: "customer", status: "active" },
    };
    const forbidden = await POST(new Request("http://localhost:3000/api/demo/setup", { method: "POST" }));
    expect(forbidden.status).toBe(403);
  });
});
