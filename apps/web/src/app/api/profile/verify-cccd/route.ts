import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { parseCccdQrPayload, toPublicIdentityVerification } from "@skinsense/domain";
import { requireRoleActor } from "@/lib/session-auth";
import { getSupabaseAdminClient } from "@/lib/supabase/storage-json";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Verifies a patient's Vietnamese chip-based CCCD QR payload and stores only the masked
 * suffix + SHA-256 hash in app_metadata.identityVerification (never raw 12-digit CCCD).
 */
export async function POST(request: Request) {
  const auth = await requireRoleActor(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json().catch(() => null)) as { rawQr?: unknown } | null;
    const rawQr = typeof body?.rawQr === "string" ? body.rawQr : "";
    const parsed = parseCccdQrPayload(rawQr);
    if (!parsed.ok) {
      return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
    }

    const cccdHash = createHash("sha256").update(parsed.data.cccdNumber).digest("hex");
    const identityVerification = toPublicIdentityVerification(parsed.data, {
      cccdHash,
      verifiedAt: new Date().toISOString(),
    });

    const admin = getSupabaseAdminClient();
    if (admin) {
      const { data: existing } = await admin.auth.admin.getUserById(auth.actor.userId);
      const currentApp = (existing?.user?.app_metadata ?? {}) as Record<string, unknown>;
      const currentUserMeta = (existing?.user?.user_metadata ?? {}) as Record<string, unknown>;

      const { error } = await admin.auth.admin.updateUserById(auth.actor.userId, {
        app_metadata: {
          ...currentApp,
          identityVerification,
        },
        user_metadata: {
          ...currentUserMeta,
          full_name: currentUserMeta.full_name || parsed.data.fullName,
          date_of_birth: currentUserMeta.date_of_birth || parsed.data.dob,
          gender: currentUserMeta.gender || parsed.data.gender,
          address: currentUserMeta.address || parsed.data.permanentAddress,
        },
      });
      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({
      ok: true,
      identityVerification,
      message: `Đã xác thực CCCD thành công (${identityVerification.maskedCccd}).`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Xác thực CCCD thất bại." },
      { status: 500 },
    );
  }
}
