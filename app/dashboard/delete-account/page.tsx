import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import DeleteAccount from "@/components/DeleteAccount";

export const metadata: Metadata = { title: "Delete my account", robots: { index: false, follow: false } };

export default function DeleteAccountPage() {
  return (
    <>
      <Navbar />
      <DeleteAccount />
    </>
  );
}
