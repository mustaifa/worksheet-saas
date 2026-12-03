import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PracticeMode from "@/components/bloom/PracticeMode";
import type { BloomRoutine } from "@/components/bloom/client";
import { BLOOM_TEMPLATES, findTemplate } from "@/lib/bloom/templates";

type Props = { params: { key: string } };

export function generateStaticParams() {
  return BLOOM_TEMPLATES.map((t) => ({ key: t.key }));
}

export function generateMetadata({ params }: Props): Metadata {
  const tpl = findTemplate(params.key);
  return {
    title: { absolute: tpl ? `Try a sample routine: ${tpl.title.en} · Aethel Bloom` : "Sample routine · Aethel Bloom" },
    robots: { index: false, follow: true },
  };
}

/** A ready-made routine anyone can practise without an account. Nothing is saved. */
export default function BloomTryPage({ params }: Props) {
  const tpl = findTemplate(params.key);
  if (!tpl) notFound();
  const routine: BloomRoutine = {
    id: `sample-${tpl.key}`,
    title: tpl.title.en,
    titleAr: tpl.title.ar,
    childId: null,
    templateKey: tpl.key,
    updatedAt: "",
    child: null,
    steps: tpl.steps.map((s, i) => ({
      id: `s${i}`, text: s.en, textAr: s.ar, photoId: null, audioId: null, picture: s.pic || null, skipped: false,
    })),
  };
  return <PracticeMode id={routine.id} sample={routine} />;
}
