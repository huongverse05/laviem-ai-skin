import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

// Load apps/web/.env.local (or root .env.local) if present
for (const rel of ["apps/web/.env.local", ".env.local"]) {
  const envPath = resolve(process.cwd(), rel);
  if (existsSync(envPath)) {
    const content = readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2]?.replace(/^['"]|['"]$/g, "").trim();
      }
    }
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DEFAULT_PASSWORD = process.env.SEED_ACCOUNT_PASSWORD || "Laviem@2026";

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error(
    "Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.\n" +
      "Hãy điền vào apps/web/.env.local rồi chạy lại:\n" +
      "  bun run scripts/seed-clinical-and-specialists.ts",
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

interface SeedClinic {
  regionId: string;
  regionName: string;
  clinicId: string;
  clinicName: string;
}

interface SeedDoctor {
  email: string;
  name: string;
  title: string;
  licenseId: string;
  phone: string;
  specialty: string;
  clinicId: string;
  status: "active" | "pending";
  experienceYears: number;
  bio: string;
}

interface SeedPatient {
  email: string;
  name: string;
  dateOfBirth: string;
  age: number;
  gender: "Nữ" | "Nam";
  phone: string;
  address: string;
  skinType: string;
  allergies: string;
  identityVerification: { verified: boolean; last4?: string; method?: string };
}

const CLINICS: SeedClinic[] = [
  {
    regionId: "reg-hcm",
    regionName: "TP. Hồ Chí Minh",
    clinicId: "clinic-hcm-q1",
    clinicName: "Trung tâm Da liễu LAVIEM Quận 1",
  },
  {
    regionId: "reg-hcm",
    regionName: "TP. Hồ Chí Minh",
    clinicId: "clinic-hcm-td",
    clinicName: "Phòng khám Chuyên khoa Da liễu Thủ Đức",
  },
  {
    regionId: "reg-hn",
    regionName: "Hà Nội",
    clinicId: "clinic-hn-hk",
    clinicName: "Trung tâm Da liễu LAVIEM Hoàn Kiếm",
  },
  {
    regionId: "reg-hn",
    regionName: "Hà Nội",
    clinicId: "clinic-hn-cg",
    clinicName: "Phòng khám Da liễu Cầu Giấy",
  },
  {
    regionId: "reg-dn",
    regionName: "Đà Nẵng",
    clinicId: "clinic-dn-hc",
    clinicName: "Trung tâm Da liễu LAVIEM Hải Châu",
  },
  {
    regionId: "reg-ct",
    regionName: "Cần Thơ",
    clinicId: "clinic-ct-nk",
    clinicName: "Phòng khám Da liễu Ninh Kiều",
  },
];

const DOCTORS: SeedDoctor[] = [
  // TP. Hồ Chí Minh (4 bác sĩ active)
  {
    email: "bs.khang@laviem.vn",
    name: "BS. CKII Trần Minh Khang",
    title: "Bác sĩ Chuyên khoa II Da liễu",
    licenseId: "009988/BYT-CCHN",
    phone: "0903 456 789",
    specialty: "Mụn trứng cá",
    clinicId: "clinic-hcm-q1",
    status: "active",
    experienceYears: 14,
    bio: "Chuyên sâu điều trị mụn trứng cá mức độ nặng, mụn nang viêm và kiểm soát tái phát theo phác đồ Bộ Y tế.",
  },
  {
    email: "bs.trang@laviem.vn",
    name: "ThS. BS Lê Thu Trang",
    title: "Thạc sĩ, Bác sĩ Chuyên khoa Da liễu",
    licenseId: "012456/BYT-CCHN",
    phone: "0908 321 654",
    specialty: "Phục hồi da nhạy cảm",
    clinicId: "clinic-hcm-q1",
    status: "active",
    experienceYears: 9,
    bio: "Chuyên gia phục hồi hàng rào bảo vệ da, da nhiễm corticoid và hồng ban sau viêm (PIE).",
  },
  {
    email: "bs.lan@laviem.vn",
    name: "BS. CKI Võ Ngọc Lan",
    title: "Bác sĩ Chuyên khoa I Da liễu",
    licenseId: "015670/BYT-CCHN",
    phone: "0902 741 852",
    specialty: "Sắc tố/Nám",
    clinicId: "clinic-hcm-q1",
    status: "active",
    experienceYears: 11,
    bio: "Điều trị nám hỗn hợp, tàn nhang và tăng sắc tố sau viêm (PIH) kết hợp dược mỹ phẩm không xâm lấn.",
  },
  {
    email: "bs.bao@laviem.vn",
    name: "BS. CKI Phạm Quốc Bảo",
    title: "Bác sĩ Chuyên khoa I Da liễu",
    licenseId: "018722/BYT-CCHN",
    phone: "0919 876 543",
    specialty: "Viêm da cơ địa",
    clinicId: "clinic-hcm-td",
    status: "active",
    experienceYears: 8,
    bio: "Điều trị viêm da cơ địa, viêm da tiếp xúc dị ứng và chàm mãn tính ở người lớn và thanh thiếu niên.",
  },
  // Hà Nội (3 bác sĩ active)
  {
    email: "bs.hoa@laviem.vn",
    name: "BS. CKI Nguyễn Mai Hoa",
    title: "Bác sĩ Chuyên khoa I Da liễu",
    licenseId: "014289/BYT-CCHN",
    phone: "0905 123 456",
    specialty: "Sắc tố/Nám",
    clinicId: "clinic-hn-hk",
    status: "active",
    experienceYears: 12,
    bio: "Hơn 10 năm kinh nghiệm điều trị nám mảng, tăng sắc tố sau viêm (PIH) và trẻ hóa da nội khoa.",
  },
  {
    email: "bs.nam@laviem.vn",
    name: "ThS. BS Vũ Hải Nam",
    title: "Thạc sĩ, Bác sĩ Chuyên khoa Da liễu",
    licenseId: "019340/BYT-CCHN",
    phone: "0982 664 112",
    specialty: "Mụn trứng cá",
    clinicId: "clinic-hn-hk",
    status: "active",
    experienceYears: 7,
    bio: "Điều trị mụn viêm, mụn ẩn kéo dài và thiết kế routine tối giản cho da dầu nhạy cảm.",
  },
  {
    email: "bs.thao@laviem.vn",
    name: "BS. CKI Đặng Phương Thảo",
    title: "Bác sĩ Chuyên khoa I Da liễu",
    licenseId: "022891/BYT-CCHN",
    phone: "0977 315 809",
    specialty: "Viêm da cơ địa",
    clinicId: "clinic-hn-cg",
    status: "active",
    experienceYears: 9,
    bio: "Chuyên khoa viêm da cơ địa theo mùa, da khô bong tróc và dị ứng mỹ phẩm.",
  },
  // Đà Nẵng (2 bác sĩ active)
  {
    email: "bs.vy@laviem.vn",
    name: "BS. CKI Nguyễn Thảo Vy",
    title: "Bác sĩ Chuyên khoa I Da liễu",
    licenseId: "034189/BYT-CCHN",
    phone: "0905 888 999",
    specialty: "Phục hồi da nhạy cảm",
    clinicId: "clinic-dn-hc",
    status: "active",
    experienceYears: 8,
    bio: "Chuyên gia da nhạy cảm, phục hồi da tổn thương sau peel và kích ứng thời tiết.",
  },
  {
    email: "bs.tuan@laviem.vn",
    name: "ThS. BS Huỳnh Anh Tuấn",
    title: "Thạc sĩ, Bác sĩ Chuyên khoa Da liễu",
    licenseId: "036712/BYT-CCHN",
    phone: "0905 442 618",
    specialty: "Da liễu tổng quát",
    clinicId: "clinic-dn-hc",
    status: "active",
    experienceYears: 10,
    bio: "Khám và sàng lọc da liễu tổng quát, viêm nang lông và các bệnh lý tăng tiết bã nhờn.",
  },
  // Cần Thơ (1 bác sĩ active)
  {
    email: "bs.phuc@laviem.vn",
    name: "BS. CKI Lâm Gia Phúc",
    title: "Bác sĩ Chuyên khoa I Da liễu",
    licenseId: "041205/BYT-CCHN",
    phone: "0939 512 774",
    specialty: "Mụn trứng cá",
    clinicId: "clinic-ct-nk",
    status: "active",
    experienceYears: 6,
    bio: "Điều trị mụn tuổi dậy thì, mụn nội tiết và chăm sóc da vùng khí hậu nóng ẩm.",
  },
  // 2 Bác sĩ chờ duyệt (pending) để trình diễn quy trình Admin duyệt CCHN
  {
    email: "bs.quan.pending@laviem.vn",
    name: "BS. Đỗ Minh Quân",
    title: "Bác sĩ Chuyên khoa Da liễu",
    licenseId: "045812/BYT-CCHN",
    phone: "0937 224 890",
    specialty: "Da liễu tổng quát",
    clinicId: "clinic-dn-hc",
    status: "pending",
    experienceYears: 5,
    bio: "Hồ sơ đang chờ Ban quản trị kiểm duyệt Chứng chỉ hành nghề.",
  },
  {
    email: "bs.nhi.pending@laviem.vn",
    name: "ThS. BS Phan Yến Nhi",
    title: "Thạc sĩ, Bác sĩ Da liễu",
    licenseId: "049301/BYT-CCHN",
    phone: "0916 803 441",
    specialty: "Phục hồi da nhạy cảm",
    clinicId: "clinic-hcm-td",
    status: "pending",
    experienceYears: 6,
    bio: "Hồ sơ đang chờ Super Admin kiểm duyệt Chứng chỉ hành nghề.",
  },
];

const PATIENTS: SeedPatient[] = [
  {
    email: "minhanh.nguyen@laviem.vn",
    name: "Nguyễn Minh Anh",
    dateOfBirth: "2004-05-18",
    age: 22,
    gender: "Nữ",
    phone: "0909 412 885",
    address: "Số 45 Đường Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    skinType: "Hỗn hợp thiên dầu",
    allergies: "Kích ứng với cồn khô nồng độ cao và hương liệu tổng hợp.",
    identityVerification: { verified: true, last4: "4821", method: "cccd_qr" },
  },
  {
    email: "quochuy.tran@laviem.vn",
    name: "Trần Quốc Huy",
    dateOfBirth: "2001-09-12",
    age: 25,
    gender: "Nam",
    phone: "0914 782 309",
    address: "Số 118 Đường Võ Văn Ngân, Phường Bình Thọ, TP. Thủ Đức, TP. Hồ Chí Minh",
    skinType: "Da dầu mụn bùng phát",
    allergies: "Chưa ghi nhận tiền sử dị ứng mỹ phẩm.",
    identityVerification: { verified: true, last4: "9034", method: "cccd_qr" },
  },
  {
    email: "hoangyen.le@laviem.vn",
    name: "Lê Hoàng Yến",
    dateOfBirth: "2002-11-24",
    age: 24,
    gender: "Nữ",
    phone: "0938 651 204",
    address: "Số 27 Đường Pasteur, Phường Võ Thị Sáu, Quận 3, TP. Hồ Chí Minh",
    skinType: "Da nhạy cảm, hàng rào ẩm yếu",
    allergies: "Kích ứng với Salicylic Acid nồng độ > 1% và Retinol.",
    identityVerification: { verified: false },
  },
  {
    email: "khanhlinh.pham@laviem.vn",
    name: "Phạm Khánh Linh",
    dateOfBirth: "1997-03-08",
    age: 29,
    gender: "Nữ",
    phone: "0975 304 119",
    address: "Số 16 Phố Hàng Bài, Phường Tràng Tiền, Quận Hoàn Kiếm, Hà Nội",
    skinType: "Da hỗn hợp thiên khô",
    allergies: "Dị ứng hương liệu và tinh dầu bạc hà.",
    identityVerification: { verified: true, last4: "1579", method: "cccd_qr" },
  },
  {
    email: "ducmanh.hoang@laviem.vn",
    name: "Hoàng Đức Mạnh",
    dateOfBirth: "1999-07-30",
    age: 27,
    gender: "Nam",
    phone: "0984 520 173",
    address: "Số 82 Đường Xuân Thủy, Phường Dịch Vọng Hậu, Quận Cầu Giấy, Hà Nội",
    skinType: "Da dầu lỗ chân lông to",
    allergies: "Không ghi nhận dị ứng.",
    identityVerification: { verified: true, last4: "6620", method: "cccd_qr" },
  },
  {
    email: "thuha.bui@laviem.vn",
    name: "Bùi Thu Hà",
    dateOfBirth: "1995-01-14",
    age: 31,
    gender: "Nữ",
    phone: "0963 811 492",
    address: "Số 54 Phố Trần Duy Hưng, Phường Trung Hòa, Quận Cầu Giấy, Hà Nội",
    skinType: "Da khô, dễ ửng đỏ theo mùa",
    allergies: "Từng kích ứng với kem chống nắng hóa học chứa Oxybenzone.",
    identityVerification: { verified: false },
  },
  {
    email: "giahan.ngo@laviem.vn",
    name: "Ngô Gia Hân",
    dateOfBirth: "2003-08-22",
    age: 23,
    gender: "Nữ",
    phone: "0905 734 218",
    address: "Số 210 Đường Bạch Đằng, Phường Phước Ninh, Quận Hải Châu, Đà Nẵng",
    skinType: "Da hỗn hợp nhạy cảm",
    allergies: "Nhạy cảm với Vitamin C L-AA nồng độ trên 15%.",
    identityVerification: { verified: true, last4: "3108", method: "cccd_qr" },
  },
  {
    email: "thanhdat.do@laviem.vn",
    name: "Đỗ Thành Đạt",
    dateOfBirth: "2000-04-05",
    age: 26,
    gender: "Nam",
    phone: "0935 190 844",
    address: "Số 88 Đường Nguyễn Văn Linh, Phường Nam Dương, Quận Hải Châu, Đà Nẵng",
    skinType: "Da dầu mụn ẩn",
    allergies: "Không có.",
    identityVerification: { verified: true, last4: "7742", method: "cccd_qr" },
  },
  {
    email: "myduyen.truong@laviem.vn",
    name: "Trương Mỹ Duyên",
    dateOfBirth: "1998-12-03",
    age: 28,
    gender: "Nữ",
    phone: "0939 608 115",
    address: "Số 135 Đường 30 Tháng 4, Phường Xuân Khánh, Quận Ninh Kiều, Cần Thơ",
    skinType: "Da hỗn hợp thiên dầu, dễ tăng sắc tố",
    allergies: "Chưa ghi nhận dị ứng.",
    identityVerification: { verified: true, last4: "5519", method: "cccd_qr" },
  },
  {
    email: "vankhoa.ly@laviem.vn",
    name: "Lý Văn Khoa",
    dateOfBirth: "2005-06-19",
    age: 21,
    gender: "Nam",
    phone: "0918 449 302",
    address: "Số 64 Đường Nguyễn Thị Minh Khai, Phường Đa Kao, Quận 1, TP. Hồ Chí Minh",
    skinType: "Da dầu mụn tuổi dậy thì",
    allergies: "Dị ứng nhẹ với Benzoyl Peroxide 5%.",
    identityVerification: { verified: false },
  },
];

async function listAllUsers(db: SupabaseClient) {
  const users: Array<{
    id: string;
    email?: string;
    app_metadata?: Record<string, unknown>;
    user_metadata?: Record<string, unknown>;
  }> = [];
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    if (!data?.users?.length) break;
    users.push(...data.users);
    if (data.users.length < 200) break;
  }
  return users;
}

async function ensureAuthUser(
  db: SupabaseClient,
  existingByEmail: Map<
    string,
    { id: string; app_metadata?: Record<string, unknown>; user_metadata?: Record<string, unknown> }
  >,
  opts: {
    email: string;
    appMetadata: Record<string, unknown>;
    userMetadata: Record<string, unknown>;
  },
): Promise<string> {
  const key = opts.email.toLowerCase();
  const existing = existingByEmail.get(key);
  if (existing) {
    const { data, error } = await db.auth.admin.updateUserById(existing.id, {
      password: DEFAULT_PASSWORD,
      email_confirm: true,
      app_metadata: { ...(existing.app_metadata ?? {}), ...opts.appMetadata },
      user_metadata: { ...(existing.user_metadata ?? {}), ...opts.userMetadata },
    });
    if (error) throw new Error(`Cập nhật user ${opts.email} lỗi: ${error.message}`);
    return data.user.id;
  }

  const { data, error } = await db.auth.admin.createUser({
    email: key,
    password: DEFAULT_PASSWORD,
    email_confirm: true,
    app_metadata: opts.appMetadata,
    user_metadata: opts.userMetadata,
  });
  if (error) throw new Error(`Tạo user ${opts.email} lỗi: ${error.message}`);
  return data.user.id;
}

async function uploadJson(path: string, payload: unknown) {
  const { error } = await supabase.storage
    .from("photos")
    .upload(path, Buffer.from(JSON.stringify(payload, null, 2)), {
      upsert: true,
      contentType: "application/json",
    });
  if (error) throw new Error(`Upload ${path} thất bại: ${error.message}`);
}

async function syncPatientProtocol(
  uid: string,
  patient: SeedPatient,
  routine: {
    routineTitle: string;
    startDate: string;
    revisitDate: string;
    doctorNotes: string;
    prescribedBy: string;
    products: Array<{ name: string; [k: string]: unknown }>;
  },
) {
  await uploadJson(`routines/protocol_${uid}.json`, {
    userId: uid,
    patientEmail: patient.email,
    patientName: patient.name,
    allocatedBy: routine.prescribedBy,
    prescribedBy: routine.prescribedBy,
    startDate: routine.startDate,
    routineTitle: routine.routineTitle,
    doctorNotes: routine.doctorNotes,
    revisitDate: routine.revisitDate,
    products: routine.products,
  });
  try {
    await supabase.from("routine_items").delete().eq("user_id", uid);
    for (let i = 0; i < routine.products.length; i++) {
      await supabase.from("routine_items").insert({
        user_id: uid,
        label: routine.products[i].name,
        position: i,
      });
    }
  } catch {}
}

async function seed() {
  console.log("🚀 Đang tạo bộ dữ liệu thật đầy đủ (6 Phòng khám, 12 Bác sĩ, 10 Bệnh nhân & 12 Bệnh án)...\n");

  const existingUsers = await listAllUsers(supabase);
  const existingByEmail = new Map(
    existingUsers.filter((u) => u.email).map((u) => [u.email!.toLowerCase(), u]),
  );

  // 1. Upload Clinics Directory
  await uploadJson("specialists/clinics.json", CLINICS);
  console.log(`✓ Đã đồng bộ ${CLINICS.length} phòng khám (4 khu vực) tại specialists/clinics.json`);

  // 2. Create/Update Doctor Auth accounts, profiles, specialists table & registry
  const clinicById = new Map(CLINICS.map((c) => [c.clinicId, c]));
  const specialistRegistry: Array<Record<string, unknown>> = [];

  for (const doc of DOCTORS) {
    const clinic = clinicById.get(doc.clinicId)!;
    const uid = await ensureAuthUser(supabase, existingByEmail, {
      email: doc.email,
      appMetadata: { role: "specialist", status: doc.status },
      userMetadata: {
        full_name: doc.name,
        name: doc.name,
        role: "specialist",
        status: doc.status,
        license_id: doc.licenseId,
        hospital: clinic.clinicName,
        specialty: doc.specialty,
        phone_number: doc.phone,
        clinic_id: clinic.clinicId,
        clinic_name: clinic.clinicName,
        region_id: clinic.regionId,
        region_name: clinic.regionName,
      },
    });

    try {
      await supabase.from("profiles").upsert(
        { id: uid, email: doc.email, role: "specialist", full_name: doc.name, updated_at: new Date().toISOString() },
        { onConflict: "id" },
      );
      await supabase.from("specialists").upsert(
        {
          id: uid,
          full_name: doc.name,
          license_number: doc.licenseId,
          specialty: doc.specialty,
          hospital: clinic.clinicName,
          experience_years: doc.experienceYears,
          phone: doc.phone,
          email: doc.email,
          bio: doc.bio,
        },
        { onConflict: "id" },
      );
    } catch {}

    specialistRegistry.push({
      id: uid,
      email: doc.email,
      name: doc.name,
      title: doc.title,
      licenseId: doc.licenseId,
      hospital: clinic.clinicName,
      phone: doc.phone,
      specialty: doc.specialty,
      status: doc.status,
      experienceYears: doc.experienceYears,
      bio: doc.bio,
      clinicId: clinic.clinicId,
      clinicName: clinic.clinicName,
      regionId: clinic.regionId,
      regionName: clinic.regionName,
      submittedAt: "2026-12-10T08:00:00.000Z",
      ...(doc.status === "active"
        ? { approvedBy: "Super Admin LAVIEM", approvedAt: "2026-12-11T09:00:00.000Z" }
        : {}),
    });
    console.log(`✓ Bác sĩ [${doc.status}]: ${doc.name} (${doc.email}) — ${doc.specialty} | ${clinic.clinicName}`);
  }

  await uploadJson("specialists/specialists_registry.json", specialistRegistry);
  console.log(`✓ Đã đồng bộ ${specialistRegistry.length} hồ sơ bác sĩ vào specialists/specialists_registry.json\n`);

  // 3. Create/Update Patient Auth accounts & profiles (with full DOB, gender, phone, address, skinType, allergies)
  const patientIdByEmail = new Map<string, string>();
  for (const pat of PATIENTS) {
    const uid = await ensureAuthUser(supabase, existingByEmail, {
      email: pat.email,
      appMetadata: {
        role: "customer",
        status: "active",
        identityVerification: pat.identityVerification,
      },
      userMetadata: {
        full_name: pat.name,
        name: pat.name,
        role: "customer",
        status: "active",
        phone_number: pat.phone,
        date_of_birth: pat.dateOfBirth,
        gender: pat.gender,
        address: pat.address,
        skin_type: pat.skinType,
        allergies: pat.allergies,
      },
    });
    try {
      await supabase.from("profiles").upsert(
        { id: uid, email: pat.email, role: "customer", full_name: pat.name, updated_at: new Date().toISOString() },
        { onConflict: "id" },
      );
    } catch {}
    patientIdByEmail.set(pat.email, uid);
    console.log(
      `✓ Bệnh nhân: ${pat.name} (${pat.email}) — SN: ${pat.dateOfBirth} | ${pat.identityVerification.verified ? `CCCD ****${pat.identityVerification.last4}` : "Chưa CCCD"}`,
    );
  }

  // 4. Build 12 realistic Clinical Cases across all clinics & statuses
  const docByEmail = (email: string) => specialistRegistry.find((d) => d.email === email)!;
  const docKhang = docByEmail("bs.khang@laviem.vn");
  const docTrang = docByEmail("bs.trang@laviem.vn");
  const docLan = docByEmail("bs.lan@laviem.vn");
  const docBao = docByEmail("bs.bao@laviem.vn");
  const docHoa = docByEmail("bs.hoa@laviem.vn");
  const docNam = docByEmail("bs.nam@laviem.vn");
  const docThao = docByEmail("bs.thao@laviem.vn");
  const docVy = docByEmail("bs.vy@laviem.vn");
  const docTuan = docByEmail("bs.tuan@laviem.vn");
  const docPhuc = docByEmail("bs.phuc@laviem.vn");

  const docRouting = (d: Record<string, unknown>) => ({
    assignedDoctorId: d.id as string,
    assignedDoctor: d.name as string,
    clinicId: d.clinicId as string,
    clinicName: d.clinicName as string,
    regionId: d.regionId as string,
    regionName: d.regionName as string,
    specialty: d.specialty as string,
  });

  const patBase = (p: SeedPatient) => ({
    patientUserId: patientIdByEmail.get(p.email),
    patientName: p.name,
    patientEmail: p.email,
    patientAge: p.age,
    patientGender: p.gender,
    phone: p.phone,
    skinType: p.skinType,
    allergies: p.allergies,
    skinPhotoUrl: "",
    identityVerification: p.identityVerification,
  });

  const [
    pMinhAnh,
    pQuocHuy,
    pHoangYen,
    pKhanhLinh,
    pDucManh,
    pThuHa,
    pGiaHan,
    pThanhDat,
    pMyDuyen,
    pVanKhoa,
  ] = PATIENTS;

  const routineMinhAnh = {
    routineTitle: "Phác đồ Kiểm soát Mụn viêm & Giảm Hồng ban (14 ngày)",
    startDate: "2026-12-12",
    revisitDate: "2026-12-26",
    doctorNotes:
      "Rửa mặt dịu nhẹ 2 lần/ngày, không tự ý nặn mụn. Chấm mỏng Duo+M buổi tối lên nốt viêm và chống nắng đầy đủ mỗi sáng.",
    prescribedBy: docKhang.name as string,
    prescribedAt: "2026-12-12T09:30:00.000Z",
    products: [
      {
        id: "prod_01",
        name: "Sữa rửa mặt CeraVe Foaming Cleanser",
        brand: "CeraVe",
        category: "Làm sạch dịu nhẹ",
        activeIngredients: "Ceramides 1, 3, 6-II, Niacinamide, Hyaluronic Acid",
        stepTime: "both",
        stepNumber: 1,
        dosage: "1 pump vừa đủ",
        usageGuide: "Tạo bọt nhẹ với nước mát, massage 45 giây rồi rửa sạch.",
      },
      {
        id: "prod_02",
        name: "Serum La Roche-Posay Hyalu B5",
        brand: "La Roche-Posay",
        category: "Phục hồi & cấp ẩm",
        activeIngredients: "Panthenol 5%, Madecassoside, Hyaluronic Acid",
        stepTime: "both",
        stepNumber: 2,
        dosage: "3 giọt",
        usageGuide: "Thoa đều khi da còn hơi ẩm, vỗ nhẹ 30 giây.",
      },
      {
        id: "prod_03",
        name: "Kem giảm mụn La Roche-Posay Effaclar Duo+M",
        brand: "La Roche-Posay",
        category: "Đặc trị mụn viêm",
        activeIngredients: "Phylobioma, Niacinamide, Salicylic Acid, Zinc PCA",
        stepTime: "evening",
        stepNumber: 3,
        dosage: "1 lượng bằng hạt đậu xanh",
        usageGuide: "Thoa lớp mỏng lên vùng má trái và cằm sau bước serum buổi tối.",
      },
      {
        id: "prod_04",
        name: "Kem chống nắng La Roche-Posay Anthelios UVMune 400 Oil Control",
        brand: "La Roche-Posay",
        category: "Chống nắng y khoa",
        activeIngredients: "Mexoryl 400, Airlicium, SPF50+ PA++++",
        stepTime: "morning",
        stepNumber: 4,
        dosage: "2 đốt ngón tay trỏ",
        usageGuide: "Thoa đều mặt và cổ mỗi sáng trước khi ra ngoài 20 phút.",
      },
    ],
  };

  const routineDucManh = {
    routineTitle: "Phác đồ Giảm Bít Tắc Lỗ Chân Lông & Mụn Ẩn (21 ngày)",
    startDate: "2026-12-10",
    revisitDate: "2026-12-31",
    doctorNotes: "Dùng gel rửa mặt dịu nhẹ, không chà xát mạnh vùng chữ T. Bôi kem dưỡng kiềm dầu đều mỗi tối.",
    prescribedBy: docNam.name as string,
    prescribedAt: "2026-12-10T11:00:00.000Z",
    products: [
      {
        id: "prod_dm_01",
        name: "Gel rửa mặt Bioderma Sébium Gel Moussant",
        brand: "Bioderma",
        category: "Làm sạch kiểm soát dầu",
        activeIngredients: "Zinc Sulfate, Copper Sulfate",
        stepTime: "both",
        stepNumber: 1,
        dosage: "1 lượng bằng hạt bắp",
        usageGuide: "Massage nhẹ vùng mũi và trán 60 giây, rửa sạch bằng nước mát.",
      },
      {
        id: "prod_dm_02",
        name: "Kem dưỡng Bioderma Sébium Sensitive",
        brand: "Bioderma",
        category: "Dưỡng ẩm giảm mụn",
        activeIngredients: "Inflastop, Glycerin, Zinc Gluconate",
        stepTime: "evening",
        stepNumber: 2,
        dosage: "1 hạt đậu",
        usageGuide: "Thoa mỏng toàn mặt mỗi tối sau bước làm sạch.",
      },
    ],
  };

  const routineGiaHan = {
    routineTitle: "Phác đồ Làm Dịu & Phục Hồi Màng Ẩm (14 ngày)",
    startDate: "2026-12-13",
    revisitDate: "2026-12-27",
    doctorNotes: "Ngưng toàn bộ treatment acid và Vitamin C trong 2 tuần, tập trung phục hồi với B5 và Ceramide.",
    prescribedBy: docVy.name as string,
    prescribedAt: "2026-12-13T15:00:00.000Z",
    products: [
      {
        id: "prod_gh_01",
        name: "Sữa rửa mặt Cetaphil Gentle Skin Cleanser",
        brand: "Cetaphil",
        category: "Làm sạch siêu dịu nhẹ",
        activeIngredients: "Niacinamide, Panthenol, Glycerin",
        stepTime: "both",
        stepNumber: 1,
        dosage: "1 pump",
        usageGuide: "Rửa nhẹ bằng nước mát, thấm khô bằng khăn giấy sạch.",
      },
      {
        id: "prod_gh_02",
        name: "Kem phục hồi A-Derma Epitheliale A.H Ultra",
        brand: "A-Derma",
        category: "Phục hồi biểu bì",
        activeIngredients: "Cicahyalumide, Mạ yến mạch Rhealba",
        stepTime: "both",
        stepNumber: 2,
        dosage: "1 hạt bắp",
        usageGuide: "Thoa đều vùng gò má ửng đỏ sáng và tối.",
      },
    ],
  };

  const clinicalCases = [
    {
      id: "case_real_01",
      caseCode: "BA-2026-1001",
      ...patBase(pMinhAnh),
      fitzpatrickScale: "Loại III (Châu Á)",
      submittedDate: "16/12/2026",
      severity: "moderate",
      status: "in_treatment",
      treatmentDay: "Ngày 5/14",
      symptoms: "Mụn viêm đỏ tập trung vùng má trái và cằm; da tiết dầu nhiều buổi chiều, có vết thâm đỏ sau mụn.",
      aiAnalysis: { skinHealthScore: 71, rednessIndex: 48, inflammatorySpots: 7, comedoneSpots: 12, affectedZones: ["Má trái", "Cằm", "Vùng chữ T"] },
      ...docRouting(docKhang),
      currentRoutine: routineMinhAnh,
      createdAt: "2026-12-12T08:15:00.000Z",
    },
    {
      id: "case_real_02",
      caseCode: "BA-2026-1002",
      ...patBase(pQuocHuy),
      fitzpatrickScale: "Loại IV (Châu Á)",
      submittedDate: "17/12/2026",
      severity: "severe",
      status: "pending_routine",
      treatmentDay: "",
      symptoms: "Bùng mụn bọc sưng đỏ vùng 2 bên má và quai hàm sau đợt thức khuya làm đồ án; đau nhẹ khi chạm.",
      aiAnalysis: { skinHealthScore: 56, rednessIndex: 69, inflammatorySpots: 14, comedoneSpots: 19, affectedZones: ["Má trái", "Má phải", "Quai hàm"] },
      ...docRouting(docKhang),
      createdAt: "2026-12-17T02:30:00.000Z",
    },
    {
      id: "case_real_03",
      caseCode: "BA-2026-1003",
      ...patBase(pHoangYen),
      fitzpatrickScale: "Loại III (Châu Á)",
      submittedDate: "16/12/2026",
      severity: "moderate",
      status: "pending_routine",
      treatmentDay: "",
      symptoms: "Da ửng đỏ hai bên gò má, châm chích nóng rát sau khi dùng tẩy tế bào chết BHA 2% liên tục 1 tuần.",
      aiAnalysis: { skinHealthScore: 63, rednessIndex: 61, inflammatorySpots: 4, comedoneSpots: 6, affectedZones: ["Má trái", "Má phải", "Cánh mũi"] },
      ...docRouting(docTrang),
      transferHistory: [
        {
          fromDoctor: docKhang.name as string,
          toDoctor: docTrang.name as string,
          reason: "Ca kích ứng hàng rào da sau dùng BHA, chuyển chuyên khoa Phục hồi da nhạy cảm.",
          transferredAt: "2026-12-16T10:15:00.000Z",
          by: docKhang.id as string,
        },
      ],
      createdAt: "2026-12-16T07:45:00.000Z",
    },
    {
      id: "case_real_04",
      caseCode: "BA-2026-1004",
      ...patBase(pVanKhoa),
      fitzpatrickScale: "Loại III (Châu Á)",
      submittedDate: "17/12/2026",
      severity: "moderate",
      status: "pending_routine",
      treatmentDay: "",
      symptoms: "Mụn đầu trắng và mụn viêm rải rác vùng trán, cằm; da bóng nhờn nhiều sau khi chơi thể thao.",
      aiAnalysis: { skinHealthScore: 67, rednessIndex: 44, inflammatorySpots: 9, comedoneSpots: 16, affectedZones: ["Trán", "Cằm", "Mũi"] },
      ...docRouting(docKhang),
      createdAt: "2026-12-17T03:10:00.000Z",
    },
    {
      id: "case_real_05",
      caseCode: "BA-2026-1005",
      ...patBase(pMinhAnh),
      fitzpatrickScale: "Loại III (Châu Á)",
      submittedDate: "15/12/2026",
      severity: "mild",
      status: "pending_routine",
      treatmentDay: "",
      symptoms: "Vết thâm nâu sau mụn ở gò má phải tồn tại hơn 2 tháng, cần phác đồ làm đều màu da.",
      aiAnalysis: { skinHealthScore: 78, rednessIndex: 31, inflammatorySpots: 2, comedoneSpots: 5, affectedZones: ["Gò má phải"] },
      ...docRouting(docLan),
      createdAt: "2026-12-15T11:20:00.000Z",
    },
    {
      id: "case_real_06",
      caseCode: "BA-2026-1006",
      ...patBase(pThuHa),
      fitzpatrickScale: "Loại II (Da sáng)",
      submittedDate: "15/12/2026",
      severity: "mild",
      status: "pending_routine",
      treatmentDay: "",
      symptoms: "Khô căng, ngứa nhẹ và mẩn đỏ từng mảng nhỏ quanh cánh mũi và vùng cổ khi thời tiết se lạnh.",
      aiAnalysis: { skinHealthScore: 75, rednessIndex: 37, inflammatorySpots: 2, comedoneSpots: 3, affectedZones: ["Cánh mũi", "Gò má"] },
      ...docRouting(docBao),
      createdAt: "2026-12-15T14:20:00.000Z",
    },
    {
      id: "case_real_07",
      caseCode: "BA-2026-1007",
      ...patBase(pKhanhLinh),
      fitzpatrickScale: "Loại III (Châu Á)",
      submittedDate: "14/12/2026",
      severity: "mild",
      status: "completed",
      treatmentDay: "Đã hoàn tất liệu trình",
      symptoms: "Nám mảng nhẹ hai bên gò má và vết thâm sau viêm kéo dài 3 tháng.",
      aiAnalysis: { skinHealthScore: 84, rednessIndex: 26, inflammatorySpots: 1, comedoneSpots: 4, affectedZones: ["Gò má trái", "Gò má phải"] },
      ...docRouting(docHoa),
      currentRoutine: {
        routineTitle: "Phác đồ Mờ Thâm Sắc tố & Chống nắng Bảo vệ (28 ngày)",
        startDate: "2026-11-16",
        revisitDate: "2026-12-14",
        doctorNotes: "Da đáp ứng tốt, tiếp tục duy trì chống nắng phổ rộng hàng ngày và dưỡng ẩm phục hồi.",
        prescribedBy: docHoa.name as string,
        prescribedAt: "2026-11-16T08:00:00.000Z",
        products: [
          {
            id: "prod_05",
            name: "Sữa rửa mặt Bioderma Sensibio Gel Moussant",
            brand: "Bioderma",
            category: "Làm sạch dịu nhẹ",
            activeIngredients: "Coco Glucoside, Glyceryl Oleate",
            stepTime: "both",
            stepNumber: 1,
            dosage: "1 pump",
            usageGuide: "Rửa nhẹ bằng nước mát sáng và tối.",
          },
          {
            id: "prod_06",
            name: "Kem chống nắng Eucerin Sun Fluid Pigment Control SPF50+",
            brand: "Eucerin",
            category: "Chống nắng giảm thâm nám",
            activeIngredients: "Thiamidol, Licochalcone A",
            stepTime: "morning",
            stepNumber: 2,
            dosage: "2 đốt ngón tay",
            usageGuide: "Thoa đều mỗi sáng và dặm lại sau 4 giờ khi ra nắng.",
          },
        ],
      },
      createdAt: "2026-11-16T07:30:00.000Z",
    },
    {
      id: "case_real_08",
      caseCode: "BA-2026-1008",
      ...patBase(pDucManh),
      fitzpatrickScale: "Loại IV (Châu Á)",
      submittedDate: "10/12/2026",
      severity: "moderate",
      status: "in_treatment",
      treatmentDay: "Ngày 7/21",
      symptoms: "Bít tắc lỗ chân lông vùng chữ T, nhiều mụn đầu đen và mụn ẩn dọc 2 bên má.",
      aiAnalysis: { skinHealthScore: 70, rednessIndex: 39, inflammatorySpots: 5, comedoneSpots: 21, affectedZones: ["Trán", "Mũi", "Má trái"] },
      ...docRouting(docNam),
      currentRoutine: routineDucManh,
      createdAt: "2026-12-10T09:15:00.000Z",
    },
    {
      id: "case_real_09",
      caseCode: "BA-2026-1009",
      ...patBase(pThuHa),
      fitzpatrickScale: "Loại II (Da sáng)",
      submittedDate: "16/12/2026",
      severity: "moderate",
      status: "pending_routine",
      treatmentDay: "",
      symptoms: "Bùng phát mảng đỏ ngứa nhẹ vùng cằm và gò má khi trời trở lạnh khô ở Hà Nội.",
      aiAnalysis: { skinHealthScore: 66, rednessIndex: 54, inflammatorySpots: 3, comedoneSpots: 2, affectedZones: ["Gò má", "Cằm"] },
      ...docRouting(docThao),
      transferHistory: [
        {
          fromDoctor: docHoa.name as string,
          toDoctor: docThao.name as string,
          reason: "Triệu chứng thiên về viêm da cơ địa theo mùa, chuyển BS Thảo chuyên khoa Viêm da cơ địa.",
          transferredAt: "2026-12-16T14:30:00.000Z",
          by: docHoa.id as string,
        },
      ],
      createdAt: "2026-12-16T08:40:00.000Z",
    },
    {
      id: "case_real_10",
      caseCode: "BA-2026-1010",
      ...patBase(pGiaHan),
      fitzpatrickScale: "Loại III (Châu Á)",
      submittedDate: "13/12/2026",
      severity: "moderate",
      status: "in_treatment",
      treatmentDay: "Ngày 4/14",
      symptoms: "Da đỏ rát nhẹ vùng hai bên má sau khi dùng serum Vitamin C nồng độ cao kết hợp đi nắng.",
      aiAnalysis: { skinHealthScore: 69, rednessIndex: 51, inflammatorySpots: 3, comedoneSpots: 6, affectedZones: ["Má trái", "Má phải"] },
      ...docRouting(docVy),
      currentRoutine: routineGiaHan,
      createdAt: "2026-12-13T10:00:00.000Z",
    },
    {
      id: "case_real_11",
      caseCode: "BA-2026-1011",
      ...patBase(pThanhDat),
      fitzpatrickScale: "Loại IV (Châu Á)",
      submittedDate: "17/12/2026",
      severity: "mild",
      status: "pending_routine",
      treatmentDay: "",
      symptoms: "Viêm nang lông nhẹ vùng quai hàm sau cạo râu, kèm mụn ẩn vùng mũi.",
      aiAnalysis: { skinHealthScore: 77, rednessIndex: 33, inflammatorySpots: 4, comedoneSpots: 10, affectedZones: ["Quai hàm", "Mũi"] },
      ...docRouting(docTuan),
      createdAt: "2026-12-17T01:45:00.000Z",
    },
    {
      id: "case_real_12",
      caseCode: "BA-2026-1012",
      ...patBase(pMyDuyen),
      fitzpatrickScale: "Loại III (Châu Á)",
      submittedDate: "16/12/2026",
      severity: "moderate",
      status: "pending_routine",
      treatmentDay: "",
      symptoms: "Mụn nội tiết vùng cằm tái phát theo chu kỳ kèm thâm đỏ kéo dài.",
      aiAnalysis: { skinHealthScore: 72, rednessIndex: 45, inflammatorySpots: 6, comedoneSpots: 9, affectedZones: ["Cằm", "Quai hàm"] },
      ...docRouting(docPhuc),
      createdAt: "2026-12-16T11:20:00.000Z",
    },
  ];

  await uploadJson("clinical_records/cases_registry.json", clinicalCases);
  console.log(`\n✓ Đã đồng bộ ${clinicalCases.length} bệnh án lâm sàng vào clinical_records/cases_registry.json`);

  // 5. Sync active routines to patient routine views
  await syncPatientProtocol(patientIdByEmail.get(pMinhAnh.email)!, pMinhAnh, routineMinhAnh);
  await syncPatientProtocol(patientIdByEmail.get(pDucManh.email)!, pDucManh, routineDucManh);
  await syncPatientProtocol(patientIdByEmail.get(pGiaHan.email)!, pGiaHan, routineGiaHan);
  console.log("✓ Đã đồng bộ phác đồ Routine đang áp dụng cho 3 bệnh nhân (Minh Anh, Đức Mạnh, Gia Hân).");

  console.log(`\n🎉 Hoàn tất! Tổng cộng: ${CLINICS.length} phòng khám · ${DOCTORS.length} bác sĩ · ${PATIENTS.length} bệnh nhân · ${clinicalCases.length} bệnh án.`);
  console.log(`   Mật khẩu chung để đăng nhập trình diễn: ${DEFAULT_PASSWORD}`);
}

seed().catch((err) => {
  console.error("Lỗi tạo dữ liệu:", err);
  process.exit(1);
});
