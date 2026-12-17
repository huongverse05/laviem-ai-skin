"use client";

import {Directory,type Doctor} from "./doctor-directory";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  Store,
  Stethoscope,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  Phone,
  FileCheck2,
  Building2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LogoMark } from "@/components/site-header";
import { GoogleOAuthButton } from "@/components/google-oauth-button";
import {
  validateDoctorApprovalInput,
  sanitizeDoctorApprovalInput,
} from "@/lib/doctor-approval-validation";
import {
  validateShopApprovalInput,
  sanitizeShopApprovalInput,
} from "@/lib/shop-approval-validation";
import { canShopSignIn } from "@/lib/shop-product-approval";

export type UserRole = "customer" | "shop" | "specialist" | "admin";
export type AuthModalTab = "sign-in" | "register" | "doctor-approval" | "shop-approval";

export const DEMO_ACCOUNTS: Array<{ email: string; role: UserRole; label?: string }> = [];

export function AuthModal({
  triggerLabel,
  triggerClassName,
  defaultTab = "sign-in",
  autoOpenApplyParam,
  onSubmitted,
}: {
  triggerLabel?: string;
  triggerClassName?: string;
  defaultTab?: AuthModalTab;
  autoOpenApplyParam?: "doctor" | "shop";
  onSubmitted?: () => void;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  // Esc closes the dialog, like its X button.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);
  const [tab, setTab] = useState<AuthModalTab>(defaultTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [needsEmailSignInFor, setNeedsEmailSignInFor] = useState<"doctor" | "shop" | null>(null);
  const [signedInUser, setSignedInUser] = useState<{ email: string; fullName?: string } | null>(null);

  // Sign In Form
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [showSignInPassword, setShowSignInPassword] = useState(false);

  // General Register Form
  const [regRole, setRegRole] = useState<UserRole>("customer");
  const [regFullName, setRegFullName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regDateOfBirth, setRegDateOfBirth] = useState("");
  const [regGender, setRegGender] = useState("Nữ");
  const [regAddress, setRegAddress] = useState("");
  const [regShopName, setRegShopName] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Doctor Approval Form
  const [docName, setDocName] = useState("");
  const [docEmail, setDocEmail] = useState("");
  const [docPhone, setDocPhone] = useState("");
  const [docLicenseId, setDocLicenseId] = useState("");
  const [docHospital, setDocHospital] = useState("");
  const [locationChoice,setLocationChoice]=useState<Doctor|null>(null);
  const docSpecialty=locationChoice?.specialty??"";
  const [docPassword, setDocPassword] = useState("");

  // Shop Approval Form (Bảng đăng ký xin làm gian hàng)
  const [shopNameInput, setShopNameInput] = useState("");
  const [shopOwnerName, setShopOwnerName] = useState("");
  const [shopLicense, setShopLicense] = useState("");
  const [shopCategory, setShopCategory] = useState("Dược mỹ phẩm trị mụn & phục hồi");
  const [shopAddress, setShopAddress] = useState("");
  const [shopEmail, setShopEmail] = useState("");
  const [shopPhone, setShopPhone] = useState("");
  const [shopPassword, setShopPassword] = useState("");

  function openWithTab(targetTab: AuthModalTab) {
    setLocationChoice(null);
    setTab(targetTab);
    setError(null);
    setSuccess(null);
    setNeedsEmailSignInFor(null);
    setIsOpen(true);
  }

  useEffect(() => {
    if (!autoOpenApplyParam || typeof window === "undefined") return;
    const apply = new URLSearchParams(window.location.search).get("apply");
    if (apply === autoOpenApplyParam) {
      setTab(defaultTab);
      setIsOpen(true);
    }
  }, [autoOpenApplyParam, defaultTab]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.authenticated || !data?.user?.email) return;
        const email = String(data.user.email).trim().toLowerCase();
        const fullName = typeof data.user.fullName === "string" ? data.user.fullName.trim() : "";
        setSignedInUser({ email, fullName });
        if (email !== "hattn.23itb@vku.udn.vn") {
          setDocEmail((prev) => prev || email);
          if (fullName) setDocName((prev) => prev || fullName);
          setShopEmail((prev) => prev || email);
          if (fullName) setShopOwnerName((prev) => prev || fullName);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const isDoctorSubmittingAsSignedIn = Boolean(
    signedInUser && docEmail.trim().toLowerCase() === signedInUser.email.toLowerCase(),
  );
  const isShopSubmittingAsSignedIn = Boolean(
    signedInUser && shopEmail.trim().toLowerCase() === signedInUser.email.toLowerCase(),
  );

  async function handleSignIn(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError(null);
    setSuccess(null);
    setNeedsEmailSignInFor(null);

    const email = signInEmail.trim().toLowerCase();
    const password = signInPassword;

    if (!email || !password) {
      setError("Vui lòng nhập đầy đủ Email và Mật khẩu.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        throw new Error(
          signInError.message === "Invalid login credentials"
            ? "Email hoặc mật khẩu không chính xác."
            : signInError.message,
        );
      }

      const userEmail = data?.user?.email?.trim().toLowerCase() || email;
      let role = data?.user?.app_metadata?.role || data?.user?.user_metadata?.role;
      let status = data?.user?.app_metadata?.status || data?.user?.user_metadata?.status;

      // Query /api/auth/me for real Supabase server-validated role
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData?.user?.role) {
            role = meData.user.role;
            status = meData.user.status;
          }
        }
      } catch {}

      if (userEmail === "hattn.23itb@vku.udn.vn" || role === "admin") {
        setSuccess("Đăng nhập Super Admin thành công! Chuyển tới Bảng Quản Trị...");
        setTimeout(() => {
          setIsOpen(false);
          router.push("/admin");
          router.refresh();
        }, 300);
        return;
      }

      const isDoctor = role === "specialist";

      if (isDoctor) {
        setSuccess("Đăng nhập Bác sĩ thành công! Đang mở Cổng Bác sĩ Chuyên khoa...");
        setTimeout(() => {
          setIsOpen(false);
          if (status === "pending") {
            router.push("/specialist?status=pending");
          } else {
            router.push("/specialist");
          }
          router.refresh();
        }, 300);
        return;
      }

      if (role === "shop") {
        const check = canShopSignIn({
          role,
          status,
          email: userEmail,
        });

        if (!check.allowed) {
          setError(
            check.reason ||
              "Hồ sơ Gian hàng của bạn đang chờ Super Admin (Trần Thị Ngọc Hà) xét duyệt. Vui lòng đợi Admin phê duyệt trước khi đăng nhập Kênh Người Bán!"
          );
          setLoading(false);
          await supabase.auth.signOut();
          return;
        }

        setSuccess("Đăng nhập Cửa hàng thành công! Đang mở Kênh Người bán...");
        setTimeout(() => {
          setIsOpen(false);
          router.push("/shop");
        }, 300);
        return;
      }

      setSuccess("Đăng nhập thành công! Đang chuyển hướng...");
      setTimeout(() => {
        setIsOpen(false);
        router.push("/app");
        router.refresh();
      }, 500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng nhập thất bại.");
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const email = regEmail.trim().toLowerCase();
    const password = regPassword;

    if (!regFullName.trim()) {
      setError("Vui lòng nhập Họ và tên.");
      return;
    }
    if (!email || !email.includes("@")) {
      setError("Vui lòng nhập địa chỉ Email hợp lệ.");
      return;
    }
    if (password.length < 6) {
      setError("Mật khẩu phải chứa ít nhất 6 ký tự.");
      return;
    }
    if (password !== regConfirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }
    if (regRole === "customer") {
      const cleanedPhone = regPhone.trim().replace(/[\s.-]/g, "");
      if (!/^\+?[0-9]{9,12}$/.test(cleanedPhone)) {
        setError("Vui lòng nhập Số điện thoại liên hệ hợp lệ (9–12 chữ số).");
        return;
      }
      if (!regDateOfBirth.trim()) {
        setError("Vui lòng chọn Ngày tháng năm sinh.");
        return;
      }
      if (!regGender.trim()) {
        setError("Vui lòng chọn Giới tính.");
        return;
      }
      if (regAddress.trim().length < 5) {
        setError("Vui lòng nhập Địa chỉ thực tế đầy đủ (số nhà, đường, phường/xã, quận/huyện, tỉnh/TP).");
        return;
      }
    }
    if (regRole === "shop" && !regShopName.trim()) {
      setError("Vui lòng nhập Tên Cửa Hàng / Shop Name.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          fullName: regFullName.trim(),
          role: regRole,
          phoneNumber: regPhone.trim(),
          dateOfBirth: regDateOfBirth.trim(),
          gender: regGender.trim(),
          address: regAddress.trim(),
          shopName: regShopName.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok || json.error) {
        throw new Error(json.error || "Đăng ký thất bại.");
      }

      if (regRole === "specialist") {
        setSuccess("Đã gửi hồ sơ đăng ký Bác sĩ thành công để xét duyệt!");
        setLoading(false);
        return;
      }

      // Automatically sign in
      const supabase = createClient();
      await supabase.auth.signInWithPassword({ email, password });

      setSuccess("Tạo tài khoản và đăng nhập thành công! Đang chuyển hướng...");
      setTimeout(() => {
        router.push("/app");
        router.refresh();
      }, 500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đăng ký thất bại.");
      setLoading(false);
    }
  }

  async function submitApprovalRequest(role: "doctor" | "shop", body: Record<string, unknown>, successMessage: string, fallbackError: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const json = await res.json();
      if (!res.ok || json.error) {
        if (res.status === 409 && typeof json.error === "string" && json.error.includes("đã được đăng ký")) {
          setNeedsEmailSignInFor(role);
        }
        throw new Error(json.error || fallbackError);
      }

      setSuccess(successMessage);
      setLoading(false);
      onSubmitted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : fallbackError);
      setLoading(false);
    }
  }

  async function handleDoctorApprovalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setNeedsEmailSignInFor(null);

    const validation = validateDoctorApprovalInput({
      fullName: docName,
      licenseId: docLicenseId,
      hospital: docHospital,
      email: docEmail,
      password: isDoctorSubmittingAsSignedIn ? undefined : docPassword,
      phoneNumber: docPhone,
      specialty: docSpecialty,
    });

    if (!validation.isValid) {
      setError(validation.error || "Thông tin gửi duyệt không hợp lệ.");
      return;
    }
    if(!locationChoice)return setError("Vui lòng chọn khu vực, phòng khám và chuyên ngành.");

    const payload = sanitizeDoctorApprovalInput({
      fullName: docName,
      licenseId: docLicenseId,
      hospital: docHospital,
      email: docEmail,
      password: isDoctorSubmittingAsSignedIn ? undefined : docPassword,
      phoneNumber: docPhone,
      specialty: docSpecialty,
    });

    await submitApprovalRequest(
      "doctor",
      {
        email: payload.email,
        ...(payload.password ? { password: payload.password } : {}),
        fullName: payload.fullName,
        role: "specialist",
        phoneNumber: payload.phoneNumber,
        specialty: payload.specialty,
        clinicId:locationChoice.clinicId,clinicName:locationChoice.clinicName,
        regionId:locationChoice.regionId,regionName:locationChoice.regionName,
        licenseId: payload.licenseId,
        hospital: payload.hospital,
      },
      "Hồ sơ Bác sĩ đã được gửi thành công! Ban quản trị sẽ xét duyệt Chứng chỉ hành nghề. Sau khi duyệt, bạn có thể đăng nhập vào cổng chuyên gia.",
      "Gửi yêu cầu thất bại.",
    );
  }

  async function handleShopApprovalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setNeedsEmailSignInFor(null);

    const validation = validateShopApprovalInput({
      shopName: shopNameInput,
      ownerName: shopOwnerName,
      license: shopLicense,
      category: shopCategory,
      address: shopAddress,
      email: shopEmail,
      password: isShopSubmittingAsSignedIn ? undefined : shopPassword,
      phoneNumber: shopPhone,
    });

    if (!validation.isValid) {
      setError(validation.error || "Thông tin mở gian hàng không hợp lệ.");
      return;
    }

    const payload = sanitizeShopApprovalInput({
      shopName: shopNameInput,
      ownerName: shopOwnerName,
      license: shopLicense,
      category: shopCategory,
      address: shopAddress,
      email: shopEmail,
      password: isShopSubmittingAsSignedIn ? undefined : shopPassword,
      phoneNumber: shopPhone,
    });

    await submitApprovalRequest(
      "shop",
      {
        email: payload.email,
        ...(payload.password ? { password: payload.password } : {}),
        fullName: payload.ownerName,
        role: "shop",
        phoneNumber: payload.phoneNumber,
        shopName: payload.shopName,
        license: payload.license,
        category: payload.category,
        address: payload.address,
      },
      "Hồ sơ mở Gian hàng đã được gửi thành công! Super Admin Trần Thị Ngọc Hà sẽ xét duyệt Giấy phép kinh doanh & Danh mục sản phẩm. Sau khi duyệt, bạn có thể đăng nhập vào Kênh Người Bán (LAVIEM Mall).",
      "Gửi yêu cầu mở gian hàng thất bại.",
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => openWithTab(defaultTab)}
        className={
          triggerClassName ||
          "flex h-11 items-center justify-center gap-2 rounded-lg border border-foreground/50 px-5 text-[14px] font-medium transition hover:border-foreground hover:bg-foreground/5 cursor-pointer"
        }
      >
        {defaultTab === "doctor-approval" && (
          <Stethoscope className="size-4 shrink-0 text-emerald-800 dark:text-emerald-400" strokeWidth={1.75} aria-hidden />
        )}
        {defaultTab === "shop-approval" && (
          <Store className="size-4 shrink-0 text-emerald-800 dark:text-emerald-400" strokeWidth={1.75} aria-hidden />
        )}
        <span>{triggerLabel || "Đăng nhập / Đăng ký"}</span>
      </button>

      {/* Rendered into document.body: the trigger sits inside sticky headers with backdrop-blur, which
          make a fixed child position against the header instead of the screen, pushing the dialog (and
          its close button) off the top of the viewport. */}
      {isOpen && typeof document !== "undefined" && createPortal(
        <div className="clinical-ui fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in-0 duration-200">
          <div
            className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
            role="dialog"
            aria-modal="true"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-2.5">
                <LogoMark className="size-6 text-foreground" />
                <span className="font-display text-[15px] font-semibold tracking-wider text-foreground">
                  LAVIEM AUTH & XÉT DUYỆT
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex size-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground cursor-pointer"
                aria-label="Đóng"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* 4 Tabs Switcher */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-border bg-muted/40 p-1 gap-1">
              <button
                type="button"
                onClick={() => {
                  setTab("sign-in");
                  setError(null);
                  setSuccess(null);
                }}
                className={`flex h-10 items-center justify-center rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
                  tab === "sign-in"
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("register");
                  setError(null);
                  setSuccess(null);
                }}
                className={`flex h-10 items-center justify-center rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
                  tab === "register"
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Đăng ký
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocationChoice(null);setTab("doctor-approval");
                  setError(null);
                  setSuccess(null);
                }}
                className={`flex h-10 items-center justify-center gap-1 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
                  tab === "doctor-approval"
                    ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Stethoscope className="size-3.5 hidden sm:inline" />
                <span>Bác sĩ duyệt</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("shop-approval");
                  setError(null);
                  setSuccess(null);
                }}
                className={`flex h-10 items-center justify-center gap-1 rounded-lg text-xs sm:text-sm font-medium transition cursor-pointer ${
                  tab === "shop-approval"
                    ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Store className="size-3.5 hidden sm:inline" />
                <span>Mở Gian hàng</span>
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto px-6 py-5">
              {/* Google OAuth Login Card (Supabase Auth - 1 Click) */}
              {tab !== "doctor-approval" && tab !== "shop-approval" && (
                <div className="mb-4 flex flex-col gap-2 rounded-xl border border-primary/25 bg-primary/5 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                      <Sparkles className="size-3.5 text-primary" />
                      Đăng nhập bằng Gmail (Google / Supabase)
                    </span>
                    <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-bold text-primary">
                      Khuyên dùng
                    </span>
                  </div>
                  <p className="text-[11.5px] text-muted-foreground">
                    Tiếp tục qua Supabase OAuth — Đăng nhập an toàn, không cần nhớ mật khẩu.
                  </p>
                  <GoogleOAuthButton label="Tiếp tục bằng Gmail (Google OAuth)" />
                </div>
              )}

              {/* Alert Feedback */}
              {error && (
                <div
                  role="alert"
                  className="mb-4 flex flex-col gap-2.5 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs leading-5 text-destructive"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                  {needsEmailSignInFor && (
                    <GoogleOAuthButton
                      next={needsEmailSignInFor === "doctor" ? "/?apply=doctor" : "/?apply=shop"}
                      label="Đăng nhập bằng Gmail để tiếp tục nộp hồ sơ"
                      className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-foreground/25 bg-card px-3 text-xs font-semibold text-foreground shadow-xs transition hover:border-foreground cursor-pointer"
                    />
                  )}
                </div>
              )}
              {success && (
                <div
                  role="status"
                  className="mb-4 flex items-start gap-2.5 rounded-lg border border-success/40 bg-success/10 p-3 text-xs leading-5 text-success"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              {/* TAB 1: SIGN IN */}
              {tab === "sign-in" && (
                <form onSubmit={handleSignIn} className="flex flex-col gap-4">
                  <div className="relative my-1 flex items-center justify-center">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-border" />
                    </div>
                    <span className="relative bg-card px-3 text-[11px] font-medium tracking-wider uppercase text-muted-foreground">
                      hoặc đăng nhập với tài khoản & mật khẩu
                    </span>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-foreground">
                      Địa chỉ Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute top-3 left-3 size-4 text-muted-foreground" />
                      <input
                        type="email"
                        required
                        value={signInEmail}
                        onChange={(e) => setSignInEmail(e.target.value)}
                        placeholder="nhap-email-cua-ban@gmail.com"
                        className="h-10 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-foreground">
                      Mật khẩu
                    </label>
                    <div className="relative">
                      <Lock className="absolute top-3 left-3 size-4 text-muted-foreground" />
                      <input
                        type={showSignInPassword ? "text" : "password"}
                        required
                        value={signInPassword}
                        onChange={(e) => setSignInPassword(e.target.value)}
                        placeholder="••••••••"
                        className="h-10 w-full rounded-lg border border-border bg-background pr-10 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignInPassword(!showSignInPassword)}
                        className="absolute top-2.5 right-3 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {showSignInPassword ? (
                          <EyeOff className="size-4" />
                        ) : (
                          <Eye className="size-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-1 flex h-11 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? "Đang xác thực..." : "Đăng nhập ngay"}
                  </button>
                </form>
              )}

              {/* TAB 2: GENERAL REGISTER (Customer / Shop) */}
              {tab === "register" && (
                <form onSubmit={handleRegister} className="flex flex-col gap-3.5">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-foreground">
                      Bạn muốn đăng ký vai trò:
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: "customer" as UserRole, label: "Khách hàng (Soi da)", icon: User },
                        { id: "shop" as UserRole, label: "Cửa hàng mỹ phẩm", icon: Store },
                      ].map((r) => {
                        const IconC = r.icon;
                        const isSelected = regRole === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setRegRole(r.id)}
                            className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-center transition cursor-pointer ${
                              isSelected
                                ? "border-primary bg-primary/10 text-primary font-semibold"
                                : "border-border/70 bg-background text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <IconC className="size-4" />
                            <span className="text-xs">{r.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-foreground">
                      Họ và tên
                    </label>
                    <div className="relative">
                      <User className="absolute top-3 left-3 size-4 text-muted-foreground" />
                      <input
                        type="text"
                        required
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        placeholder="Nguyễn Văn A"
                        className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  {regRole === "shop" && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Tên Cửa Hàng / Shop Name
                      </label>
                      <div className="relative">
                        <Store className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="text"
                          required
                          value={regShopName}
                          onChange={(e) => setRegShopName(e.target.value)}
                          placeholder="La Roche-Posay Official Flagship"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Địa chỉ Email
                      </label>
                      <div className="relative">
                        <Mail className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="ten@gmail.com"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Số điện thoại {regRole === "customer" ? "*" : ""}
                      </label>
                      <div className="relative">
                        <Phone className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="tel"
                          required={regRole === "customer"}
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="0988 776 655"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </div>

                  {regRole === "customer" && (
                    <>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-foreground">
                            Ngày tháng năm sinh *
                          </label>
                          <input
                            type="date"
                            required
                            value={regDateOfBirth}
                            onChange={(e) => setRegDateOfBirth(e.target.value)}
                            className="h-9.5 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-medium text-foreground">
                            Giới tính *
                          </label>
                          <select
                            required
                            aria-label="Giới tính"
                            value={regGender}
                            onChange={(e) => setRegGender(e.target.value)}
                            className="h-9.5 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                          >
                            <option value="Nữ">Nữ</option>
                            <option value="Nam">Nam</option>
                            <option value="Khác">Khác</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-foreground">
                          Địa chỉ thực tế *
                        </label>
                        <div className="relative">
                          <Building2 className="absolute top-3 left-3 size-4 text-muted-foreground" />
                          <input
                            type="text"
                            required
                            value={regAddress}
                            onChange={(e) => setRegAddress(e.target.value)}
                            placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/TP"
                            className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Mật khẩu (≥ 6 ký tự)
                      </label>
                      <div className="relative">
                        <Lock className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type={showRegPassword ? "text" : "password"}
                          required
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-9 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword(!showRegPassword)}
                          className="absolute top-2.5 right-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          {showRegPassword ? (
                            <EyeOff className="size-3.5" />
                          ) : (
                            <Eye className="size-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Xác nhận mật khẩu
                      </label>
                      <div className="relative">
                        <Lock className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type={showRegPassword ? "text" : "password"}
                          required
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 flex h-11 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? "Đang tạo tài khoản..." : "Đăng ký tài khoản ngay"}
                  </button>
                </form>
              )}

              {/* TAB 3: DOCTOR APPROVAL REQUEST */}
              {tab === "doctor-approval" && (
                <form onSubmit={handleDoctorApprovalSubmit} className="flex flex-col gap-3.5">
                  <div className="rounded-xl border border-emerald-600/30 bg-emerald-500/10 p-3 text-xs text-foreground">
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                      <Stethoscope className="size-4" />
                      <span>Quy trình xét duyệt Bác sĩ Chuyên khoa Da liễu</span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                      Bác sĩ gửi thông tin Chứng chỉ hành nghề (CCHN) và đơn vị công tác để kích hoạt tài khoản chuyên môn và quyền kê phác đồ da y khoa.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-foreground">
                      Họ và tên Bác sĩ / Học vị *
                    </label>
                    <div className="relative">
                      <User className="absolute top-3 left-3 size-4 text-muted-foreground" />
                      <input
                        type="text"
                        required
                        value={docName}
                        onChange={(e) => setDocName(e.target.value)}
                        placeholder="Họ và tên bác sĩ"
                        className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Số Chứng chỉ hành nghề (CCHN) *
                      </label>
                      <div className="relative">
                        <FileCheck2 className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="text"
                          required
                          value={docLicenseId}
                          onChange={(e) => setDocLicenseId(e.target.value)}
                          placeholder="Nhập số CCHN"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Đơn vị / Bệnh viện công tác *
                      </label>
                      <div className="relative">
                        <Building2 className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="text"
                          required
                          value={docHospital}
                          onChange={(e) => setDocHospital(e.target.value)}
                          placeholder="Tên cơ sở công tác"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-foreground">
                      Chuyên khoa điều trị
                    </label>
                    <Directory registration onPick={setLocationChoice}/>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Email liên hệ (Gmail) *
                      </label>
                      <div className="relative">
                        <Mail className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="email"
                          required
                          value={docEmail}
                          onChange={(e) => setDocEmail(e.target.value)}
                          placeholder="Email liên hệ của bác sĩ"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Số điện thoại liên hệ *
                      </label>
                      <div className="relative">
                        <Phone className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="tel"
                          required
                          value={docPhone}
                          onChange={(e) => setDocPhone(e.target.value)}
                          placeholder="Số điện thoại của bác sĩ"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </div>

                  {isDoctorSubmittingAsSignedIn ? (
                    <div className="rounded-lg border border-emerald-600/25 bg-emerald-500/5 px-3 py-2 text-[11.5px] text-emerald-900 dark:text-emerald-200">
                      Đang nộp hồ sơ bằng tài khoản đã đăng nhập (<strong>{signedInUser?.email}</strong>) — không cần tạo mật khẩu mới.
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Mật khẩu khởi tạo (≥ 6 ký tự) *
                      </label>
                      <div className="relative">
                        <Lock className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="password"
                          required
                          value={docPassword}
                          onChange={(e) => setDocPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold text-white transition disabled:opacity-50 cursor-pointer shadow-md"
                  >
                    <Stethoscope className="size-4" />
                    <span>{loading ? "Đang gửi hồ sơ..." : "Gửi yêu cầu duyệt Bác sĩ"}</span>
                  </button>
                </form>
              )}

              {/* TAB 4: SHOP APPROVAL REQUEST (ĐĂNG KÝ MỞ GIAN HÀNG) */}
              {tab === "shop-approval" && (
                <form onSubmit={handleShopApprovalSubmit} className="flex flex-col gap-3.5">
                  <div className="rounded-xl border border-amber-600/30 bg-amber-500/10 p-3 text-xs text-foreground">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
                      <Store className="size-4" />
                      <span>Quy trình xét duyệt Mở Gian Hàng Đối Tác (LAVIEM Mall / đối tác)</span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                      Chủ shop gửi thông tin Giấy phép ĐKKD / Mã số thuế và địa chỉ kho hàng để được Super Admin Trần Thị Ngọc Hà kiểm duyệt và cấp quyền đăng bán sản phẩm.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-foreground">
                      Tên Gian hàng / Thương hiệu kinh doanh *
                    </label>
                    <div className="relative">
                      <Store className="absolute top-3 left-3 size-4 text-muted-foreground" />
                      <input
                        type="text"
                        required
                        value={shopNameInput}
                        onChange={(e) => setShopNameInput(e.target.value)}
                        placeholder="La Roche-Posay Official Store / Innisfree Beauty Hub"
                        className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Họ tên Chủ sở hữu / Người đại diện *
                      </label>
                      <div className="relative">
                        <User className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="text"
                          required
                          value={shopOwnerName}
                          onChange={(e) => setShopOwnerName(e.target.value)}
                          placeholder="Nguyễn Thị Mai"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Mã số thuế / Số ĐKKD mỹ phẩm *
                      </label>
                      <div className="relative">
                        <FileCheck2 className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="text"
                          required
                          value={shopLicense}
                          onChange={(e) => setShopLicense(e.target.value)}
                          placeholder="GPKD-882910-HCM hoặc MST"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-foreground">
                      Danh mục sản phẩm kinh doanh *
                    </label>
                    <input
                      type="text"
                      required
                      value={shopCategory}
                      onChange={(e) => setShopCategory(e.target.value)}
                      placeholder="Dược mỹ phẩm trị mụn, Serum phục hồi, Chăm sóc da chuyên sâu"
                      className="h-9.5 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-foreground">
                      Địa chỉ gian hàng / Kho xuất hàng *
                    </label>
                    <div className="relative">
                      <Building2 className="absolute top-3 left-3 size-4 text-muted-foreground" />
                      <input
                        type="text"
                        required
                        value={shopAddress}
                        onChange={(e) => setShopAddress(e.target.value)}
                        placeholder="Số 123 Đường Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh"
                        className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Email liên hệ (Gmail) *
                      </label>
                      <div className="relative">
                        <Mail className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="email"
                          required
                          value={shopEmail}
                          onChange={(e) => setShopEmail(e.target.value)}
                          placeholder="shop.laroche@skinsense.vn"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Số điện thoại Hotline / Zalo *
                      </label>
                      <div className="relative">
                        <Phone className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="tel"
                          required
                          value={shopPhone}
                          onChange={(e) => setShopPhone(e.target.value)}
                          placeholder="028 3822 5588"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </div>

                  {isShopSubmittingAsSignedIn ? (
                    <div className="rounded-lg border border-amber-600/25 bg-amber-500/5 px-3 py-2 text-[11.5px] text-amber-900 dark:text-amber-200">
                      Đang nộp hồ sơ bằng tài khoản đã đăng nhập (<strong>{signedInUser?.email}</strong>) — không cần tạo mật khẩu mới.
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">
                        Mật khẩu khởi tạo (≥ 6 ký tự) *
                      </label>
                      <div className="relative">
                        <Lock className="absolute top-3 left-3 size-4 text-muted-foreground" />
                        <input
                          type="password"
                          required
                          value={shopPassword}
                          onChange={(e) => setShopPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-9.5 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-sm font-semibold text-white transition disabled:opacity-50 cursor-pointer shadow-md"
                  >
                    <Store className="size-4" />
                    <span>{loading ? "Đang gửi hồ sơ..." : "Gửi yêu cầu mở gian hàng"}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
