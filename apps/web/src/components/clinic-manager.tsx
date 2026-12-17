"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Filter, specialties, type Clinic } from "./doctor-directory";

const url = "/api/admin/clinics";
const input = "min-w-0 rounded-xl border border-border bg-background p-2 text-foreground";
const button = "rounded-xl bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50";
export function ClinicManager({
  users,
  refresh,
}: {
  users: { id: string; name: string; email: string }[];
  refresh: () => void;
}) {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [doctor, setDoctor] = useState("");
  const [clinic, setClinic] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function request(method: string, body?: object) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw Error(json.error || "Không thể cập nhật danh mục");
      if (json.clinics) setClinics(json.clinics);
      if (method !== "GET") {
        toast.success("Đã lưu thay đổi");
        refresh();
      }
      if (method === "PATCH") {
        setDoctor("");
        setClinic("");
        setSpecialty("");
      }
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không kết nối được");
      return false;
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void request("GET");
  }, []);
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-4 text-sm text-foreground">
      <h3 className="font-semibold">Quản lý Phòng khám & Khu vực</h3>
      <form
        className="grid gap-2 md:grid-cols-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (await request("POST", Object.fromEntries(new FormData(form)))) form.reset();
        }}
      >
        <input
          required
          name="regionName"
          list="regions"
          placeholder="Tỉnh/Thành phố – Quận/Huyện"
          className={input}
        />
        <datalist id="regions">
          {[...new Set(clinics.map((c) => c.regionName))].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </datalist>
        <input required name="clinicName" placeholder="Tên phòng khám mới" className={input} />
        <button disabled={busy} className={button}>
          Thêm phòng khám
        </button>
      </form>
      <div className="grid gap-2 md:grid-cols-4">
        <Filter
          label="Bác sĩ"
          value={doctor}
          onChange={setDoctor}
          options={users.map((u) => [u.id, u.name + " · " + u.email])}
        />
        <Filter
          label="Phòng khám liên kết"
          value={clinic}
          onChange={setClinic}
          options={clinics.map((c) => [c.clinicId, c.regionName + " · " + c.clinicName])}
        />
        <Filter
          label="Chuyên ngành"
          value={specialty}
          onChange={setSpecialty}
          options={specialties.map((s) => [s, s])}
        />
        <button
          className={button}
          disabled={busy || !doctor || !clinic || !specialty}
          onClick={() => request("PATCH", { doctorId: doctor, clinicId: clinic, specialty })}
        >
          Liên kết bác sĩ
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
