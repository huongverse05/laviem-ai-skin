import type { ActorRole } from "@/lib/actor-role";

export interface DemoFlowAccount {
  role: ActorRole;
  email: string;
  password: string;
  fullName: string;
  phone: string;
  badge: string;
  /** Specialist-specific metadata */
  licenseId?: string;
  hospital?: string;
  specialty?: string;
  /** Shop-specific metadata */
  shopName?: string;
  license?: string;
  category?: string;
  address?: string;
}

export interface DemoSubRoute {
  label: string;
  href: string;
}

export interface DemoFlowStep {
  stepNumber: 1 | 2 | 3 | 4;
  role: ActorRole;
  shortLabel: string;
  title: string;
  summary: string;
  primaryRoute: string;
  fallbackRoute?: string;
  account: DemoFlowAccount;
  subRoutes: DemoSubRoute[];
  checklist: string[];
  accentClass: string;
  badgeClass: string;
}

export const DEMO_PASSWORD = "LaviemDemo@2026";
export const DEMO_SHOP_NAME = "LAVIEM Derma Official";
export const DEMO_DOCTOR_NAME = "BS. CKII Trần Minh Khang";
export const DEMO_PATIENT_NAME = "Nguyễn Minh Anh (Demo)";

export const DEMO_FLOW_ACTIVE_KEY = "laviem_demo_flow_active";
export const DEMO_FLOW_STEP_KEY = "laviem_demo_flow_step";
export const DEMO_FLOW_EVENT = "laviem:demo-flow-change";

