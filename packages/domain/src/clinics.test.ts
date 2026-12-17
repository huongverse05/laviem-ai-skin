import { describe, expect, it } from "vitest";
import {
  DEFAULT_SEED_CLINICS,
  DERMATOLOGY_SPECIALTIES,
  filterPublicSpecialists,
  maskCccd,
  sanitizeIdentityVerification,
  type PublicSpecialistProfile,
} from "./clinics";

const SPECIALISTS: PublicSpecialistProfile[] = [
  {
    id: "d1",
    name: "BS. CKII Trần Minh Khang",
    specialty: "Mụn trứng cá",
    clinicId: "clinic-hcm-q1",
    clinicName: "Trung tâm Da liễu LAVIEM Quận 1",
    regionId: "reg-hcm",
    regionName: "TP. Hồ Chí Minh",
    licenseId: "009988/BYT-CCHN",
  },
  {
    id: "d2",
    name: "BS. CKI Nguyễn Mai Hoa",
    specialty: "Sắc tố/Nám",
    clinicId: "clinic-hn-hk",
    clinicName: "Trung tâm Da liễu LAVIEM Hoàn Kiếm",
    regionId: "reg-hn",
    regionName: "Hà Nội",
    licenseId: "014289/BYT-CCHN",
  },
  {
    id: "d3",
    name: "ThS. BS Lê Thu Trang",
    specialty: "Phục hồi da nhạy cảm",
    clinicId: "clinic-hcm-q1",
    clinicName: "Trung tâm Da liễu LAVIEM Quận 1",
    regionId: "reg-hcm",
    regionName: "TP. Hồ Chí Minh",
    licenseId: "012456/BYT-CCHN",
  },
];

describe("clinics domain", () => {
  it("exports standard dermatology specialties and active seed clinics", () => {
    expect(DERMATOLOGY_SPECIALTIES.map((s) => s.id)).toEqual([
      "acne",
      "barrier_sensitive",
      "pigment",
      "dermatitis",
      "general",
    ]);
    expect(DEFAULT_SEED_CLINICS.length).toBeGreaterThanOrEqual(4);
    expect(DEFAULT_SEED_CLINICS.every((c) => c.isActive && c.regionId && c.regionLabel)).toBe(true);
  });

  it("masks 12-digit CCCD and never leaks full digits via sanitizeIdentityVerification", () => {
    expect(maskCccd("079204004821")).toEqual({ maskedCccd: "********4821", last4: "4821" });
    expect(maskCccd("123")).toBeNull();

    const clean = sanitizeIdentityVerification({
      verified: true,
      cccd: "079204004821",
      verifiedFullName: " Nguyễn Minh Anh ",
      dob: "2004-05-18",
    });
    expect(clean.verified).toBe(true);
    expect(clean.method).toBe("cccd_qr");
    expect(clean.maskedCccd).toBe("********4821");
    expect(clean.last4).toBe("4821");
    expect(clean.verifiedFullName).toBe("Nguyễn Minh Anh");
    expect(JSON.stringify(clean)).not.toContain("079204004821");

    expect(sanitizeIdentityVerification({ verified: false })).toEqual({
      verified: false,
      method: "unverified",
    });
  });

  it("filters public specialists by region, clinicId, specialty (id or label), and search query", () => {
    expect(filterPublicSpecialists(SPECIALISTS, { region: "reg-hcm" }).map((d) => d.id)).toEqual(["d1", "d3"]);
    expect(filterPublicSpecialists(SPECIALISTS, { region: "Hà Nội" }).map((d) => d.id)).toEqual(["d2"]);
    expect(filterPublicSpecialists(SPECIALISTS, { clinicId: "clinic-hcm-q1", specialty: "acne" }).map((d) => d.id)).toEqual(["d1"]);
    expect(filterPublicSpecialists(SPECIALISTS, { specialty: "Phục hồi da nhạy cảm" }).map((d) => d.id)).toEqual(["d3"]);
    expect(filterPublicSpecialists(SPECIALISTS, { q: "Hoàn Kiếm" }).map((d) => d.id)).toEqual(["d2"]);
  });
});
