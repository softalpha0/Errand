import type { Metadata } from "next";
import { AppTabs } from "@/components/app-tabs";
import { SendScreen } from "./send-screen";

export const metadata: Metadata = {
  title: "Send money",
  description: "Send naira to a bank account, top up a phone, or pay a Celo wallet, from your own wallet. Errand checks every step and gives you a receipt.",
};

export default function SendPage() {
  return (
    <div className="mx-auto max-w-md px-4 pt-8 pb-28 sm:pt-14">
      <SendScreen />
      <AppTabs />
    </div>
  );
}
