import { NextResponse } from "next/server";
import { requireRoleActor } from "@/lib/session-auth";
import { getSupabaseAdminClient } from "@/lib/supabase/storage-json";
import { seedDemoFlowAccounts } from "@/lib/demo-seed";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const admin = getSupabaseAdminClient();
  return NextResponse.json({
    ok: true,
    serviceKeyConfigured: Boolean(admin),
  });
}

/** Admin-only endpoint to provision or reset the 4 presentation demo accounts & starter pipeline data. */
export async function POST(request: Request) {
  const auth = await requireRoleActor(request, ["admin"]);
  if (!auth.ok) return auth.response;

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        ok: false,
        error: "Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY trên máy chủ nên chưa thể tạo tài khoản Supabase Auth.",
      },
      { status: 500 },
    );
  }

  try {
    const report = await seedDemoFlowAccounts(admin);
    return NextResponse.json({
      ok: true,
      report,
      message: "Đã khởi tạo xong 4 tài khoản demo mới và dữ liệu liên kết theo luồng báo cáo!",
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Khởi tạo tài khoản demo thất bại." },
      { status: 500 },
    );
  }
}
