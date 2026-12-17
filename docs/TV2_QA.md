# Kiểm tra web Thành viên 2 ngày 17/12/2026

## Môi trường và giới hạn

Chrome chạy Next.js ở localhost, dữ liệu Auth và Storage mô phỏng trong RAM. Các route Next và component là mã dự án. Chỉ dùng tài khoản TEST. Bộ giả lập trả phiên cho tài khoản TEST, không kiểm tra mật khẩu, xác nhận email, RLS, chữ ký hoặc thời hạn URL như Supabase thật. Không dùng khóa thật, ảnh thật, CCCD thật hay thay đổi cờ xác thực. Không gọi AI.

## Kết quả

Từ `apps/web`, `bun run typecheck` trả mã 0. `bun run test --pool=threads --maxWorkers=3 --minWorkers=1` đạt 285/285 kiểm thử trong 60/60 tệp, 168,39 giây. `git diff --check` không báo lỗi. Các cảnh báo về múi giờ next-intl, kích thước biểu đồ trong môi trường test và import version trong feedback.ts vẫn còn.

1. API và giao diện bác sĩ thiếu đồng thời ba trường đã qua test. `auth/me` bỏ chuỗi trắng và trả null nếu cả registry lẫn metadata đều thiếu. `specialist.test.tsx` kiểm tra từng nhãn và giá trị Chưa cập nhật. Đã thay ví dụ CCHN, tên, cơ sở, email, điện thoại trong form bằng lời nhắc nhập. Test đăng ký chỉ đổi bộ chọn theo placeholder, giữ nguyên dữ liệu nhập và kết quả mong đợi. Danh mục không cho chọn bác sĩ thiếu CCHN hoặc chuyên ngành. Bệnh viện có thể trống. Bản ghi gắn seedTag bị lọc khỏi danh sách người dùng admin, bác sĩ trong danh mục và quyền xem ca ở production. Chưa kiểm chứng bản deploy hoặc dữ liệu mẫu không gắn nhãn.
2. Bảng dưới đo từng cặp màu đại diện bằng Chrome. Không kết luận toàn bộ mọi trạng thái tương tác đạt WCAG.
3. CCCD **chưa kiểm chứng thực tế**. `lib/session-auth.ts` chỉ nhận `app_metadata.identityVerification.verified === true`. API tạo bệnh án chỉ sao chép khi ID bệnh nhân trùng người gửi. `Identity` đọc `item.identityVerification`, chỉ hiện đuôi bốn chữ số hợp lệ từ last4 hoặc cccdLast4. Test markup gồm true, false, thiếu cả object và chuỗi "true". Chỉ true có huy hiệu. Ba trạng thái còn lại hiển thị văn bản thường.
4. Chrome đã tạo khu vực và phòng khám, liên kết B, đăng ký A, duyệt A, đăng nhập A, kiểm tra bộ lọc bệnh nhân theo cả ba tiêu chí. API danh mục không có A trước duyệt. Tạo một ca bằng POST của bệnh nhân. Chuyển từ thẻ A sang B rồi mở chi tiết tại B và chuyển lại A. Cả hai lần nút xác nhận bị khóa khi đã chọn bác sĩ nhưng chưa nhập lý do. Sau từng lần, ca rời Ca của tôi, xuất hiện trong Ca trong Phòng khám / Khu vực, ID người nhận đúng và lịch sử lần lượt có một rồi hai mục. HTTP 400 khi lý do chỉ có khoảng trắng, 409 khi bác sĩ ngoài khu vực chuyển ca, 403 khi bệnh nhân POST quản trị. ID phụ trách không đổi sau các yêu cầu lỗi. Đây là kiểm thử tích hợp có mô phỏng Supabase.
5. Xem [hợp đồng API](TV2_API_HANDOFF.md) và các điểm chờ Thành viên 1 xác nhận.

## Kết quả Chrome

axe-core chạy quy tắc `color-contrast` trong `.clinical-ui` ở cả sáng và tối trên chi tiết bệnh án, phác đồ, chuyển ca, admin duyệt bác sĩ, đăng ký bác sĩ và xuất bệnh án. Cả 12 lượt đều có 0 vi phạm được phát hiện. Quy tắc này không kiểm chứng mọi icon, viền, phần tử ẩn hoặc trạng thái tương tác. Các lượt đo lấy từ nhiều lần chạy. Bản cuối phải tiếp tục từ ca đã tạo sau lỗi kết nối localhost và chạy lại một số trang sau khi điều hướng làm gián đoạn đo màu.

