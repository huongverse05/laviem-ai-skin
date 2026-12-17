import { updateStorageJsonList } from "@/lib/supabase/storage-json";
import { canViewPhotoCase, type PhotoAccess } from "@/lib/clinical-photo";
import { assignment, directory } from "@/lib/clinic-directory";
import { ownImageUrl, sanitizeIdentityVerification } from "@skinsense/domain";
import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireRoleActor } from "@/lib/session-auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function downloadJsonFromStorage<T = unknown>(
  supabase: SupabaseClient,
  path: string,
): Promise<T | null> {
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

interface ClinicalRecordEntry extends Record<string, unknown>, PhotoAccess {
  id?: string;
  userId?: string;
  patientUserId?: string;
  patientEmail?: string;
}

export async function GET(request: Request) {
  const auth = await requireRoleActor(request, ["customer", "specialist", "admin"]);
  if (!auth.ok) return auth.response;
  const { actor } = auth;

  try {
    const supabase = getSupabaseAdmin();
    const allCases =
      (await downloadJsonFromStorage<ClinicalRecordEntry[]>(
        supabase,
        "clinical_records/cases_registry.json",
      )) || [];

    // ?mine=1: only the caller's own records whatever the role (the patient routine page), so a
    // specialist opening /user/routine does not get another patient's prescription.
    const mineOnly = new URL(request.url).searchParams.get("mine") === "1";
    const cases =
      actor.role === "customer" || mineOnly
        ? allCases.filter(
            (c) =>
              c.patientUserId === actor.userId ||
              c.userId === actor.userId ||
              (typeof c.patientEmail === "string" && c.patientEmail.trim().toLowerCase() === actor.email),
          )
        : actor.role === "admin"
          ? allCases
          : allCases.filter((c) => c.assignedDoctorId === actor.userId);

    return NextResponse.json({ ok: true, cases: cases.filter(c => canViewPhotoCase(c, actor.userId)) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi tải hồ sơ bệnh án" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireRoleActor(request, ["customer", "specialist", "admin"]);
  if (!auth.ok) return auth.response;
  const { actor } = auth;

  try {
    const body = await request.json();
    const {
      patientName,
      patientEmail,
      patientAge,
      patientGender,
      phone,
      skinType,
      symptoms,
      allergies,
      skinPhotoUrl,
      skinPhotoPath,
      rednessIndex,
      spotsCount,
      affectedZones,
      assignedDoctorId,
      clinicId,
      specialty,
    } = body;

    if (!patientName?.trim() || !symptoms?.trim()) {
      return NextResponse.json(
        { error: "Vui lòng nhập họ tên bệnh nhân và mô tả triệu chứng lâm sàng." },
        { status: 400 },
      );
    }

    const supabase = getSupabaseAdmin();

    const dir = await directory(supabase);
    const doctor = assignedDoctorId
      ? dir.specialists.find((d) => d.id === assignedDoctorId)
      : undefined;
    const clinic =
      !doctor && clinicId
        ? dir.clinics.find((c) => c.clinicId === clinicId)
        : undefined;
    if (!doctor && !clinic) {
      return NextResponse.json({ error: "Bác sĩ hoặc phòng khám tiếp nhận không khả dụng." }, { status: 400 });
    }
    const routingPayload = doctor
      ? assignment(doctor)
      : {
          assignedDoctorId: "",
          assignedDoctor: "",
          clinicId: clinic!.clinicId,
          clinicName: clinic!.clinicName,
          regionId: clinic!.regionId,
          regionName: clinic!.regionName,
          specialty: typeof specialty === "string" ? specialty.trim() : "",
        };
    return await updateStorageJsonList<ClinicalRecordEntry, Response>(
      "clinical_records/cases_registry.json",
      supabase,
      (existingCases) => {
        const newCaseId = `case_${Date.now()}`;
        const caseIndex = existingCases.length + 1;
        const caseCode = `BA-2026-${String(caseIndex).padStart(4, "0")}`;

        const resolvedPatientUserId =
          actor.role === "customer" ? actor.userId : body.patientUserId || body.userId;

        const resolvedPatientEmail = actor.role === "customer" ? actor.email : patientEmail?.trim() || "";

        const safeSkinPhotoPath =
          typeof skinPhotoPath === "string" &&
          resolvedPatientUserId &&
          skinPhotoPath.startsWith(`${resolvedPatientUserId}/`) &&
          !skinPhotoPath.includes("..")
            ? skinPhotoPath
            : undefined;

        const newCase = {
          id: newCaseId,
          caseCode,
          patientUserId: resolvedPatientUserId,
          patientName: patientName.trim(),
          patientEmail: resolvedPatientEmail,
          patientAge: Number(patientAge) || null,
          patientGender: patientGender || "",
          phone: phone?.trim() || "",
          skinType: skinType || "",
          fitzpatrickScale: "",
          submittedDate: new Date().toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }),
          severity:
            rednessIndex == null
              ? null
              : Number(rednessIndex) > 55
                ? "severe"
                : Number(rednessIndex) > 30
                  ? "moderate"
                  : "mild",
          status: "pending_routine",
          treatmentDay: "",
          symptoms: symptoms.trim(),
          allergies: allergies?.trim() || "",
          skinPhotoUrl: ownImageUrl(skinPhotoUrl) ?? "",
          ...(safeSkinPhotoPath ? { skinPhotoPath: safeSkinPhotoPath } : {}),
          aiAnalysis: {
            skinHealthScore: null,
            rednessIndex: rednessIndex ?? null,
            inflammatorySpots: spotsCount ?? null,
            comedoneSpots: null,
            affectedZones: Array.isArray(affectedZones) && affectedZones.length ? affectedZones : [],
          },
          ...routingPayload,
          identityVerification:
            resolvedPatientUserId === actor.userId && actor.identityVerification
              ? sanitizeIdentityVerification(actor.identityVerification)
              : undefined,
          createdAt: new Date().toISOString(),
        };

        return {
          next: [newCase, ...existingCases],
          result: NextResponse.json({
            ok: true,
            caseId: newCaseId,
            caseCode,
            message: `Đã xuất và gửi bệnh án ${caseCode} thành công tới Bác sĩ chuyên khoa!`,
            caseData: newCase,
          }),
        };
      },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gửi bệnh án thất bại" },
      { status: 500 },
    );
  }
}
