import type { Metadata } from "next";
import { AppTabs } from "@/components/app-tabs";
import { AppHome } from "./app-home";

export const metadata: Metadata = {
  title: "Errand",
  description: "Your Errand wallet: send naira to any bank, buy airtime and electricity, or pay a Celo wallet, from your own wallet.",
};

export default function AppPage() {
  return (
    <div className="mx-auto max-w-md px-4 pt-6 pb-28">
      <AppHome />
      <AppTabs />
    </div>
  );
}
