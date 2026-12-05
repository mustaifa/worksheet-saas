"use client";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { dirOf, t } from "@/lib/bloom/i18n";
import LangToggle from "./LangToggle";
import { useBloomLang } from "./client";

/** Bloom's own header: no worksheet navigation, no grade selector. */
export function BloomHeader({ signedIn: initialSignedIn = false }: { signedIn?: boolean }) {
  const { status } = useSession();
  const [lang, setLang] = useBloomLang();
  const L = t(lang);
  const signedIn = status === "loading" ? initialSignedIn : status === "authenticated";

  return (
    <header data-bloom data-bloom-page dir={dirOf(lang)} lang={lang} className="print:hidden border-b border-emerald-100 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur sticky top-0 z-30">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link href="/bloom" className="flex items-center gap-2 min-w-0">
          <span aria-hidden className="w-9 h-9 shrink-0 rounded-xl bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center text-xl">🌱</span>
          <span className="min-w-0 leading-tight">
            <span className="block font-bold text-slate-900 dark:text-white">{L.brand}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">{L.bloomBy}</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-3 text-sm">
          <a href="/bloom#how" className="hidden sm:inline px-2 py-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">{L.navHow}</a>
          <Link href="/bloom/screening" className="hidden sm:inline px-2 py-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">{L.navScreening}</Link>
          <Link href="/bloom/safety" className="hidden sm:inline px-2 py-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">{L.navPrivacy}</Link>
          {signedIn ? (
            <Link href="/bloom#my-routines" className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold">{L.myRoutinesNav}</Link>
          ) : (
            <Link href="/login?callbackUrl=/bloom" className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold">{L.signIn}</Link>
          )}
          <LangToggle lang={lang} onChange={setLang} />
        </nav>
      </div>
    </header>
  );
}

/** Bloom's own short footer, endorsed by Aethel Systems. */
export function BloomFooter() {
  const [lang] = useBloomLang();
  const L = t(lang);
  const link = "hover:text-slate-900 dark:hover:text-white underline-offset-2 hover:underline";
  return (
    <footer data-bloom dir={dirOf(lang)} lang={lang} className="print:hidden mt-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 text-sm text-slate-500 dark:text-slate-400">
        <p className="font-semibold text-slate-900 dark:text-white">{L.brand} <span className="font-normal text-slate-500 dark:text-slate-400">{L.bloomBy}</span></p>
        <p className="mt-1 max-w-xl">{L.footerAbout}</p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          <li><Link href="/bloom/screening" className={link}>{L.navScreening}</Link></li>
          <li><Link href="/bloom/safety" className={link}>{L.footerBloomSafety}</Link></li>
          <li><Link href="/privacy" className={link}>{L.footerPrivacy}</Link></li>
          <li><Link href="/safety" className={link}>{L.footerSafety}</Link></li>
          <li><Link href="/terms" className={link}>{L.footerTerms}</Link></li>
          <li><a href="mailto:aethelsystems@gmail.com" className={link}>{L.footerContact}</a></li>
          <li><Link href="/" className={link}>{L.footerWorksheets}</Link></li>
        </ul>
        <p className="mt-4 text-xs">© 2026 Aethel Systems. No ads, ever.</p>
      </div>
    </footer>
  );
}
