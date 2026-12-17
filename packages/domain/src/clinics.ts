export const DERMATOLOGY_SPECIALTIES = [
  { id: "acne", label: "Mụn trứng cá", description: "Mụn trứng cá & Viêm nang lông" },
  { id: "barrier_sensitive", label: "Phục hồi da nhạy cảm", description: "Phục hồi hàng rào da & Da nhạy cảm" },
  { id: "pigment", label: "Sắc tố/Nám", description: "Sắc tố, Nám & Thâm sau viêm (PIH/PIE)" },
  { id: "dermatitis", label: "Viêm da cơ địa", description: "Viêm da cơ địa & Kích ứng" },
  { id: "general", label: "Da liễu tổng quát", description: "Khám & sàng lọc da liễu tổng quát" },
] as const;

export type DermatologySpecialtyId = (typeof DERMATOLOGY_SPECIALTIES)[number]["id"];

export interface Region {
  id: string;
  province: string;
  district?: string;
}

export interface Clinic {
  id: string;
  name: string;
  regionId: string;
  regionLabel: string;
  address?: string;
  phone?: string;
  specialties: string[];
  isActive: boolean;
}

export interface PublicSpecialistProfile {
  id: string;
  name: string;
  specialty: string;
  hospital?: string;
  clinicId: string;
  clinicName: string;
  regionId: string;
  regionName: string;
  licenseId: string;
}

export interface SpecialistDirectoryQuery {
  region?: string | null;
  clinicId?: string | null;
  specialty?: string | null;
  q?: string | null;
}

/**
 * Identity verification contract (CCCD QR) — never exposes the full 12-digit CCCD number.
 */
export interface IdentityVerification {
  verified: boolean;
  method: "cccd_qr" | "unverified";
  maskedCccd?: string;
  last4?: string;
  cccdHash?: string;
  verifiedFullName?: string;
  dob?: string;
  gender?: string;
  permanentAddress?: string;
  verifiedAt?: string;
}

/**
 * Human-in-the-Loop AI clinical advice contract for prescriptions.
 */
export interface ClinicalAiAdviceContract {
  draftDoctorNotes?: string;
  confirmedByDoctor: boolean;
  doctorNotes: string;
}

export const DEFAULT_SEED_CLINICS: Clinic[] = [
  {
    id: "clinic-hcm-q1",
    name: "Trung tâm Da liễu LAVIEM Quận 1",
    regionId: "reg-hcm",
    regionLabel: "TP. Hồ Chí Minh",
    address: "Số 45 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    phone: "028 3822 1199",
    specialties: ["Mụn trứng cá", "Phục hồi da nhạy cảm", "Sắc tố/Nám"],
    isActive: true,
  },
  {
    id: "clinic-hcm-td",
    name: "Phòng khám Chuyên khoa Da liễu Thủ Đức",
    regionId: "reg-hcm",
    regionLabel: "TP. Hồ Chí Minh",
    address: "Số 118 Võ Văn Ngân, Phường Bình Thọ, TP. Thủ Đức, TP. Hồ Chí Minh",
    phone: "028 3722 8866",
    specialties: ["Viêm da cơ địa", "Phục hồi da nhạy cảm"],
    isActive: true,
  },
  {
    id: "clinic-hn-hk",
    name: "Trung tâm Da liễu LAVIEM Hoàn Kiếm",
    regionId: "reg-hn",
    regionLabel: "Hà Nội",
    address: "Số 16 Hàng Bài, Phường Tràng Tiền, Quận Hoàn Kiếm, Hà Nội",
    phone: "024 3936 5522",
    specialties: ["Sắc tố/Nám", "Mụn trứng cá"],
    isActive: true,
  },
  {
    id: "clinic-hn-cg",
    name: "Phòng khám Da liễu Cầu Giấy",
    regionId: "reg-hn",
    regionLabel: "Hà Nội",
    address: "Số 82 Xuân Thủy, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội",
    phone: "024 3795 4411",
    specialties: ["Viêm da cơ địa", "Da liễu tổng quát"],
    isActive: true,
  },
  {
    id: "clinic-dn-hc",
    name: "Trung tâm Da liễu LAVIEM Hải Châu",
    regionId: "reg-dn",
    regionLabel: "Đà Nẵng",
    address: "Số 210 Bạch Đằng, Phường Phước Ninh, Quận Hải Châu, Đà Nẵng",
    phone: "0236 3822 779",
    specialties: ["Phục hồi da nhạy cảm", "Da liễu tổng quát"],
    isActive: true,
  },
  {
    id: "clinic-ct-nk",
    name: "Phòng khám Da liễu Ninh Kiều",
    regionId: "reg-ct",
    regionLabel: "Cần Thơ",
    address: "Số 135 Đường 30 Tháng 4, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ",
    phone: "0292 3831 200",
    specialties: ["Mụn trứng cá", "Da liễu tổng quát"],
    isActive: true,
  },
];

