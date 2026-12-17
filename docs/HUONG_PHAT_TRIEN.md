# Kiến Trúc & Nội Dung Mục "Hướng Phát Triển" — LAVIEM AI Skin (SkinSense v2)

> Tài liệu phục vụ báo cáo đồ án tốt nghiệp & slide bảo vệ trước hội đồng, trình bày 2 hướng mở rộng trọng tâm về **An toàn Y khoa (Human-in-the-Loop AI)** và **Định danh sinh trắc học & Bảo mật dữ liệu cá nhân (eKYC CCCD theo Nghị định 13/2023/NĐ-CP)**.

---

## 1. Hướng phát triển 1 — AI phân tích sẵn lời dặn, Bác sĩ xác nhận lại (Human-in-the-Loop)

### 1.1. Bối cảnh & Bài toán thực tế
Trong hệ thống khám da liễu từ xa (Teledermatology), bác sĩ phải xử lý nhiều hồ sơ gồm ảnh soi da, chỉ số viêm đỏ từng vùng, tiền sử dị ứng và các bước dược mỹ phẩm.
- Nếu **AI tự động gửi lời khuyên trực tiếp cho bệnh nhân**: tiềm ẩn rủi ro sai sót chuyên môn và vi phạm trách nhiệm pháp lý y khoa.
- Nếu **Bác sĩ phải tự gõ toàn bộ từ đầu cho từng ca**: tốn thời gian lặp lại các khuyến nghị cơ bản (chống nắng, kiêng nặn mụn, cảnh báo tương tác hoạt chất).
- **Giải pháp Human-in-the-Loop**: AI đóng vai trò **Trợ lý lâm sàng soạn bản nháp (`draft`)**, còn **Bác sĩ là người duy nhất có quyền thẩm định, chỉnh sửa và ký xác nhận (`confirmedByDoctor = true`)** trước khi bệnh nhân nhìn thấy.

### 1.2. Đầu vào cho mô hình AI (đã có sẵn dữ liệu chuẩn hóa trong `@skinsense/domain`)
1. **Chỉ số soi da 5 vùng khuôn mặt**: `redness` (hồng ban PIE), `unevenness` (độ không đều màu), `pixelCount` từ `capture-engine` / `packages/domain/src/redness.ts`.
2. **Dữ liệu tổn thương & triệu chứng**: số lượng nốt mụn đánh dấu (`spots`), vùng tổn thương (`affectedZones`), mô tả triệu chứng lâm sàng (`symptoms`), loại da (`skinType`).
3. **Tiền sử dị ứng & xung đột hoạt chất**: trường `allergies` kết hợp kết quả kiểm tra tương tác hoạt chất thời gian thực `detectActiveConflicts()` trong `packages/domain/src/routine-builder.ts` (ví dụ: cảnh báo kết hợp Retinoid + AHA/BHA nồng độ cao).

### 1.3. Sơ đồ luồng xử lý (Mermaid)

```mermaid
flowchart TD
    A["Bệnh nhân chụp ảnh soi da AI<br/>(MediaPipe 468 landmarks + 5 vùng da)"] --> B["Xuất hồ sơ bệnh án<br/>(Chỉ số PIE, nốt mụn, triệu chứng, dị ứng)"]
    B --> C["Cổng Bác sĩ (/specialist)<br/>Mở trình kê phác đồ"]
    C --> D["Trợ lý AI LAVIEM đọc hồ sơ<br/>+ Kiểm tra xung đột hoạt chất (detectActiveConflicts)"]
    D --> E["Sinh bản nháp lời dặn & gợi ý phác đồ<br/>(Trạng thái: draftDoctorNotes · Chưa gửi BN)"]
    E --> F{"Bác sĩ thẩm định chuyên môn"}
    F -- "Bỏ qua / Tự soạn" --> G["Bác sĩ tự nhập lời dặn mới"]
    F -- "Xác nhận & Áp dụng" --> H["Đưa bản nháp AI vào ô chỉnh sửa<br/>Bác sĩ hiệu chỉnh theo lâm sàng"]
    G --> I["Bác sĩ ký xác nhận gửi<br/>(confirmedByDoctor = true)"]
    H --> I
    I --> J["Lưu lên Supabase Storage & Postgres<br/>(Giữ vết audit: draftDoctorNotes + doctorNotes)"]
    J --> K["Bệnh nhân nhận phác đồ chính thức<br/>trên Web & Mobile App"]
```

### 1.4. Hợp đồng dữ liệu & Giá trị bảo vệ trước hội đồng
- **Hợp đồng dữ liệu (`ClinicalAiAdviceContract` trong `packages/domain/src/clinics.ts`)**:
  - `draftDoctorNotes?: string`: bản nháp do AI sinh ra để lưu vết đối soát.
  - `confirmedByDoctor: boolean`: cờ bắt buộc xác nhận bác sĩ đã đọc và chịu trách nhiệm chuyên môn.
  - `doctorNotes: string`: nội dung cuối cùng sau khi bác sĩ chỉnh sửa gửi tới bệnh nhân.
