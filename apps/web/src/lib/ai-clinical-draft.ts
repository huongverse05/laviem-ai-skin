export interface ClinicalDraftSource {
  patientName?: string;
  skinType?: string;
  symptoms?: string;
  allergies?: string;
  severity?: "mild" | "moderate" | "severe" | null;
  specialty?: string;
  aiAnalysis?: {
    skinHealthScore?: number | null;
    rednessIndex?: number | null;
    inflammatorySpots?: number | null;
    affectedZones?: string[];
  };
}

export interface AiClinicalDraft {
  summary: string;
  suggestedRoutineTitle: string;
  draftDoctorNotes: string;
  warnings: string[];
}

function hasRealAllergy(allergies?: string): boolean {
  if (!allergies) return false;
  const norm = allergies.trim().toLowerCase();
  if (!norm) return false;
  return ![
    "không",
    "không có",
    "không có.",
    "none",
    "chưa ghi nhận",
    "chưa ghi nhận tiền sử dị ứng.",
    "chưa ghi nhận tiền sử dị ứng mỹ phẩm.",
    "chưa ghi nhận dị ứng.",
    "không ghi nhận dị ứng.",
  ].includes(norm);
}

/**
 * Generates a structured clinical advice draft by reading the patient's AI skin analysis,
 * symptoms, skin type, severity, and allergy history.
 * Always presented as a draft requiring explicit doctor confirmation & editing before sending.
 */