export const DEMO_FLOW_STEPS: readonly DemoFlowStep[] = [
  {
    stepNumber: 1,
    role: "customer",
    shortLabel: "Người dùng",
    title: "Bước 1: Người dùng (Bệnh nhân)",
    summary: "Soi da AI 3D, xuất hồ sơ bệnh án gửi Bác sĩ, xem phác đồ điều trị và đặt mua sản phẩm.",
    primaryRoute: "/app",
    fallbackRoute: "/demo",
    account: {
      role: "customer",
      email: "nguoidung.demo@laviem.vn",
      password: DEMO_PASSWORD,
      fullName: DEMO_PATIENT_NAME,
      phone: "0901112233",
      badge: "Bước 1 • Khách hàng",
    },
    subRoutes: [
      { label: "Soi da & Xuất bệnh án", href: "/app" },
      { label: "Phác đồ Bác sĩ kê", href: "/user/routine" },
      { label: "Sàn Dược mỹ phẩm", href: "/products" },
      { label: "Thanh toán đơn", href: "/shop/checkout" },
      { label: "Hồ sơ & Đơn hàng", href: "/user/profile" },
    ],
    checklist: [
      "Xem chỉ số AI (độ đỏ, đốm mụn, chuỗi ngày chăm da) tại /app",
      "Bấm 'Xuất Bệnh Án' để gửi hồ sơ soi da lên cho Bác sĩ chuyên khoa",
      "Mở Sàn Dược Mỹ Phẩm (/products) hoặc /user/routine để đặt đơn hàng mới",
    ],
    accentClass: "border-sky-700/30 bg-sky-700/10 text-sky-900 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-200",
    badgeClass: "bg-sky-700 text-white",
  },
  {
    stepNumber: 2,
    role: "specialist",
    shortLabel: "Bác sĩ",
    title: "Bước 2: Bác sĩ Da liễu",
    summary: "Tiếp nhận bệnh án từ bệnh nhân, phân tích ảnh soi da & dị ứng, kê phác đồ Routine Sáng/Tối.",
    primaryRoute: "/specialist",
    account: {
      role: "specialist",
      email: "bacsi.demo@laviem.vn",
      password: DEMO_PASSWORD,
      fullName: DEMO_DOCTOR_NAME,
      phone: "0902223344",
      badge: "Bước 2 • Bác sĩ",
      licenseId: "CCHN-009988/BYT",
      hospital: "Bệnh viện Da Liễu TP. Hồ Chí Minh",
      specialty: "Chuyên khoa Da liễu & Phục hồi hàng rào da",
    },
    subRoutes: [
      { label: "Cổng Bác sĩ & Kê đơn", href: "/specialist" },
      { label: "Hồ sơ CCHN & Tư vấn", href: "/specialist/profile" },
    ],
    checklist: [
      "Xem bệnh án mới nhất của Nguyễn Minh Anh (Demo) tại /specialist",
      "Kiểm tra ảnh soi da, chỉ số đỏ da & cảnh báo xung đột hoạt chất",
      "Xuất phác đồ Routine Sáng/Tối để đồng bộ về /user/routine của bệnh nhân",
    ],
    accentClass: "border-emerald-700/30 bg-emerald-700/10 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200",
    badgeClass: "bg-emerald-700 text-white",
  },
  {
    stepNumber: 3,
    role: "shop",
    shortLabel: "Người bán hàng",
    title: "Bước 3: Người bán hàng (Shop)",
    summary: "Quản lý gian hàng chính hãng, đăng bán sản phẩm mới, xác nhận & giao đơn hàng từ khách.",
    primaryRoute: "/shop",
    account: {
      role: "shop",
      email: "nguoiban.demo@laviem.vn",
      password: DEMO_PASSWORD,
      fullName: "Lê Hoàng Nam (Chủ Shop)",
      phone: "0903334455",
      badge: "Bước 3 • Gian hàng",
      shopName: DEMO_SHOP_NAME,
      license: "GPKD-2026-8899-HCM",
      category: "Dược mỹ phẩm trị mụn & phục hồi chuẩn y khoa",
      address: "Số 88 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh",
    },
    subRoutes: [
      { label: "Gian hàng & Sản phẩm", href: "/shop" },
      { label: "Xử lý Đơn hàng thực tế", href: "/shop/profile" },
      { label: "Dashboard Doanh thu", href: "/seller/dashboard" },
      { label: "Quản lý Đơn Seller", href: "/seller/orders" },
    ],
    checklist: [
      "Xem sản phẩm đã duyệt & sản phẩm chờ duyệt tại Kênh Người Bán (/shop)",
      "Đăng thử 1 sản phẩm mới để chuyển sang trạng thái chờ Admin kiểm duyệt",
      "Mở Hồ sơ Shop (/shop/profile) để xác nhận & chuyển trạng thái giao đơn hàng",
    ],
    accentClass: "border-amber-700/30 bg-amber-700/10 text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-200",
    badgeClass: "bg-amber-700 text-white",
  },
  {
    stepNumber: 4,
    role: "admin",
    shortLabel: "Admin",
    title: "Bước 4: Quản trị viên (Admin)",
    summary: "Kiểm duyệt Bác sĩ, Shop và Sản phẩm lên sàn; giám sát đơn hàng, hoa hồng 8% và thống kê hệ thống.",
    primaryRoute: "/admin",
    account: {
      role: "admin",
      email: "admin.demo@laviem.vn",
      password: DEMO_PASSWORD,
      fullName: "Quản trị viên Hệ thống (Demo Admin)",
      phone: "0904445566",
      badge: "Bước 4 • Admin",
    },
    subRoutes: [
      { label: "Bảng Quản trị Hệ thống", href: "/admin" },
      { label: "Hồ sơ Quản trị viên", href: "/admin/profile" },
    ],
    checklist: [
      "Kiểm tra danh sách Người dùng, Bác sĩ và Cửa hàng đang hoạt động/chờ duyệt",
      "Vào tab Sản phẩm để phê duyệt sản phẩm mới từ LAVIEM Derma Official",
      "Mở tab Đơn hàng & Thống kê để đối soát giao dịch và phí sàn 8%",
    ],
    accentClass: "border-purple-700/30 bg-purple-700/10 text-purple-900 dark:border-purple-400/30 dark:bg-purple-500/15 dark:text-purple-200",
    badgeClass: "bg-purple-700 text-white",
  },
] as const;

export function getDemoStepByRole(role: ActorRole | string | null | undefined): DemoFlowStep {
  return DEMO_FLOW_STEPS.find((s) => s.role === role) ?? DEMO_FLOW_STEPS[0];
}

export function getDemoStepByNumber(stepNumber: number): DemoFlowStep {
  return DEMO_FLOW_STEPS.find((s) => s.stepNumber === stepNumber) ?? DEMO_FLOW_STEPS[0];
}

export function getNextDemoStep(currentStepNumber: number): DemoFlowStep | null {
  return DEMO_FLOW_STEPS.find((s) => s.stepNumber === currentStepNumber + 1) ?? null;
}

export function getPreviousDemoStep(currentStepNumber: number): DemoFlowStep | null {
  return DEMO_FLOW_STEPS.find((s) => s.stepNumber === currentStepNumber - 1) ?? null;
}
