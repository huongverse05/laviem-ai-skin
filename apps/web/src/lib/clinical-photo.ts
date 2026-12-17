import type { SupabaseClient } from "@supabase/supabase-js";

export type PhotoAccess = {
  seedTag?: string;
  testDoctorIds?: string[];
  privateTestPhoto?: string;
};

export function canViewPhotoCase(row: PhotoAccess, userId: string) {
  if (process.env.NODE_ENV === "production" && row.seedTag) return false;
  if (!row.privateTestPhoto && !row.testDoctorIds) return true;
  return Array.isArray(row.testDoctorIds) && row.testDoctorIds.includes(userId);
}

// Never store a signed URL in the registry. Only sign the test photo directory
// after the caller has passed the case scope and the explicit doctor allowlist.
export async function testPhotoUrl(db: SupabaseClient, row: PhotoAccess, userId: string) {
  if (!row.privateTestPhoto || !canViewPhotoCase(row, userId) ||
      !/^clinical-test-photos\/[a-f0-9]{64}\.jpg$/.test(row.privateTestPhoto)) return "";
  const { data } = await db.storage.from("photos").createSignedUrl(row.privateTestPhoto, 900);
  return data?.signedUrl ?? "";
}