function normText(value: string | null | undefined): string {
  return (value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

/**
 * Masks a 12-digit Vietnamese CCCD number so only the last 4 digits remain visible ("********1234").
 */
export function maskCccd(rawCccd: string): { maskedCccd: string; last4: string } | null {
  const digits = rawCccd.replace(/\D/g, "");
  if (digits.length < 4) return null;
  const last4 = digits.slice(-4);
  const maskLen = Math.max(4, digits.length - 4);
  return { maskedCccd: `${"*".repeat(maskLen)}${last4}`, last4 };
}

/**
 * Sanitizes an IdentityVerification payload so raw CCCD numbers are never stored or returned publicly.
 */
export function sanitizeIdentityVerification(
  input: Partial<IdentityVerification> & { cccd?: string; cccdNumber?: string; cccdLast4?: string } | null | undefined,
): IdentityVerification {
  if (!input || input.verified !== true) {
    return { verified: false, method: "unverified" };
  }
  const raw = input.cccd || input.cccdNumber || input.maskedCccd || input.last4 || input.cccdLast4 || "";
  const masked = maskCccd(raw);
  return {
    verified: true,
    method: "cccd_qr",
    ...(masked ? { maskedCccd: masked.maskedCccd, last4: masked.last4 } : {}),
    ...(input.cccdHash ? { cccdHash: input.cccdHash } : {}),
    ...(input.verifiedFullName ? { verifiedFullName: input.verifiedFullName.trim() } : {}),
    ...(input.dob ? { dob: input.dob.trim() } : {}),
    ...(input.gender ? { gender: input.gender.trim() } : {}),
    ...(input.permanentAddress ? { permanentAddress: input.permanentAddress.trim() } : {}),
    ...(input.verifiedAt ? { verifiedAt: input.verifiedAt } : {}),
  };
}

/**
 * Filters public specialists by region (id or name), clinicId, specialty (id or label), and free-text query.
 */
export function filterPublicSpecialists<T extends PublicSpecialistProfile>(
  specialists: readonly T[],
  query: SpecialistDirectoryQuery,
): T[] {
  const regionQ = normText(query.region);
  const clinicQ = (query.clinicId ?? "").trim();
  const specialtyQ = normText(query.specialty);
  const searchQ = normText(query.q);

  const matchedSpecialtyMeta = specialtyQ
    ? DERMATOLOGY_SPECIALTIES.find((s) => s.id === specialtyQ || normText(s.label) === specialtyQ)
    : undefined;

  return specialists.filter((doc) => {
    if (regionQ) {
      const matchRegion = normText(doc.regionId) === regionQ || normText(doc.regionName).includes(regionQ);
      if (!matchRegion) return false;
    }
    if (clinicQ && doc.clinicId !== clinicQ) {
      return false;
    }
    if (specialtyQ) {
      const docSpec = normText(doc.specialty);
      const matchSpec =
        docSpec === specialtyQ ||
        docSpec.includes(specialtyQ) ||
        (matchedSpecialtyMeta ? docSpec.includes(normText(matchedSpecialtyMeta.label)) : false);
      if (!matchSpec) return false;
    }
    if (searchQ) {
      const haystack = `${normText(doc.name)} ${normText(doc.clinicName)} ${normText(doc.hospital)} ${normText(doc.regionName)} ${normText(doc.specialty)}`;
      if (!haystack.includes(searchQ)) return false;
    }
    return true;
  });
}
