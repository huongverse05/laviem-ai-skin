import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { ExportClinicalRecordModal } from "./export-clinical-record-modal";

// Mock toast
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe("ExportClinicalRecordModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render when isOpen is false", () => {
    const { container } = render(
      <ExportClinicalRecordModal isOpen={false} onClose={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders form fields when open and submits to API", async () => {
    const onClose = vi.fn();
    const onSuccess = vi.fn();

    // Mock fetch: the session (/api/auth/me) and the submit.
    global.fetch = vi.fn().mockImplementation((url: string) =>
      Promise.resolve({
        ok: true,
        json: async () =>
          url === "/api/specialists/public"?{specialists:[
            {id:"d",name:"BS An",regionId:"r",regionName:"Hà Nội",clinicId:"c",clinicName:"An Tâm",specialty:"Mụn",licenseId:"123"},
            {id:"other",name:"BS Bình",regionId:"s",regionName:"Huế",clinicId:"b",clinicName:"Bình An",specialty:"Nám",licenseId:"456"}
          ]}:url === "/api/auth/me"
            ? { authenticated: true, user: { id: "u1", fullName: "Nguyễn Văn Test", email: "test@example.com" } }
            : { ok: true, caseCode: "BA-2026-9999", message: "Đã lưu hồ sơ bệnh án thành công vào Supabase." },
      } as Response),
    );

    render(
      <ExportClinicalRecordModal
        isOpen={true}
        onClose={onClose}
        onSuccess={onSuccess}
      />,
    );

    expect(screen.getByText(/Xuất Bệnh Án Soi Da AI Gửi Bác Sĩ Chuyên Khoa/i)).toBeInTheDocument();
    // The signed-in patient's own name, never a built-in person's.
    expect(await screen.findByDisplayValue("Nguyễn Văn Test")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("Trần Thị Ngọc Hà")).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("09xx xxx xxx"), { target: { value: "0900000000" } });
    fireEvent.change(screen.getByPlaceholderText(/Da đỏ ửng sau khi ra nắng/), {
      target: { value: "Mụn viêm vùng cằm" },
    });

    expect(screen.queryByText(/Nguyễn Mai Hoa/)).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    fireEvent.change(await screen.findByLabelText("Khu vực"),{target:{value:"r"}});
    expect(screen.queryByText("Bình An")).toBeNull();
    fireEvent.change(screen.getByLabelText("Phòng khám"),{target:{value:"c"}});
    fireEvent.change(screen.getByLabelText("Chuyên ngành da liễu"),{target:{value:"Mụn"}});
    const doctor=screen.getByRole("radio",{name:/BS An/});
    expect(doctor).not.toBeChecked();
    fireEvent.click(doctor);
    const submitBtn = screen.getByRole("button", {
      name: /Xuất & Gửi Bệnh Án Tới Bác Sĩ/i,
    });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/patient/clinical-records",
        expect.objectContaining({
          method: "POST",body:expect.stringContaining('"assignedDoctorId":"d"'),
          headers: { "Content-Type": "application/json" },
        }),
      );
      expect(onSuccess).toHaveBeenCalledWith("BA-2026-9999");
    });
  });
});
