import { within, waitFor, render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import SpecialistPage, { type PatientCase } from "./page";
// Rich Patient Cases initial state
const INITIAL_PATIENT_CASES: PatientCase[] = [
  {
    id: "365d9ffb-0ee5-41d2-879c-37ef337fe262",
    caseCode: "BA-2026-0891",
    patientName: "Trần Thị Ngọc Hà",
    patientAge: 21,
    patientGender: "Nữ",
    phone: "0905 888 999",
    submittedDate: "14/11/2026",
    status: "in_treatment",
    severity: "moderate",
    skinPhotoUrl: "",
    skinType: "Hỗn hợp thiên dầu",
    fitzpatrickScale: "Loại III (Da sáng Châu Á)",
    symptoms: "Mụn viêm đỏ vùng má trái & cằm; da châm chích nhẹ sau khi đi nắng, tiết dầu nhờn vùng chữ T.",
    allergies: "Dị ứng hương liệu nhân tạo và cồn khô nồng độ cao.",
    treatmentDay: "Ngày thứ 14 / 28",
    aiAnalysis: {
      skinHealthScore: 78,
      rednessIndex: 46,
      inflammatorySpots: 6,
      affectedZones: ["Má trái", "Cằm", "Vùng trán"],
    },
    currentRoutine: {
      routineTitle: "Phác đồ phục hồi hàng rào ẩm & giảm đỏ da (28 ngày)",
      startDate: "2026-11-01",
      revisitDate: "2026-11-28",
      doctorNotes: "Tránh nặn mụn tay trần. Thoa mỏng Duo+M buổi tối tại nốt viêm.",
      products: [
        {
          id: "rp_01",
          name: "Sữa rửa mặt CeraVe Hydrating Cleanser",
          brand: "CeraVe Skincare",
          category: "Làm sạch dịu nhẹ",
          activeIngredients: "Ceramides 1, 3, 6-II, Hyaluronic Acid",
          stepTime: "both",
          stepNumber: 1,
          dosage: "1 pump vừa đủ",
          usageGuide: "Massage nhẹ nhàng với nước ấm 60 giây, thấm khô bằng khăn mềm.",
        },
        {
          id: "rp_02",
          name: "Serum phục hồi & cấp nước La Roche-Posay Hyalu B5",
          brand: "La Roche-Posay",
          category: "Tinh chất phục hồi",
          activeIngredients: "Vitamin B5 (Panthenol 5%), Hyaluronic Acid, Madecassoside",
          stepTime: "both",
          stepNumber: 2,
          dosage: "3 giọt tinh chất",
          usageGuide: "Thoa đều khi da còn ẩm, vỗ nhẹ 30 giây trước khi thoa kem dưỡng ẩm.",
        },
        {
          id: "rp_03",
          name: "Kem giảm mụn La Roche-Posay Effaclar Duo+M",
          brand: "La Roche-Posay",
          category: "Trị mụn & Ngừa thâm",
          activeIngredients: "Phylobioma, Niacinamide, Salicylic Acid, Zinc PCA",
          stepTime: "evening",
          stepNumber: 3,
          dosage: "1 lượng bằng hạt đậu xanh",
          usageGuide: "Chấm mỏng tại vùng má trái và cằm sau serum, vỗ nhẹ cho thẩm thấu.",
        },
        {
          id: "rp_04",
          name: "Kem chống nắng kiềm dầu La Roche-Posay Anthelios UVMune 400",
          brand: "La Roche-Posay",
          category: "Chống nắng y khoa",
          activeIngredients: "Mexoryl 400, Airlicium, SPF50+ PA++++",
          stepTime: "morning",
          stepNumber: 4,
          dosage: "2 đốt ngón tay trỏ",
          usageGuide: "Thoa đều toàn bộ khuôn mặt và cổ mỗi sáng trước khi ra ngoài 20 phút.",
        },
      ],
    },
  },
  {
    id: "case_02",
    caseCode: "BA-2026-0895",
    patientName: "Lê Minh Tuấn",
    patientAge: 24,
    patientGender: "Nam",
    phone: "0912 345 678",
    submittedDate: "12/11/2026",
    status: "pending_routine",
    severity: "severe",
    skinPhotoUrl: "",
    skinType: "Da dầu mụn bùng phát",
    fitzpatrickScale: "Loại IV (Da ngăm khỏe)",
    symptoms: "Bùng mụn bọc sưng đỏ diện rộng 2 bên má sau thức khuya ôn thi, đau nhức khi chạm.",
    allergies: "Chưa ghi nhận tiền sử dị ứng.",
    aiAnalysis: {
      skinHealthScore: 54,
      rednessIndex: 72,
      inflammatorySpots: 14,
      affectedZones: ["Má trái", "Má phải", "Quai hàm"],
    },
  },
  {
    id: "case_03",
    caseCode: "BA-2026-0902",
    patientName: "Nguyễn Thùy Linh",
    patientAge: 27,
    patientGender: "Nữ",
    phone: "0988 776 655",
    submittedDate: "10/11/2026",
    status: "in_treatment",
    severity: "mild",
    skinPhotoUrl: "",
    skinType: "Da khô nhạy cảm",
    fitzpatrickScale: "Loại II (Da trắng sáng)",
    symptoms: "Da khô căng bong tróc nhẹ cánh mũi, ửng đỏ khi thay đổi thời tiết se lạnh.",
    allergies: "Kích ứng nhẹ với Retinol nồng độ > 0.5%.",
    treatmentDay: "Ngày thứ 7 / 21",
    aiAnalysis: {
      skinHealthScore: 82,
      rednessIndex: 34,
      inflammatorySpots: 2,
      affectedZones: ["Mũi", "Gò má"],
    },
    currentRoutine: {
      routineTitle: "Cấp ẩm chuyên sâu & Dịu da nhạy cảm thời tiết",
      startDate: "2026-11-08",
      revisitDate: "2026-11-29",
      doctorNotes: "Không dùng tẩy tế bào chết hóa học trong 2 tuần đầu.",
      products: [
        {
          id: "rp_05",
          name: "Sữa rửa mặt CeraVe Hydrating Cleanser",
          brand: "CeraVe Skincare",
          category: "Làm sạch dịu nhẹ",
          activeIngredients: "Ceramides 1, 3, 6-II, Hyaluronic Acid",
          stepTime: "both",
          stepNumber: 1,
          dosage: "1 pump vừa đủ",
          usageGuide: "Rửa với nước mát, không chà xát mạnh.",
        },
        {
          id: "rp_06",
          name: "Kem dưỡng ẩm làm dịu A-Derma Dermalibour+ CICA",
          brand: "A-Derma",
          category: "Phục hồi màng bảo vệ",
          activeIngredients: "Mạ yến mạch Rhealba, Đồng Sulfate & Kẽm Sulfate",
          stepTime: "both",
          stepNumber: 2,
          dosage: "1 lượng bằng hạt bắp",
          usageGuide: "Thoa dày nhẹ vùng cánh mũi và gò má bị bong tróc.",
        },
      ],
    },
  },
  {
    id: "case_04",
    caseCode: "BA-2026-0915",
    patientName: "Phạm Hoàng Nam",
    patientAge: 29,
    patientGender: "Nam",
    phone: "0934 112 233",
    submittedDate: "13/11/2026",
    status: "pending_routine",
    severity: "moderate",
    skinPhotoUrl: "",
    skinType: "Da hỗn hợp thiên dầu",
    fitzpatrickScale: "Loại III (Da sáng Châu Á)",
    symptoms: "Bít tắc lỗ chân lông vùng mũi & trán, nhiều mụn đầu đen và mụn ẩn li ti.",
    allergies: "Không có.",
    aiAnalysis: {
      skinHealthScore: 71,
      rednessIndex: 38,
      inflammatorySpots: 5,
      affectedZones: ["Vùng chữ T", "Mũi"],
    },
  },
];

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

function mockApi(casesResponse: { status: number; body: unknown }) {
  global.fetch = vi.fn().mockImplementation((url: string) => {
    if (String(url).startsWith("/api/specialist/cases")) {
      return Promise.resolve({
        ok: casesResponse.status < 400,
        status: casesResponse.status,
        json: async () => casesResponse.body,
      } as Response);
    }
    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () => ({
        authenticated: true,
        user: { fullName: "BS. CKI Nguyễn Mai Hoa", licenseId: "CCHN-008812/BYT" },
      }),
    } as Response);
  });
}

