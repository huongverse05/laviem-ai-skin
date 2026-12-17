import type { IdentityVerification } from "./clinics";

export interface ParsedCccdQr {
  /** 12-digit CCCD — keep server-side/transient only; never render or store publicly. */
  cccdNumber: string;
  maskedCccd: string;
  last4: string;
  oldCmnd: string;
  fullName: string;
  /** ISO date YYYY-MM-DD */
  dob: string;
  gender: string;
  permanentAddress: string;
  /** ISO date YYYY-MM-DD */
  issueDate: string;
}

export type ParseCccdQrResult =
  | { ok: true; data: ParsedCccdQr }
  | { ok: false; error: string };

/**
 * Masks a 12-digit Vietnamese CCCD number into "********1234".
 */
export function maskCccdNumber(cccd: string): string {
  const digits = cccd.replace(/\D/g, "");
  if (digits.length < 4) return "****";
  const last4 = digits.slice(-4);
  return `${"*".repeat(Math.max(4, digits.length - 4))}${last4}`;
}

function parseDdMmYyyy(raw: string): string | null {
  const digits = raw.trim();
  if (!/^\d{8}$/.test(digits)) return null;
  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return null;
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Parses a Vietnamese chip-based CCCD QR payload according to Ministry of Public Security format:
 *   cccd(12 digits)|oldCmnd(optional)|fullName|dob(ddmmyyyy)|gender|permanentAddress|issueDate(ddmmyyyy)
 */
export function parseCccdQrPayload(raw: string): ParseCccdQrResult {
  if (typeof raw !== "string" || !raw.trim()) {
    return { ok: false, error: "Mã QR trống hoặc không đọc được nội dung." };
  }

  const parts = raw.trim().split("|");
  if (parts.length < 7) {
    return {
      ok: false,
      error: "Chuỗi QR không đúng chuẩn CCCD gắn chip (cần đủ 7 trường phân tách bởi dấu '|').",
    };
  }

  const cccdNumber = parts[0].trim();
  const oldCmnd = parts[1].trim();
  const fullName = parts[2].trim().replace(/\s+/g, " ");
  const dobRaw = parts[3].trim();
  const gender = parts[4].trim();
  const permanentAddress = parts[5].trim().replace(/\s+/g, " ");
  const issueDateRaw = parts[6].trim();

  if (!/^\d{12}$/.test(cccdNumber)) {
    return { ok: false, error: "Số CCCD trong mã QR phải gồm đúng 12 chữ số." };
  }
  if (!fullName || fullName.length < 2) {
    return { ok: false, error: "Thiếu họ và tên trong mã QR CCCD." };
  }
  const dob = parseDdMmYyyy(dobRaw);
  if (!dob) {
    return { ok: false, error: "Ngày sinh trong mã QR CCCD không hợp lệ (định dạng ddmmyyyy)." };
  }
  const issueDate = parseDdMmYyyy(issueDateRaw);
  if (!issueDate) {
    return { ok: false, error: "Ngày cấp CCCD trong mã QR không hợp lệ (định dạng ddmmyyyy)." };
  }

  return {
    ok: true,
    data: {
      cccdNumber,
      maskedCccd: maskCccdNumber(cccdNumber),
      last4: cccdNumber.slice(-4),
      oldCmnd,
      fullName,
      dob,
      gender: gender || "Khác",
      permanentAddress,
      issueDate,
    },
  };
}

/**
 * Converts a parsed CCCD QR record into a public-safe IdentityVerification object
 * (drops the raw 12-digit CCCD number so it is never stored or exposed publicly).
 */
export function toPublicIdentityVerification(
  parsed: ParsedCccdQr,
  opts: { cccdHash?: string; verifiedAt?: string } = {},
): IdentityVerification {
  return {
    verified: true,
    method: "cccd_qr",
    maskedCccd: parsed.maskedCccd,
    last4: parsed.last4,
    ...(opts.cccdHash ? { cccdHash: opts.cccdHash } : {}),
    verifiedFullName: parsed.fullName,
    dob: parsed.dob,
    gender: parsed.gender,
    permanentAddress: parsed.permanentAddress,
    verifiedAt: opts.verifiedAt ?? new Date().toISOString(),
  };
}
