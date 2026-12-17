import { filterPublicSpecialists } from "@skinsense/domain";
import { directory } from "@/lib/clinic-directory";
import { getSupabaseAdminClient } from "@/lib/supabase/storage-json";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request?: Request) {
  const db = getSupabaseAdminClient();
  if (db) {
    try {
      const { clinics, specialists } = await directory(db);
      const url = request?.url ? new URL(request.url) : null;
      const query = url
        ? {
            region: url.searchParams.get("region"),
            clinicId: url.searchParams.get("clinicId"),
            specialty: url.searchParams.get("specialty"),
            q: url.searchParams.get("q"),
          }
        : {};
      const filtered = filterPublicSpecialists(specialists, query);
      return Response.json({ ok: true, clinics, specialists: filtered });
    } catch {}
  }
  return Response.json({ ok: false, error: "Không tải được danh mục bác sĩ" }, { status: 503 });
}