describe("Specialist Portal Stats Interactive Filtering", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi({ status: 200, body: { ok: true, cases: INITIAL_PATIENT_CASES } });
  });

  it("renders the 3 interactive stat filter buttons with proper a11y attributes", () => {
    render(<SpecialistPage />);
    const allTab = screen.getByRole("tab", { name: /Lọc tất cả bệnh án tiếp nhận/i });
    const pendingTab = screen.getByRole("tab", { name: /Lọc bệnh án chờ xuất phác đồ/i });
    const treatmentTab = screen.getByRole("tab", { name: /Lọc bệnh nhân đang áp dụng liệu trình/i });

    expect(allTab).toBeInTheDocument();
    expect(pendingTab).toBeInTheDocument();
    expect(treatmentTab).toBeInTheDocument();

    expect(allTab).toHaveAttribute("aria-selected", "true");
    expect(pendingTab).toHaveAttribute("aria-selected", "false");
    expect(treatmentTab).toHaveAttribute("aria-selected", "false");
  });

  it("switches active tab and updates aria-selected when clicked", () => {
    render(<SpecialistPage />);
    const pendingTab = screen.getByRole("tab", { name: /Lọc bệnh án chờ xuất phác đồ/i });
    fireEvent.click(pendingTab);

    expect(pendingTab).toHaveAttribute("aria-selected", "true");
    const allTab = screen.getByRole("tab", { name: /Lọc tất cả bệnh án tiếp nhận/i });
    expect(allTab).toHaveAttribute("aria-selected", "false");
  });

  it("opens patient case detail modal and displays clinical allergy and Fitzpatrick info", async () => {
    render(<SpecialistPage />);
    const detailButtons = await screen.findAllByRole("button", { name: /Xem Bệnh án/i });
    expect(detailButtons.length).toBeGreaterThan(0);

    fireEvent.click(detailButtons[0]);
    expect(screen.getByText(/Bệnh án Da liễu:/i)).toBeInTheDocument();
    expect(screen.getByText(/Phân loại Fitzpatrick:/i)).toBeInTheDocument();

    const closeButton = screen.getByRole("button", { name: "Đóng" });
    fireEvent.click(closeButton);
    expect(screen.queryByText(/Bệnh án Da liễu:/i)).not.toBeInTheDocument();
  });

  it("displays empty state and blank inputs in prescribe modal when prescribing for a pending case with no routine", async () => {
    render(<SpecialistPage />);
    const prescribeButtons = await screen.findAllByRole("button", { name: /Chọn hồ sơ để xuất/i });
    expect(prescribeButtons.length).toBeGreaterThan(0);

    fireEvent.click(prescribeButtons[0]);
    expect(screen.getByText(/Chưa có sản phẩm nào trong phác đồ/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Phác đồ giảm viêm/i)).toHaveValue("");
    expect(screen.getByPlaceholderText(/Lời dặn kiêng cữ/i)).toHaveValue("");

    fireEvent.click(screen.getByRole("button", { name: /Thêm sản phẩm có ảnh/ }));
    expect(screen.getByLabelText("Thời điểm thoa")).toHaveValue("");
    expect(screen.getByPlaceholderText("Liều lượng")).toHaveValue("");
    expect(screen.getByPlaceholderText("Cách dùng")).toHaveValue("");
    fireEvent.click(screen.getByText(/Tự nhập & dán/));
    for (const label of [/Loại sản phẩm, ví dụ/, /^Liều lượng$/, /^Cách dùng$/])
      expect(screen.getByPlaceholderText(label)).toHaveValue("");
    fireEvent.change(screen.getByPlaceholderText("Tên sản phẩm..."), {target:{value:"Sản phẩm thử"}});
    fireEvent.change(screen.getByLabelText("Thời điểm thoa"), {target:{value:"morning"}});
    fireEvent.click(screen.getByText("Thêm vào Routine"));
    expect(screen.getByText(/Chưa có sản phẩm nào trong phác đồ/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Hủy" }).at(-1)!);
    const cancelButton = screen.getByRole("button", { name: "Hủy" });
    fireEvent.click(cancelButton);
  });
});

