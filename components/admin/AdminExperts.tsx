"use client";
import { useCallback, useEffect, useState } from "react";

type Expert = {
  id: string; name: string; role: string; city: string; country: string; languages: string[]; bio: string;
  contactUrl: string; verified: boolean; verificationNotes: string; verifiedAt: string | null; active: boolean;
};
const ROLES = ["psychologist", "psychiatrist", "speech", "occupational", "special_education", "behavioural"];
const EMPTY = { name: "", role: "psychologist", city: "", languages: ["ar", "en"], bio: "", contactUrl: "" };

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export default function AdminExperts() {
  const [list, setList] = useState<Expert[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const input = "border border-slate-300 rounded-md px-2 py-1 text-sm";

  const load = useCallback(() => call<{ experts: Expert[] }>("/api/admin/bloom/experts").then((d) => setList(d.experts)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const act = (p: Promise<unknown>) => p.then(load).catch((e) => setError((e as Error).message));

  function verify(e: Expert) {
    if (e.verified) return act(call("/api/admin/bloom/experts", { method: "PATCH", body: JSON.stringify({ id: e.id, verified: false }) }));
    const notes = window.prompt("What did you check? (e.g. SCFHS registration number and date checked)", e.verificationNotes || "");
    if (!notes) return;
    act(call("/api/admin/bloom/experts", { method: "PATCH", body: JSON.stringify({ id: e.id, verified: true, verificationNotes: notes }) }));
  }

  return (
    <section className="max-w-6xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-bold">Expert directory</h1>
      <p className="text-slate-600 mt-1 max-w-3xl">
        Add professionals here. A profile shows as <strong>verified</strong> only after you record what was checked (for example their
        registration with the Saudi Commission for Health Specialties). Never mark someone verified without checking.
      </p>
      {error && <p role="alert" className="mt-4 text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>}

      <form className="mt-6 grid gap-2 sm:grid-cols-3 border border-slate-200 rounded-lg p-4"
        onSubmit={(e) => { e.preventDefault(); act(call("/api/admin/bloom/experts", { method: "POST", body: JSON.stringify(form) }).then(() => setForm(EMPTY))); }}>
        <input required placeholder="Full name" className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select className={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
        <input placeholder="City" className={input} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        <input placeholder="Contact (https://, mailto: or tel:)" className={`${input} sm:col-span-2`} value={form.contactUrl} onChange={(e) => setForm({ ...form, contactUrl: e.target.value })} />
        <div className="flex items-center gap-3 text-sm">
          {["ar", "en"].map((l) => (
            <label key={l}><input type="checkbox" checked={form.languages.includes(l)} onChange={(e) => setForm({ ...form, languages: e.target.checked ? [...form.languages, l] : form.languages.filter((x) => x !== l) })} /> {l}</label>
          ))}
        </div>
        <textarea placeholder="Short bio (what they help with)" className={`${input} sm:col-span-3`} rows={2} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        <button className="sm:col-span-3 justify-self-start px-4 py-2 rounded-md bg-slate-900 text-white text-sm font-semibold">Add (unverified)</button>
      </form>

      <table className="mt-8 w-full text-sm">
        <thead><tr className="text-left border-b border-slate-200"><th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Role</th><th className="py-2 pr-3">Verified</th><th className="py-2 pr-3">Listed</th><th className="py-2" /></tr></thead>
        <tbody>
          {list.length === 0 && <tr><td colSpan={5} className="py-4 text-slate-500">No professionals yet.</td></tr>}
          {list.map((e) => (
            <tr key={e.id} className="border-b border-slate-100 align-top">
              <td className="py-3 pr-3"><p className="font-medium">{e.name}</p><p className="text-slate-500">{e.city}{e.contactUrl ? ` · ${e.contactUrl}` : ""}</p></td>
              <td className="py-3 pr-3">{e.role}</td>
              <td className="py-3 pr-3">
                <button onClick={() => verify(e)} className={e.verified ? "text-emerald-700 font-semibold" : "text-slate-600 underline"}>{e.verified ? "Verified ✓ (undo)" : "Record verification"}</button>
                {e.verificationNotes && <p className="text-xs text-slate-500 mt-1 max-w-xs">{e.verificationNotes}</p>}
              </td>
              <td className="py-3 pr-3"><input type="checkbox" aria-label={`Listed: ${e.name}`} checked={e.active} onChange={() => act(call("/api/admin/bloom/experts", { method: "PATCH", body: JSON.stringify({ id: e.id, active: !e.active }) }))} /></td>
              <td className="py-3"><button className="text-red-700 underline" onClick={() => window.confirm(`Delete ${e.name}?`) && act(call("/api/admin/bloom/experts", { method: "DELETE", body: JSON.stringify({ id: e.id }) }))}>Delete</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
