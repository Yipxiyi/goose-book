"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Compass,
  GearSix,
  Graph,
  House,
  Moon,
  Sun,
  Desktop,
} from "@phosphor-icons/react";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";

const navItems = [
  { href: "/", labelKey: "nav.home", icon: House },
  { href: "/explore", labelKey: "nav.explore", icon: Compass },
  { href: "/journey", labelKey: "nav.journey", icon: Graph },
  { href: "/settings", labelKey: "nav.settings", icon: GearSix },
];

export function Navigation() {
  const pathname = usePathname();
  const { preferences, setTheme, t } = usePreferencesStore();

  const ThemeIcon =
    preferences.theme === "light"
      ? Sun
      : preferences.theme === "dark"
      ? Moon
      : Desktop;
  const nextTheme =
    preferences.theme === "light"
      ? "dark"
      : preferences.theme === "dark"
      ? "system"
      : "light";

  return (
    <nav className="sticky top-0 z-40 border-b border-[#E8DED8]/80 bg-[#F6F1EE]/86 backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/82">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-sans">
          <Image
            src="/brand/logo.png"
            alt="Goose Book"
            width={36}
            height={36}
            className="rounded-xl"
          />
          <span className="font-sans text-lg font-black text-[#2F2B28] dark:text-gray-100">
            Goose Book
          </span>
        </Link>

        <div className="flex items-center gap-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-sans font-bold transition-colors ${
                  isActive
                    ? "bg-white text-[#E89B00] shadow-[0_8px_22px_rgba(47,43,40,0.08)] dark:bg-gray-900 dark:text-goose-300"
                    : "text-[#7D746D] hover:bg-white/70 hover:text-[#2F2B28] dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-gray-100"
                }`}
              >
                <Icon size={18} weight={isActive ? "fill" : "bold"} />
                <span className="hidden sm:inline">{t(item.labelKey)}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setTheme(nextTheme)}
            className="ml-2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] bg-white/90 text-[#7D746D] shadow-sm transition-colors hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800"
            title={t(
              `settings.theme${
                preferences.theme.charAt(0).toUpperCase() +
                preferences.theme.slice(1)
              }`
            )}
            aria-label={t(
              `settings.theme${
                preferences.theme.charAt(0).toUpperCase() +
                preferences.theme.slice(1)
              }`
            )}
          >
            <ThemeIcon size={18} weight="bold" />
          </button>
        </div>
      </div>
    </nav>
  );
}