describe("Specialist Portal access", () => {
  it("shows no sample patients when the account has no cases", async () => {
    mockApi({ status: 200, body: { ok: true, cases: [] } });
    render(<SpecialistPage />);
    expect(await screen.findByText(/Không tìm thấy bệnh án phù hợp/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Xem Bệnh án/i })).not.toBeInTheDocument();
  });

  it("asks a signed-out visitor to sign in instead of showing cases", async () => {
    mockApi({ status: 401, body: { ok: false } });
    render(<SpecialistPage />);
    expect(await screen.findByText(/Vui lòng đăng nhập bằng tài khoản Bác sĩ/i)).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Lọc tất cả bệnh án tiếp nhận/i })).not.toBeInTheDocument();
  });

  it("tells a non-specialist account it has no access", async () => {
    mockApi({ status: 403, body: { ok: false } });
    render(<SpecialistPage />);
    expect(await screen.findByText(/chưa được cấp quyền Bác sĩ/i)).toBeInTheDocument();
  });

  it("shows pending approval details and application button when a doctor status is pending", async () => {
    global.fetch = vi.fn().mockImplementation((url: string) => {
      if (String(url).startsWith("/api/specialist/cases")) {
        return Promise.resolve({ ok: false, status: 403, json: async () => ({ ok: false }) } as Response);
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          authenticated: true,
          user: {
            fullName: "BS. Trần Quốc Tuấn",
            role: "specialist",
            status: "pending",
            licenseId: "CCHN-008812/BYT",
            hospital: "BV Da Liễu",
          },
        }),
      } as Response);
    });
    render(<SpecialistPage />);
    expect(await screen.findByText(/Hồ sơ Bác sĩ đang chờ Super Admin duyệt/i)).toBeInTheDocument();
    expect(screen.getByText(/CCHN-008812\/BYT/)).toBeInTheDocument();
  });
});

