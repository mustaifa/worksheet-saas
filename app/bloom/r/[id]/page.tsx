import type { Metadata } from "next";
import { BloomHeader } from "@/components/bloom/BloomChrome";
import RoutineEditor from "@/components/bloom/RoutineEditor";

export const metadata: Metadata = { title: { absolute: "Edit routine · Aethel Bloom" }, robots: { index: false, follow: false } };

export default function BloomEditPage({ params }: { params: { id: string } }) {
  return (
    <>
      <BloomHeader signedIn />
      <RoutineEditor id={params.id} />
    </>
  );
}