- **Hiện trạng MVP**: Đã triển khai phiên bản rule-based + clinical telemetry tại `apps/web/src/lib/ai-clinical-draft.ts` và tích hợp ngay trong modal kê đơn `/specialist`.
- **Hướng nâng cấp tiếp theo**: Tích hợp mô hình ngôn ngữ lớn chuyên ngành y khoa (MedGemma / Gemini có RAG theo phác đồ Bộ Y tế) để cá nhân hóa sâu hơn theo lịch sử tiến triển ảnh da nhiều tuần (`trends.ts`).

---

## 2. Hướng phát triển 2 — Nâng cấp xác thực CCCD bằng AI OCR + Đối chiếu khuôn mặt (eKYC) & Bảo mật dữ liệu y tế

### 2.1. Lộ trình từ MVP (Quét QR CCCD) lên eKYC hoàn chỉnh
- **Giai đoạn hiện tại (đã triển khai MVP)**:
  - Bệnh nhân quét **mã QR trên mặt trước CCCD gắn chip** (chuẩn 7 trường của Bộ Công An, parser tại `packages/domain/src/cccd-qr.ts`).
  - Xác thực nhanh thông tin hành chính (Họ tên, Ngày sinh, Giới tính, Địa chỉ thường trú, 4 số cuối CCCD) mà không cần kết nối API mật của CSDL quốc gia.
  - Chỉ lưu `maskedCccd` (`********1234`) và mã băm một chiều `SHA-256` (`cccdHash`) trong `app_metadata.identityVerification`, tuyệt đối không lưu hay hiển thị 12 số CCCD thô.
- **Giai đoạn mở rộng (AI OCR + eKYC chống giả mạo)**:
  - **AI OCR 2 mặt CCCD**: trích xuất tự động văn bản từ mặt trước/sau thẻ, đối chiếu chéo với nội dung giải mã từ QR để phát hiện thẻ chỉnh sửa photoshop.
  - **Liveness Detection**: kiểm tra người thật đang trước camera (nháy mắt, quay nhẹ đầu, phát hiện màn hình/ảnh in) bằng chính pipeline `FaceLandmarker` (MediaPipe) đã có sẵn trong app.
  - **Face Matching (1:1)**: so sánh vector đặc trưng khuôn mặt (embedding) cắt từ ảnh chân dung trên CCCD với ảnh khuôn mặt thu trực tiếp từ camera khi soi da để ngăn hành vi mượn thẻ người khác.

### 2.2. Sơ đồ kiến trúc eKYC & Tuân thủ Nghị định 13/2023/NĐ-CP (Mermaid)

```mermaid
flowchart LR
    U["Bệnh nhân (Web / Mobile)"] --> Q["Bước 1: Quét QR CCCD<br/>(parseCccdQrPayload)"]
    U --> O["Bước 2 (Mở rộng): Chụp 2 mặt CCCD<br/>AI OCR trích xuất & đối chiếu chéo QR"]
    U --> L["Bước 3 (Mở rộng): Liveness Detection<br/>+ Face Matching với ảnh trên CCCD"]

    Q --> V["Tầng Xác thực Server<br/>(/api/profile/verify-cccd)"]
    O --> V
    L --> V

    V --> H["Che số CCCD (********1234)<br/>+ Băm SHA-256 (cccdHash)<br/>+ Xóa ảnh giấy tờ tạm ngay sau xác thực"]
    H --> DB["Supabase Auth app_metadata<br/>& RLS phân quyền theo từng ca khám"]
    DB --> DOC["Cổng Bác sĩ (/specialist)<br/>Chỉ thấy huy hiệu 'Đã xác thực CCCD • ****1234'<br/>KHÔNG thấy số CCCD thô"]
```

### 2.3. Tuân thủ pháp lý — Nghị định 13/2023/NĐ-CP (Bảo vệ dữ liệu cá nhân)
Dữ liệu CCCD và ảnh/tình trạng da liễu thuộc nhóm **Dữ liệu cá nhân nhạy cảm** (thông tin sức khỏe và dữ liệu sinh trắc học):
1. **Tối thiểu hóa dữ liệu (Data Minimization)**: không lưu số CCCD thô 12 chữ số ở tầng hiển thị; chỉ lưu `maskedCccd` + `cccdHash` (SHA-256) phục vụ chống trùng lặp tài khoản ảo.
2. **Kiểm soát truy cập theo ca khám (Row-Level Security & Scope Isolation)**:
   - Ảnh soi da nằm trong bucket private (`photos`), chỉ chủ sở hữu hoặc bác sĩ đang phụ trách ca (`assignedDoctorId`) mới được cấp signed URL có thời hạn ngắn.
   - Quyền vai trò (`role`, `status`, `identityVerification`) nằm trong `app_metadata` do server kiểm soát, người dùng không thể tự sửa qua client SDK.
3. **Quyền kiểm soát của người dùng**: người dùng có thể xem, chỉnh sửa hồ sơ cá nhân (`/user/profile`) và yêu cầu xóa tài khoản/dữ liệu ảnh bất kỳ lúc nào trong phần Cài đặt (`/app/settings`).
