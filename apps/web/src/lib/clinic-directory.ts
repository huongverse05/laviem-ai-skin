import type { SupabaseClient } from "@supabase/supabase-js";
import type { Clinic, Doctor } from "@/components/doctor-directory";
import { REGISTRY_PATHS, listAllUsers, findRegistryEntry } from "./admin-approvals";
import { readStorageJsonList } from "./supabase/storage-json";

export const clinicPath = "specialists/clinics.json";
export const readClinics = (db: SupabaseClient) => readStorageJsonList<Clinic>(clinicPath, db);

export async function directory(db: SupabaseClient) {
  const [clinics, entries, users] = await Promise.all([
    readClinics(db),
    readStorageJsonList<Doctor & { email?: string }>(REGISTRY_PATHS.specialist, db),
    listAllUsers(db),
  ]);
  const specialists: Doctor[] = [];
  for (const user of users) {
    if (process.env.NODE_ENV === "production" && user.app_metadata?.seedTag) continue;
    if (user.app_metadata?.role !== "specialist" || user.app_metadata.status !== "active") continue;
    const entry = findRegistryEntry(entries, user.id, user.email ?? "");
    const clinic = clinics.find((c) => c.clinicId === entry?.clinicId);
    if (!clinic || !entry?.specialty?.trim() || !entry.name?.trim() || !entry.licenseId?.trim()) continue;
    specialists.push({
      ...clinic,
      id: user.id,
      name: entry.name,
      specialty: entry.specialty,
      licenseId: entry.licenseId,
    });
  }
  return { clinics, specialists };
}

export function assignment(d: Doctor) {
  return {
    assignedDoctorId: d.id,
    assignedDoctor: d.name,
    clinicId: d.clinicId,
    clinicName: d.clinicName,
    regionId: d.regionId,
    regionName: d.regionName,
    specialty: d.specialty,
  };
}
