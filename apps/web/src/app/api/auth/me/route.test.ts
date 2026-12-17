import { expect, it, vi } from "vitest";
import { GET } from "./route";

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({
    data: { user: { id: "spec-test", email: "spec@example.invalid",
      app_metadata: { role: "specialist", status: "active" },
      user_metadata: { license_id: "  ", hospital: null } } }, error: null,
  }) } }),
}));
vi.mock("@/lib/supabase/storage-json", () => ({ downloadStorageJson: async () => [] }));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({}) }));

it("returns null for all three missing professional fields", async () => {
  const response = await GET();
  expect(response.status).toBe(200);
  expect((await response.json()).user).toMatchObject({
    role: "specialist", licenseId: null, hospital: null, specialty: null,
  });
});
