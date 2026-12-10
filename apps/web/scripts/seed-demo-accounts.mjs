import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const WEB_DIR = path.resolve(import.meta.dirname, "..");

function loadEnvLocal() {
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(WEB_DIR, filename);
    if (!fs.existsSync(filePath)) continue;
    for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const idx = line.indexOf("=");
      if (idx <= 0) continue;
      const key = line.slice(0, idx).trim();
      let val = line.slice(idx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
        (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key] && val) {
        process.env[key] = val;
      }
    }
  }
}

function normalizeShopId(name) {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/\b(official|flagship|store|shop|vietnam)\b/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const DEMO_PASSWORD = "LaviemDemo@2026";
const DEMO_SHOP_NAME = "LAVIEM Derma Official";

const ACCOUNTS = [
  {
    role: "customer",
    email: "nguoidung.demo@laviem.vn",
    password: DEMO_PASSWORD,
    fullName: "Nguyễn Minh Anh (Demo)",
    phone: "0901112233",
  },
  {
    role: "specialist",
    email: "bacsi.demo@laviem.vn",
    password: DEMO_PASSWORD,
    fullName: "BS. CKII Trần Minh Khang",
    phone: "0902223344",
    licenseId: "CCHN-009988/BYT",
    hospital: "Bệnh viện Da Liễu TP. Hồ Chí Minh",
    specialty: "Chuyên khoa Da liễu & Phục hồi hàng rào da",
  },
  {
    role: "shop",
    email: "nguoiban.demo@laviem.vn",
    password: DEMO_PASSWORD,
    fullName: "Lê Hoàng Nam (Chủ Shop)",
    phone: "0903334455",
    shopName: DEMO_SHOP_NAME,
    license: "GPKD-2026-8899-HCM",
    category: "Dược mỹ phẩm trị mụn & phục hồi chuẩn y khoa",
    address: "Số 88 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh",
  },
  {
    role: "admin",
    email: "admin.demo@laviem.vn",
    password: DEMO_PASSWORD,
    fullName: "Quản trị viên Hệ thống (Demo Admin)",
    phone: "0904445566",
  },
];

async function listAllUsers(admin) {
  const all = [];
  for (let page = 1; page < 100; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(error.message);
    const batch = data?.users ?? [];
    all.push(...batch);
    if (batch.length < 1000) break;
  }
  return all;
}

async function readJson(admin, storagePath) {
  try {
    const { data } = await admin.storage.from("photos").download(storagePath);
    if (data) return JSON.parse(await data.text());
  } catch {}
  return [];
}

async function writeJson(admin, storagePath, payload) {
  const { error } = await admin.storage
    .from("photos")
    .upload(storagePath, Buffer.from(JSON.stringify(payload, null, 2)), {
      upsert: true,
      contentType: "application/json",
    });
  if (error) throw new Error(`Upload ${storagePath} failed: ${error.message}`);
}

async function main() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    console.error(
      [
        "❌ Thiếu SUPABASE_SERVICE_ROLE_KEY trong apps/web/.env.local!",
        "Cách khắc phục:",
        "1. Mở Supabase Dashboard -> Project Settings -> API -> Copy `service_role` key.",
        "2. Dán vào dòng SUPABASE_SERVICE_ROLE_KEY=... trong apps/web/.env.local",
        "3. Chạy lại lệnh: bun run demo:seed (hoặc node scripts/seed-demo-accounts.mjs)",
      ].join("\n"),
    );
    process.exit(1);
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const existing = await listAllUsers(admin);
  const now = new Date().toISOString();
  const ids = {};

  for (const acc of ACCOUNTS) {
    const userMetadata = {
      full_name: acc.fullName,
      name: acc.fullName,
      role: acc.role,
      status: "active",
      phone_number: acc.phone,
      submitted_at: now,
      ...(acc.role === "specialist"
        ? { license_id: acc.licenseId, hospital: acc.hospital, specialty: acc.specialty }
        : {}),
      ...(acc.role === "shop"
        ? {
            shop_name: acc.shopName,
            license: acc.license,
            category: acc.category,
            address: acc.address,
            shop_details: {
              shopName: acc.shopName,
              license: acc.license,
              category: acc.category,
              address: acc.address,
            },
          }
        : {}),
    };
    const appMetadata =
      acc.role === "admin"
        ? { role: "admin", status: "active" }
        : acc.role === "shop"
          ? { role: "shop", status: "active", shop_id: normalizeShopId(acc.shopName) }
          : { role: acc.role, status: "active" };

    const found = existing.find((u) => u.email?.toLowerCase() === acc.email);
    if (found) {
      const { data, error } = await admin.auth.admin.updateUserById(found.id, {
        password: acc.password,
        email_confirm: true,
        app_metadata: appMetadata,
        user_metadata: userMetadata,
      });
      if (error) throw new Error(error.message);
      ids[acc.role] = data.user.id;
      console.log(`🔄 Đã cập nhật [${acc.role}]: ${acc.email}`);
    } else {
      const { data, error } = await admin.auth.admin.createUser({
        email: acc.email,
        password: acc.password,
        email_confirm: true,
        app_metadata: appMetadata,
        user_metadata: userMetadata,
      });
      if (error) throw new Error(error.message);
      ids[acc.role] = data.user.id;
      console.log(`✅ Đã tạo mới [${acc.role}]: ${acc.email}`);
    }
  }

  const specialists = await readJson(admin, "specialists/specialists_registry.json");
  const specAcc = ACCOUNTS[1];
  await writeJson(admin, "specialists/specialists_registry.json", [
    {
      id: ids.specialist,
      email: specAcc.email,
      name: specAcc.fullName,
      phone: specAcc.phone,
      licenseId: specAcc.licenseId,
      hospital: specAcc.hospital,
      specialty: specAcc.specialty,
      status: "active",
      submittedAt: now,
      approvedAt: now,
      approvedBy: "CLI Demo Seed",
    },
    ...(Array.isArray(specialists) ? specialists.filter((s) => s.email?.toLowerCase() !== specAcc.email) : []),
  ]);

  const shops = await readJson(admin, "shops/shops_registry.json");
  const shopAcc = ACCOUNTS[2];
  await writeJson(admin, "shops/shops_registry.json", [
    {
      id: ids.shop,
      email: shopAcc.email,
      ownerName: shopAcc.fullName,
      shopName: shopAcc.shopName,
      shopId: normalizeShopId(shopAcc.shopName),
      phone: shopAcc.phone,
      license: shopAcc.license,
      category: shopAcc.category,
      address: shopAcc.address,
      status: "active",
      submittedAt: now,
      approvedAt: now,
      approvedBy: "CLI Demo Seed",
    },
    ...(Array.isArray(shops) ? shops.filter((s) => s.email?.toLowerCase() !== shopAcc.email) : []),
  ]);

  const products = await readJson(admin, "products/products_registry.json");
  const todayStr = now.slice(0, 10);
  await writeJson(admin, "products/products_registry.json", [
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
    ...(Array.isArray(products) ? products.filter((p) => p.id !== "demo_prod_01" && p.id !== "demo_prod_02") : []),
  ]);

  const cases = await readJson(admin, "clinical_records/cases_registry.json");
  const custAcc = ACCOUNTS[0];
  await writeJson(admin, "clinical_records/cases_registry.json", [
    {
      id: "case_demo_01",
      caseCode: "BA-2026-DEMO",
      patientUserId: ids.customer,
      patientName: custAcc.fullName,
      patientEmail: custAcc.email,
      patientAge: 22,
      patientGender: "Nữ",
      phone: custAcc.phone,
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
      assignedDoctor: specAcc.fullName,
      createdAt: now,
    },
    ...(Array.isArray(cases) ? cases.filter((c) => c.id !== "case_demo_01") : []),
  ]);

  const orders = await readJson(admin, "orders/orders_registry.json");
  const hasDemoOrder = Array.isArray(orders) && orders.some((o) => o.orderCode === "DEMO-ORD-2026");
  if (!hasDemoOrder) {
    await writeJson(admin, "orders/orders_registry.json", [
      {
        id: "ORD-DEMO-01",
        orderCode: "DEMO-ORD-2026",
        customerId: ids.customer,
        customerName: custAcc.fullName,
        customerPhone: custAcc.phone,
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
        createdAt: now,
      },
      ...(Array.isArray(orders) ? orders : []),
    ]);
  }

  console.log("\n🎉 Hoàn tất tạo 4 tài khoản & dữ liệu demo theo luồng: Người dùng -> Bác sĩ -> Người bán hàng -> Admin!");
}

main().catch((err) => {
  console.error("❌ Lỗi:", err?.message || err);
  process.exit(1);
});
