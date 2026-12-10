import type { SupabaseClient } from "@supabase/supabase-js";
import { DEMO_FLOW_STEPS, DEMO_SHOP_NAME, type DemoFlowAccount } from "@/lib/demo-flow";
import { REGISTRY_PATHS, findRegistryEntry, listAllUsers, type RegistryEntry } from "@/lib/admin-approvals";
import { normalizeShopId, shopIdClaim } from "@/lib/shop-utils";
import { ordersStore } from "@/lib/orders-store";
import { updateStorageJsonList } from "@/lib/supabase/storage-json";

export interface DemoSeedAccountResult {
  role: string;
  email: string;
  userId: string;
  action: "created" | "updated";
}

export interface DemoSeedReport {
  accounts: DemoSeedAccountResult[];
  seededProducts: number;
  seededCases: number;
  seededOrders: number;
}

function buildUserMetadata(acc: DemoFlowAccount): Record<string, unknown> {
  const now = new Date().toISOString();
  const base: Record<string, unknown> = {
    full_name: acc.fullName,
    name: acc.fullName,
    role: acc.role,
    status: "active",
    phone_number: acc.phone,
    submitted_at: now,
  };

  if (acc.role === "specialist") {
    base.license_id = acc.licenseId ?? "CCHN-009988/BYT";
    base.hospital = acc.hospital ?? "Bệnh viện Da Liễu TP. Hồ Chí Minh";
    base.specialty = acc.specialty ?? "Chuyên khoa Da liễu";
  }

  if (acc.role === "shop") {
    const shopName = acc.shopName ?? DEMO_SHOP_NAME;
    base.shop_name = shopName;
    base.license = acc.license ?? "GPKD-2026-8899-HCM";
    base.category = acc.category ?? "Dược mỹ phẩm";
    base.address = acc.address ?? "TP. Hồ Chí Minh";
    base.shop_details = {
      shopName,
      license: base.license,
      category: base.category,
      address: base.address,
    };
  }

  return base;
}

function buildAppMetadata(acc: DemoFlowAccount, userMeta: Record<string, unknown>): Record<string, unknown> {
  if (acc.role === "admin") {
    return { role: "admin", status: "active" };
  }
  return {
    role: acc.role,
    status: "active",
    ...shopIdClaim(acc.role, {}, userMeta),
  };
}

/**
 * Provisions the 4 thesis-demo accounts (Customer, Specialist, Shop, Admin) plus
 * linked starter products, clinical case, and order idempotently on Supabase.
 */
