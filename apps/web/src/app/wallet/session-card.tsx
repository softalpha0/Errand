"use client";

import { useEffect, useState } from "react";
import { Card, LinkButton, Pill } from "@/components/ui";
import { loadSession, sessionUsable, type StoredSession } from "@/lib/session";

const day = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** The wallet page's pointer to step 2, worded for the session this browser knows about (none, active, ended). */
export function SessionCard({ walletAddress }: { walletAddress: string }) {
  const [session, setSession] = useState<StoredSession | null | undefined>(undefined);
  useEffect(() => setSession(loadSession(walletAddress)), [walletAddress]);
  if (session === undefined) return null;

  const active = sessionUsable(session);
  const granted = Boolean(session?.grantTx);
  const view = active
    ? { title: "Errand has a session on this wallet", text: `Active until ${day(session!.session.expiry * 1000)}. Errand can only spend within its daily caps and allowed contracts.`, pill: <Pill tone="approve">Active</Pill>, cta: "Manage session" }
    : granted
      ? { title: "Errand's session has ended", text: session?.revokedAt ? `You revoked it on ${day(new Date(session.revokedAt).getTime())}. Grant a new one with fresh limits when you need Errand again.` : "It expired. Grant a new one with fresh limits when you need Errand again.", pill: <Pill tone="block">{session?.revokedAt ? "Revoked" : "Expired"}</Pill>, cta: "Set up a new session" }
      : { title: "Next: give Errand a session", text: "Set a daily cap, the contracts it may call, and an expiry.", pill: null, cta: "Set up session" };

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold">{view.title}</h2>
            {view.pill}
          </div>
          <p className="mt-1 text-sm text-muted">{view.text}</p>
        </div>
        <LinkButton href="/session" size="sm" variant={active ? "secondary" : "primary"}>
          {view.cta}
        </LinkButton>
      </div>
    </Card>
  );
}
