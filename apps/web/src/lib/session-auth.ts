import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { normalizeShopId } from "@/lib/shop-utils";
import { resolveActorRole, SUPER_ADMIN_EMAIL, type ActorRole } from "@/lib/actor-role";

export type { ActorRole };

export interface AuthenticatedActor {
  userId: string;
  email: string;
  fullName: string;
  phone: string;
  role: ActorRole;
  shopName?: string;
  shopId?: string;
  identityVerification?:{verified:true;last4?:string};
}

/**
 * Xác thực người dùng hiện tại từ Supabase SSR cookie (hoặc Bearer token nếu có).
 * Trả về `null` nếu chưa đăng nhập hoặc token không hợp lệ.
 */
export async function getAuthenticatedActor(request?: Request): Promise<AuthenticatedActor | null> {
  try {
    let user = null;
    try {
      const supabaseServer = await createServerClient();
      const { data } = await supabaseServer.auth.getUser();
      user = data?.user ?? null;
    } catch {
      user = null;
    }

    if (!user && request) {
      const authHeader = request.headers.get("authorization");
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (authHeader?.startsWith("Bearer ") && url && serviceKey) {
        const token = authHeader.slice(7).trim();
        if (token) {
          const adminClient = createAdminClient(url, serviceKey, {
            auth: { autoRefreshToken: false, persistSession: false },
          });
          const { data: tokenData } = await adminClient.auth.getUser(token);
          user = tokenData?.user ?? null;
        }
      }
    }

    if (!user) return null;

    const email = (user.email || "").trim().toLowerCase();
    const meta = (user.user_metadata || {}) as Record<string, unknown>;
    const appMeta = (user.app_metadata || {}) as Record<string, unknown>;
    const shopDetails = (meta.shop_details as Record<string, unknown> | undefined) ?? undefined;

    // An account the admin locked has no rights at all, even while its access token is still
    // valid (Supabase's ban only stops new sign-ins and token refreshes).
    if (appMeta.status === "suspended" && email !== SUPER_ADMIN_EMAIL) return null;

    // Role comes from app_metadata only (users can rewrite user_metadata themselves).
    const role: ActorRole = resolveActorRole(email, appMeta);

    const fullName = String(
      meta.full_name || meta.name || email.split("@")[0] || "Khách hàng",
    ).trim();

    const phone = String(meta.phone_number || user.phone || "").replace(/[^0-9]/g, "");

    let shopName: string | undefined;
    let shopId: string | undefined;
    if (role === "shop") {
      shopName = String(
        meta.shop_name || shopDetails?.shopName || fullName || "SkinSense Official",
      ).trim();
      // Tenancy from app_metadata (set when the role is granted). user_metadata is user-writable,
      // so it is only a fallback for shops approved before the shop_id claim existed.
      const rawShopId = String(appMeta.shop_id || meta.shop_id || shopName);
      shopId = normalizeShopId(rawShopId);
    }

    const identity=appMeta.identityVerification as {verified?:boolean;last4?:string;cccdLast4?:string}|undefined;
    const last4=String(identity?.last4??identity?.cccdLast4??"").slice(-4);
    return {
      ...(identity?.verified===true?{identityVerification:{verified:true as const,last4:/^\d{4}$/.test(last4)?last4:undefined}}:{}),
      userId: user.id,
      email,
      fullName,
      phone,
      role,
      shopName,
      shopId,
    };
  } catch {
    return null;
  }
}

/**
 * Requires an authenticated actor (and optionally one of `allowedRoles`).
 * Returns a ready-to-return 401 or 403 `NextResponse` on failure.
 */
export async function requireRoleActor(
  request?: Request,
  allowedRoles?: readonly ActorRole[],
): Promise<
  | { ok: true; actor: AuthenticatedActor }
  | { ok: false; response: NextResponse }
> {
  const actor = await getAuthenticatedActor(request);
  if (!actor) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Vui lòng đăng nhập để truy cập." },
        { status: 401 },
      ),
    };
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(actor.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Bạn không có quyền truy cập chức năng này." },
        { status: 403 },
      ),
    };
  }

  return { ok: true, actor };
}