export async function seedDemoFlowAccounts(admin: SupabaseClient): Promise<DemoSeedReport> {
  const existingUsers = await listAllUsers(admin);
  const accounts: DemoSeedAccountResult[] = [];
  let customerUserId = "";
  let specialistUserId = "";
  let shopUserId = "";

  for (const step of DEMO_FLOW_STEPS) {
    const acc = step.account;
    const normalizedEmail = acc.email.trim().toLowerCase();
    const userMetadata = buildUserMetadata(acc);
    const appMetadata = buildAppMetadata(acc, userMetadata);
    const existing = existingUsers.find((u) => u.email?.toLowerCase() === normalizedEmail);

    if (existing) {
      const { data, error } = await admin.auth.admin.updateUserById(existing.id, {
        password: acc.password,
        email_confirm: true,
        app_metadata: appMetadata,
        user_metadata: userMetadata,
      });
      if (error) {
        throw new Error(`Không thể cập nhật tài khoản ${normalizedEmail}: ${error.message}`);
      }
      const userId = data.user?.id ?? existing.id;
      accounts.push({ role: acc.role, email: normalizedEmail, userId, action: "updated" });
      if (acc.role === "customer") customerUserId = userId;
      if (acc.role === "specialist") specialistUserId = userId;
      if (acc.role === "shop") shopUserId = userId;
    } else {
      const { data, error } = await admin.auth.admin.createUser({
        email: normalizedEmail,
        password: acc.password,
        email_confirm: true,
        app_metadata: appMetadata,
        user_metadata: userMetadata,
      });
      if (error || !data.user) {
        throw new Error(`Không thể tạo tài khoản ${normalizedEmail}: ${error?.message ?? "Unknown error"}`);
      }
      accounts.push({ role: acc.role, email: normalizedEmail, userId: data.user.id, action: "created" });
      if (acc.role === "customer") customerUserId = data.user.id;
      if (acc.role === "specialist") specialistUserId = data.user.id;
      if (acc.role === "shop") shopUserId = data.user.id;
    }
  }

  const now = new Date().toISOString();
  const specialistStep = DEMO_FLOW_STEPS[1].account;
  const shopStep = DEMO_FLOW_STEPS[2].account;
  const customerStep = DEMO_FLOW_STEPS[0].account;

  // Sync specialist & shop registries as active
  await updateStorageJsonList<RegistryEntry>(
    REGISTRY_PATHS.specialist,
    admin,
    (list) => {
      const rest = list.filter(
        (entry) =>
          entry.id !== specialistUserId &&
          entry.email?.toLowerCase() !== specialistStep.email.toLowerCase(),
      );
      const prev = findRegistryEntry(list, specialistUserId, specialistStep.email);
      const next: RegistryEntry[] = [
        {
          ...(prev ?? {}),
          id: specialistUserId,
          email: specialistStep.email,
          name: specialistStep.fullName,
          phone: specialistStep.phone,
          licenseId: specialistStep.licenseId,
          hospital: specialistStep.hospital,
          specialty: specialistStep.specialty,
          status: "active",
          submittedAt: prev?.submittedAt || now,
          approvedAt: now,
          approvedBy: "Demo Setup",
        },
        ...rest,
      ];
      return { next, result: next };
    },
  );

  await updateStorageJsonList<RegistryEntry>(
    REGISTRY_PATHS.shop,
    admin,
    (list) => {
      const rest = list.filter(
        (entry) =>
          entry.id !== shopUserId &&
          entry.email?.toLowerCase() !== shopStep.email.toLowerCase(),
      );
      const prev = findRegistryEntry(list, shopUserId, shopStep.email);
      const next: RegistryEntry[] = [
        {
          ...(prev ?? {}),
          id: shopUserId,
          email: shopStep.email,
          ownerName: shopStep.fullName,
          shopName: shopStep.shopName ?? DEMO_SHOP_NAME,
          shopId: normalizeShopId(shopStep.shopName ?? DEMO_SHOP_NAME),
          phone: shopStep.phone,
          license: shopStep.license,
          category: shopStep.category,
          address: shopStep.address,
          status: "active",
          submittedAt: prev?.submittedAt || now,
          approvedAt: now,
          approvedBy: "Demo Setup",
        },
        ...rest,
      ];
      return { next, result: next };
    },
  );

  // Starter products for Demo Shop (1 approved for customer purchase, 1 pending for Admin review)
  const todayStr = now.slice(0, 10);
  await updateStorageJsonList<Record<string, unknown>>(
    "products/products_registry.json",
    admin,
    (list) => {
      const rest = list.filter((p) => p.id !== "demo_prod_01" && p.id !== "demo_prod_02");
      const next: Record<string, unknown>[] = [
        {
          id: "demo_prod_01",
          name: "Gel rửa mặt phục hồi dịu nhẹ LAVIEM Derma Cleanser 200ml",
          shopName: DEMO_SHOP_NAME,
          brand: "LAVIEM Derma",
          price: 320000,
          category: "Làm sạch & Cân bằng pH",
          status: "approved",
          submittedAt: todayStr,
          stock: 120,
          origin: "Việt Nam / Hàn Quốc",
          description: "Sản phẩm làm sạch pH 5.5 dịu nhẹ dành riêng cho da nhạy cảm đang điều trị mụn.",
        },
        {
          id: "demo_prod_02",
          name: "Serum B5 Phục hồi màng ẩm LAVIEM Barrier Repair 30ml (Chờ Admin duyệt)",
          shopName: DEMO_SHOP_NAME,
          brand: "LAVIEM Derma",
          price: 540000,
          category: "Phục hồi & Dưỡng ẩm",
          status: "pending",
          submittedAt: todayStr,
          stock: 60,
          origin: "Pháp",
          description: "Sản phẩm mới từ gian hàng demo đang chờ Quản trị viên phê duyệt lên sàn.",
        },
        ...rest,
      ];
      return { next, result: next };
    },
  );

  // Starter clinical case from Demo Customer to Demo Doctor
  await updateStorageJsonList<Record<string, unknown>>(
    "clinical_records/cases_registry.json",
    admin,
    (list) => {
      const rest = list.filter((c) => c.id !== "case_demo_01");
      const next: Record<string, unknown>[] = [
        {
          id: "case_demo_01",
          caseCode: "BA-2026-DEMO",
          patientUserId: customerUserId,
          patientName: customerStep.fullName,
          patientEmail: customerStep.email,
          patientAge: 22,
          patientGender: "Nữ",
          phone: customerStep.phone,
          skinType: "Hỗn hợp thiên dầu, nhạy cảm vùng má",
          fitzpatrickScale: "Loại III (Châu Á)",
          submittedDate: new Date().toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }),
          severity: "moderate",
          status: "pending_routine",
          treatmentDay: "Ngày 1/14",
          symptoms: "Da ửng đỏ hai bên má kèm 6 nốt mụn viêm nhỏ sau khi đi nắng, cần phác đồ làm dịu và phục hồi.",
          allergies: "Nhạy cảm với hương liệu nồng và cồn khô",
          skinPhotoUrl: "",
          aiAnalysis: {
            skinHealthScore: 68,
            rednessIndex: 48,
            inflammatorySpots: 6,
            comedoneSpots: 9,
            affectedZones: ["Má trái", "Má phải", "Cằm"],
          },
          assignedDoctor: specialistStep.fullName,
          createdAt: now,
        },
        ...rest,
      ];
      return { next, result: next };
    },
  );

  // Starter order linking Demo Customer -> Demo Shop (visible to Customer, Shop, and Admin)
  await ordersStore.createIfAbsentAsync({
    orderCode: "DEMO-ORD-2026",
    customerId: customerUserId,
    customerName: customerStep.fullName,
    customerPhone: customerStep.phone,
    shippingAddress: "Số 470 Trần Đại Nghĩa, Ngũ Hành Sơn, Đà Nẵng",
    totalAmount: 320000,
    status: "pending",
    paymentMethod: "vietqr",
    paymentStatus: "unpaid",
    shopName: DEMO_SHOP_NAME,
    brand: "LAVIEM Derma",
    carrier: "Giao nhanh LAVIEM Express",
    items: [
      {
        id: "demo_prod_01",
        name: "Gel rửa mặt phục hồi dịu nhẹ LAVIEM Derma Cleanser 200ml",
        price: 320000,
        quantity: 1,
        variant: "Chai 200ml",
      },
    ],
  });

  return {
    accounts,
    seededProducts: 2,
    seededCases: 1,
    seededOrders: 1,
  };
}
