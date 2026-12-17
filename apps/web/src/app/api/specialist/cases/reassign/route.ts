import { requireRoleActor } from "@/lib/session-auth";
import { canViewPhotoCase, type PhotoAccess } from "@/lib/clinical-photo";
import { assignment, directory } from "@/lib/clinic-directory";
import { getSupabaseAdminClient, updateStorageJsonList } from "@/lib/supabase/storage-json";
import type { Routing } from "@/components/doctor-directory";

export async function PATCH(request: Request) {
  const auth = await requireRoleActor(request, ["specialist", "admin"]);
  if (!auth.ok) return auth.response;
  const db = getSupabaseAdminClient();
  if (!db) return Response.json({ ok: false }, { status: 503 });
  try {
    const { caseId, assignedDoctorId, reason, previousDoctorId } = await request.json();
    if (!caseId || typeof reason !== "string" || !reason.trim())
      return Response.json({ ok: false }, { status: 400 });
    const { specialists } = await directory(db);
    const actor = specialists.find((d) => d.id === auth.actor.userId);
    const recipient = specialists.find((d) => d.id === assignedDoctorId);
    const ok = await updateStorageJsonList<Routing & PhotoAccess & { id: string }, boolean>(
      "clinical_records/cases_registry.json",
      db,
      (list) => {
        const item = list.find((c) => c.id === caseId);
        if (
          !item?.regionId ||
          !recipient ||
          !canViewPhotoCase(item, auth.actor.userId) ||
          !canViewPhotoCase(item, recipient.id) ||
          recipient.regionId !== item.regionId ||
          (auth.actor.role !== "admin" && actor?.regionId !== item.regionId) ||
          item.assignedDoctorId !== previousDoctorId ||
          item.assignedDoctorId === recipient.id
        )
          return { next: null, result: false };
        const history = {
          fromDoctor: item.assignedDoctor ?? "",
          toDoctor: recipient.name,
          reason: reason.trim(),
          transferredAt: new Date().toISOString(),
          by: auth.actor.userId,
        };
        return {
          next: list.map((c) =>
            c === item
              ? {
                  ...item,
                  ...assignment(recipient),
                  transferHistory: [...(item.transferHistory ?? []), history],
                }
              : c,
          ),
          result: true,
        };
      },
    );
    return ok
      ? Response.json({ ok })
      : Response.json({ ok, error: "Ca đã thay đổi hoặc ngoài khu vực phụ trách." }, { status: 409 });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
