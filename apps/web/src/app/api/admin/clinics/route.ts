import { requireRoleActor } from "@/lib/session-auth";
import { clinicPath, readClinics } from "@/lib/clinic-directory";
import { getSupabaseAdminClient, updateStorageJsonList } from "@/lib/supabase/storage-json";
import { REGISTRY_PATHS, findRegistryEntry, listAllUsers, type RegistryEntry } from "@/lib/admin-approvals";
import type { Clinic } from "@/components/doctor-directory";

const bad = (error: string, status = 400) => Response.json({ ok: false, error }, { status });
async function handle(request: Request) {
  const auth = await requireRoleActor(request, ["admin"]);
  if (!auth.ok) return auth.response;
  const db = getSupabaseAdminClient();
  if (!db) return bad("Chưa cấu hình Supabase", 503);
  try {
    if (request.method === "GET") return Response.json({ ok: true, clinics: await readClinics(db) });
    const data = await request.json();
    if (request.method === "POST") {
      const regionName = data.regionName?.trim(),
        clinicName = data.clinicName?.trim();
      if (!regionName || !clinicName) return bad("Cần tên khu vực và phòng khám");
      const clinics = await updateStorageJsonList<Clinic, Clinic[] | null>(clinicPath, db, (list) => {
        const region = list.find((c) => c.regionName.toLowerCase() === regionName.toLowerCase());
        if (
          list.some(
            (c) => c.regionId === region?.regionId && c.clinicName.toLowerCase() === clinicName.toLowerCase(),
          )
        )
          return { next: null, result: null };
        const next = [
          ...list,
          {
            clinicName,
            clinicId: crypto.randomUUID(),
            regionName: region?.regionName ?? regionName,
            regionId: region?.regionId ?? crypto.randomUUID(),
          },
        ];
        return { next, result: next };
      });
      return clinics ? Response.json({ ok: true, clinics }) : bad("Phòng khám đã tồn tại", 409);
    }
    const clinic = (await readClinics(db)).find((c) => c.clinicId === data.clinicId);
    const user = (await listAllUsers(db)).find(
      (u) => u.id === data.doctorId && u.app_metadata?.role === "specialist",
    );
    const specialty = data.specialty?.trim();
    if (!user || !clinic || !specialty) return bad("Thông tin liên kết không hợp lệ");
    await updateStorageJsonList<RegistryEntry, void>(REGISTRY_PATHS.specialist, db, (list) => {
      const entry = findRegistryEntry(list, user.id, user.email ?? "");
      const updated = {
        ...entry,
        id: user.id,
        email: user.email,
        name: entry?.name || user.user_metadata?.full_name,
        licenseId: entry?.licenseId || user.user_metadata?.license_id,
        ...clinic,
        specialty,
      };
      return { next: [...list.filter((e) => e !== entry), updated], result: undefined };
    });
    return Response.json({ ok: true });
  } catch {
    return bad("Không thể xử lý danh mục phòng khám", 503);
  }
}
export const GET = handle,
  POST = handle,
  PATCH = handle;
