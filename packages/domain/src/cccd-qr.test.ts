import { describe, expect, it } from "vitest";
import { maskCccdNumber, parseCccdQrPayload, toPublicIdentityVerification } from "./cccd-qr";

describe("cccd-qr parser", () => {
  it("parses a standard 7-field Vietnamese chip CCCD QR payload", () => {
    const raw =
      "079204004821|025123456|Nguyễn Minh Anh|18052004|Nữ|Số 45 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh|10082022";
    const result = parseCccdQrPayload(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.cccdNumber).toBe("079204004821");
    expect(result.data.maskedCccd).toBe("********4821");
    expect(result.data.last4).toBe("4821");
    expect(result.data.oldCmnd).toBe("025123456");
    expect(result.data.fullName).toBe("Nguyễn Minh Anh");
    expect(result.data.dob).toBe("2004-05-18");
    expect(result.data.gender).toBe("Nữ");
    expect(result.data.permanentAddress).toContain("Quận 1");
    expect(result.data.issueDate).toBe("2022-08-10");

    const pub = toPublicIdentityVerification(result.data, {
      cccdHash: "sha256-hash-sample",
      verifiedAt: "2026-12-17T07:00:00.000Z",
    });
    expect(pub.verified).toBe(true);
    expect(pub.method).toBe("cccd_qr");
    expect(pub.maskedCccd).toBe("********4821");
    expect(pub.last4).toBe("4821");
    expect(JSON.stringify(pub)).not.toContain("079204004821");
  });

  it("handles missing old CMND field (empty second segment)", () => {
    const raw = "048201009034||Trần Quốc Huy|12092001|Nam|Phường Bình Thọ, TP. Thủ Đức, TP. Hồ Chí Minh|15032023";
    const result = parseCccdQrPayload(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.oldCmnd).toBe("");
    expect(result.data.maskedCccd).toBe("********9034");
    expect(result.data.dob).toBe("2001-09-12");
    expect(result.data.gender).toBe("Nam");
  });

  it("rejects invalid QR strings, short CCCD numbers, or invalid calendar dates", () => {
    expect(parseCccdQrPayload("").ok).toBe(false);
    expect(parseCccdQrPayload("https://example.com").ok).toBe(false);
    expect(parseCccdQrPayload("12345||Nguyễn A|01012000|Nam|Hà Nội|01012022").ok).toBe(false);
    expect(parseCccdQrPayload("079204004821||Nguyễn A|31022000|Nam|Hà Nội|01012022").ok).toBe(false);
    expect(parseCccdQrPayload("079204004821|||18052004|Nữ|Hà Nội|10082022").ok).toBe(false);
  });

  it("masks CCCD numbers safely", () => {
    expect(maskCccdNumber("079204004821")).toBe("********4821");
    expect(maskCccdNumber("12")).toBe("****");
  });
});
