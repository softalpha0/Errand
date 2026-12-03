"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "./ui";

/** Simple line icons for the app screens (no emoji icons, per the design rules). */
export const Icon = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  send: <path d="M4 12h13m-5-6 6 6-6 6" />,
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="13" rx="2.5" />
      <path d="M16 12.5h2M3 9.5h18" />
    </>
  ),
  bank: <path d="M3 9.5 12 4l9 5.5M5 10v8m4.7-8v8m4.6-8v8M19 10v8M3 20.5h18" />,
  phone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" />
    </>
  ),
  bolt: <path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z" />,
  more: (
    <>
      <circle cx="6" cy="12" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
      <circle cx="18" cy="12" r="1.4" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  eyeOff: <path d="M3 3l18 18M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.7M6.6 6.7C3.9 8.4 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1" />,
  receipt: <path d="M6 2.5h12v19l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6" />,
} as const;

export function Svg({ d, className }: { d: React.ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {d}
    </svg>
  );
}

const TABS = [
  { href: "/app", label: "Home", icon: Icon.home },
  { href: "/send", label: "Send", icon: Icon.send },
  { href: "/wallet", label: "Wallet", icon: Icon.wallet },
];

/** Bottom tab bar for the app screens, like a phone money app. */
export function AppTabs() {
  const path = usePathname();
  return (
    <nav aria-label="App" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-[#07090a]/95 pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex max-w-md justify-around px-2">
        {TABS.map((t) => {
          const on = path === t.href;
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={on ? "page" : undefined} className={cx("flex h-16 w-20 flex-col items-center justify-center gap-1 text-[12px] font-medium", on ? "text-accent" : "text-muted hover:text-ink")}>
                <Svg d={t.icon} className="size-6" />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
