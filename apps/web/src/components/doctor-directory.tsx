"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

export type Clinic = { clinicId: string; clinicName: string; regionId: string; regionName: string };
export type Doctor = Clinic & { id: string; name: string; specialty: string; licenseId: string };
export type Routing = Partial<Clinic> & {
  specialty?: string;
  assignedDoctorId?: string;
  testDoctorIds?: string[];
  assignedDoctor?: string;
  identityVerification?: { verified?: boolean; last4?: string; cccdLast4?: string };
  transferHistory?: { fromDoctor: string; toDoctor: string; reason: string; transferredAt: string }[];
};

const field =
  "min-w-0 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground";
export const specialties = [
  "Mụn trứng cá",
  "Phục hồi da nhạy cảm",
  "Sắc tố/Nám",
  "Viêm da cơ địa",
  "Da liễu tổng quát",
];

export function Filter({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (id: string) => void;
  disabled?: boolean;
}) {
  return (
    <select
      aria-label={label}
      className={field}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{label}</option>
      {Array.from(new Map(options), ([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  );
}

export function Directory({
  onPick,
  source,
  registration,
}: {
  onPick: (d: Doctor | null) => void;
  source?: Routing;
  registration?: boolean;
}) {
  const [data, setData] = useState<{ clinics: Clinic[]; specialists: Doctor[] }>();
  const [failed, setFailed] = useState(false);
  const [region, setRegion] = useState(source?.regionId ?? "");
  const [clinic, setClinic] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [picked, setPicked] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/specialists/public", { cache: "no-store" })
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || !Array.isArray(json.specialists)) throw Error();
        if (active) setData({ clinics: json.clinics ?? json.specialists, specialists: json.specialists });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);
  if (failed) return <p role="alert">Không tải được danh mục. Vui lòng mở lại để thử tiếp.</p>;
  if (!data) return <p aria-live="polite">Đang tải danh mục…</p>;
  const doctors = data.specialists.filter(
    (d) =>
      !source || (d.id !== source.assignedDoctorId && !!source.regionId && source.regionId === d.regionId
        && (!source.testDoctorIds || source.testDoctorIds.includes(d.id))),
  );
  const locations = registration ? data.clinics : doctors;
  const available = locations.filter((c) => c.regionId === region);
  const group = doctors.filter((d) => d.clinicId === clinic && d.regionId === region);
  const choices = group.filter((d) => d.specialty === specialty);
  function reset() {
    setPicked("");
    onPick(null);
  }
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-3 text-sm text-foreground">
      <div className="grid gap-2 sm:grid-cols-3">
        <Filter
          label="Khu vực"
          disabled={!!source}
          options={locations.map((c) => [c.regionId, c.regionName])}
          value={region}
          onChange={(v) => {
            setRegion(v);
            setClinic("");
            setSpecialty("");
            reset();
          }}
        />
        <Filter
          label="Phòng khám"
          disabled={!region}
          options={available.map((c) => [c.clinicId, c.clinicName])}
          value={clinic}
          onChange={(v) => {
            setClinic(v);
            setSpecialty("");
            reset();
          }}
        />
        <Filter
          label="Chuyên ngành da liễu"
          disabled={!clinic}
          options={(registration ? specialties : group.map((d) => d.specialty)).map((s) => [s, s])}
          value={specialty}
          onChange={(v) => {
            setSpecialty(v);
            reset();
            const location = available.find((c) => c.clinicId === clinic);
            if (registration && location && v)
              onPick({ ...location, specialty: v, id: "", name: "", licenseId: "" });
          }}
        />
      </div>
      {(!locations.length || (source && !available.length)) && (
        <p>Chưa có {registration ? "phòng khám" : "bác sĩ"} phù hợp.</p>
      )}
      {!registration &&
        choices.map((d) => (
          <label
            key={d.id}
            className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 has-checked:bg-surface-2 has-checked:border-primary"
          >
            <input
              type="radio"
              name="recipient"
              checked={picked === d.id}
              onChange={() => {
                setPicked(d.id);
                onPick(d);
              }}
            />
            <span>
              <strong>{d.name || "Chưa cập nhật"}</strong> · {d.specialty || "Chưa cập nhật"}
              <br />
              {d.clinicName} · {d.regionName}
              <br />
              CCHN {d.licenseId || "Chưa cập nhật"}
            </span>
          </label>
        ))}
    </div>
  );
}

export function Identity({ item }: { item: Routing }) {
  const info = item.identityVerification;
  const tail = String(info?.last4 ?? info?.cccdLast4 ?? "").slice(-4);
  return info?.verified === true ? (
    <span data-testid="verified-cccd" className="inline-block rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
      Đã xác thực CCCD (QR){/^\d{4}$/.test(tail) ? " • ****" + tail : ""}
    </span>
  ) : (
    <span className="text-xs text-muted-foreground">
      Chưa xác thực CCCD
    </span>
  );
}

export function Transfer({
  item,
  close,
}: {
  item: Routing & { id: string; caseCode: string };
  close: (saved: boolean) => void;
}) {
  const [doctor, pick] = useState<Doctor | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!doctor || !reason.trim() || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/specialist/cases/reassign", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: item.id,
          assignedDoctorId: doctor.id,
          reason: reason.trim(),
          previousDoctorId: item.assignedDoctorId,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw Error(json.error || "Không thể chuyển ca");
      toast.success("Đã chuyển ca");
      close(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không thể chuyển ca");
      setBusy(false);
    }
  }
  return (
    <div className="fixed inset-0 z-[200] grid place-items-center bg-black/60 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Chuyển bác sĩ"
        className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-auto rounded-2xl bg-card p-5 text-foreground"
      >
        <h2 className="font-bold">Chuyển bác sĩ · {item.caseCode}</h2>
        <Directory source={item} onPick={pick} />
        <textarea
          className={field}
          placeholder="Lý do chuyển tuyến"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <div className="flex justify-end gap-4">
          <button disabled={busy} onClick={() => close(false)}>
            Hủy
          </button>
          <button
            className="rounded-xl bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
            disabled={busy || !doctor || !reason.trim()}
            onClick={save}
          >
            Xác nhận chuyển ca
          </button>
        </div>
      </section>
    </div>
  );
}