## Bảng tương phản

Màu theo thứ tự chữ hoặc viền / nền. Tỷ lệ so với 1, làm tròn hai chữ số. Dấu — nghĩa là mẫu cũ không có outline nhìn thấy. So sánh cùng lớp Tailwind trên nền tương ứng khi tắt và bật `.clinical-ui`. Chrome chuyển màu sang sRGB, tính độ chói tương đối rồi lấy (L sáng + 0,05) / (L tối + 0,05). Đo chữ thường theo ngưỡng 4,5, viền và icon theo ngưỡng 3. Mẫu hover dùng con trỏ thật của Playwright, focus dùng chế độ bàn phím.

| Chế độ | Vị trí | Màu cũ | Màu mới | Trước | Sau |
|---|---|---|---|---:|---:|
| Tối | Thông báo lỗi rose-700 | #c70036/#1a1f1c | #ffb4bf/#1a1f1c | 2.77 | 9.97 |
| Tối | Cảnh báo và icon amber-700 | #bb4d00/#1a1f1c | #ffda92/#1a1f1c | 3.32 | 12.49 |
| Tối | Huy hiệu amber-800 | #973c00/#fef3c6 | #ffda92/#412e12 | 6.36 | 9.66 |
| Tối | Chữ tab phụ | #bdb8ad/#1a1f1c | #bdb8ad/#1a1f1c | 8.45 | 8.45 |
| Tối | Chữ danh sách chọn | #f2efe8/#0a0c0b | #f2efe8/#0a0c0b | 17.09 | 17.09 |
| Tối | Viền danh sách chọn | #3a403b/#0a0c0b | #a2afa6/#0a0c0b | 1.85 | 8.61 |
| Tối | Gợi ý ô nhập phác đồ | #7e7e79/#0a0c0b | #d0d5d0/#0a0c0b | 4.81 | 13.18 |
| Tối | Viền focus ô nhập | — | #8bf1cb/#0a0c0b | — | 14.52 |
| Tối | Nút duyệt | #ffffff/#007a55 | #ffffff/#146043 | 5.36 | 7.54 |
| Tối | Nút duyệt khi hover | #ffffff/#006045 | #ffffff/#104833 | 7.61 | 10.52 |
| Sáng | Thông báo lỗi rose-700 | #c70036/#f6f4ef | #92263b/#f6f4ef | 5.49 | 7.46 |
| Sáng | Cảnh báo và icon amber-700 | #bb4d00/#f6f4ef | #793606/#f6f4ef | 4.58 | 8.15 |
| Sáng | Huy hiệu amber-800 | #973c00/#fef3c6 | #793606/#fef3c6 | 6.36 | 8.04 |
| Sáng | Chữ tab phụ | #52564e/#f6f4ef | #52564e/#f6f4ef | 6.82 | 6.82 |
| Sáng | Chữ danh sách chọn | #191b19/#e8e5de | #191b19/#e8e5de | 13.77 | 13.77 |
| Sáng | Viền danh sách chọn | #c9c5bb/#e8e5de | #626961/#e8e5de | 1.37 | 4.50 |
| Sáng | Gợi ý ô nhập phác đồ | #81807c/#e8e5de | #484e47/#e8e5de | 3.14 | 6.80 |
| Sáng | Viền focus ô nhập | — | #145341/#e8e5de | — | 7.12 |
| Sáng | Nút duyệt | #ffffff/#007a55 | #ffffff/#146043 | 5.36 | 7.54 |
| Sáng | Nút duyệt khi hover | #ffffff/#006045 | #ffffff/#104833 | 7.61 | 10.52 |

## Dữ liệu tạo hoặc thay đổi trong các lần chạy

Mỗi lần chạy khởi tạo lại cùng bộ giả lập. Không có bản ghi Supabase thật được tạo, sửa hay xóa. Không thay đổi schema, migration, commit hay push.

