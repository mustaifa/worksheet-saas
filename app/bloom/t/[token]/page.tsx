import type { Metadata } from "next";
import TeacherForm from "@/components/bloom/TeacherForm";

export const dynamic = "force-dynamic";
// The link carries a secret token: never index it and never send it on as a referrer.
export const metadata: Metadata = {
  title: { absolute: "Teacher questionnaire | Aethel Bloom" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function TeacherPage({ params, searchParams }: { params: { token: string }; searchParams: { lang?: string } }) {
  return <TeacherForm token={params.token} lang={searchParams.lang === "ar" ? "ar" : "en"} />;
}
