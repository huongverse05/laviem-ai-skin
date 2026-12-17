import { ownImageUrl } from "@skinsense/domain";
import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createAdminClient, type SupabaseClient } from "@supabase/supabase-js";
import { isPatientAliasOfHa } from "@/lib/prescription-sync";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface RoutineProductItem {
  id?: string;
  name?: string;
  productName?: string;
  label?: string;
  brand?: string;
  category?: string;
  imageUrl?: string;
  activeIngredients?: string;
  stepTime?: string;
  dosage?: string;
  usageGuide?: string;
}

interface RoutineProtocolRecord {
  routineTitle?: string;
  doctorNotes?: string;
  prescribedBy?: string;
  products?: RoutineProductItem[];
}

interface ClinicalCaseEntry {
  id?: string;
  userId?: string;
  patientUserId?: string;
  alternateUserId?: string;
  patientEmail?: string;
  alternateEmail?: string;
  patientName?: string;
  currentRoutine?: RoutineProtocolRecord;
}

interface RoutineStepOutput {
  id: string;
  stepNumber: number;
  label: string;
  productName: string | null;
  brand: string | null;
  category: string | null;
  imageUrl: string | null;
  activeIngredients: string | null;
  stepTime: string;
  dosage: string | null;
  usageGuide: string | null;
  isCompleted: boolean;
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createAdminClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function downloadJsonFromStorage<T = unknown>(supabase: SupabaseClient, path: string): Promise<T | null> {
  try {
    const { data: signData } = await supabase.storage.from("photos").createSignedUrl(path, 60);
    if (signData?.signedUrl) {
      const res = await fetch(signData.signedUrl + `&_t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        return (await res.json()) as T;
      }
    }
    const { data: fileBlob } = await supabase.storage.from("photos").download(path);
    if (fileBlob) {
      return JSON.parse(await fileBlob.text()) as T;
    }
  } catch {}
  return null;
}

/** Resolves the authenticated Supabase user from session cookies or Bearer authorization header. */
async function resolveAuthenticatedUser(request: Request) {
  let user = null;
  try {
    const supabaseServer = await createServerClient();
    const { data } = await supabaseServer.auth.getUser();
    user = data?.user ?? null;
  } catch {
    user = null;
  }

  if (!user) {
    const authHeader = request.headers.get("authorization");
    if (
      authHeader &&
      authHeader.startsWith("Bearer ") &&
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      const supabaseAdmin = getSupabaseAdmin();
      const token = authHeader.slice(7).trim();
      const { data: tokenData } = await supabaseAdmin.auth.getUser(token);
      if (tokenData?.user) {
        user = tokenData.user;
      }
    }
  }
  return user;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const timeOfDay = searchParams.get("timeOfDay") || "evening"; // "morning" | "evening"
    const today = new Date().toISOString().split("T")[0];

    const user = await resolveAuthenticatedUser(request);

    // Fallback if not authenticated (guest or demo) - Strict: No Mock Data, Empty if None
    if (!user) {
      return NextResponse.json({
        ok: true,
        userId: "demo",
        userEmail: "demo@skinsense.vn",
        userName: "Người dùng Khách",
        timeOfDay,
        night: today,
        title: "Chưa có routine nào được thiết lập",
        description: "Vui lòng đăng nhập tài khoản để xem phác đồ chăm sóc da của riêng bạn (Để trống, không dùng dữ liệu mẫu).",
        allocatedBy: "Hệ thống SkinSense",
        isPrescribed: false,
        steps: [],
        completedCount: 0,
        totalCount: 0,
        percent: 0,
      });
    }

    const supabaseAdmin = getSupabaseAdmin();

    const userId = user.id;
    const userEmail = user.email?.trim().toLowerCase() || "";
    const meta = (user.user_metadata || {}) as Record<string, string | undefined>;
    const userName = meta.full_name || meta.name || userEmail.split("@")[0];

    // 2. Fetch today's completed ticks strictly for THIS USER from routine_entries
    const { data: userEntry } = await supabaseAdmin
      .from("routine_entries")
      .select("completed_labels, item_count")
      .eq("user_id", userId)
      .eq("night", today)
      .maybeSingle();

    const completedSet = new Set<string>(userEntry?.completed_labels || []);

    // 3. Find if this user has a personalized clinical prescription from specialist
    let prescribedRoutine: RoutineProtocolRecord | null = null;
    let prescriberName = "Chưa cập nhật";

    // Priority A: Check clinical records registry
    const registryCases = (await downloadJsonFromStorage<ClinicalCaseEntry[]>(supabaseAdmin, "clinical_records/cases_registry.json")) || [];
    
    const userRole = user.app_metadata?.role || meta.role || (userEmail === "hattn.23itb@vku.udn.vn" ? "admin" : "customer");
    const isDoctor = userRole === "specialist";
    const isAdmin = userRole === "admin" || userEmail === "admin@skinsense.vn";

    // Phân quyền độc lập (của ai hiển thị cái đó, không mẫu, nếu chưa có thì để trống):
    // Bác sĩ và Admin không tự động gán bệnh án người bệnh.
    const isPatientUser = !isDoctor && !isAdmin;
    const isHaPatient = isPatientUser && isPatientAliasOfHa({ userId, email: userEmail, name: userName });

    const matchedCase = isPatientUser ? registryCases.find((c) => {
      if (c.patientUserId === userId || c.alternateUserId === userId || c.id === userId || c.userId === userId) return true;
      if (c.patientEmail && c.patientEmail.trim().toLowerCase() === userEmail) return true;
      if (c.alternateEmail && c.alternateEmail.trim().toLowerCase() === userEmail) return true;
      if (isHaPatient && (
        c.patientName?.toLowerCase().includes("ngọc hà") ||
        c.patientName?.toLowerCase().includes("ngoc ha") ||
        c.patientEmail === "trandinhhai0936039127@gmail.com"
      )) {
        return true;
      }
      return false;
    }) : null;

    if (matchedCase?.currentRoutine && Array.isArray(matchedCase.currentRoutine.products) && matchedCase.currentRoutine.products.length > 0) {
      const matchedProducts = matchedCase.currentRoutine.products;
      prescribedRoutine = matchedCase.currentRoutine;
      if (prescribedRoutine.prescribedBy) prescriberName = prescribedRoutine.prescribedBy;

      // Sync Postgres routine_items for THIS USER so that direct client queries are also updated
      try {
        await supabaseAdmin.from("routine_items").delete().eq("user_id", userId);
        for (let i = 0; i < matchedProducts.length; i++) {
          const p = matchedProducts[i];
          await supabaseAdmin.from("routine_items").insert({
            user_id: userId,
            label: p.name || p.label || p.productName,
            position: i,
          });
        }
      } catch {}
    }

    // Priority B: Check user-specific protocol in storage (chỉ dành cho tài khoản bệnh nhân)
    if (!prescribedRoutine && isPatientUser) {
      const userProtocol = await downloadJsonFromStorage<RoutineProtocolRecord>(supabaseAdmin, `routines/protocol_${userId}.json`);
      if (userProtocol?.products && Array.isArray(userProtocol.products) && userProtocol.products.length > 0) {
        prescribedRoutine = userProtocol;
        if (userProtocol.prescribedBy) prescriberName = userProtocol.prescribedBy;
      }
    }

    let finalSteps: RoutineStepOutput[] = [];
    let routineTitle = "";
    let routineDescription = "";
    let isPrescribed = false;

    if (prescribedRoutine) {
      isPrescribed = true;
      routineTitle = prescribedRoutine.routineTitle || (timeOfDay === "morning" ? "Phác đồ Điều trị Chuyên khoa (Buổi Sáng)" : "Phác đồ Điều trị Chuyên khoa (Buổi Tối)");
      routineDescription = prescribedRoutine.doctorNotes || "Tuân thủ đều đặn theo phác đồ chỉ định của bác sĩ chuyên khoa da liễu.";

      const allProducts: RoutineProductItem[] = prescribedRoutine.products ?? [];
      // Filter by time of day
      const filtered = allProducts.filter((p) => {
        const time = p.stepTime || "both";
        return time === "both" || time === timeOfDay;
      });
      const selectedProducts = filtered.length > 0 ? filtered : allProducts;

      finalSteps = selectedProducts.map((p, idx) => {
        const label = p.name || p.productName || p.label || `Bước ${idx + 1}`;
        const isCompleted = completedSet.has(label) || (p.productName && completedSet.has(p.productName));
        return {
          id: p.id || `step-${timeOfDay}-${idx}`,
          stepNumber: idx + 1,
          label,
          productName: p.name || p.productName || label,
          brand: p.brand || "Dược mỹ phẩm chỉ định",
          category: p.category || "Đặc trị phục hồi",
          imageUrl: ownImageUrl(p.imageUrl) ?? "",
          activeIngredients: p.activeIngredients || "Chưa cập nhật",
          stepTime: p.stepTime || timeOfDay,
          dosage: p.dosage || "Chưa cập nhật",
          usageGuide: p.usageGuide || "Chưa cập nhật",
          isCompleted: Boolean(isCompleted),
        };
      });
    } else {
      // Priority C: Load from Supabase Postgres routine_items strictly for THIS USER
      const { data: dbItems } = await supabaseAdmin
        .from("routine_items")
        .select("id,label,position")
        .eq("user_id", userId)
        .order("position");

      const itemsToUse = dbItems || [];

      // If user has no items yet: DO NOT seed mock data! Leave empty!
      // "của ai hiển thị cái đó , chứ ko mẫu .Nếu chưa có thì để trống"
      if (itemsToUse.length === 0) {
        routineTitle = timeOfDay === "morning"
          ? `Routine Sáng · ${userName}`
          : `Routine Tối · ${userName}`;
        routineDescription = "Chưa có bước chăm sóc da nào được thiết lập cho tài khoản này (Để trống, không dùng dữ liệu mẫu).";
        finalSteps = [];
      } else {
        routineTitle = timeOfDay === "morning"
          ? `Routine Sáng Cá Nhân · ${userName}`
          : `Routine Tối Cá Nhân · ${userName}`;
        routineDescription = timeOfDay === "morning"
          ? "Làm sạch dịu nhẹ pH 5.5, cấp nước phục hồi và chống nắng bảo vệ quang phổ rộng."
          : "Tẩy trang hòa tan bụi mịn và dầu nhờn, kháng khuẩn ngừa mụn và tái tạo màng ẩm ban đêm.";

        finalSteps = itemsToUse.map((item, idx) => {
          const isCompleted = completedSet.has(item.label);
          return {
            id: item.id || `user-step-${idx}`,
            stepNumber: idx + 1,
            label: item.label,
            // Không tự động chèn sản phẩm mẫu giả lập (CeraVe / La Roche-Posay)
            productName: null,
            brand: null,
            category: null,
            imageUrl: null,
            activeIngredients: null,
            stepTime: timeOfDay,
            dosage: null,
            usageGuide: null,
            isCompleted: Boolean(isCompleted),
          };
        });
      }
    }

    const total = finalSteps.length;
    const completed = finalSteps.filter((s) => s.isCompleted).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    return NextResponse.json({
      ok: true,
      userId,
      userEmail,
      userName,
      timeOfDay,
      night: today,
      allocatedBy: isPrescribed ? prescriberName : `Cá nhân (${userName})`,
      treatmentDuration: isPrescribed ? "Phác đồ chỉ định 14 ngày" : "Chăm sóc da hàng ngày",
      skinConcern: isPrescribed ? "Theo dõi & Phục hồi chuyên sâu" : "Duy trì hàng rào bảo vệ da",
      title: routineTitle,
      description: routineDescription,
      isPrescribed,
      isDoctorPrescribed: Boolean(matchedCase?.currentRoutine?.products?.length),
      protocolProductIds: isPrescribed
        ? (prescribedRoutine?.products ?? []).map((p) => p.id).filter((id): id is string => Boolean(id))
        : [],
      steps: finalSteps,
      completedCount: completed,
      totalCount: total,
      percent,
      postgresTable: "public.routine_entries (user_id scoped)",
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Lỗi tải dữ liệu Supabase" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await resolveAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Vui lòng đăng nhập để lưu routine." }, { status: 401 });
    }
    const supabaseAdmin = getSupabaseAdmin();

    const body = await request.json();
    const { label, isCompleted, night } = body;

    if (!label) {
      return NextResponse.json({ error: "Thiếu tên bước cần tích." }, { status: 400 });
    }

    const userId = user.id;
    const targetNight = night || new Date().toISOString().split("T")[0];

    // Read current entry strictly for THIS USER from routine_entries
    const { data: currentEntry } = await supabaseAdmin
      .from("routine_entries")
      .select("completed_labels, item_count")
      .eq("user_id", userId)
      .eq("night", targetNight)
      .maybeSingle();

    let completedList: string[] = currentEntry?.completed_labels || [];

    if (isCompleted) {
      if (!completedList.includes(label)) {
        completedList.push(label);
      }
    } else {
      completedList = completedList.filter((l) => l !== label);
    }

    // Upsert strictly for THIS USER
    const { error: upsertErr } = await supabaseAdmin.from("routine_entries").upsert({
      user_id: userId,
      night: targetNight,
      completed_labels: completedList,
      item_count: currentEntry?.item_count || 4,
    }, { onConflict: "user_id,night" });

    if (upsertErr) {
      throw new Error(upsertErr.message);
    }

    return NextResponse.json({
      ok: true,
      message: isCompleted ? `Đã hoàn thành bước: ${label}` : `Đã bỏ tích: ${label}`,
      userId,
      night: targetNight,
      completedLabels: completedList,
      completedCount: completedList.length,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Cập nhật Supabase thất bại" }, { status: 500 });
  }
}

/** Saves the signed-in user's self-built routine builder list to Storage and Postgres routine_items. */
export async function PUT(request: Request) {
  try {
    const user = await resolveAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Vui lòng đăng nhập để lưu Routine cá nhân." }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as {
      routineTitle?: unknown;
      products?: unknown;
    } | null;

    if (!body || !Array.isArray(body.products)) {
      return NextResponse.json({ error: "Danh sách sản phẩm không hợp lệ." }, { status: 400 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const userId = user.id;
    const meta = (user.user_metadata || {}) as Record<string, string | undefined>;
    const userEmail = user.email?.trim().toLowerCase() || "";
    const userName = meta.full_name || meta.name || userEmail.split("@")[0] || "Bạn";

    const normalizedProducts = (body.products as RoutineProductItem[])
      .filter((p) => typeof p?.name === "string" && p.name.trim().length > 0)
      .slice(0, 12)
      .map((p, idx) => ({
        id: typeof p.id === "string" && p.id.trim() ? p.id.trim() : `custom_${idx + 1}`,
        name: String(p.name).trim(),
        brand: typeof p.brand === "string" && p.brand.trim() ? p.brand.trim() : "Dược mỹ phẩm",
        category: typeof p.category === "string" && p.category.trim() ? p.category.trim() : "Chăm sóc da",
        imageUrl: ownImageUrl(p.imageUrl) ?? "",
        activeIngredients:
          typeof p.activeIngredients === "string" && p.activeIngredients.trim()
            ? p.activeIngredients.trim()
            : "Hoạt chất chuẩn y khoa",
        stepTime: p.stepTime === "morning" || p.stepTime === "evening" ? p.stepTime : "both",
        dosage: typeof p.dosage === "string" && p.dosage.trim() ? p.dosage.trim() : "1 lượng vừa đủ",
        usageGuide:
          typeof p.usageGuide === "string" && p.usageGuide.trim()
            ? p.usageGuide.trim()
            : "Sử dụng đều đặn theo thứ tự bước chăm sóc da.",
      }));

    const routineTitle =
      typeof body.routineTitle === "string" && body.routineTitle.trim()
        ? body.routineTitle.trim()
        : `Routine Cá Nhân · ${userName}`;

    const customProtocol = {
      userId,
      patientEmail: userEmail,
      patientName: userName,
      allocatedBy: `Cá nhân (${userName})`,
      prescribedBy: `Cá nhân (${userName})`,
      routineTitle,
      doctorNotes: "Chu trình cá nhân được lưu từ Sàn Dược Mỹ Phẩm SkinSense.",
      products: normalizedProducts,
      updatedAt: new Date().toISOString(),
    };

    const { error: uploadErr } = await supabaseAdmin.storage.from("photos").upload(
      `routines/protocol_${userId}.json`,
      Buffer.from(JSON.stringify(customProtocol, null, 2)),
      { upsert: true, contentType: "application/json" },
    );
    if (uploadErr) {
      throw new Error(uploadErr.message);
    }

    try {
      await supabaseAdmin.from("routine_items").delete().eq("user_id", userId);
      for (let i = 0; i < normalizedProducts.length; i++) {
        await supabaseAdmin.from("routine_items").insert({
          user_id: userId,
          label: normalizedProducts[i].name,
          position: i,
        });
      }
    } catch {}

    return NextResponse.json({
      ok: true,
      savedCount: normalizedProducts.length,
      protocolProductIds: normalizedProducts.map((p) => p.id),
      message:
        normalizedProducts.length > 0
          ? `Đã lưu ${normalizedProducts.length} bước vào Routine cá nhân trên tài khoản của bạn.`
          : "Đã làm mới danh sách Routine cá nhân.",
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Lưu Routine thất bại" }, { status: 500 });
  }
}
