"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { dirOf, errorIn, t } from "@/lib/bloom/i18n";
import { BLOOM_TEMPLATES } from "@/lib/bloom/templates";
import { PICTURE_CREDIT, pictureUrl } from "@/lib/bloom/pictures";
import { api, mediaUrl, pictureOf, titleIn, useBloomLang, type BloomRoutine } from "./client";

export default function BloomHome({ signedIn: initialSignedIn = false }: { signedIn?: boolean }) {
  const { status } = useSession();
  const router = useRouter();
  const [lang] = useBloomLang();
  // While the session is still loading in the browser, trust what the server knew.
  const signedIn = status === "loading" ? initialSignedIn : status === "authenticated";
  const L = t(lang);
  const [routines, setRoutines] = useState<BloomRoutine[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await api<{ routines: BloomRoutine[] }>("/api/bloom/routines");
      setRoutines(data.routines);
    } catch (e) {
      setError((e as Error).message);
      setRoutines([]);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") load();
  }, [status, load]);

  async function create(body: Record<string, string>, key: string) {
    setBusy(key);
    setError("");
    try {
      const data = await api<{ routine: BloomRoutine }>("/api/bloom/routines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      router.push(`/bloom/r/${data.routine.id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  async function remove(r: BloomRoutine) {
    if (!window.confirm(L.confirmDelete)) return;
    setBusy(r.id);
    try {
      await api(`/api/bloom/routines/${r.id}`, { method: "DELETE" });
      setRoutines((list) => (list || []).filter((x) => x.id !== r.id));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function deleteAll() {
    if (!window.confirm(L.confirmDeleteAll)) return;
    setBusy("all");
    try {
      await api("/api/bloom/delete-all", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "DELETE" }),
      });
      setRoutines([]);
      setNotice(L.deletedAll);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const card = "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900";
  const smallBtn =
    "px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800";

  return (
    <main data-bloom dir={dirOf(lang)} lang={lang} className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <section className="pt-4 sm:pt-8" aria-labelledby="bloom-hero-title">
        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">{L.brand} · {L.tagline}</p>
        <h1 id="bloom-hero-title" className="mt-2 max-w-3xl text-3xl sm:text-4xl font-bold leading-tight text-slate-900 dark:text-white">{L.heroTitle}</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-700 dark:text-slate-300">{L.heroSub}</p>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">{L.audienceLine}</p>
        {!signedIn && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href="/signup?callbackUrl=/bloom" className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
              {L.ctaCreate}
            </Link>
            <Link href="/bloom/try/brush-teeth" className="px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold">
              {L.ctaTryNoAccount}
            </Link>
          </div>
        )}
        {!signedIn && (
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            {L.haveAccount} <Link href="/login?callbackUrl=/bloom" className="underline font-medium">{L.signIn}</Link>
          </p>
        )}
        <ul className="mt-5 flex flex-wrap gap-2" aria-label={L.navPrivacy}>
          {L.trustStrip.map((item) => (
            <li key={item} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-sm text-emerald-900 dark:text-emerald-200">
              <span aria-hidden>✓</span> {item}
            </li>
          ))}
          <li className="inline-flex items-center px-1 text-sm">
            <Link href="/bloom/safety" className="underline font-medium text-emerald-800 dark:text-emerald-300">{L.safetyLink}</Link>
          </li>
        </ul>
        <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">{L.notTherapy}</p>
      </section>

      <section id="demo" className="scroll-mt-20 mt-10 rounded-3xl bg-amber-50 dark:bg-slate-900 border border-amber-100 dark:border-slate-800 p-5 sm:p-6" aria-labelledby="bloom-demo-title">
        <h2 id="bloom-demo-title" className="text-xl font-bold text-slate-900 dark:text-white">{L.demoTitle}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{L.demoSub}</p>
        <ol className="mt-5 grid gap-4 grid-cols-2 lg:grid-cols-4">
          {L.demoSteps.map((label, i) => (
            <li key={i} className="rounded-2xl bg-white dark:bg-slate-950 border-2 border-slate-800 dark:border-slate-600 p-2.5 shadow-sm">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/bloom/illustrations/brushing-${i + 1}.svg`}
                  alt={label}
                  width={400}
                  height={400}
                  loading={i < 2 ? "eager" : "lazy"}
                  className="w-full h-auto rounded-xl"
                />
                <span
                  aria-hidden
                  className="absolute top-2 start-2 w-8 h-8 rounded-full bg-white border-2 border-slate-800 text-slate-900 text-sm font-bold flex items-center justify-center"
                >
                  {i + 1}
                </span>
              </div>
              <p className="mt-2 px-1 pb-1 text-center font-semibold text-slate-900 dark:text-white">{label}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10" aria-labelledby="bloom-helps-title">
        <h2 id="bloom-helps-title" className="text-xl font-bold text-slate-900 dark:text-white">{L.helpsTitle}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{L.helpsSub}</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {L.helps.map((h) => (
            <li key={h} className={`${card} p-4 text-slate-800 dark:text-slate-200`}>
              <span aria-hidden className="text-emerald-600 me-2">●</span>{h}
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="scroll-mt-20 mt-10" aria-labelledby="bloom-how-title">
        <h2 id="bloom-how-title" className="text-xl font-bold text-slate-900 dark:text-white">{L.howTitle}</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {L.how.map(([title, body], i) => (
            <li key={i} className={`${card} p-4`}>
              <span className={`inline-flex w-8 h-8 rounded-full items-center justify-center text-white font-bold ${["bg-amber-500", "bg-sky-500", "bg-pink-500", "bg-emerald-500", "bg-violet-500"][i]}`}>
                {i + 1}
              </span>
              <h3 className="mt-2 font-semibold text-slate-900 dark:text-white">{title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10 rounded-3xl border border-sky-100 dark:border-slate-800 bg-sky-50/60 dark:bg-slate-900 p-5 sm:p-6" aria-labelledby="bloom-pro-title">
        <h2 id="bloom-pro-title" className="text-xl font-bold text-slate-900 dark:text-white">{L.proTitle}</h2>
        <p className="mt-1 text-slate-700 dark:text-slate-300">{L.proIntro}</p>
        <ol className="mt-4 space-y-2 list-decimal ps-6 text-slate-700 dark:text-slate-300">
          {L.proSteps.map((x) => <li key={x}>{x}</li>)}
        </ol>
      </section>

      {!signedIn && (
        <section className="mt-12" aria-labelledby="bloom-preview-title">
          <h2 id="bloom-preview-title" className="text-xl font-bold text-slate-900 dark:text-white">{L.startFrom}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{L.previewHint}</p>
          <ul className="mt-4 grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {BLOOM_TEMPLATES.map((tpl) => (
              <li key={tpl.key}>
                <Link href={`/bloom/try/${tpl.key}`} className={`${card} block w-full h-full p-4 hover:border-emerald-400`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pictureUrl(tpl.cover)} alt="" className="w-14 h-14 rounded-lg bg-white p-1" />
                  <span className="mt-2 block font-semibold text-slate-900 dark:text-white">{tpl.title[lang]}</span>
                  <span className="block text-sm text-slate-500 dark:text-slate-400">{tpl.steps.length} {L.steps}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {signedIn && (
        <>
          {error && <p role="alert" className="mt-6 rounded-lg bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 px-4 py-3">{errorIn(error, lang)}</p>}
          {notice && <p role="status" className="mt-6 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-4 py-3">{notice}</p>}

          <section id="my-routines" className="scroll-mt-20 mt-10">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{L.myRoutines}</h2>
            {routines === null ? (
              <p className="mt-3 text-slate-500">{L.loading}</p>
            ) : routines.length === 0 ? (
              <p className="mt-3 text-slate-600 dark:text-slate-400">{L.noRoutines}</p>
            ) : (
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {routines.map((r) => {
                  const cover = r.steps.find((s) => s.photoId)?.photoId;
                  const coverPic =
                    BLOOM_TEMPLATES.find((x) => x.key === r.templateKey)?.cover ||
                    r.steps.map((s) => pictureOf(s, r.templateKey)).find(Boolean) ||
                    null;
                  const active = r.steps.filter((s) => !s.skipped).length;
                  return (
                    <li key={r.id} className={`${card} p-4 flex gap-4`}>
                      <div className="w-20 h-20 shrink-0 rounded-xl bg-white overflow-hidden flex items-center justify-center text-3xl">
                        {cover ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={mediaUrl(cover)} alt="" className="w-full h-full object-cover" />
                        ) : coverPic ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={pictureUrl(coverPic)} alt="" className="w-16 h-16" />
                        ) : (
                          <span aria-hidden>🌱</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-slate-900 dark:text-white truncate">{titleIn(r, lang)}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {active} {L.steps}
                          {r.child ? ` · ${L.forChild} ${r.child.name}` : ""}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Link href={`/bloom/r/${r.id}/practice`} className="px-3 py-1.5 text-sm rounded-lg bg-emerald-600 text-white font-semibold">
                            {L.practice}
                          </Link>
                          <Link href={`/bloom/r/${r.id}`} className={smallBtn}>{L.edit}</Link>
                          <Link href={`/bloom/r/${r.id}/print`} className={smallBtn}>{L.print}</Link>
                          <button type="button" disabled={!!busy} onClick={() => create({ duplicateOf: r.id }, `dup-${r.id}`)} className={smallBtn}>
                            {L.duplicate}
                          </button>
                          <button type="button" disabled={!!busy} onClick={() => remove(r)} className={`${smallBtn} text-red-700 dark:text-red-400`}>
                            {L.delete}
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="mt-12">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{L.startFrom}</h2>
            <ul className="mt-4 grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {BLOOM_TEMPLATES.map((tpl) => (
                <li key={tpl.key}>
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => create({ templateKey: tpl.key }, tpl.key)}
                    className={`${card} w-full h-full p-4 text-start hover:border-emerald-400 disabled:opacity-60`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pictureUrl(tpl.cover)} alt="" className="w-14 h-14 rounded-lg bg-white p-1" />
                    <span className="mt-2 block font-semibold text-slate-900 dark:text-white">{tpl.title[lang]}</span>
                    <span className="block text-sm text-slate-500 dark:text-slate-400">{tpl.steps.length} {L.steps}</span>
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => create({}, "blank")}
                  className={`${card} w-full h-full p-4 text-start border-dashed hover:border-emerald-400 disabled:opacity-60`}
                >
                  <span className="text-3xl" aria-hidden>➕</span>
                  <span className="mt-2 block font-semibold text-slate-900 dark:text-white">{L.blankRoutine}</span>
                </button>
              </li>
            </ul>
          </section>

        </>
      )}

      <section className="mt-12" aria-labelledby="bloom-guides">
        <h2 id="bloom-guides" className="text-xl font-bold text-slate-900 dark:text-white">{L.guidesTitle}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {L.guides.map(([href, title]) => (
            <li key={href}>
              <Link href={href} className={`${card} block h-full p-4 font-semibold text-slate-900 dark:text-white hover:border-emerald-400`}>
                📖 {title}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="faq" className="scroll-mt-20 mt-12" aria-labelledby="bloom-faq-title">
        <h2 id="bloom-faq-title" className="text-xl font-bold text-slate-900 dark:text-white">{L.faqTitle}</h2>
        <div className="mt-4 space-y-2">
          {L.faq.map(([q, a]) => (
            <details key={q} className={`${card} group p-4`}>
              <summary className="cursor-pointer font-semibold text-slate-900 dark:text-white list-none flex justify-between gap-3">
                {q}<span aria-hidden className="text-slate-400 group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="mt-2 text-slate-700 dark:text-slate-300">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {!signedIn && (
        <section className="mt-12 rounded-3xl bg-emerald-600 text-white p-6 sm:p-8 text-center" aria-labelledby="bloom-final-title">
          <h2 id="bloom-final-title" className="text-2xl font-bold">{L.finalTitle}</h2>
          <p className="mt-2 text-emerald-50">{L.finalSub}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/bloom/try/brush-teeth" className="px-5 py-3 rounded-xl bg-white text-emerald-800 font-semibold">{L.ctaTryNoAccount}</Link>
            <Link href="/signup?callbackUrl=/bloom" className="px-5 py-3 rounded-xl border border-white/70 font-semibold">{L.ctaCreate}</Link>
          </div>
        </section>
      )}

      <section id="privacy" className={`${card} scroll-mt-20 mt-12 p-5`}>
        <h2 className="font-semibold text-slate-900 dark:text-white">{L.privacyTitle}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{L.privacyBody}</p>
        <Link href="/bloom/safety" className="mt-2 inline-block text-sm font-medium text-emerald-700 dark:text-emerald-400 underline">{L.safetyLink}</Link>
        <p className="mt-2 text-xs text-slate-500">{PICTURE_CREDIT}</p>
        {status === "authenticated" && (
          <button type="button" disabled={!!busy} onClick={deleteAll} className="mt-3 text-sm text-red-700 dark:text-red-400 underline">
            {L.deleteAll}
          </button>
        )}
        {status === "authenticated" && (
          <Link href="/dashboard/delete-account" className="ms-4 text-sm text-slate-500 dark:text-slate-400 underline">{L.deleteAccount}</Link>
        )}
      </section>
    </main>
  );
}
