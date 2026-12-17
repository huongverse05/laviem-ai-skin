# Bàn giao API web cho Thành viên 1

Mã nằm trong `apps/web/src/app/api`. Năm thao tác mới dùng JSON. Các route có quyền dùng phiên Supabase hoặc Bearer qua `requireRoleActor`. Lỗi xác thực dùng HTTP 401, sai vai trò dùng 403. Lỗi trả `{ok:false,error?:string}`. Thành công trả HTTP 200.

| Method và đường dẫn | Quyền | Request | Response | Lỗi ngoài 401 và 403 | Nguồn |
|---|---|---|---|---|---|
| GET /api/specialists/public | Công khai | Không tham số | `{ok:true,clinics:Clinic[],specialists:Doctor[]}` | 503 thiếu cấu hình hoặc đọc lỗi | U, C, S |
| GET /api/admin/clinics | Admin | Không tham số | `{ok:true,clinics:Clinic[]}` | 503 cấu hình hoặc lưu trữ | C |
| POST /api/admin/clinics | Admin | `{regionName,clinicName}` | `{ok:true,clinics:Clinic[]}` gồm mục mới | 400 tên trống, 409 trùng trong khu vực, 503 lỗi xử lý | C |
| PATCH /api/admin/clinics | Admin | `{doctorId,clinicId,specialty}` | `{ok:true}` | 400 sai bác sĩ, phòng khám hoặc thiếu chuyên ngành, 503 lỗi xử lý | U, C, S |
| PATCH /api/specialist/cases/reassign | Specialist được duyệt cùng khu vực hoặc admin, tuân thủ danh sách cho phép của ca TEST | `{caseId,previousDoctorId,assignedDoctorId,reason}` | `{ok:true}` | 400 thiếu ca hoặc lý do trống, 409 sai khu vực, sai quyền trên ca, người nhận sai, trùng hoặc dữ liệu đã đổi, 503 lỗi xử lý | U, C, S, R |

## Dữ liệu Supabase

- U dùng Admin Auth đọc `auth.users.id,email,raw_app_meta_data.role/status,raw_user_meta_data.full_name/license_id` qua SDK. Chỉ lấy bác sĩ active có tên, CCHN, chuyên ngành và phòng khám hợp lệ vào danh mục. Vai trò lấy từ app_metadata qua bộ phân quyền chung.
- C, S, R là tệp JSON trong bucket riêng `photos`. Không có bảng SQL nghiệp vụ mới. Storage quản lý đối tượng theo bucket và đường dẫn.
- C dùng `specialists/clinics.json`. Clinic có bốn chuỗi `regionId,regionName,clinicId,clinicName`. POST tạo UUID và tái sử dụng khu vực khi tên trùng không phân biệt hoa thường.
- S dùng `specialists/specialists_registry.json`. Doctor gồm Clinic và `id,name,licenseId,specialty`. Bản ghi nội bộ còn có email, hospital, phone, status. Liên kết cập nhật S theo id hoặc email, không cập nhật metadata Auth. API công khai không trả email hoặc số điện thoại.
- R dùng `clinical_records/cases_registry.json`. Đối chiếu `id,regionId,assignedDoctorId,testDoctorIds,privateTestPhoto`. Ghi Clinic, `assignedDoctorId,assignedDoctor,specialty` và nối vào `transferHistory[]` các trường `fromDoctor,toDoctor,reason,transferredAt,by` với thời gian ISO và ID người chuyển.

## Route có sẵn liên quan

1. POST `/api/auth/register` nhận hồ sơ specialist với thông tin liên hệ, licenseId, hospital, specialty, clinicId. Backend tra khu vực theo phòng khám. PATCH `/api/admin/specialists` nhận `{userId,action:"approve"}` từ admin, trả trạng thái tại user.status. GET `/api/admin/users` cung cấp danh sách cho admin.
2. GET `/api/auth/me` trả `user.licenseId,hospital,specialty` kiểu string hoặc null. Đọc S rồi đến metadata thực của tài khoản. Giao diện chịu trách nhiệm hiển thị Chưa cập nhật.
3. POST `/api/patient/clinical-records` cần patientName, symptoms, assignedDoctorId. Server tra danh mục và gắn xác thực từ phiên khi bệnh nhân là chính người gửi. GET `/api/specialist/cases` cung cấp ca và lịch sử cho cổng bác sĩ.

## Cần Thành viên 1 xác nhận

- Có cho phép mọi bác sĩ cùng khu vực chuyển ca của đồng nghiệp như hiện tại hay chỉ bác sĩ phụ trách? Lỗi ngoài phạm vi ca hiện gộp vào 409. Admin vẫn chịu hạn chế ảnh TEST.
- Xác nhận danh sách chuyên ngành, việc công khai CCHN, một bác sĩ chỉ liên kết một phòng khám, và nguồn dữ liệu ưu tiên khi metadata khác registry.
- Xác nhận dịch vụ QR ghi `app_metadata.identityVerification.verified` dạng boolean và hậu tố last4 hoặc cccdLast4. Hồ sơ lưu trạng thái tại thời điểm gửi.
- Khóa ghi JSON hiện chỉ trong một tiến trình. Cần thống nhất xử lý ghi đồng thời nhiều instance và đồng bộ Auth với Storage nếu một bước thất bại. JSON sai cú pháp hiện có thể trả 503. Chưa thay đổi schema hoặc migration.
