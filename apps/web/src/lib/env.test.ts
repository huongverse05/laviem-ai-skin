import { afterEach, describe, expect, it, vi } from "vitest";
import { googleWebClientId, requireEnv, supabaseEnv } from "./env";

afterEach(() => vi.unstubAllEnvs());

describe("requireEnv", () => {
  it("returns a set value", () => {
    expect(requireEnv("X", "abc")).toBe("abc");
  });

  it("names the variable when it is missing or empty", () => {
    expect(() => requireEnv("NEXT_PUBLIC_SUPABASE_URL", undefined)).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
    expect(() => requireEnv("NEXT_PUBLIC_SUPABASE_URL", "")).toThrow(/\.env\.example/);
  });
});

describe("supabaseEnv", () => {
  it("falls back to public defaults when env vars are missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    const env = supabaseEnv();
    expect(env.url).toMatch(/^https:\/\/.+\.supabase\.co$/);
    expect(env.anonKey.length).toBeGreaterThan(20);
  });

  it("returns both values when set", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "k");
    expect(supabaseEnv()).toEqual({ url: "https://x.supabase.co", anonKey: "k" });
  });
});

describe("googleWebClientId", () => {
  it("falls back to public client id when missing and returns override when set", () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID", "");
    expect(googleWebClientId()).toMatch(/\.apps\.googleusercontent\.com$/);
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID", "custom-id");
    expect(googleWebClientId()).toBe("custom-id");
  });
});
