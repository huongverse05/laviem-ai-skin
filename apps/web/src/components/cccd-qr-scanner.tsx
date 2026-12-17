"use client";

import { useEffect, useRef, useState } from "react";
import { parseCccdQrPayload, type IdentityVerification } from "@skinsense/domain";
import { Camera, CheckCircle2, QrCode, ShieldCheck, Upload, X } from "lucide-react";
import { toast } from "sonner";

type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
};

export interface CccdQrScannerProps {
  currentVerification?: IdentityVerification | { verified?: boolean; last4?: string; maskedCccd?: string } | null;
  onVerified?: (verification: IdentityVerification) => void;
  compact?: boolean;
}

export function CccdQrScanner({ currentVerification, onVerified, compact = false }: CccdQrScannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [rawQrInput, setRawQrInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [localVerified, setLocalVerified] = useState<IdentityVerification | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeVerification = localVerified ?? currentVerification;
  const isVerified = Boolean(activeVerification?.verified);
  const maskedLabel =
    (activeVerification && "maskedCccd" in activeVerification && activeVerification.maskedCccd) ||
    (activeVerification?.last4 ? `****${activeVerification.last4}` : "****");

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  }

  useEffect(() => {
    if (!isOpen) stopCamera();
    return () => stopCamera();
  }, [isOpen]);

  async function submitRawQr(raw: string) {
    const parsed = parseCccdQrPayload(raw);
    if (!parsed.ok) {
      toast.error(parsed.error);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/profile/verify-cccd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawQr: raw.trim() }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        identityVerification?: IdentityVerification;
      } | null;

      if (!res.ok || !json?.ok || !json.identityVerification) {
        toast.error(json?.error || "Không thể xác thực mã QR CCCD.");
        return;
      }

      setLocalVerified(json.identityVerification);
      onVerified?.(json.identityVerification);
      stopCamera();
      setIsOpen(false);
      setRawQrInput("");
      toast.success(`Đã xác thực CCCD • ${json.identityVerification.maskedCccd ?? `****${parsed.data.last4}`}`);
    } catch {
      toast.error("Lỗi kết nối khi xác thực CCCD.");
    } finally {
      setSubmitting(false);
    }
  }

  async function startCameraScan() {
    setCameraError(null);
    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!Detector) {
      setCameraError(
        "Trình duyệt hiện tại chưa hỗ trợ BarcodeDetector trực tiếp từ camera. Hãy chọn ảnh mã QR hoặc dán chuỗi QR CCCD bên dưới.",
      );
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Không thể mở camera (hãy dùng https:// hoặc http://localhost:3000).");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      const detector = new Detector({ formats: ["qr_code"] });
      const scanLoop = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          const found = codes.find((c) => c.rawValue)?.rawValue;
          if (found) {
            setRawQrInput(found);
            await submitRawQr(found);
            return;
          }
        } catch {}
        if (streamRef.current) requestAnimationFrame(() => void scanLoop());
      };
      requestAnimationFrame(() => void scanLoop());
    } catch {
      setCameraError("Không thể truy cập camera. Hãy cấp quyền camera hoặc chọn ảnh chứa mã QR CCCD.");
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setCameraError(null);

    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!Detector) {
      setCameraError(
        "Trình duyệt không hỗ trợ đọc QR trực tiếp từ ảnh (BarcodeDetector). Bạn có thể dán chuỗi QR CCCD bên dưới để xác thực ngay.",
      );
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const detector = new Detector({ formats: ["qr_code"] });
      const codes = await detector.detect(bitmap);
      bitmap.close?.();
      const found = codes.find((c) => c.rawValue)?.rawValue;
      if (!found) {
        setCameraError("Không tìm thấy mã QR hợp lệ trong ảnh vừa chọn.");
        return;
      }
      setRawQrInput(found);
      await submitRawQr(found);
    } catch {
      setCameraError("Không thể giải mã ảnh QR vừa chọn. Vui lòng thử ảnh rõ nét hơn hoặc dán chuỗi QR.");
    }
  }

  return (
    <div className="space-y-2">
      <div
        className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border p-3 text-xs ${
          isVerified
            ? "border-emerald-700/30 bg-emerald-700/8 text-emerald-950 dark:text-emerald-200"
            : "border-amber-700/30 bg-amber-700/8 text-amber-950 dark:text-amber-200"
        }`}
      >
        <div className="flex items-center gap-2">
          {isVerified ? (
            <ShieldCheck className="size-4 text-emerald-800 dark:text-emerald-300 shrink-0" />
          ) : (
            <QrCode className="size-4 text-amber-800 dark:text-amber-300 shrink-0" />
          )}
          <span className="font-semibold">
            {isVerified ? `Đã xác thực CCCD (QR) • ${maskedLabel}` : "Chưa xác thực CCCD (QR)"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
            compact
              ? "border border-border bg-card text-foreground hover:bg-surface-2"
              : "bg-primary text-primary-foreground hover:opacity-90"
          }`}
        >
          <QrCode className="size-3.5" />
          <span>{isVerified ? "Quét lại QR CCCD" : "Xác thực bằng quét QR CCCD"}</span>
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Xác thực bệnh nhân bằng QR CCCD"
            className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 text-foreground shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <QrCode className="size-5 text-primary" />
                <h3 className="font-display text-base font-bold">Xác thực bằng Quét QR CCCD</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Đóng hộp thoại quét QR CCCD"
                className="text-muted-foreground hover:text-foreground p-1 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Quét mã QR trên mặt trước CCCD gắn chip để xác thực nhanh họ tên, ngày sinh, giới tính và địa chỉ thường trú.
              Hệ thống <strong>chỉ lưu 4 số cuối (****1234) và mã băm SHA-256</strong>, tuyệt đối không lưu hay hiển thị công khai đủ 12 số CCCD.
            </p>

            {/* Camera / Image buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => (cameraActive ? stopCamera() : void startCameraScan())}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 transition cursor-pointer"
              >
                <Camera className="size-3.5" />
                <span>{cameraActive ? "Tắt camera" : "Mở Camera quét QR"}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-2 px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition cursor-pointer"
              >
                <Upload className="size-3.5" />
                <span>Chọn ảnh chứa mã QR</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>

            {cameraActive && (
              <div className="overflow-hidden rounded-xl border border-border bg-black aspect-video">
                <video ref={videoRef} autoPlay playsInline muted className="size-full object-cover" />
              </div>
            )}

            {cameraError && (
              <div className="rounded-xl border border-amber-700/30 bg-amber-700/10 p-3 text-xs text-amber-950 dark:text-amber-200">
                {cameraError}
              </div>
            )}

            {/* Manual / Paste QR string (chuẩn Bộ Công An) */}
            <div className="space-y-1.5 text-xs pt-2 border-t border-border">
              <label className="font-semibold text-foreground block">
                Hoặc dán chuỗi mã QR đọc từ CCCD (chuẩn 7 trường ngăn cách bằng dấu &quot;|&quot;)
              </label>
              <textarea
                rows={2}
                value={rawQrInput}
                onChange={(e) => setRawQrInput(e.target.value)}
                placeholder="079204004821||Nguyễn Minh Anh|18052004|Nữ|Số 45 Lê Lợi, Q1, TP.HCM|10082022"
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={submitting || !rawQrInput.trim()}
                onClick={() => void submitRawQr(rawQrInput)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-xs font-bold text-white transition cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="size-3.5" />
                <span>{submitting ? "Đang xác thực..." : "Xác thực CCCD"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
