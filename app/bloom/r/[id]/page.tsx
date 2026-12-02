import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import RoutineEditor from "@/components/bloom/RoutineEditor";

export const metadata: Metadata = { title: "Edit routine · Aethel Bloom", robots: { index: false, follow: false } };

export default function BloomEditPage({ params }: { params: { id: string } }) {
  return (
    <>
      <Navbar />
      <RoutineEditor id={params.id} />
    </>
  );
}
