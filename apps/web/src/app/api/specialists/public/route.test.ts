import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const { directoryMock, getSupabaseAdminClientMock } = vi.hoisted(() => ({
  directoryMock: vi.fn(),
  getSupabaseAdminClientMock: vi.fn(),
}));

vi.mock("@/lib/clinic-directory", () => ({
  directory: directoryMock,
}));

vi.mock("@/lib/supabase/storage-json", () => ({
  getSupabaseAdminClient: getSupabaseAdminClientMock,
}));

const MOCK_CLINICS = [
  { clinicId: "clinic-hcm-q1", clinicName: "LAVIEM Quận 1", regionId: "reg-hcm", regionName: "TP. Hồ Chí Minh" },
  { clinicId: "clinic-hn-hk", clinicName: "LAVIEM Hoàn Kiếm", regionId: "reg-hn", regionName: "Hà Nội" },
];

const MOCK_ACTIVE_SPECIALISTS = [
  {
    id: "doc-1",
    name: "BS. CKII Trần Minh Khang",
    specialty: "Mụn trứng cá",
    clinicId: "clinic-hcm-q1",
    clinicName: "LAVIEM Quận 1",
    regionId: "reg-hcm",
    regionName: "TP. Hồ Chí Minh",
    licenseId: "009988/BYT-CCHN",
  },
  {
    id: "doc-2",
    name: "BS. CKI Nguyễn Mai Hoa",
    specialty: "Sắc tố/Nám",
    clinicId: "clinic-hn-hk",
    clinicName: "LAVIEM Hoàn Kiếm",
    regionId: "reg-hn",
    regionName: "Hà Nội",
    licenseId: "014289/BYT-CCHN",
  },
];

describe("GET /api/specialists/public", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getSupabaseAdminClientMock.mockReturnValue({});
    directoryMock.mockResolvedValue({
      clinics: MOCK_CLINICS,
      specialists: MOCK_ACTIVE_SPECIALISTS,
    });
  });

  it("returns all active specialists and clinics when no query params are supplied", async () => {
    const res = await GET(new Request("http://localhost:3000/api/specialists/public"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.clinics).toHaveLength(2);
    expect(json.specialists).toHaveLength(2);
  });

  it("filters specialists by region, clinicId, specialty, and q query params", async () => {
    const byRegion = await GET(new Request("http://localhost:3000/api/specialists/public?region=reg-hcm"));
    const regionJson = await byRegion.json();
    expect(regionJson.specialists.map((s: { id: string }) => s.id)).toEqual(["doc-1"]);

    const bySpecialty = await GET(
      new Request("http://localhost:3000/api/specialists/public?specialty=pigment"),
    );
    const specJson = await bySpecialty.json();
    expect(specJson.specialists.map((s: { id: string }) => s.id)).toEqual(["doc-2"]);

    const byQuery = await GET(
      new Request("http://localhost:3000/api/specialists/public?clinicId=clinic-hn-hk&q=Mai+Hoa"),
    );
    const queryJson = await byQuery.json();
    expect(queryJson.specialists.map((s: { id: string }) => s.id)).toEqual(["doc-2"]);
  });

  it("returns 503 when Supabase admin client is unavailable", async () => {
    getSupabaseAdminClientMock.mockReturnValue(null);
    const res = await GET(new Request("http://localhost:3000/api/specialists/public"));
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.ok).toBe(false);
  });
});