it("transfers a verified case within its region and reloads the list", async () => {
  const item = {
    ...INITIAL_PATIENT_CASES[0],
    regionId: "r",
    assignedDoctorId: "old",
    identityVerification: { verified: true, last4: "1234" },
  };
  global.fetch = vi.fn(
    async (url) =>
      ({
        ok: true,
        status: 200,
        json: async () =>
          String(url).includes("/public")
            ? {
                specialists: [
                  {
                    id: "d",
                    name: "BS An",
                    regionId: "r",
                    regionName: "Huế",
                    clinicId: "c",
                    clinicName: "An Tâm",
                    specialty: "Mụn",
                    licenseId: "123",
                  },
                ],
              }
            : { ok: true, cases: [item] },
      }) as Response,
  );
  render(<SpecialistPage />);
  fireEvent.click(await screen.findByText("Xem Bệnh án"));
  expect(screen.getByText(/\*{4}1234/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
  fireEvent.click(await screen.findByText("Chuyển bác sĩ"));
  const dialog = within(screen.getByRole("dialog", { name: "Chuyển bác sĩ" }));
  fireEvent.change(await dialog.findByLabelText("Phòng khám"), { target: { value: "c" } });
  fireEvent.change(dialog.getByLabelText("Chuyên ngành da liễu"), { target: { value: "Mụn" } });
  fireEvent.click(dialog.getByRole("radio"));
  expect(dialog.getByText("Xác nhận chuyển ca")).toBeDisabled();
  fireEvent.change(dialog.getByPlaceholderText("Lý do chuyển tuyến"), { target: { value: "Hội chẩn" } });
  fireEvent.click(dialog.getByText("Xác nhận chuyển ca"));
  await waitFor(() =>
    expect(vi.mocked(fetch).mock.calls.filter(([u]) => String(u).includes("scope=mine"))).toHaveLength(2),
  );
  expect(fetch).toHaveBeenCalledWith(
    "/api/specialist/cases/reassign",
    expect.objectContaining({ method: "PATCH", body: expect.stringContaining('"assignedDoctorId":"d"') }),
  );
});

it("shows missing doctor credentials without inventing a licence or hospital", async () => {
  global.fetch = vi.fn(async (url) => ({
    ok: true, status: 200,
    json: async () => String(url).includes("/auth/me")
      ? { authenticated: true, user: { fullName: "TEST", role: "specialist", licenseId: null, hospital: null, specialty: null } }
      : { ok: true, cases: [], products: [] },
  } as Response));
  render(<SpecialistPage />);
  await screen.findByText("TEST");
  for (const field of ["Số CCHN", "Đơn vị công tác", "Chuyên ngành"]) {
    expect(screen.getByText(field).nextElementSibling).toHaveTextContent("Chưa cập nhật");
  }
});
