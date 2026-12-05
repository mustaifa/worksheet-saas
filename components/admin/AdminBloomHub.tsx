"use client";
import { useCallback, useEffect, useState } from "react";

type Feature = { key: string; name: string; path: string; audience: string };
type Pilot = { id: string; email: string; name: string | null };

const AUDIENCE_HELP: Record<string, string> = {
  off: "Hidden from everyone",
  admin: "Only admin accounts",
  pilot: "Admins and pilot families",
  public: "Every signed-in parent",
};

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export default function AdminBloomHub() {
  const [features, setFeatures] = useState<Feature[] | null>(null);
  const [pilots, setPilots] = useState<Pilot[]>([]);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await call<{ features: Feature[]; pilots: Pilot[] }>("/api/admin/bloom/features");
      setFeatures(d.features);
      setPilots(d.pilots);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function setAudience(f: Feature, audience: string) {
    setError("");
    setNotice("");
    let confirm: string | undefined;
    if (audience === "public") {
      const typed = window.prompt(`Open "${f.name}" to every parent? Type PUBLIC to confirm.`);
      if (typed !== "PUBLIC") return;
      confirm = "PUBLIC";
    }
    try {
      await call("/api/admin/bloom/features", { method: "POST", body: JSON.stringify({ feature: f.key, audience, confirm }) });
      setNotice(`${f.name}: ${AUDIENCE_HELP[audience].toLowerCase()}.`);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function pilot(emailAddr: string, on: boolean) {
    setError("");
    try {
      await call("/api/admin/bloom/features", { method: "POST", body: JSON.stringify({ pilotEmail: emailAddr, pilot: on }) });
      setEmail("");
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <section className="max-w-5xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-bold">Aethel Bloom admin</h1>
      <p className="text-slate-600 mt-1 max-w-3xl">
        New Bloom features start as <strong>admin only</strong>. Open a feature in your own account to test it, move it to
        <strong> pilot</strong> for invited families, and to <strong>public</strong> only when it is ready. Use test children with made-up names while previewing.
      </p>
      {error && <p role="alert" className="mt-4 text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>}
      {notice && <p role="status" className="mt-4 text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">{notice}</p>}

      <h2 className="mt-8 text-lg font-semibold">Feature switches</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b border-slate-200">
              <th className="py-2 pr-3">Feature</th>
              <th className="py-2 pr-3">Who can see it</th>
              <th className="py-2">Preview</th>
            </tr>
          </thead>
          <tbody>
            {features === null && <tr><td colSpan={3} className="py-4 text-slate-500">Loading…</td></tr>}
            {features?.map((f) => (
              <tr key={f.key} className="border-b border-slate-100">
                <td className="py-3 pr-3 font-medium">{f.name}</td>
                <td className="py-3 pr-3">
                  <select aria-label={`Audience for ${f.name}`} value={f.audience} onChange={(e) => setAudience(f, e.target.value)} className="border border-slate-300 rounded-md px-2 py-1">
                    {Object.keys(AUDIENCE_HELP).map((a) => <option key={a} value={a}>{a} — {AUDIENCE_HELP[a]}</option>)}
                  </select>
                </td>
                <td className="py-3">
                  {f.audience === "off" ? <span className="text-slate-400">Off</span> : <a className="text-emerald-700 underline" href={f.path}>Open</a>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-lg font-semibold">Pilot families</h2>
      <p className="text-sm text-slate-600 mt-1">Accounts listed here see every feature set to <strong>pilot</strong>. Get each family&apos;s consent before adding them.</p>
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (email.trim()) pilot(email.trim(), true);
        }}
      >
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="family@example.com" aria-label="Pilot family email" className="border border-slate-300 rounded-md px-3 py-1.5 text-sm w-72" />
        <button className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-sm font-semibold">Add pilot family</button>
      </form>
      <ul className="mt-3 divide-y divide-slate-100 max-w-xl">
        {pilots.length === 0 && <li className="py-2 text-sm text-slate-500">No pilot families yet.</li>}
        {pilots.map((p) => (
          <li key={p.id} className="py-2 flex items-center justify-between text-sm">
            <span>{p.email}{p.name ? ` · ${p.name}` : ""}</span>
            <button onClick={() => pilot(p.email, false)} className="text-red-700 underline">Remove</button>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-lg font-semibold">Governance</h2>
      <ul className="mt-3 space-y-2 text-sm">
        <li><a href="/admin/screening" className="text-emerald-700 underline">Screening governance</a> — licences, clinician approval, versions, sample questionnaire.</li>
        <li><a href="/admin/bloom/experts" className="text-emerald-700 underline">Expert directory</a> — add professionals and record verification.</li>
      </ul>
    </section>
  );
}
