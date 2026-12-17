import { describe, it, expect, vi, beforeEach } from "vitest";
import { PATCH } from "./route";
import type { Routing } from "@/components/doctor-directory";

const original = { id: "case", regionId: "north", assignedDoctorId: "a", assignedDoctor: "An" };
let actorId = "a";
let rows: (Routing & { id: string })[];
vi.mock("@/lib/session-auth", () => ({
  requireRoleActor: async () => ({ ok: true, actor: { role: "specialist", userId: actorId } }),
}));
vi.mock("@/lib/supabase/storage-json", () => ({
  getSupabaseAdminClient: () => ({}),
  updateStorageJsonList: async (
    _path: string,
    _db: unknown,
    mutate: (list: typeof rows) => { next: typeof rows | null; result: boolean },
  ) => {
    const { next, result } = mutate(rows);
    if (next) rows = next;
    return result;
  },
}));
vi.mock("@/lib/clinic-directory", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/clinic-directory")>()),
  directory: async () => ({
    specialists: [
      { id: "a", name: "An", regionId: "north" },
      { id: "b", name: "Bình", regionId: "north", clinicId: "clinic", specialty: "Mụn" },
      { id: "c", name: "Chi", regionId: "south" },
    ],
  }),
}));

const transfer = (assignedDoctorId: string, reason = "Hội chẩn") =>
  PATCH(
    new Request("http://localhost/api/specialist/cases/reassign", {
      method: "PATCH",
      body: JSON.stringify({ caseId: "case", assignedDoctorId, previousDoctorId: "a", reason }),
    }),
  );

describe("Case reassignment", () => {
  beforeEach(() => {
    actorId = "a";
    rows = [{ ...original }];
  });
  it("blocks an outside doctor even when the recipient is in the correct region", async () => {
    actorId = "c";
    expect((await transfer("b")).status).toBe(409);
    expect(rows).toEqual([original]);
  });
  it("records a transfer once and rejects stale updates", async () => {
    expect((await transfer("b")).ok).toBe(true);
    expect((await transfer("b")).status).toBe(409);
    expect(rows[0]).toMatchObject({
      assignedDoctorId: "b",
      clinicId: "clinic",
      specialty: "Mụn",
      transferHistory: [{ fromDoctor: "An", toDoctor: "Bình", reason: "Hội chẩn" }],
    });
  });
  it("rejects an empty reason, self-transfer and a different region", async () => {
    expect((await transfer("b", "  ")).status).toBe(400);
    expect((await transfer("a")).status).toBe(409);
    expect((await transfer("c")).status).toBe(409);
    expect(rows).toEqual([original]);
  });
});
