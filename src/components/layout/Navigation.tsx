"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";

const navItems = [
  { href: "/", labelKey: "nav.home", icon: "🏠" },
  { href: "/explore", labelKey: "nav.explore", icon: "🔍" },
  { href: "/journey", labelKey: "nav.journey", icon: "🗂️" },
  { href: "/settings", labelKey: "nav.settings", icon: "⚙️" },
];

export function Navigation() {
  const pathname = usePathname();
  const { preferences, setTheme, t } = usePreferencesStore();

  const themeIcon =
    preferences.theme === "light"
      ? "☀️"
      : preferences.theme === "dark"
      ? "🌙"
      : "🖥️";
  const nextTheme =
    preferences.theme === "light"
      ? "dark"
      : preferences.theme === "dark"
      ? "system"
      : "light";

  return (
    <nav className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-sans">
          <span className="text-xl">🪿</span>
          <span className="font-bold text-lg text-gray-800 dark:text-gray-100">Goose Book</span>
        </Link>

        <div className="flex items-center gap-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-full text-sm font-sans transition-colors ${
                  isActive
                    ? "bg-goose-100 text-goose-700 dark:bg-goose-900/30 dark:text-goose-400"
                    : "text-gray-500 hover:text-gray-700 hover:bg-gray-50 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-800"
                }`}
              >
                <span className="mr-1">{item.icon}</span>
                <span className="hidden sm:inline">{t(item.labelKey)}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setTheme(nextTheme)}
            className="ml-2 h-9 w-9 rounded-full border border-gray-200 bg-white/90 text-base shadow-sm transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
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
            <span aria-hidden="true">{themeIcon}</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