export function generateAiClinicalDraft(source: ClinicalDraftSource): AiClinicalDraft {
  const redness = source.aiAnalysis?.rednessIndex ?? null;
  const spots = source.aiAnalysis?.inflammatorySpots ?? null;
  const score = source.aiAnalysis?.skinHealthScore ?? null;
  const zones = source.aiAnalysis?.affectedZones?.filter(Boolean) ?? [];
  const symptoms = (source.symptoms ?? "").trim();
  const skinType = (source.skinType ?? "").trim();
  const allergies = (source.allergies ?? "").trim();
  const specialty = (source.specialty ?? "").trim();

  const lowerSymptoms = `${symptoms} ${specialty} ${skinType}`.toLowerCase();
  const isAcne =
    lowerSymptoms.includes("mụn") ||
    (spots !== null && spots >= 6) ||
    specialty.toLowerCase().includes("mụn");
  const isPigment =
    lowerSymptoms.includes("nám") ||
    lowerSymptoms.includes("thâm") ||
    lowerSymptoms.includes("sắc tố");
  const isSensitiveOrBarrier =
    lowerSymptoms.includes("nhạy cảm") ||
    lowerSymptoms.includes("kích ứng") ||
    lowerSymptoms.includes("châm chích") ||
    lowerSymptoms.includes("bong tróc") ||
    lowerSymptoms.includes("viêm da") ||
    (redness !== null && redness >= 55);

  // 1. Summary of AI readings
  const summaryParts: string[] = [];
  if (redness !== null) summaryParts.push(`Chỉ số đỏ da PIE ${redness}%`);
  if (spots !== null) summaryParts.push(`${spots} nốt mụn viêm`);
  if (score !== null) summaryParts.push(`điểm sức khỏe da ${score}/100`);
  if (zones.length > 0) summaryParts.push(`vùng trọng tâm: ${zones.join(", ")}`);
  const summary =
    summaryParts.length > 0
      ? `AI ghi nhận: ${summaryParts.join(" · ")}.`
      : `AI đọc hồ sơ triệu chứng: ${symptoms || "Chưa có mô tả chi tiết"}.`;

  // 2. Clinical warnings
  const warnings: string[] = [];
  if (hasRealAllergy(allergies)) {
    warnings.push(`Tránh hoạt chất/thành phần gây dị ứng đã khai báo: ${allergies}`);
  }
  if (redness !== null && redness >= 55) {
    warnings.push("Mức độ hồng ban (PIE) cao — ưu tiên làm dịu hàng rào da, hạn chế acid/retinoid nồng độ cao.");
  }
  if (spots !== null && spots >= 10) {
    warnings.push("Số lượng mụn viêm nhiều — hướng dẫn bệnh nhân tuyệt đối không tự nặn mụn và tái khám đúng hẹn.");
  }

  // 3. Suggested Routine Title
  let suggestedRoutineTitle = "Phác đồ Chăm sóc & Phục hồi Da Chuyên khoa (14 ngày)";
  if (isAcne && isSensitiveOrBarrier) {
    suggestedRoutineTitle = "Phác đồ Giảm Mụn viêm & Phục hồi Hàng rào Ẩm (14 ngày)";
  } else if (isAcne) {
    suggestedRoutineTitle =
      source.severity === "severe"
        ? "Phác đồ Kiểm soát Mụn viêm Bùng phát & Giảm Đỏ PIE (14 ngày)"
        : "Phác đồ Kiểm soát Mụn & Thông thoáng Lỗ chân lông (14 ngày)";
  } else if (isPigment) {
    suggestedRoutineTitle = "Phác đồ Mờ Thâm Sắc tố & Chống nắng Bảo vệ (28 ngày)";
  } else if (isSensitiveOrBarrier) {
    suggestedRoutineTitle = "Phác đồ Làm dịu Da nhạy cảm & Phục hồi Màng ẩm (14 ngày)";
  }

  // 4. Draft Doctor Notes (personalized, editable)
  const adviceLines: string[] = [];
  if (isAcne) {
    adviceLines.push(
      zones.length > 0
        ? `Làm sạch dịu nhẹ 2 lần/ngày sáng và tối; tuyệt đối không tự ý nặn mụn tại vùng ${zones.join(", ")} để tránh sẹo và thâm sau viêm.`
        : "Làm sạch dịu nhẹ 2 lần/ngày sáng và tối; tuyệt đối không tự ý nặn mụn để tránh sẹo và thâm sau viêm.",
    );
  } else if (isSensitiveOrBarrier) {
    adviceLines.push(
      "Tạm ngưng tẩy tế bào chết hóa học, sản phẩm chứa cồn khô hoặc hoạt chất mạnh trong 2 tuần đầu; tập trung làm sạch dịu nhẹ và dưỡng phục hồi hàng rào ẩm.",
    );
  } else if (isPigment) {
    adviceLines.push(
      "Thoa kem chống nắng phổ rộng SPF50+ đủ lượng mỗi sáng (dặm lại sau mỗi 3–4 giờ khi ra nắng) để ngăn sạm nám tái phát.",
    );
  } else {
    adviceLines.push("Tuân thủ đúng thứ tự các bước Sáng/Tối và chụp ảnh theo dõi định kỳ trên ứng dụng LAVIEM.");
  }

  if (redness !== null && redness >= 50) {
    adviceLines.push(
      "Do chỉ số đỏ da (PIE) đang ở mức trung bình–cao, ưu tiên vỗ nhẹ tinh chất làm dịu (B5/Ceramide) và tránh tiếp xúc trực tiếp với ánh nắng gắt.",
    );
  } else if (!isPigment) {
    adviceLines.push("Sử dụng kem chống nắng dịu nhẹ mỗi sáng và uống đủ 2L nước, ngủ trước 23h để hỗ trợ phục hồi da.");
  }

  if (hasRealAllergy(allergies)) {
    adviceLines.push(`Lưu ý dị ứng: Tránh hoàn toàn các sản phẩm liên quan đến "${allergies}". Nếu xuất hiện rát đỏ kéo dài, ngưng bôi và liên hệ lại phòng khám ngay.`);
  } else {
    adviceLines.push("Nếu xuất hiện cảm giác châm chích hoặc kích ứng kéo dài trên 48 giờ, tạm ngưng bước đặc trị và nhắn lại để bác sĩ điều chỉnh.");
  }

  return {
    summary,
    suggestedRoutineTitle,
    draftDoctorNotes: adviceLines.join(" "),
    warnings,
  };
}
