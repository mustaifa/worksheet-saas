"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { BloomLang } from "@/lib/bloom/i18n";
import { SCREENING_COPY } from "@/lib/screening/copy";
import { api } from "./client";
import ChildPicker, { useChildren } from "./ChildPicker";
import BirthMonthSelect from "./BirthMonthSelect";

type Instrument = { key: string; name: string; area: string; respondent: string };
type Session = { id: string; respondent: string; status: string; startedAt: string; submittedAt: string | null; version: { instrument: { key: string; name: string } } };
type Invite = { id: string; createdAt: string; expiresAt: string; instrument: string; state: string };

const card = "min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 p-5";
const btn = "px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50";
const input = "w-full mt-1 border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg px-3 py-2";

export default function ScreeningDashboard({ lang }: { lang: BloomLang }) {
  const C = SCREENING_COPY[lang];
  const router = useRouter();
  const { children, childId, setChildId, child } = useChildren();
  const [consent, setConsent] = useState<boolean | null>(null);
  const [agree, setAgree] = useState(false);
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [about, setAbout] = useState({ birthMonth: "", schoolYear: "", concerns: "", priorAssessments: "" });
  const [newLink, setNewLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  // Errors appear above the cards; bring them into view so a failed Start is never silent.
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  const load = useCallback(async () => {
    if (!childId) return;
    setError("");
    try {
      const c = await api<{ given: boolean }>(`/api/screening/consent?childId=${childId}`);
      setConsent(c.given);
      const [i, s, v] = await Promise.all([
        api<{ instruments: Instrument[] }>(`/api/screening/instruments?lang=${lang}&childId=${childId}`),
        api<{ sessions: Session[] }>(`/api/screening/sessions?childId=${childId}`),
        api<{ invites: Invite[] }>(`/api/screening/invites?childId=${childId}`),
      ]);
      setInstruments(i.instruments);
      setSessions(s.sessions);
      setInvites(v.invites);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [childId, lang]);

  useEffect(() => {
    setNewLink("");
    setAbout((a) => ({ ...a, birthMonth: child?.birthMonth || "" }));
    load();
  }, [childId, child?.birthMonth, load]);

  async function giveConsent() {
    setBusy(true);
    try {
      await api("/api/screening/consent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ childId, confirm: true }) });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  async function withdraw() {
    if (!window.confirm(C.consentWithdrawConfirm)) return;
    await api("/api/screening/consent", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ childId }) }).catch((e) => setError(e.message));
    setAgree(false);
    load();
  }

  async function start(key: string) {
    setBusy(true);
    setError("");
    try {
      const d = await api<{ session: { id: string } }>("/api/screening/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childId, instrumentKey: key, lang, about }),
      });
      router.push(`/bloom/screening/s/${d.session.id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  async function createLink(key: string) {
    setBusy(true);
    setError("");
    try {
      const d = await api<{ link: string }>("/api/screening/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ childId, instrumentKey: key, lang, birthMonth: about.birthMonth || undefined }),
      });
      setNewLink(d.link);
      setCopied(false);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  async function revoke(id: string) {
    await api("/api/screening/invites", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch((e) => setError(e.message));
    load();
  }

  async function remove(id: string) {
    if (!window.confirm(C.deleteConfirm)) return;
    await api(`/api/screening/sessions/${id}`, { method: "DELETE" }).catch((e) => setError(e.message));
    load();
  }

  const parentForms = instruments.filter((i) => i.respondent === "parent");
  const teacherForms = instruments.filter((i) => i.respondent === "teacher");

  return (
    <section aria-labelledby="your-children" className="mt-10">
      <h2 id="your-children" className="text-2xl font-bold text-slate-900 dark:text-white">{C.yourChildren}</h2>
      <div className="mt-4">
        <ChildPicker children={children} childId={childId} onChange={setChildId} label={C.chooseChild} emptyText={C.noChildren} addText={C.addChild} />
      </div>
      {error && <p ref={errorRef} role="alert" className="mt-4 text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

      {childId && consent === false && (
        <div className={`${card} mt-5`}>
          <h3 className="font-semibold text-slate-900 dark:text-white">{C.consentTitle}</h3>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{C.consentText}</p>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> {C.consentAgree}
          </label>
          <button className={`${btn} mt-3`} disabled={!agree || busy} onClick={giveConsent}>{C.consentAgree}</button>
        </div>
      )}

      {childId && consent && (
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className={card}>
            <h3 className="font-semibold text-slate-900 dark:text-white">{C.startTitle}</h3>
            {parentForms.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{C.noneAvailable}</p>
            ) : (
              <>
                <fieldset className="mt-3 space-y-3">
                  <legend className="text-sm font-medium text-slate-700 dark:text-slate-300">{C.aboutTitle}</legend>
                  <BirthMonthSelect lang={lang} label={C.birthMonth} className={input} value={about.birthMonth} onChange={(v) => setAbout({ ...about, birthMonth: v })} />
                  <label className="block text-sm">{C.schoolYear}<input className={input} maxLength={40} value={about.schoolYear} onChange={(e) => setAbout({ ...about, schoolYear: e.target.value })} /></label>
                  <label className="block text-sm">{C.concerns}<textarea className={input} rows={3} maxLength={1000} value={about.concerns} onChange={(e) => setAbout({ ...about, concerns: e.target.value })} /></label>
                  <label className="block text-sm">{C.prior}<textarea className={input} rows={2} maxLength={600} value={about.priorAssessments} onChange={(e) => setAbout({ ...about, priorAssessments: e.target.value })} /></label>
                </fieldset>
                <ul className="mt-4 space-y-2">
                  {parentForms.map((i) => (
                    <li key={i.key} className="flex items-center justify-between gap-3">
                      <span className="text-sm text-slate-800 dark:text-slate-200">{i.name}</span>
                      <button className={btn} disabled={busy} onClick={() => start(i.key)}>{C.start}</button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className={card}>
            <h3 className="font-semibold text-slate-900 dark:text-white">{C.teacherTitle}</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{C.teacherHelp}</p>
            {teacherForms.length > 0 && !child?.birthMonth && (
              <div className="mt-3">
                <BirthMonthSelect lang={lang} label={C.birthMonth} className={input} value={about.birthMonth} onChange={(v) => setAbout({ ...about, birthMonth: v })} />
              </div>
            )}
            {teacherForms.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">{C.noneAvailable}</p>
            ) : (
              teacherForms.map((i) => (
                <div key={i.key} className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-sm">{i.name}</span>
                  <button className={btn} disabled={busy} onClick={() => createLink(i.key)}>{C.createLink}</button>
                </div>
              ))
            )}
            {newLink && (
              <div className="mt-4 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3">
                <p className="text-sm text-slate-800 dark:text-slate-200">{C.linkOnce}</p>
                <div className="mt-2 flex gap-2">
                  <input readOnly value={newLink} aria-label={C.copyLink} className="flex-1 min-w-0 text-xs border border-slate-300 rounded px-2 py-1 bg-white text-slate-800" dir="ltr" />
                  <button
                    className={btn}
                    onClick={() => navigator.clipboard?.writeText(newLink).then(() => setCopied(true))}
                  >
                    {copied ? C.copied : C.copyLink}
                  </button>
                </div>
              </div>
            )}
            {invites.length > 0 && (
              <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {invites.map((v) => (
                  <li key={v.id} className="py-2 flex items-center justify-between gap-2">
                    <span>{new Date(v.createdAt).toLocaleDateString(lang === "ar" ? "ar-SA" : "en-GB")} · {C.state[v.state] || v.state}</span>
                    {v.state === "valid" && <button className="text-red-700 underline" onClick={() => revoke(v.id)}>{C.revoke}</button>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className={`${card} lg:col-span-2`}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold text-slate-900 dark:text-white">{C.historyTitle}</h3>
              {sessions.some((s) => s.status === "submitted") && (
                <Link href={`/bloom/screening/summary/${childId}`} className={btn}>{C.summaryLink}</Link>
              )}
            </div>
            {sessions.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">{C.noHistory}</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {sessions.map((s) => (
                  <li key={s.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>{s.respondent === "teacher" ? C.teacherLabel : C.parentLabel}</strong> · {s.version.instrument.name} ·{" "}
                      {s.status === "submitted" ? C.submitted : C.inProgress} · {new Date(s.submittedAt || s.startedAt).toLocaleDateString(lang === "ar" ? "ar-SA" : "en-GB")}
                    </span>
                    <span className="flex gap-3">
                      {s.respondent === "parent" && (
                        <Link className="text-emerald-700 dark:text-emerald-300 underline" href={`/bloom/screening/s/${s.id}`}>{s.status === "submitted" ? C.view : C.continue}</Link>
                      )}
                      <button className="text-red-700 underline" onClick={() => remove(s.id)}>{C.deleteSession}</button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <button className="mt-4 text-sm text-slate-600 dark:text-slate-400 underline" onClick={withdraw}>{C.consentWithdraw}</button>
          </div>
        </div>
      )}
    </section>
  );
}
