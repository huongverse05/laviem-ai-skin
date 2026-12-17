import { directory } from "@/lib/clinic-directory";
import { getSupabaseAdminClient } from "@/lib/supabase/storage-json";

export async function GET() {
  const db = getSupabaseAdminClient();
  if (db)
    try {
      return Response.json({ ok: true, ...(await directory(db)) });
    } catch {}
  return Response.json({ ok: false, error: "Không tải được danh mục bác sĩ" }, { status: 503 });
}
