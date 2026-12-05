"use client";
import { useCallback, useEffect, useState } from "react";

type Gate = { ok: boolean; reasons: string[] };
type Instrument = {
  id: string;
  key: string;
  name: string;
  area: string;
  respondent: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  licenceStatus: string;
  licenceNotes: string;
  clinicalApprover: string;
  clinicalApprovedAt: string | null;
  status: string;
  versions: { id: string; version: number; publishedAt: string | null; languagesApproved: string[] }[];
  gate: Gate;
};

const AREAS = ["adhd", "anxiety", "wellbeing", "behaviour", "learning", "social_communication", "sleep"];
const RESPONDENTS = ["parent", "teacher", "child"];
const LICENCE = ["unknown", "requested", "granted", "refused"];
const REASON_TEXT: Record<string, string> = {
  licence_not_granted: "Licence not granted",
  no_clinical_approval: "No clinician approval",
  not_approved: "Status is not approved",
  no_published_version: "No published version",
  definition_invalid: "Definition has problems",
  sample_admin_only: "Sample: admins only",
};

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

const years = (m: number) => `${Math.floor(m / 12)}y${m % 12 ? ` ${m % 12}m` : ""}`;

export default function AdminScreening() {
  const [list, setList] = useState<Instrument[] | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ key: "", name: "", area: "adhd", respondent: "parent", minAgeMonths: "72", maxAgeMonths: "155" });

  const load = useCallback(async () => {
    try {
      setList((await call<{ instruments: Instrument[] }>("/api/admin/screening/instruments")).instruments);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await call("/api/admin/screening/instruments", {
        method: "POST",
        body: JSON.stringify({ ...form, minAgeMonths: Number(form.minAgeMonths), maxAgeMonths: Number(form.maxAgeMonths) }),
      });
      setForm({ ...form, key: "", name: "" });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function patch(id: string, body: Record<string, unknown>) {
    setError("");
    try {
      await call(`/api/admin/screening/instruments/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function createSample() {
    setError("");
    try {
      await call("/api/admin/screening/sample", { method: "POST" });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const input = "border border-slate-300 rounded-md px-2 py-1 text-sm";

  return (
    <section className="max-w-6xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-bold">Screening governance</h1>
      <p className="text-slate-600 mt-1 max-w-3xl">
        An instrument reaches parents only when its licence is granted, a clinician approval is recorded, its status is approved
        and it has a valid published version in the parent&apos;s language. Record licence evidence in the notes.
      </p>
      <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm flex flex-wrap items-center justify-between gap-3">
        <span>Test the whole flow (parent form, teacher link, summary) with two invented SAMPLE questionnaires. Admins only; never shown to families.</span>
        <button onClick={createSample} className="px-3 py-1.5 rounded-md bg-amber-700 text-white font-semibold">Create sample questionnaires</button>
      </div>
      {error && <p role="alert" className="mt-4 text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>}

      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left border-b border-slate-200">
              <th className="py-2 pr-3">Instrument</th>
              <th className="py-2 pr-3">Ages</th>
              <th className="py-2 pr-3">Licence</th>
              <th className="py-2 pr-3">Clinician approval</th>
              <th className="py-2 pr-3">Versions</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2">Shown to parents?</th>
            </tr>
          </thead>
          <tbody>
            {list === null && <tr><td colSpan={7} className="py-6 text-slate-500">Loading…</td></tr>}
            {list?.length === 0 && <tr><td colSpan={7} className="py-6 text-slate-500">No instruments registered yet.</td></tr>}
            {list?.map((i) => (
              <tr key={i.id} className="border-b border-slate-100 align-top">
                <td className="py-3 pr-3">
                  <p className="font-semibold">{i.name}</p>
                  <p className="text-slate-500">{i.key} · {i.area} · {i.respondent}</p>
                </td>
                <td className="py-3 pr-3 whitespace-nowrap">{years(i.minAgeMonths)} – {years(i.maxAgeMonths)}</td>
                <td className="py-3 pr-3">
                  <select aria-label={`Licence status for ${i.name}`} className={input} value={i.licenceStatus} onChange={(e) => patch(i.id, { licenceStatus: e.target.value })}>
                    {LICENCE.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <textarea
                    aria-label={`Licence notes for ${i.name}`}
                    className={`${input} mt-2 w-48 block`}
                    rows={2}
                    defaultValue={i.licenceNotes}
                    placeholder="Who granted it, when, reference"
                    onBlur={(e) => e.target.value !== i.licenceNotes && patch(i.id, { licenceNotes: e.target.value })}
                  />
                </td>
                <td className="py-3 pr-3">
                  <input
                    aria-label={`Approving clinician for ${i.name}`}
                    className={`${input} w-48`}
                    defaultValue={i.clinicalApprover}
                    placeholder="Name, qualification"
                    onBlur={(e) => e.target.value !== i.clinicalApprover && patch(i.id, { clinicalApprover: e.target.value })}
                  />
                  {i.clinicalApprovedAt && <p className="text-slate-500 mt-1">Approved {new Date(i.clinicalApprovedAt).toLocaleDateString()}</p>}
                </td>
                <td className="py-3 pr-3">
                  {i.versions.length === 0 ? <span className="text-slate-500">None</span> : i.versions.map((v) => (
                    <p key={v.id}>v{v.version} · {v.languagesApproved.join(", ")} · {v.publishedAt ? "published" : "draft"}</p>
                  ))}
                </td>
                <td className="py-3 pr-3">
                  <select aria-label={`Status for ${i.name}`} className={input} value={i.status} onChange={(e) => patch(i.id, { status: e.target.value })}>
                    <option value="draft">draft</option>
                    <option value="approved">approved</option>
                    <option value="disabled">disabled</option>
                  </select>
                </td>
                <td className="py-3">
                  {i.gate.ok ? (
                    <span className="text-emerald-700 font-semibold">Yes</span>
                  ) : (
                    <ul className="text-slate-600 list-disc pl-4">{i.gate.reasons.map((r) => <li key={r}>{REASON_TEXT[r] || r}</li>)}</ul>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={create} className="mt-10 border border-slate-200 rounded-lg p-4 max-w-3xl">
        <h2 className="font-semibold">Register an instrument (starts as a hidden draft)</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Key<input className={`${input} w-full mt-1`} value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} placeholder="vanderbilt-parent" required /></label>
          <label className="text-sm">Official name<input className={`${input} w-full mt-1`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
          <label className="text-sm">Area<select className={`${input} w-full mt-1`} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
          <label className="text-sm">Respondent<select className={`${input} w-full mt-1`} value={form.respondent} onChange={(e) => setForm({ ...form, respondent: e.target.value })}>{RESPONDENTS.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label className="text-sm">Minimum age (months)<input type="number" min={0} max={252} className={`${input} w-full mt-1`} value={form.minAgeMonths} onChange={(e) => setForm({ ...form, minAgeMonths: e.target.value })} /></label>
          <label className="text-sm">Maximum age (months)<input type="number" min={0} max={252} className={`${input} w-full mt-1`} value={form.maxAgeMonths} onChange={(e) => setForm({ ...form, maxAgeMonths: e.target.value })} /></label>
        </div>
        <button type="submit" className="mt-4 px-4 py-2 rounded-md bg-slate-900 text-white text-sm font-semibold">Register as draft</button>
        <p className="text-xs text-slate-500 mt-3">
          Versions (items, options, official scoring) are added through POST /api/admin/screening/instruments/[id]/versions and are validated before saving.
          Do not enter any item text until the licence is granted.
        </p>
      </form>
    </section>
  );
}