- admin@test.invalid, patient@test.invalid, b@test.invalid, out@test.invalid cùng hai khu vực north, south và hai phòng khám TEST tương ứng là dữ liệu khởi tạo.
- Thêm TEST East và TEST Clinic E. Liên kết lại B từ north sang TEST Clinic E, chuyên ngành Mụn trứng cá.
- Tạo a@test.invalid với tên TEST Doctor A, TEST-1217, TEST Hospital, số giả 0900000000. Chuyển pending thành active ở TEST Clinic E.
- Tạo TEST Case cho patient, triệu chứng TEST, giao A. Hai thay đổi A → B và B → A với lý do TEST a và TEST b. Không gửi phác đồ, không tải ảnh. Các phiên, log và bản sao chạy thử chỉ ở máy cục bộ.

## Checklist kiểm tra trên môi trường TEST có Supabase

1. Dùng môi trường TEST riêng, tài khoản TEST và bản ghi mới. Không sửa tài khoản, cờ xác thực hay bệnh án có sẵn. Mở /admin, chọn Duyệt Bác sĩ Da liễu. Tạo khu vực và phòng khám có tên TEST duy nhất. Liên kết bác sĩ B mới, kiểm tra lại sau tải trang.
2. Mở /?apply=doctor trong cửa sổ riêng. Đăng ký bác sĩ A với khu vực, phòng khám, chuyên ngành trùng B. Kiểm tra danh mục công khai trước và sau khi admin duyệt. Đăng nhập A trên /specialist.
3. Dùng bệnh nhân TEST mở /app, qua hướng dẫn nếu có, chọn Xuất bệnh án gửi Bác sĩ. Thay từng bộ lọc, kiểm tra lựa chọn phụ thuộc được đặt lại. Chọn A và gửi ca TEST mới. Mở lại ca ở A.
4. Với tài khoản TEST đã được hệ thống QR xác thực hợp lệ, tạo ca mới sau khi xác thực. Xem thẻ và chi tiết, đối chiếu huy hiệu và tối đa bốn số cuối. Lặp lại với tài khoản chưa xác thực và thiếu metadata. Không tự đặt verified. Nếu không có tài khoản hợp lệ, giữ trạng thái chưa kiểm chứng.
5. Từ thẻ chọn B, thử bỏ trống và nhập khoảng trắng rồi nhập lý do hợp lệ. Đổi tab và tải lại. Từ chi tiết tại B chuyển ngược về A. Mở lịch sử, so sánh người chuyển, thời gian, lý do và thứ tự sau tải lại.
6. Trên ca TEST mới dùng Network để kiểm tra PATCH thiếu lý do, phiên bác sĩ khác khu vực, và POST /api/admin/clinics bằng phiên bệnh nhân. Mong đợi lần lượt 400, 409, 403 và dữ liệu giữ nguyên. Không chia sẻ token.
7. Chuyển sáng và tối, điều hướng bằng Tab, thử hover, lỗi nhập liệu, dropdown, huy hiệu, modal và form kê đơn trống. Soát hình ảnh, icon và trạng thái do hệ điều hành vẽ. Không gửi đơn thuốc thật.

## Tệp chỉnh trong đợt rà soát

Đường dẫn tương đối trong `apps/web/src`. Một số tệp đã có thay đổi trước đợt này.

- API và callback gồm `app/api/auth/me/route.ts`, `app/api/auth/register/route.ts`, `app/auth/callback/route.ts`, `app/api/profile/route.ts`, `app/api/routine/route.ts`, `app/api/admin/users/route.ts`.
- Trang và CSS gồm `app/admin/page.tsx`, `app/specialist/page.tsx`, `app/user/routine/page.tsx`, `app/globals.css`, `app/clinical-contrast.css`.
- Component gồm `components/auth-modal.tsx`, `components/doctor-directory.tsx`, `components/export-clinical-record-modal.tsx`, `components/user-prescribed-routine.tsx`.
- Thư viện gồm `lib/doctor-approval-validation.ts`, `lib/prescribed-routine.ts`, `lib/role-routines.ts`, `lib/clinic-directory.ts`, `lib/clinical-photo.ts`.
- Test gồm `app/api/auth/me/route.test.ts`, `app/api/specialist/cases/reassign/route.test.ts`, `app/specialist/specialist.test.tsx`, `components/doctor-directory.test.tsx`, `components/auth-modal.test.tsx`.
- Tài liệu ở thư mục docs của repo gồm `TV2_API_HANDOFF.md` và `TV2_QA.md`. Các script kiểm thử cục bộ và log tạm nằm ngoài repo.
