"use client";

import { Filter as CaseFilter, Identity, Transfer, type Routing } from "@/components/doctor-directory";
import { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import {
  Stethoscope,
  FileText,
  Plus,
  Eye,
  X,
  Trash2,
  Search,
  Filter,
  Sparkles,
  Clock,
  CheckCircle2,
  Home,
  Activity,
  Check,
  AlertTriangle,
  User,
  ZoomIn,
  ZoomOut,
  ArrowRight,
  Sun,
  Moon,
} from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/site-header";
import { SafeProductImage } from "@/components/safe-product-image";
import { PatientPhoto } from "@/components/patient-photo";
import { ImageUploader } from "@/components/cloudinary-product-uploader";
import { AuthModal } from "@/components/auth-modal";
import { detectActiveConflicts } from "@/lib/routine-builder";
import { generateAiClinicalDraft, type AiClinicalDraft } from "@/lib/ai-clinical-draft";

export type CaseStatus = "pending_routine" | "in_treatment" | "completed";
export type SeverityLevel = "mild" | "moderate" | "severe";

export interface RoutineProduct {
  id: string;
  name: string;
  brand: string;
  category: string;
  imageUrl?: string;
  activeIngredients: string;
  stepTime: "morning" | "evening" | "both";
  stepNumber: number;
  dosage: string;
  usageGuide: string;
}

export interface PatientCase extends Routing {
  patientEmail?: string;
  canManage?:boolean;
  id: string;
  caseCode: string;
  patientName: string;
  patientAge: number|null;
  patientGender: "Nữ" | "Nam" | "";
  phone: string;
  submittedDate: string;
  status: CaseStatus;
  severity: SeverityLevel|null;
  skinPhotoUrl: string;
  skinType: string;
  fitzpatrickScale: string;
  symptoms: string;
  allergies: string;
  aiAnalysis: {
    zoneMetrics?: { label: string; redness: number; unevenness: number; pixelCount: number }[];
    qualityWarnings?: string[];
    skinHealthScore: number|null;
    rednessIndex: number|null;
    inflammatorySpots: number|null;
    affectedZones: string[];
  };
  currentRoutine?: {
    routineTitle: string;
    startDate: string;
    revisitDate: string;
    doctorNotes: string;
    products: RoutineProduct[];
  };
  treatmentDay?: string;
}

export interface DoctorProfile {
  name: string;
  title: string;
  hospital: string;
  licenseNumber: string;
  experienceYears: number;
  avatarUrl: string;
  bio: string;
  email: string;
}

// Preset verified cosmetic products with verified 200-OK photos
const PRESET_PRODUCTS: Omit<RoutineProduct, "id" | "stepNumber" | "stepTime">[] = [
  {
    name: "Sữa rửa mặt CeraVe Hydrating Cleanser",
    brand: "CeraVe Skincare",
    category: "Làm sạch dịu nhẹ",
    activeIngredients: "Ceramides 1, 3, 6-II, Hyaluronic Acid",
    dosage: "",
    usageGuide: "",
  },
  {
    name: "Kem giảm mụn La Roche-Posay Effaclar Duo+M",
    brand: "La Roche-Posay",
    category: "Trị mụn & Ngừa thâm",
    activeIngredients: "Phylobioma, Niacinamide, Salicylic Acid, Zinc PCA",
    dosage: "",
    usageGuide: "",
  },
  {
    name: "Serum phục hồi & cấp nước La Roche-Posay Hyalu B5",
    brand: "La Roche-Posay",
    category: "Tinh chất phục hồi",
    activeIngredients: "Vitamin B5 (Panthenol 5%), Hyaluronic Acid, Madecassoside",
    dosage: "",
    usageGuide: "",
  },
  {
    name: "Kem chống nắng kiềm dầu La Roche-Posay Anthelios UVMune 400",
    brand: "La Roche-Posay",
    category: "Chống nắng y khoa",
    activeIngredients: "Mexoryl 400, Airlicium, SPF50+ PA++++",
    dosage: "",
    usageGuide: "",
  },
  {
    name: "Kem dưỡng ẩm làm dịu A-Derma Dermalibour+ CICA",
    brand: "A-Derma",
    category: "Phục hồi màng bảo vệ",
    activeIngredients: "Mạ yến mạch Rhealba, Đồng Sulfate & Kẽm Sulfate",
    dosage: "",
    usageGuide: "",
  },
  {
    name: "Nước tẩy trang dịu nhẹ Bioderma Sensibio H2O",
    brand: "Bioderma Laboratoire",
    category: "Làm sạch micellar",
    activeIngredients: "Micellar Water, Chiết xuất dưa leo làm dịu da",
    dosage: "",
    usageGuide: "",
  },
];

function DoctorFields({ doctor }: { doctor: DoctorProfile }) {
  return <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
    {Object.entries({ "Số CCHN": doctor.licenseNumber, "Đơn vị công tác": doctor.hospital, "Chuyên ngành": doctor.title }).map(([label, value]) => (
      <div key={label}><dt className="inline">{label} </dt><dd className="inline font-semibold">{value || "Chưa cập nhật"}</dd></div>
    ))}
  </dl>;
}

function SpecialistContent() {
  const [showSandboxPreview, setShowSandboxPreview] = useState(false);
  const [activeSplitCaseId, setActiveSplitCaseId] = useState<string | null>(null);
  const [photoZoom, setPhotoZoom] = useState<1 | 2>(1);
  const [isUpdatingCaseStatus, setIsUpdatingCaseStatus] = useState(false);
  const [approvedShopPresets, setApprovedShopPresets] = useState<Omit<RoutineProduct, "id" | "stepNumber" | "stepTime">[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/products", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            products?: Array<{
              id: string;
              name: string;
              brand?: string;
              shopName?: string;
              category?: string;
              status?: string;
              coverImage?: string;
              description?: string;
            }>;
          } | null,
        ) => {
          if (cancelled || !data?.ok || !Array.isArray(data.products)) return;
          const existingNames = new Set(PRESET_PRODUCTS.map((p) => p.name.toLowerCase()));
          const mapped = data.products
            .filter((p) => p.status === "approved" && p.name && !existingNames.has(p.name.toLowerCase()))
            .map((p) => {
              return {
                name: p.name,
                brand: p.brand || p.shopName || "Đối tác LAVIEM",
                category: p.category || "Dược mỹ phẩm đã duyệt",
                imageUrl: p.coverImage || undefined,
                activeIngredients: "",
                dosage: "",
                usageGuide: "",
              };
            });
          setApprovedShopPresets(mapped);
        },
      )
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, []);

  const presetCatalog = useMemo(
    () => [...PRESET_PRODUCTS, ...approvedShopPresets],
    [approvedShopPresets],
  );

  // Filled from the signed-in account only: the old defaults named a made-up doctor and licence.
  const [doctorProfile, setDoctorProfile] = useState<DoctorProfile>({
    name: "",
    title: "",
    hospital: "",
    licenseNumber: "",
    experienceYears: 0,
    avatarUrl: "",
    bio: "",
    email: "",
  });

  const [isPending, setIsPending] = useState(false);

  const refreshAuthMe = () => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.user) {
          const pendingDoctor =
            data.user.role === "doctor_pending" ||
            (data.user.role === "specialist" && data.user.status === "pending");
          setIsPending(pendingDoctor);
          setDoctorProfile((prev) => ({
            ...prev,
            name: data.user.fullName || "",
            licenseNumber: data.user.licenseId || "",
            hospital: data.user.hospital || "",
            title: data.user.specialty || "",
            email: data.user.email || prev.email,
          }));
        }
      })
      .catch(() => { });
  };

  useEffect(() => {
    refreshAuthMe();
  }, []);

  // Only the cases patients really sent. The sample cases used to fill the
  // list whenever the API returned nothing, so a signed-out visitor or a customer saw a "portal" full
  // of patients, and a real specialist prescribed to patients who did not exist.
  const [patientCases, setPatientCases] = useState<PatientCase[]>([]);
  const [access, setAccess] = useState<"loading" | "granted" | "signed-out" | "denied">("loading");
  const [selectedCase, setSelectedCase] = useState<PatientCase | null>(null);
  const [isCaseDetailOpen, setIsCaseDetailOpen] = useState(false);

  const [scope,setScope]=useState("mine");
  const [revision,reload]=useState(0);
  const [transfer,setTransfer]=useState<PatientCase|null>(null);
  const [location,setLocation]=useState("");
  const [specialty,setSpecialty]=useState("");
  useEffect(()=>{
    let active=true;
    setPatientCases([]);
    setSelectedCase(null);
    fetch("/api/specialist/cases?scope="+scope,{cache:"no-store"})
      .then(async (res) => {
        if(!active)return;
        if (res.status === 401) return setAccess("signed-out");
        if (res.status === 403) return setAccess("denied");
        const json = await res.json();
        if(!active)return;
        if(!res.ok || !json.ok || !Array.isArray(json.cases))throw Error();
        setAccess("granted");
        setPatientCases(json.cases);
      })
      .catch(()=>{if(active)toast.error("Không tải được bệnh án")});
    return ()=>{active=false};
  },[scope,revision]);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");

  const [isPrescribeModalOpen, setIsPrescribeModalOpen] = useState(false);
  const [prescribeTargetCase, setPrescribeTargetCase] = useState<PatientCase | null>(null);
  const [routineTitleInput, setRoutineTitleInput] = useState("");
  const [startDateInput, setStartDateInput] = useState("");
  const [revisitDateInput, setRevisitDateInput] = useState("");
  const [doctorNotesInput, setDoctorNotesInput] = useState("");
  const [modalProducts, setModalProducts] = useState<RoutineProduct[]>([]);
  const [aiDraft, setAiDraft] = useState<AiClinicalDraft | null>(null);
  const [aiDraftConfirmed, setAiDraftConfirmed] = useState(false);
  const [showAiDraftPanel, setShowAiDraftPanel] = useState(true);

  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [productSource, setProductSource] = useState<"preset" | "custom">("preset");
  const [selectedPresetIndex,setSelectedPresetIndex]=useState(-1);
  const [customProdName, setCustomProdName] = useState("");
  const [customProdBrand, setCustomProdBrand] = useState("");
  const [customProdCategory,setCustomProdCategory]=useState("");
  const [customProdImage, setCustomProdImage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [customProdActives, setCustomProdActives] = useState("");
  const [customProdTime,setCustomProdTime]=useState<RoutineProduct["stepTime"]|"">("");
  const [customProdDosage,setCustomProdDosage]=useState("");
  const [customProdUsage,setCustomProdUsage]=useState("");

  const filteredCases = useMemo(() => {
    return patientCases.filter((c) => {
      const matchSearch =
        c.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.caseCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.phone.includes(searchTerm);
      const matchStatus = statusFilter === "all" || c.status === statusFilter;
      const matchSeverity = severityFilter === "all" || c.severity === severityFilter;
      return matchSearch && matchStatus && matchSeverity && (!location||location===c.clinicId) && (!specialty||specialty===c.specialty);
    });
  },[patientCases,searchTerm,statusFilter,severityFilter,location,specialty]);

  function handleOpenPrescribeModal(patientCase: PatientCase) {
    if(patientCase.canManage===false)return void toast.error("Chỉ bác sĩ phụ trách được kê phác đồ.");
    setPrescribeTargetCase(patientCase);
    setAiDraft(generateAiClinicalDraft(patientCase));
    setAiDraftConfirmed(false);
    setShowAiDraftPanel(true);
    if (patientCase.currentRoutine) {
      setRoutineTitleInput(patientCase.currentRoutine.routineTitle);
      setStartDateInput(patientCase.currentRoutine.startDate);
      setRevisitDateInput(patientCase.currentRoutine.revisitDate);
      setDoctorNotesInput(patientCase.currentRoutine.doctorNotes);
      setModalProducts([...patientCase.currentRoutine.products]);
    } else {
      setRoutineTitleInput("");
      setStartDateInput("");
      setRevisitDateInput("");
      setDoctorNotesInput("");
      // Để trống khi bệnh nhân chưa có phác đồ để bác sĩ tự điền thông tin
      setModalProducts([]);
    }
    setIsPrescribeModalOpen(true);
  }

  function handleAddProductConfirm() {
    let newProd: RoutineProduct;

    if (productSource === "preset") {
      const preset=presetCatalog[selectedPresetIndex];
      if(!preset||!customProdTime||!customProdDosage.trim()||!customProdUsage.trim())return void toast.error("Chọn sản phẩm, thời điểm và nhập liều lượng, cách dùng.");
      newProd = {
        id: `prod_${Date.now()}`,
        name: preset.name,
        brand: preset.brand,
        category: preset.category,
        imageUrl: preset.imageUrl,
        activeIngredients: preset.activeIngredients,
        stepTime: customProdTime,
        stepNumber: modalProducts.length + 1,
        dosage:customProdDosage.trim(), usageGuide:customProdUsage.trim(),
      };
    } else {
      if(!customProdName.trim()||!customProdCategory.trim()||!customProdDosage.trim()||!customProdUsage.trim()||!customProdTime){
        toast.error("Nhập tên, loại sản phẩm, thời điểm, liều lượng và cách dùng.");
        return;
      }
      newProd = {
        id: `prod_${Date.now()}`,
        name: customProdName.trim(),
        brand:customProdBrand.trim(),category:customProdCategory.trim(),
        imageUrl: customProdImage.trim() || undefined,
        activeIngredients:customProdActives.trim(),
        stepTime: customProdTime,
        stepNumber: modalProducts.length + 1,
        dosage:customProdDosage.trim(),usageGuide:customProdUsage.trim(),
      };
    }

    setModalProducts((prev) => [...prev, newProd]);
    setIsAddProductOpen(false);
    toast.success(`Đã thêm "${newProd.name}" vào Routine!`);
  }

  function handleRemoveProduct(id: string) {
    setModalProducts((prev) => prev.filter((p) => p.id !== id).map((p, idx) => ({ ...p, stepNumber: idx + 1 })));
    toast.info("Đã xóa sản phẩm khỏi phác đồ.");
  }

  const [isSavingRoutine, setIsSavingRoutine] = useState(false);

  // Success is shown only once the server saved the routine for the patient: it used to toast
  // "sent" before the request and swallow every failure.
  async function handleSaveRoutineSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prescribeTargetCase || isSavingRoutine) return;
    if(modalProducts.some(p=>!p.dosage?.trim()||!p.usageGuide?.trim()||!p.category?.trim())){
      toast.error("Vui lòng thêm lại sản phẩm còn thiếu loại, liều lượng hoặc cách dùng.");
      return;
    }

    if (!routineTitleInput.trim()) {
      toast.error("Vui lòng nhập tên phác đồ điều trị!");
      return;
    }
    if (!startDateInput || !revisitDateInput) {
      toast.error("Vui lòng chọn ngày bắt đầu và ngày hẹn tái khám!");
      return;
    }
    if(revisitDateInput<startDateInput)return void toast.error("Ngày tái khám phải từ ngày bắt đầu trở đi.");
    if (modalProducts.length === 0) {
      toast.error("Vui lòng thêm ít nhất 1 sản phẩm vào phác đồ!");
      return;
    }

    const target = prescribeTargetCase;
    const updatedRoutine = {
      routineTitle: routineTitleInput.trim(),
      startDate: startDateInput,
      revisitDate: revisitDateInput,
      doctorNotes: doctorNotesInput.trim(),
      products: modalProducts,
    };

    setIsSavingRoutine(true);
    try {
      const res = await fetch("/api/specialist/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: target.id,
          routineTitle: updatedRoutine.routineTitle,
          startDate:updatedRoutine.startDate,
          doctorNotes: updatedRoutine.doctorNotes,
          draftDoctorNotes: aiDraft?.draftDoctorNotes,
          confirmedByDoctor: true,
          revisitDate: updatedRoutine.revisitDate,
          products: modalProducts,
        }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !json?.ok) {
        toast.error(json?.error || "Gửi phác đồ thất bại, vui lòng thử lại.");
        return;
      }
    } catch {
      toast.error("Lỗi kết nối khi gửi phác đồ, vui lòng thử lại.");
      return;
    } finally {
      setIsSavingRoutine(false);
    }

    setPatientCases((prev) =>
      prev.map((c) =>
        c.id === target.id ? { ...c, status: "in_treatment", currentRoutine: updatedRoutine } : c,
      ),
    );
    setIsPrescribeModalOpen(false);
    toast.success(`Đã xuất và gửi phác đồ Routine thành công cho bệnh nhân ${target.patientName}!`);
  }

  async function handleToggleCaseCompletion(patientCase: PatientCase) {
    if (isUpdatingCaseStatus) return;
    if(patientCase.canManage===false)return void toast.error("Chỉ bác sĩ phụ trách được sửa trạng thái.");
    const nextStatus: CaseStatus = patientCase.status === "completed" ? "in_treatment" : "completed";
    setIsUpdatingCaseStatus(true);
    try {
      const res = await fetch("/api/specialist/cases", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: patientCase.id, status: nextStatus }),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
      if (!res.ok || !json?.ok) {
        toast.error(json?.error || "Cập nhật trạng thái bệnh án thất bại.");
        return;
      }
      setPatientCases((prev) =>
        prev.map((c) =>
          c.id === patientCase.id
            ? {
              ...c,
              status: nextStatus,
              treatmentDay: nextStatus === "completed" ? "Đã hoàn tất liệu trình" : c.treatmentDay,
            }
            : c,
        ),
      );
      if (selectedCase?.id === patientCase.id) {
        setSelectedCase((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      }
      toast.success(json.message || "Đã cập nhật trạng thái liệu trình.");
    } catch {
      toast.error("Lỗi kết nối khi cập nhật trạng thái bệnh án.");
    } finally {
      setIsUpdatingCaseStatus(false);
    }
  }

  function formatDateVi(dateStr: string) {
    if (!dateStr) return "";
    if (dateStr.includes("/")) return dateStr;
    const parts = dateStr.split("-");
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  }

  const pendingCount = patientCases.filter((c) => c.status === "pending_routine").length;
  const inTreatmentCount = patientCases.filter((c) => c.status === "in_treatment").length;
  const completedCount = patientCases.filter((c) => c.status === "completed").length;

  if (access === "signed-out" || access === "denied") {
    return (
      <div className="clinical-ui min-h-screen bg-background text-foreground antialiased flex items-center justify-center p-4 sm:p-6">
        <div
          className={`w-full rounded-3xl border border-border bg-background p-6 sm:p-8 shadow-xs space-y-5 ${access === "denied" && isPending ? "max-w-2xl" : "max-w-md text-center"
            }`}
        >
          <div className={access === "denied" && isPending ? "flex flex-col sm:flex-row sm:items-center gap-4 border-b border-border/70 pb-5" : "space-y-4"}>
            <div
              className={`size-14 rounded-2xl bg-[#2D5A43]/10 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0 ${access === "denied" && isPending ? "" : "mx-auto"
                }`}
            >
              <Stethoscope className="size-7" />
            </div>
            <div className={access === "denied" && isPending ? "space-y-1 text-left" : "space-y-2"}>
              <h1 className="font-serif text-2xl font-bold text-foreground">Cổng dành cho Bác sĩ</h1>
              <p className="text-sm text-muted-foreground">
                {access === "signed-out"
                  ? "Vui lòng đăng nhập bằng tài khoản Bác sĩ đã được duyệt để xem bệnh án."
                  : "Tài khoản của bạn chưa được cấp quyền Bác sĩ. Hồ sơ đăng ký Bác sĩ cần được Ban quản trị duyệt trước."}
              </p>
            </div>
          </div>

          {access === "denied" && isPending && (
            <div className="space-y-4 text-left">
              <div className="rounded-2xl border border-amber-600/30 bg-amber-500/10 p-4 text-xs text-amber-950 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5 text-sm">
                  <Clock className="size-4 text-amber-700 shrink-0" />
                  <span>Hồ sơ Bác sĩ đang chờ Super Admin duyệt</span>
                </div>
                <DoctorFields doctor={doctorProfile} />
              </div>

              {/* Thanh tiến trình đối soát 3 bước chuẩn Teledermatology */}
              <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                  Tiến trình xác minh chứng chỉ hành nghề
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl border border-[#2D5A43]/25 bg-background p-3 space-y-1">
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="size-3.5" /> Bước 1 · Hoàn tất
                    </span>
                    <p className="font-medium text-foreground">Nộp hồ sơ & CCHN</p>
                  </div>
                  <div className="rounded-xl border border-amber-500/40 bg-amber-50/70 p-3 space-y-1">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-900">
                      <Clock className="size-3.5" /> Bước 2 · Đang xử lý
                    </span>
                    <p className="font-medium text-foreground">Admin đối soát chuyên môn</p>
                  </div>
                  <div className="rounded-xl border border-border bg-card/60 p-3 space-y-1 text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-bold">
                      Bước 3 · Sắp mở khóa
                    </span>
                    <p>Tiếp nhận bệnh án & Kê phác đồ</p>
                  </div>
                </div>
              </div>

              {/* Chế độ xem trước Không gian Bác sĩ (Chỉ đọc, dữ liệu minh họa tĩnh) */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setShowSandboxPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  <Sparkles className="size-3.5" />
                  <span>
                    {showSandboxPreview
                      ? "Thu gọn giao diện xem thử"
                      : "Xem thử Không gian Tiếp nhận Bệnh án (Chế độ chỉ đọc)"}
                  </span>
                  <ArrowRight className="size-3.5" />
                </button>

                {showSandboxPreview && (
                  <div className="rounded-2xl border border-dashed border-[#2D5A43]/40 bg-card p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                        Chế độ chỉ đọc · Hồ sơ minh họa mẫu
                      </span>
                      <span className="rounded-full bg-[#2D5A43]/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                        FITZPATRICK III
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                      <div className="rounded-xl border border-border bg-background p-3">
                        <span className="text-muted-foreground block">Chỉ số đỏ da (PIE)</span>
                        <strong className="text-base text-rose-700">42%</strong>
                      </div>
                      <div className="rounded-xl border border-border bg-background p-3">
                        <span className="text-muted-foreground block">Điểm sức khỏe da</span>
                        <strong className="text-base text-emerald-800 dark:text-emerald-300">74/100</strong>
                      </div>
                      <div className="rounded-xl border border-border bg-background p-3">
                        <span className="text-muted-foreground block">Vùng trọng tâm AI</span>
                        <strong className="text-foreground">Má trái · Vùng chữ T</strong>
                      </div>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Sau khi Admin phê duyệt CCHN, Bác sĩ có thể phóng to ảnh da bệnh nhân, xem lịch sử dị ứng và xuất phác đồ Morning/Evening Routine trực tiếp về tài khoản người dùng.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className={`flex flex-col gap-2.5 pt-1 ${access === "denied" && isPending ? "sm:flex-row" : ""}`}>
            {access === "denied" && (
              <AuthModal
                defaultTab="doctor-approval"
                triggerLabel={isPending ? "Cập nhật hồ sơ Bác sĩ" : "Gửi hồ sơ đăng ký Bác sĩ ngay"}
                triggerClassName={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#2D5A43]/40 bg-[#2D5A43]/10 px-5 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-[#2D5A43]/20 transition cursor-pointer ${isPending ? "flex-1" : "w-full"
                  }`}
                onSubmitted={() => {
                  refreshAuthMe();
                  reload(n=>n+1);
                }}
              />
            )}
            <Link
              href={access === "signed-out" ? "/" : "/app"}
              className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#2D5A43] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition ${access === "denied" && isPending ? "flex-1" : "w-full"
                }`}
            >
              <Home className="size-4" />
              <span>{access === "signed-out" ? "Về trang chủ để đăng nhập" : "Về trang soi da"}</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="clinical-ui min-h-screen bg-background text-foreground antialiased">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3.5">
            <Link href="/app" className="flex items-center gap-2.5 group" title="Về trang soi da (Hôm nay)">
              <LogoMark className="size-9 transition group-hover:scale-105" />
              <div className="flex flex-col">
                <span className="font-serif text-xl font-bold tracking-tight text-foreground leading-tight">
                  LAVIEM <span className="text-emerald-800 dark:text-emerald-300 font-sans text-xs font-bold tracking-wider">CLINICAL</span>
                </span>
                <span className="text-xs font-medium text-muted-foreground">
                  Cổng Bác sĩ Da liễu & Kê Phác đồ
                </span>
              </div>
            </Link>

            <span className="hidden sm:inline-block h-5 w-px bg-[#D8D4CA]" />

            <div className="hidden md:flex items-center gap-2 rounded-full border border-[#2D5A43]/30 bg-[#2D5A43]/10 px-3.5 py-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <Stethoscope className="size-4" />
              <span>{doctorProfile.name || "Chưa cập nhật"}</span>

            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/specialist/profile"
              className="flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground shadow-2xs hover:border-[#191B19] transition whitespace-nowrap"
              title="Hồ sơ Bác sĩ"
            >
              <User className="size-4 text-emerald-800 dark:text-emerald-300 shrink-0" />
              <span className="hidden sm:inline">Hồ Sơ Bác Sĩ</span>
              <span className="sm:hidden">Hồ sơ</span>
            </Link>

            <Link
              href="/app"
              className="flex items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3 py-2 text-xs font-semibold text-muted-foreground transition hover:text-foreground whitespace-nowrap"
              title="Về trang soi da (Hôm nay)"
            >
              <Home className="size-4 shrink-0" />
              <span className="hidden sm:inline">Trang chủ (Soi da)</span>
              <span className="sm:hidden">Soi da</span>
            </Link>
          </div>
        </div>
      </header>

      {access === "granted" && <div className="mx-auto max-w-[1440px] px-4 pt-3 sm:px-8">
        <DoctorFields doctor={doctorProfile} />
      </div>}
      {/* Pending Approval Alert Banner for Doctors */}
      {isPending && (
        <div className="border-b border-amber-600/30 bg-amber-500/15 px-4 py-3 text-amber-950 sm:px-8">
          <div className="mx-auto flex max-w-[1440px] items-center gap-2.5 text-xs sm:text-sm">
            <span className="flex size-2.5 rounded-full bg-amber-600 animate-pulse shrink-0" />
            <span>
              <strong>Hồ sơ Bác sĩ đang chờ phê duyệt:</strong> Yêu cầu cấp phép Chứng chỉ hành nghề (CCHN) của bạn đang được xét duyệt. Vui lòng liên hệ ban quản trị để kích hoạt tài khoản.
            </span>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 space-y-7">
        {/* Title & Introduction */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold font-serif text-foreground">
              Quản lý Bệnh án & Xuất Phác đồ gửi Bệnh nhân
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Xem danh sách hồ sơ bệnh nhân gửi về, chọn hồ sơ để xuất phác đồ Routine và gửi trực tiếp về cho người bệnh.
            </p>
          </div>
        </div>

        {/* 1. THỐNG KÊ HÀNG NGANG (CLICK ĐỂ LỌC DANH SÁCH BỆNH ÁN) */}
        <div role="tablist" aria-label="Bộ lọc nhanh trạng thái bệnh án" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Card 1: Tất cả */}
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === "all"}
            aria-controls="cases-list"
            aria-label="Lọc tất cả bệnh án tiếp nhận"
            onClick={() => setStatusFilter("all")}
            className={`flex items-center justify-between p-5 sm:p-6 rounded-3xl border transition-all text-left cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:ring-[#2D5A43] ${statusFilter === "all"
              ? "border-[#2D5A43] bg-background ring-2 ring-[#2D5A43]/40 shadow-sm scale-[1.01]"
              : "border-border bg-card hover:bg-background hover:border-[#2D5A43]/50"
              }`}
          >
            <div className="flex items-center gap-4">
              <div
                className={`rounded-2xl p-3 shrink-0 transition ${statusFilter === "all"
                  ? "bg-[#2D5A43] text-white"
                  : "bg-[#2D5A43]/10 text-emerald-800 dark:text-emerald-300"
                  }`}
              >
                <FileText className="size-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Tổng bệnh án tiếp nhận
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-serif text-foreground mt-0.5">
                  {patientCases.length} <span className="text-xs font-sans font-normal text-muted-foreground">ca khám</span>
                </div>
              </div>
            </div>
            {statusFilter === "all" ? (
              <span className="rounded-full bg-[#2D5A43]/15 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                Đang xem ✓
              </span>
            ) : (
              <span className="text-xs text-muted-foreground font-medium hidden md:inline">
                Nhấp để xem →
              </span>
            )}
          </button>

          {/* Card 2: Chờ xuất phác đồ */}
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === "pending_routine"}
            aria-controls="cases-list"
            aria-label="Lọc bệnh án chờ xuất phác đồ"
            onClick={() => setStatusFilter("pending_routine")}
            className={`flex items-center justify-between p-5 sm:p-6 rounded-3xl border transition-all text-left cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:ring-[#78350F] ${statusFilter === "pending_routine"
              ? "border-[#78350F] bg-background ring-2 ring-[#78350F]/40 shadow-sm scale-[1.01]"
              : "border-border bg-card hover:bg-background hover:border-[#78350F]/50"
              }`}
          >
            <div className="flex items-center gap-4">
              <div
                className={`rounded-2xl p-3 shrink-0 transition ${statusFilter === "pending_routine"
                  ? "bg-[#78350F] text-white"
                  : "bg-[#78350F]/10 text-amber-900 dark:text-amber-300"
                  }`}
              >
                <Clock className="size-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Chờ xuất phác đồ
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-serif text-amber-900 dark:text-amber-300 mt-0.5">
                  {pendingCount} <span className="text-xs font-sans font-normal text-muted-foreground">ca chờ</span>
                </div>
              </div>
            </div>
            {statusFilter === "pending_routine" ? (
              <span className="rounded-full bg-[#78350F]/15 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-300">
                Đang xem ✓
              </span>
            ) : (
              <span className="text-xs text-muted-foreground font-medium hidden md:inline">
                Nhấp để xem →
              </span>
            )}
          </button>

          {/* Card 3: Đang áp dụng liệu trình */}
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === "in_treatment"}
            aria-controls="cases-list"
            aria-label="Lọc bệnh nhân đang áp dụng liệu trình"
            onClick={() => setStatusFilter("in_treatment")}
            className={`flex items-center justify-between p-5 sm:p-6 rounded-3xl border transition-all text-left cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:ring-[#2D5A43] ${statusFilter === "in_treatment"
              ? "border-[#2D5A43] bg-background ring-2 ring-[#2D5A43]/40 shadow-sm scale-[1.01]"
              : "border-border bg-card hover:bg-background hover:border-[#2D5A43]/50"
              }`}
          >
            <div className="flex items-center gap-4">
              <div
                className={`rounded-2xl p-3 shrink-0 transition ${statusFilter === "in_treatment"
                  ? "bg-[#2D5A43] text-white"
                  : "bg-[#2D5A43]/10 text-emerald-800 dark:text-emerald-300"
                  }`}
              >
                <Activity className="size-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Đang áp dụng liệu trình
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-serif text-emerald-800 dark:text-emerald-300 mt-0.5">
                  {inTreatmentCount} <span className="text-xs font-sans font-normal text-muted-foreground">bệnh nhân</span>
                </div>
              </div>
            </div>
            {statusFilter === "in_treatment" ? (
              <span className="rounded-full bg-[#2D5A43]/15 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                Đang xem ✓
              </span>
            ) : (
              <span className="text-xs text-muted-foreground font-medium hidden md:inline">
                Nhấp để xem →
              </span>
            )}
          </button>
        </div>

        <div className="space-y-3 rounded-2xl border border-border bg-card p-3 text-foreground">
          <div className="flex flex-wrap gap-2">{["mine","clinic"].map(v=><button key={v} aria-pressed={scope===v} className="rounded-xl px-3 py-2 text-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground" onClick={()=>{setScope(v);setLocation("");setSpecialty("")}}>{v==="mine"?"Ca của tôi":"Ca trong Phòng khám / Khu vực"}</button>)}</div>
          <div className="grid gap-2 sm:grid-cols-2">
            <CaseFilter label="Khu vực / Phòng khám" options={patientCases.flatMap(c=>c.clinicId?[[c.clinicId,[c.regionName,c.clinicName].filter(Boolean).join(" · ")] as [string,string]]:[])} value={location} onChange={setLocation}/>
            <CaseFilter label="Chuyên ngành da liễu" options={patientCases.flatMap(c=>c.specialty?[[c.specialty,c.specialty] as [string,string]]:[])} value={specialty} onChange={setSpecialty}/>
          </div>
        </div>
        {/* 2. Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 rounded-2xl border border-border bg-card p-3.5 shadow-2xs">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Tìm theo tên bệnh nhân, mã hồ sơ bệnh án (BA-2026)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-border bg-background py-2.5 pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-[#2D5A43]"
            />
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
            <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm sm:flex-none">
              <Filter className="size-4 text-muted-foreground shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Lọc theo trạng thái"
                className="min-w-0 w-full bg-transparent pr-2 text-sm font-medium text-foreground focus:outline-none cursor-pointer"
              >
                <option value="all">Tất cả trạng thái ({patientCases.length})</option>
                <option value="pending_routine">Chờ xuất phác đồ ({pendingCount})</option>
                <option value="in_treatment">Đang điều trị ({inTreatmentCount})</option>
                <option value="completed">Hoàn tất liệu trình ({completedCount})</option>
              </select>
            </div>

            <div className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm sm:flex-none">
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                aria-label="Lọc theo mức độ"
                className="min-w-0 w-full bg-transparent pr-2 text-sm font-medium text-foreground focus:outline-none cursor-pointer"
              >
                <option value="all">Mức độ: Tất cả</option>
                <option value="severe">Nặng (Bùng phát)</option>
                <option value="moderate">Trung bình</option>
                <option value="mild">Nhẹ</option>
              </select>
            </div>
          </div>
        </div>

        {/* 3. DANH SÁCH BỆNH ÁN: MASTER-DETAIL CLINICAL COCKPIT */}
        <div id="cases-list" className="space-y-4">
          {filteredCases.length === 0 ? (
            <div className="rounded-3xl border border-border bg-card p-12 text-center space-y-3">
              <FileText className="size-10 text-muted-foreground mx-auto opacity-50" />
              <h4 className="font-bold text-base text-foreground">
                Không tìm thấy bệnh án phù hợp
              </h4>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Không có hồ sơ nào thuộc bộ lọc hiện tại. Nhấn vào thẻ &quot;Tổng bệnh án tiếp nhận&quot; để xem lại toàn bộ danh sách.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSeverityFilter("all");setLocation("");setSpecialty("");
                  setSearchTerm("");
                }}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[#2D5A43] px-4 py-2 text-xs font-bold text-white hover:bg-[#234835] transition cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          ) : (() => {
            const activeSplitCase = filteredCases.find((c) => c.id === activeSplitCaseId) ?? filteredCases[0];
            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:items-start">
                {/* LEFT PANE: TRIAGE QUEUE */}
                <div className="lg:col-span-7 space-y-3.5">
                  {filteredCases.map((patientCase) => {
                    const isFocused = activeSplitCase?.id === patientCase.id;
                    const priorityAccent =
                      patientCase.status === "pending_routine"
                        ? "border-l-amber-600"
                        : patientCase.status === "in_treatment"
                          ? "border-l-[#2D5A43]"
                          : "border-l-stone-400";

                    return (
                      <div
                        key={patientCase.id}
                        onClick={() => {
                          setActiveSplitCaseId(patientCase.id);
                          setPhotoZoom(1);
                        }}
                        className={`rounded-3xl border border-l-4 ${priorityAccent} p-5 transition-all cursor-pointer space-y-4 ${isFocused
                          ? "border-[#2D5A43] bg-background shadow-sm ring-1 ring-[#2D5A43]/25"
                          : "border-border bg-card shadow-xs hover:border-[#2D5A43]/60 hover:bg-card/90"
                          }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          {/* Thông tin bệnh nhân */}
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="relative size-16 sm:size-[72px] shrink-0 overflow-hidden rounded-2xl border border-border bg-neutral-200 shadow-2xs">
                              <PatientPhoto src={patientCase.skinPhotoUrl} name={patientCase.patientName} seed={patientCase.id} className="size-full" />
                            </div>

                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <h4 className="font-bold text-base text-foreground truncate leading-tight">
                                  {patientCase.patientName}
                                </h4>
                                <span className="text-xs text-muted-foreground shrink-0">
                                  {[patientCase.patientAge && patientCase.patientAge+" tuổi",patientCase.patientGender].filter(Boolean).join(" · ")}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                                <span className="font-semibold text-foreground">{patientCase.caseCode}</span>
                                <span>•</span>
                                <span>{patientCase.submittedDate}</span>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                {patientCase.status === "completed" ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-stone-200 px-2.5 py-0.5 text-[11px] font-bold text-foreground">
                                    <CheckCircle2 className="size-3 text-emerald-800 dark:text-emerald-300" />
                                    Hoàn tất liệu trình
                                  </span>
                                ) : patientCase.status === "in_treatment" ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#2D5A43]/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                                    <CheckCircle2 className="size-3" />
                                  Đang điều trị {patientCase.treatmentDay}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#78350F]/12 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:text-amber-300">
                                    <Clock className="size-3" />
                                    Chờ kê Routine
                                  </span>
                                )}

                                <span
                                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${patientCase.severity === "severe"
                                    ? "bg-rose-100 text-rose-800"
                                    : patientCase.severity === "moderate"
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-emerald-100 text-emerald-800"
                                    }`}
                                >
                                  {patientCase.severity === "severe"
                                    ? "Mức độ: Nặng"
                                    : patientCase.severity === "moderate"
                                      ? "Mức độ: Vừa"
                                      : patientCase.severity==="mild"?"Mức độ: Nhẹ":"Chưa đánh giá"}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Thao tác chính cho hồ sơ */}
                          <div
                            className="flex sm:flex-col items-center gap-2 shrink-0 sm:w-[190px]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {scope === "clinic" && patientCase.assignedDoctor && (
                              <span className="text-[11px] text-muted-foreground text-center truncate w-full">
                                BS: <strong className="text-foreground">{patientCase.assignedDoctor}</strong>
                              </span>
                            )}
                            <button className="h-9 w-full rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-background transition cursor-pointer" onClick={()=>setTransfer(patientCase)}>Chuyển bác sĩ</button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCase(patientCase);
                                setPhotoZoom(1);
                                setIsCaseDetailOpen(true);
                              }}
                              className="h-10 flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3.5 text-xs font-semibold text-foreground hover:bg-background transition cursor-pointer w-full"
                            >
                              <Eye className="size-3.5" />
                              <span>Xem Bệnh án</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenPrescribeModal(patientCase)}
                              className="h-10 flex items-center justify-center gap-1.5 rounded-xl bg-[#2D5A43] px-3.5 text-xs font-bold text-white shadow-xs hover:bg-[#234835] transition cursor-pointer w-full"
                            >
                              <Stethoscope className="size-3.5" />
                              <span>
                                {patientCase.currentRoutine ? "Xuất & Sửa gửi BN" : "Chọn hồ sơ để xuất"}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Triệu chứng & Chỉ số lâm sàng gọn */}
                        <div className="space-y-2">
                          <div className="flex items-center px-3.5 py-2.5 rounded-2xl bg-card border border-border/80 text-xs sm:text-sm text-foreground">
                            <span className="font-bold text-emerald-800 dark:text-emerald-300 shrink-0 mr-2">Triệu chứng:</span>
                            <span className="text-muted-foreground truncate">{patientCase.symptoms}</span>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 items-center gap-2 rounded-2xl bg-card border border-border/80 px-3.5 py-2.5 text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="text-muted-foreground shrink-0">Đỏ (PIE):</span>
                              <span className="font-bold text-rose-700 tabular-nums">{patientCase.aiAnalysis.rednessIndex==null?"—":patientCase.aiAnalysis.rednessIndex+"%"}</span>
                            </div>
                            <div className="flex items-center gap-1.5 border-l border-border/70 pl-2.5">
                              <span className="text-muted-foreground shrink-0">Điểm da:</span>
                              <span className="font-bold text-foreground tabular-nums">{patientCase.aiAnalysis.skinHealthScore==null?"—":patientCase.aiAnalysis.skinHealthScore+"/100"}</span>
                            </div>
                            <div className="flex items-center gap-1.5 sm:border-l border-border/70 sm:pl-2.5">
                              <span className="text-muted-foreground shrink-0">Mụn viêm:</span>
                              <span className="font-bold text-amber-800 tabular-nums">{patientCase.aiAnalysis.inflammatorySpots==null?"—":patientCase.aiAnalysis.inflammatorySpots+" nốt"}</span>
                            </div>
                            <div className="flex items-center gap-1.5 border-l border-border/70 pl-2.5 min-w-0">
                              <span className="text-muted-foreground shrink-0">Loại da:</span>
                              <span className="font-bold text-foreground truncate">{patientCase.skinType}</span>
                            </div>
                          </div>

                          {patientCase.currentRoutine ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#2D5A43]/6 border border-[#2D5A43]/20 px-3.5 py-2">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <Sparkles className="size-3.5 text-emerald-800 dark:text-emerald-300 shrink-0" />
                                <span className="font-bold text-xs text-emerald-800 dark:text-emerald-300 truncate">
                                  {patientCase.currentRoutine.routineTitle}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {patientCase.currentRoutine.products.map((p) => (
                                  <span key={p.id} title={p.name} className="shrink-0">
                                    <SafeProductImage
                                      src={p.imageUrl}
                                      alt={p.name}
                                      brand={p.brand}
                                      category={p.category}
                                      className="size-7 rounded-lg object-cover border border-border shadow-2xs"
                                    />
                                  </span>
                                ))}
                                <span className="text-[11px] text-muted-foreground font-mono ml-1">
                                  Tái khám: <strong>{formatDateVi(patientCase.currentRoutine.revisitDate)}</strong>
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#78350F]/6 border border-dashed border-[#78350F]/30 px-3.5 py-2">
                              <div className="flex items-center gap-2 text-xs text-amber-900 dark:text-amber-300 font-semibold truncate">
                                <Clock className="size-3.5 shrink-0" />
                                <span>Chưa kê phác đồ</span>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenPrescribeModal(patientCase);
                                }}
                                className="text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:underline shrink-0 cursor-pointer"
                              >
                                + Kê Routine ngay
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* RIGHT STICKY CLINICAL COCKPIT (DESKTOP SPLIT VIEW) */}
                {activeSplitCase && (
                  <aside
                    aria-label="Khung soi chi tiết ca bệnh đang chọn"
                    className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24 rounded-3xl border border-border bg-background p-5 shadow-xs space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block">
                          Soi nhanh lâm sàng · {activeSplitCase.caseCode}
                        </span>
                        <p className="text-xs text-muted-foreground truncate">
                          Chọn thẻ bên trái để chuyển nhanh bệnh nhân cần đối soát
                        </p>
                      </div>
                      <span className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-foreground shrink-0">
                        {activeSplitCase.fitzpatrickScale}
                      </span>
                    </div>

                    {/* Ảnh da bệnh nhân kèm nút Zoom 1x / 2x */}
                    <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
                      <div
                        className={`h-60 w-full transition-transform duration-300 origin-center ${photoZoom === 2 ? "scale-[1.75]" : "scale-100"
                          }`}
                      >
                        <PatientPhoto
                          src={activeSplitCase.skinPhotoUrl}
                          name={activeSplitCase.patientName}
                          seed={activeSplitCase.id}
                          large
                          className="size-full"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setPhotoZoom((z) => (z === 1 ? 2 : 1))}
                        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-xl border border-border bg-card/95 backdrop-blur-xs px-2.5 py-1.5 text-[11px] font-bold text-foreground shadow-xs hover:border-[#2D5A43] cursor-pointer"
                      >
                        {photoZoom === 2 ? <ZoomOut className="size-3.5" /> : <ZoomIn className="size-3.5" />}
                        <span>{photoZoom === 2 ? "Thu nhỏ (1x)" : "Phóng to tổn thương (2x)"}</span>
                      </button>
                    </div>

                    {/* Vùng tổn thương & Cảnh báo dị ứng */}
                    <div className="space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-muted-foreground font-semibold mr-1">Vùng AI ghi nhận:</span>
                        {activeSplitCase.aiAnalysis.affectedZones.map((z) => (
                          <span
                            key={z}
                            className="rounded-md border border-border bg-card px-2 py-0.5 font-semibold text-foreground"
                          >
                            {z}
                          </span>
                        ))}
                      </div>

                      {activeSplitCase.allergies && !["Không", "Không có", "None"].includes(activeSplitCase.allergies.trim()) ? (
                        <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-rose-900 font-medium">
                          <AlertTriangle className="size-4 text-rose-600 shrink-0 mt-0.5" />
                          <span>
                            Tiền sử dị ứng cần lưu ý: <strong>{activeSplitCase.allergies}</strong>
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-2.5 text-emerald-900">
                          <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />
                          <span>Chưa ghi nhận dị ứng hoạt chất</span>
                        </div>
                      )}
                    </div>

                    {/* Biểu đồ thanh PIE & tóm tắt routine Sáng/Tối */}
                    <div className="rounded-2xl border border-border bg-card p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-muted-foreground">Mức độ hồng ban (PIE)</span>
                        <strong className="text-rose-700 tabular-nums">{activeSplitCase.aiAnalysis.rednessIndex==null?"—":activeSplitCase.aiAnalysis.rednessIndex+"%"}</strong>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                        <div
                          className="h-full rounded-full bg-rose-600 transition-all duration-300"
                          style={{ width: `${Math.min(100, activeSplitCase.aiAnalysis.rednessIndex??0)}%` }}
                        />
                      </div>

                      {activeSplitCase.currentRoutine?.products.length ? (
                        <div className="pt-2 border-t border-border/70 space-y-1.5">
                          <span className="font-bold text-emerald-800 dark:text-emerald-300 block">
                            Các bước đang áp dụng ({activeSplitCase.currentRoutine.products.length})
                          </span>
                          <div className="space-y-1">
                            {activeSplitCase.currentRoutine.products.slice(0, 3).map((rp) => (
                              <div key={rp.id} className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="truncate font-medium text-foreground">• {rp.name}</span>
                                <span className="inline-flex items-center gap-0.5 shrink-0 text-muted-foreground font-semibold">
                                  {rp.stepTime === "morning" ? (
                                    <Sun className="size-3 text-amber-600" />
                                  ) : rp.stepTime === "evening" ? (
                                    <Moon className="size-3 text-emerald-800 dark:text-emerald-300" />
                                  ) : (
                                    <span>AM/PM</span>
                                  )}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="pt-1 text-[11px] text-amber-900 dark:text-amber-300 font-medium">
                        Chưa kê phác đồ
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenPrescribeModal(activeSplitCase)}
                        className="w-full h-11 rounded-2xl bg-[#191B19] hover:bg-[#2D5A43] text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                      >
                        <Stethoscope className="size-4" />
                        <span>Mở trình kê phác đồ cho ca này</span>
                      </button>

                      {activeSplitCase.status !== "pending_routine" && (
                        <button
                          type="button"
                          onClick={() => handleToggleCaseCompletion(activeSplitCase)}
                          disabled={isUpdatingCaseStatus}
                          className="w-full h-10 rounded-2xl border border-border bg-card hover:border-[#2D5A43] hover:text-emerald-800 dark:text-emerald-300 text-xs font-semibold text-foreground flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="size-3.5" />
                          <span>
                            {activeSplitCase.status === "completed"
                              ? "Mở lại trạng thái Đang điều trị"
                              : "Đánh dấu Hoàn tất liệu trình"}
                          </span>
                        </button>
                      )}
                    </div>
                  </aside>
                )}
              </div>
            );
          })()}
        </div>
      </main>

      {/* MODAL: XEM CHI TIẾT BỆNH ÁN */}
      {transfer&&<Transfer item={transfer} close={saved=>{setTransfer(null);if(saved){setIsCaseDetailOpen(false);reload(n=>n+1)}}}/>}
      {isCaseDetailOpen && selectedCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-3xl border border-border bg-card p-6 shadow-xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="font-mono text-xs text-muted-foreground">{selectedCase.caseCode}</span>
                <h4 className="text-lg font-bold text-foreground">
                  Bệnh án Da liễu: {selectedCase.patientName}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsCaseDetailOpen(false)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div className="space-y-2.5">
                <div className="relative overflow-hidden rounded-2xl border border-border bg-surface-2">
                  <div
                    className={`h-56 w-full transition-transform duration-300 origin-center ${photoZoom === 2 ? "scale-[1.75]" : "scale-100"
                      }`}
                  >
                    <PatientPhoto
                      src={selectedCase.skinPhotoUrl}
                      name={selectedCase.patientName}
                      seed={selectedCase.id}
                      large
                      className="w-full h-56 object-contain"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhotoZoom((z) => (z === 1 ? 2 : 1))}
                    className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-xl border border-border bg-card/95 px-2.5 py-1 text-[11px] font-bold text-foreground shadow-xs hover:border-[#2D5A43] cursor-pointer"
                  >
                    {photoZoom === 2 ? <ZoomOut className="size-3.5" /> : <ZoomIn className="size-3.5" />}
                    <span>{photoZoom === 2 ? "1x" : "2x"}</span>
                  </button>
                </div>
                <div className="text-xs text-muted-foreground bg-surface-2 p-2.5 rounded-xl">
                  {selectedCase.aiAnalysis.zoneMetrics
                    ? "Ảnh TEST · Thông tin bệnh nhân giả lập. Chỉ số màu được đo trực tiếp trên ảnh."
                    : <>Vùng tổn thương AI phân tích: <strong className="text-foreground">{selectedCase.aiAnalysis.affectedZones.join(", ") || "Chưa xác định"}</strong></>}
                </div>
              </div>

              <div className="space-y-3">
                <div className="bg-background border border-border rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between items-center border-b border-border/50 pb-2">
                    <span className="text-muted-foreground">Bệnh nhân:</span>
                    <strong className="text-foreground">{selectedCase.patientName} {[selectedCase.patientAge && selectedCase.patientAge+" tuổi",selectedCase.patientGender].filter(Boolean).join(" · ")}</strong>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Số điện thoại:</span>
                    <strong className="font-mono">{selectedCase.phone}</strong>
                  </div>
                  {selectedCase.patientEmail && <p className="break-all text-xs">{selectedCase.patientEmail}</p>}
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Loại da & Cơ địa:</span>
                    <strong>{selectedCase.skinType}</strong>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-muted-foreground">Phân loại Fitzpatrick:</span>
                    <strong className="bg-surface-2 px-2 py-0.5 rounded-md border border-border">{selectedCase.fitzpatrickScale}</strong>
                  </div>
                  <div className="pt-1">
                    {selectedCase.allergies && !["Không", "Không có", "None"].includes(selectedCase.allergies.trim()) ? (
                      <div className="flex items-center gap-1.5 p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                        <AlertTriangle className="size-4 shrink-0 text-rose-600" />
                        <span>Cảnh báo tiền sử dị ứng: <strong>{selectedCase.allergies}</strong></span>
                      </div>
                    ) : (
                      <div className="text-xs text-emerald-800 bg-emerald-50/60 border border-emerald-200/60 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                        <CheckCircle2 className="size-3.5 text-emerald-600" />
                        <span>Chưa ghi nhận tiền sử dị ứng mỹ phẩm</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-surface-2 border border-border rounded-2xl p-3.5">
                  <span className="font-bold text-foreground block mb-1">Triệu chứng ghi nhận:</span>
                  <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm">{selectedCase.symptoms}</p>
                </div>

                {selectedCase.aiAnalysis.zoneMetrics ? (
                  <section className="space-y-2 rounded-xl border border-border bg-card p-3 text-xs text-foreground">
                    <h5 className="font-semibold">MediaPipe · Độ đỏ tương đối theo vùng</h5>
                    {selectedCase.aiAnalysis.qualityWarnings?.length ? (
                      <p className="text-amber-900 dark:text-amber-300">Cần chụp lại để kiểm tra · {selectedCase.aiAnalysis.qualityWarnings.join(", ")}</p>
                    ) : <p>Không có cảnh báo chất lượng ảnh.</p>}
                    <table className="w-full text-right tabular-nums">
                      <thead><tr><th className="text-left">Vùng</th><th>Δa*</th><th>MAD</th><th>Pixel</th></tr></thead>
                      <tbody>{selectedCase.aiAnalysis.zoneMetrics.map(z => (
                        <tr key={z.label}><td className="text-left">{z.label}</td>
                          <td>{z.pixelCount ? z.redness.toFixed(2) : "—"}</td>
                          <td>{z.pixelCount ? z.unevenness.toFixed(2) : "—"}</td><td>{z.pixelCount}</td></tr>
                      ))}</tbody>
                    </table>
                    <p className="text-muted-foreground">Δa* dương nghĩa là vùng này đỏ hơn trung vị da trong ảnh. MAD đo độ phân tán màu. Dấu — là thiếu dữ liệu. Đây không phải chẩn đoán hay mức độ bệnh.</p>
                  </section>
                ) : <div className="flex gap-2.5">
                  <div className="flex-1 bg-background border border-border rounded-xl p-2.5 text-center">
                    <span className="text-xs text-muted-foreground block">Đỏ da PIE</span>
                    <strong className="text-rose-700 text-base">{selectedCase.aiAnalysis.rednessIndex==null?"—":selectedCase.aiAnalysis.rednessIndex+"%"}</strong>
                  </div>
                  <div className="flex-1 bg-background border border-border rounded-xl p-2.5 text-center">
                    <span className="text-xs text-muted-foreground block">Mụn viêm</span>
                    <strong className="text-amber-800 text-base">{selectedCase.aiAnalysis.inflammatorySpots==null?"—":selectedCase.aiAnalysis.inflammatorySpots+" nốt"}</strong>
                  </div>
                  <div className="flex-1 bg-background border border-border rounded-xl p-2.5 text-center">
                    <span className="text-xs text-muted-foreground block">Điểm da</span>
                    <strong className="text-emerald-800 dark:text-emerald-300 text-base">{selectedCase.aiAnalysis.skinHealthScore==null?"—":selectedCase.aiAnalysis.skinHealthScore+"/100"}</strong>
                  </div>
                </div>}
              </div>
            </div>

              <section className="space-y-2 rounded-xl border border-border bg-card p-3 text-sm text-foreground">
                <Identity item={selectedCase}/>
                <p>{[selectedCase.assignedDoctor,selectedCase.specialty,selectedCase.clinicName,selectedCase.regionName].filter(Boolean).join(" · ")}</p>
                <button className="font-semibold underline" onClick={()=>setTransfer(selectedCase)}>Chuyển bác sĩ</button>
                <h5 className="font-semibold">Lịch sử chuyển ca</h5>
                {selectedCase.transferHistory?.length?selectedCase.transferHistory.map((h,i)=><p key={i}>{h.fromDoctor} → {h.toDoctor} · {new Date(h.transferredAt).toLocaleString("vi-VN")} · {h.reason}</p>):"Chưa chuyển ca"}
              </section>
            {/* Phác đồ của bệnh nhân này (Của ai hiển thị cái đó, không mẫu, nếu chưa có thì để trống) */}
            <div className="border-t border-border pt-4">
              <span className="font-bold text-foreground text-sm block mb-2">Phác đồ điều trị của bệnh nhân:</span>
              {selectedCase.currentRoutine && selectedCase.currentRoutine.products.length > 0 ? (
                <div className="bg-background border border-border rounded-2xl p-4 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                    <span className="font-bold text-emerald-800 dark:text-emerald-300">{selectedCase.currentRoutine.routineTitle}</span>
                    <span className="text-muted-foreground">Thời gian: {selectedCase.currentRoutine.startDate} → Tái khám: {selectedCase.currentRoutine.revisitDate}</span>
                  </div>
                  {selectedCase.currentRoutine.doctorNotes && (
                    <p className="text-xs text-muted-foreground italic bg-card p-2.5 rounded-xl border border-border/50">
                      Chỉ định bác sĩ: {selectedCase.currentRoutine.doctorNotes}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {selectedCase.currentRoutine.products.map((p) => (
                      <div key={p.id} className="flex items-center gap-2.5 p-2 rounded-xl border border-border bg-card text-xs">
                        <SafeProductImage src={p.imageUrl} alt={p.name} className="size-10 rounded-lg object-cover border border-border" />
                        <div className="min-w-0">
                          <span className="font-semibold text-foreground truncate block">{p.name}</span>
                          <span className="text-[11px] text-muted-foreground">{p.brand} · {p.dosage}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-card border border-dashed border-border rounded-2xl p-4 text-center text-xs text-muted-foreground">
                      Chưa kê phác đồ
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setIsCaseDetailOpen(false)}
                className="rounded-2xl border border-border bg-background px-5 py-2.5 text-sm font-semibold text-muted-foreground"
              >
                Đóng
              </button>
              {selectedCase.status !== "pending_routine" && (
                <button
                  type="button"
                  onClick={() => handleToggleCaseCompletion(selectedCase)}
                  disabled={isUpdatingCaseStatus}
                  className="flex items-center gap-1.5 rounded-2xl border border-[#2D5A43]/35 bg-[#2D5A43]/8 px-4 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-[#2D5A43]/15 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="size-4" />
                  <span>
                    {selectedCase.status === "completed" ? "Mở lại điều trị" : "Hoàn tất liệu trình"}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setIsCaseDetailOpen(false);
                  handleOpenPrescribeModal(selectedCase);
                }}
                className="flex items-center gap-2 rounded-2xl bg-[#2D5A43] px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#234835] cursor-pointer"
              >
                <Stethoscope className="size-4" />
                <span>Chọn hồ sơ này để xuất phác đồ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CHỌN HỒ SƠ ĐỂ XUẤT & KÊ PHÁC ĐỒ GỬI BỆNH NHÂN */}
      {isPrescribeModalOpen && prescribeTargetCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-3xl rounded-3xl border border-border bg-card p-6 shadow-xl space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h4 className="text-lg font-bold text-foreground">
                  Xuất hồ sơ & Kê phác đồ gửi Bệnh nhân: {prescribeTargetCase.patientName} ({prescribeTargetCase.caseCode})
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Phác đồ điều trị kèm ảnh sản phẩm thực tế sẽ được gửi trực tiếp về tài khoản người bệnh.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPrescribeModalOpen(false)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRoutineSubmit} className="space-y-4 text-sm">
              {/* AI CLINICAL ASSISTANT DRAFT (HUMAN-IN-THE-LOOP) */}
              {aiDraft && showAiDraftPanel && (
                <div className="rounded-2xl border border-emerald-700/30 bg-emerald-700/8 p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-300">
                      <Sparkles className="size-4 shrink-0" />
                      <span>Trợ lý AI LAVIEM — Gợi ý Lời khuyên Lâm sàng</span>
                    </div>
                    {aiDraftConfirmed ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700/15 border border-emerald-700/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 dark:text-emerald-300">
                        <CheckCircle2 className="size-3" />
                        Bác sĩ đã xác nhận — có thể chỉnh sửa bên dưới
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-700/15 border border-amber-700/30 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:text-amber-300">
                        Bản nháp AI · Chờ Bác sĩ xác nhận
                      </span>
                    )}
                  </div>

                  <p className="text-foreground/90 font-medium">{aiDraft.summary}</p>

                  {aiDraft.warnings.length > 0 && (
                    <ul className="space-y-1 rounded-xl border border-amber-700/25 bg-amber-700/10 p-2.5 text-amber-950 dark:text-amber-200">
                      {aiDraft.warnings.map((w, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <AlertTriangle className="size-3.5 shrink-0 mt-0.5 text-amber-800 dark:text-amber-300" />
                          <span>{w}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="rounded-xl border border-border bg-background/90 p-3 space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Lời khuyên AI đề xuất từ kết quả chẩn đoán:
                    </div>
                    <p className="text-xs text-foreground leading-relaxed">{aiDraft.draftDoctorNotes}</p>
                    <div className="text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                      Gợi ý tên phác đồ: <strong className="text-foreground">{aiDraft.suggestedRoutineTitle}</strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setDoctorNotesInput(aiDraft.draftDoctorNotes);
                        if (!routineTitleInput.trim()) {
                          setRoutineTitleInput(aiDraft.suggestedRoutineTitle);
                        }
                        setAiDraftConfirmed(true);
                        toast.success("Đã áp dụng gợi ý AI vào ô Lời dặn. Bác sĩ có thể chỉnh sửa trước khi gửi.");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D5A43] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#234835] transition cursor-pointer"
                    >
                      <Check className="size-3.5" />
                      <span>Xác nhận & Áp dụng để chỉnh sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAiDraftPanel(false)}
                      className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition cursor-pointer"
                    >
                      Bỏ qua, tự soạn
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-foreground font-semibold mb-1">Tên Phác đồ điều trị</label>
                <input
                  type="text"
                  required
                  value={routineTitleInput}
                  onChange={(e) => setRoutineTitleInput(e.target.value)}
                  placeholder="Ví dụ: Phác đồ giảm viêm & phục hồi da 14 ngày"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-[#2D5A43]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-foreground font-semibold mb-1">Ngày bắt đầu áp dụng</label>
                  <input
                    type="date"
                    required
                    value={startDateInput}
                    onChange={(e) => setStartDateInput(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:border-[#2D5A43]"
                  />
                </div>
                <div>
                  <label className="block text-foreground font-semibold mb-1">Ngày hẹn tái khám</label>
                  <input
                    type="date"
                    required
                    value={revisitDateInput}
                    onChange={(e) => setRevisitDateInput(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground focus:outline-none focus:border-[#2D5A43]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-foreground font-semibold">Lời dặn của Bác sĩ gửi Bệnh nhân</label>
                  {!showAiDraftPanel && aiDraft && (
                    <button
                      type="button"
                      onClick={() => setShowAiDraftPanel(true)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer"
                    >
                      <Sparkles className="size-3.5" />
                      <span>Mở lại gợi ý AI</span>
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={doctorNotesInput}
                  onChange={(e) => setDoctorNotesInput(e.target.value)}
                  placeholder="Lời dặn kiêng cữ hoặc lưu ý thoa kem..."
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-[#2D5A43] resize-y leading-relaxed"
                />
              </div>

              {/* Product list */}
              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground">
                    Sản phẩm trong Routine ({modalProducts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setProductSource("preset");
                      setSelectedPresetIndex(-1);setCustomProdName("");setCustomProdBrand("");setCustomProdCategory("");setCustomProdImage("");setCustomProdActives("");setCustomProdTime("");setCustomProdDosage("");setCustomProdUsage("");
                      setIsAddProductOpen(true);
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-[#2D5A43] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Plus className="size-4" />
                    <span>+ Thêm sản phẩm có ảnh</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {modalProducts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card/60 p-6 text-center space-y-2">
                      <p className="text-sm font-semibold text-foreground">Chưa có sản phẩm nào trong phác đồ</p>
                      <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                        Hồ sơ này chưa được thiết lập phác đồ (đang để trống, không chèn dữ liệu mẫu). Bác sĩ hãy nhấn nút <strong>&quot;+ Thêm sản phẩm có ảnh&quot;</strong> ở trên để kê đơn sản phẩm phù hợp.
                      </p>
                    </div>
                  ) : (
                    modalProducts.map((prod) => (
                      <div
                        key={prod.id}
                        className="flex items-center justify-between gap-3.5 rounded-2xl border border-border bg-background p-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SafeProductImage
                            src={prod.imageUrl}
                            alt={prod.name}
                            className="size-14 rounded-xl object-cover border border-border shrink-0"
                          />
                          <div className="min-w-0 text-sm">
                            <h6 className="font-bold text-foreground truncate">{prod.name}</h6>
                            <div className="text-xs text-muted-foreground">
                              {prod.brand} • Liều: {prod.dosage}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveProduct(prod.id)}
                          className="text-rose-600 hover:text-rose-800 p-1.5 cursor-pointer shrink-0"
                        >
                          <Trash2 className="size-4.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Cảnh báo tương tác hoạt chất thời gian thực cho Bác sĩ */}
                {modalProducts.length >= 2 && (() => {
                  const rxConflicts = detectActiveConflicts(
                    modalProducts.map((mp) => ({
                      id: mp.id,
                      name: mp.name,
                      specifications: { actives: mp.activeIngredients },
                    })),
                  );
                  if (rxConflicts.length === 0) return null;
                  return (
                    <div className="space-y-1.5 pt-1">
                      {rxConflicts.map((warn) => (
                        <div
                          key={warn.id}
                          className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 flex items-start gap-2"
                        >
                          <AlertTriangle className="size-4 text-amber-700 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold">{warn.title}</div>
                            <div className="text-muted-foreground mt-0.5">{warn.advice}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsPrescribeModalOpen(false)}
                  className="rounded-2xl border border-border bg-background px-5 py-2.5 text-sm font-semibold text-muted-foreground"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSavingRoutine}
                  className="rounded-2xl bg-[#2D5A43] px-6 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#234835] cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                >
                  📤 Xuất & Gửi phác đồ về Bệnh nhân
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUB-MODAL: CHỌN SẢN PHẨM CÓ ẢNH */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h5 className="font-bold text-foreground text-base">
                Chọn Sản phẩm (Có ảnh chụp thực tế)
              </h5>
              <button
                type="button"
                onClick={() => setIsAddProductOpen(false)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex rounded-xl border border-border bg-surface-2 p-1 text-xs sm:text-sm">
              <button
                type="button"
                onClick={()=>{setProductSource("preset");setCustomProdTime("");setCustomProdDosage("");setCustomProdUsage("")}}
                className={`flex-1 py-2 rounded-lg font-bold cursor-pointer ${productSource === "preset" ? "bg-[#2D5A43] text-white" : "text-muted-foreground"
                  }`}
              >
                Mỹ phẩm có sẵn ảnh đẹp
              </button>
              <button
                type="button"
                onClick={()=>{setProductSource("custom");setCustomProdTime("");setCustomProdDosage("");setCustomProdUsage("")}}
                className={`flex-1 py-2 rounded-lg font-bold cursor-pointer ${productSource === "custom" ? "bg-[#2D5A43] text-white" : "text-muted-foreground"
                  }`}
              >
                Tự nhập & dán link ảnh
              </button>
            </div>

            {productSource === "preset" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1">
                {presetCatalog.map((prod, idx) => (
                  <button type="button" aria-pressed={selectedPresetIndex===idx}
                    key={idx}
                    onClick={()=>{setSelectedPresetIndex(idx);setCustomProdTime("");setCustomProdDosage("");setCustomProdUsage("")}}
                    className={`flex items-center gap-3 rounded-2xl border p-2.5 transition cursor-pointer ${selectedPresetIndex === idx
                      ? "border-[#2D5A43] bg-[#2D5A43]/10 ring-1 ring-[#2D5A43]"
                      : "border-border bg-background hover:border-[#2D5A43]/50"
                      }`}
                  >
                    <SafeProductImage
                      src={prod.imageUrl}
                      alt={prod.name}
                      brand={prod.brand}
                      category={prod.category}
                      className="size-16 rounded-xl object-cover border border-border shrink-0"
                    />
                    <div className="min-w-0 text-sm">
                      <div className="font-bold text-foreground truncate">{prod.name}</div>
                      <div className="text-xs text-amber-900 dark:text-amber-300 font-semibold">{prod.brand}</div>
                      <div className="text-xs text-muted-foreground">{prod.category}</div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <div>
                  <input aria-label="Loại sản phẩm" className="mb-3 w-full rounded-xl border border-border bg-background p-2 text-foreground" value={customProdCategory} placeholder="Loại sản phẩm, ví dụ serum" onChange={e=>setCustomProdCategory(e.target.value)}/>
                  <label className="block text-foreground font-semibold mb-1">Tên sản phẩm</label>
                  <input
                    type="text"
                    required
                    value={customProdName}
                    onChange={(e) => setCustomProdName(e.target.value)}
                    placeholder="Tên sản phẩm..."
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-foreground font-semibold mb-1">Hãng</label>
                    <input
                      type="text"
                      value={customProdBrand}
                      onChange={(e) => setCustomProdBrand(e.target.value)}
                      placeholder="Thương hiệu..."
                      className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground"
                    />
                  </div>
                  <input aria-label="Hoạt chất" placeholder="Hoạt chất (nếu biết)" value={customProdActives} onChange={e=>setCustomProdActives(e.target.value)} className="min-w-0 self-end rounded-xl border border-border bg-background p-2 text-foreground"/>
                </div>
                <div>
                  <ImageUploader
                    onUploadingChange={setUploadingImage}
                    images={customProdImage ? [customProdImage] : []}
                    onChange={(next) => setCustomProdImage(next[0] ?? "")}
                    folder="products"
                    label="Ảnh sản phẩm (không bắt buộc)"
                    emptyHint="Không có ảnh: ứng dụng tự vẽ hình sản phẩm."
                  />
                  <div className="mt-2 flex items-center gap-2.5 text-xs text-muted-foreground">
                    <span>Xem trước:</span>
                    <SafeProductImage
                      src={customProdImage}
                      alt="Xem trước"
                      name={customProdName || "Sản phẩm"}
                      brand={customProdBrand}
                      category={customProdCategory}
                      className="size-10 shrink-0 rounded-xl object-cover border border-border"
                    />
                  </div>
                </div>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-3">
              <select aria-label="Thời điểm thoa" value={customProdTime} onChange={e=>setCustomProdTime(e.target.value as typeof customProdTime)}
                className="min-w-0 rounded-xl border border-border bg-background p-2 text-foreground">
                <option value="">Chọn thời điểm</option>
                <option value="morning">Chỉ sáng</option>
                <option value="evening">Chỉ tối</option>
                <option value="both">Cả sáng và tối</option>
              </select>
              <input className="min-w-0 rounded-xl border border-border bg-background p-2 text-foreground" placeholder="Liều lượng" value={customProdDosage} onChange={e=>setCustomProdDosage(e.target.value)}/>
              <input className="min-w-0 rounded-xl border border-border bg-background p-2 text-foreground" placeholder="Cách dùng" value={customProdUsage} onChange={e=>setCustomProdUsage(e.target.value)}/>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setIsAddProductOpen(false)}
                className="rounded-2xl border border-border bg-background px-4 py-2 text-sm font-semibold text-muted-foreground"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleAddProductConfirm}
                disabled={uploadingImage}
                className="rounded-2xl bg-[#2D5A43] px-5 py-2 text-sm font-bold text-white cursor-pointer"
              >
                Thêm vào Routine
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SpecialistPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm font-medium text-muted-foreground">
          Đang tải phân hệ Bác sĩ Da liễu...
        </div>
      }
    >
      <SpecialistContent />
    </Suspense>
  );
}
