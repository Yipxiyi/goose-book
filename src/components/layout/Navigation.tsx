"use client";

import { memo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  CloudCheck,
  HardDrives,
  GlobeHemisphereEast,
  House,
  Books,
  MagnifyingGlass,
  PencilSimpleLine,
  SpinnerGap,
  UserCircle,
} from "@phosphor-icons/react";
import { useCloudSyncStore } from "@/lib/stores/cloudSyncStore";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";

const navItems = [
  { href: "/", labelZh: "首页", labelEn: "Home", icon: House },
  { href: "/explore", labelZh: "探索", labelEn: "Explore", icon: MagnifyingGlass },
  { href: "/library", labelZh: "书架", labelEn: "Library", icon: Books },
  {
    href: "/workspace",
    labelZh: "写作空间",
    labelEn: "Workspace",
    icon: PencilSimpleLine,
  },
  { href: "/goosehub", labelZh: "GooseHub", labelEn: "GooseHub", icon: GlobeHemisphereEast },
];

const mobileNavItems = [
  { href: "/", labelZh: "首页", labelEn: "Home", icon: House },
  { href: "/explore", labelZh: "探索", labelEn: "Explore", icon: MagnifyingGlass },
  { href: "/library", labelZh: "书架", labelEn: "Library", icon: Books },
  {
    href: "/workspace",
    labelZh: "写作",
    labelEn: "Write",
    icon: PencilSimpleLine,
  },
  { href: "/profile", labelZh: "我的", labelEn: "Profile", icon: UserCircle },
];

function getMobilePageTitle(pathname: string, lang: "zh" | "en") {
  if (pathname.startsWith("/explore")) {
    return lang === "zh" ? "探索" : "Explore";
  }
  if (pathname.startsWith("/library")) {
    return lang === "zh" ? "书架" : "Library";
  }
  if (pathname.startsWith("/workspace")) {
    return lang === "zh" ? "写作空间" : "Workspace";
  }
  if (pathname.startsWith("/reader")) {
    return lang === "zh" ? "阅读" : "Reader";
  }
  if (pathname.startsWith("/goosehub")) {
    return "GooseHub";
  }
  if (pathname.startsWith("/profile") || pathname.startsWith("/settings")) {
    return lang === "zh" ? "个人中心" : "Profile";
  }
  return lang === "zh" ? "故思书" : "Goose Book";
}

function isMobileNavActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }
  if (href === "/profile") {
    return pathname.startsWith("/profile") || pathname.startsWith("/settings");
  }
  return pathname.startsWith(href);
}

export const Navigation = memo(function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const uiLanguage = usePreferencesStore(
    (state) => state.preferences.uiLanguage
  );
  const syncMode = usePreferencesStore((state) => state.preferences.syncMode);
  const avatarDataUrl = usePreferencesStore(
    (state) => state.preferences.profile.avatarDataUrl
  );
  const displayName = usePreferencesStore(
    (state) => state.preferences.profile.displayName
  );
  const isScheduled = useCloudSyncStore((state) => state.isScheduled);
  const isSyncing = useCloudSyncStore((state) => state.isSyncing);
  const phase = useCloudSyncStore((state) => state.phase);
  const isCloudSync = syncMode === "cloud";
  const isSyncActive = isCloudSync && isSyncing;
  const isSyncQueued = isCloudSync && isScheduled && !isSyncing;
  const isProfileActive =
    pathname.startsWith("/profile") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/journey");
  const syncLabel =
    uiLanguage === "zh"
      ? isSyncActive
        ? "同步中"
        : isSyncQueued
        ? "待同步"
        : isCloudSync
        ? "云同步"
        : "本地"
      : isSyncActive
      ? "Syncing"
      : isSyncQueued
      ? "Queued"
      : isCloudSync
      ? "Cloud"
      : "Local";
  const SyncIcon = isSyncActive ? SpinnerGap : isCloudSync ? CloudCheck : HardDrives;

  return (
    <nav className="sticky top-0 z-40 hidden border-b border-[#E8DED8]/80 bg-[#F6F1EE]/88 backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/84 md:block">
      <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-sans">
          <Image
            src="/brand/logo.png"
            alt="Goose Book"
            width={36}
            height={36}
            priority
            className="rounded-xl"
          />
          <span className="hidden whitespace-nowrap font-sans text-lg font-black leading-none text-[#2F2B28] dark:text-gray-100 min-[360px]:inline">
            {uiLanguage === "zh" ? "故思书" : "Goose Book"}
          </span>
        </Link>

        <div className="flex min-w-0 items-center justify-center gap-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/goosehub"
                ? pathname.startsWith("/goosehub") ||
                  pathname.startsWith("/author")
                : pathname.startsWith(item.href);

            const Icon = item.icon;
            const label = uiLanguage === "zh" ? item.labelZh : item.labelEn;

            return (
              <Link
                key={item.href}
                href={item.href}
                onFocus={() => router.prefetch(item.href)}
                onPointerEnter={() => router.prefetch(item.href)}
                aria-label={label}
                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-sans font-bold transition-colors ${
                  isActive
                    ? "bg-white text-[#E89B00] shadow-[0_8px_22px_rgba(47,43,40,0.08)] dark:bg-gray-900 dark:text-goose-300"
                    : "text-[#7D746D] hover:bg-white/70 hover:text-[#2F2B28] dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-gray-100"
                }`}
              >
                <Icon size={18} weight={isActive ? "fill" : "bold"} />
                <span className="hidden lg:inline">{label}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2">
          <Link
            href="/explore"
            onFocus={() => router.prefetch("/explore")}
            onPointerEnter={() => router.prefetch("/explore")}
            className="gb-focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] bg-white text-[#7D746D] shadow-sm transition-colors hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            aria-label={uiLanguage === "zh" ? "搜索与探索" : "Search and explore"}
          >
            <MagnifyingGlass size={18} weight="bold" />
          </Link>
          <Link
            href="/profile?tab=sync"
            className={`gb-focus-ring inline-flex h-10 items-center gap-1.5 rounded-full border bg-white px-3 font-sans text-xs font-black shadow-sm transition-colors ${
              phase === "error"
                ? "border-red-300 text-red-600 dark:border-red-800 dark:text-red-300"
                : isSyncActive || isSyncQueued
                ? "border-[#FBB929] text-[#E89B00] dark:border-goose-500 dark:text-goose-300"
                : "border-[#E8DED8] text-[#7D746D] hover:border-[#FBB929] hover:text-[#2F2B28] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            }`}
            title={syncLabel}
            aria-label={
              uiLanguage === "zh"
                ? `同步状态：${syncLabel}`
                : `Sync status: ${syncLabel}`
            }
          >
            <SyncIcon
              size={16}
              weight="bold"
              className={isSyncActive ? "animate-spin" : undefined}
            />
            <span className="hidden xl:inline">{syncLabel}</span>
          </Link>

          <details className="group relative">
            <summary
              className={`gb-focus-ring flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full border bg-white p-1 pr-3 font-sans text-sm font-black text-[#2F2B28] shadow-sm transition-colors hover:border-[#FBB929] hover:text-[#E89B00] dark:bg-gray-900 dark:text-gray-100 dark:hover:border-goose-500 dark:hover:text-goose-300 ${
                isProfileActive
                  ? "border-[#FBB929]"
                  : "border-[#E8DED8] dark:border-gray-700"
              }`}
              aria-label={uiLanguage === "zh" ? "打开个人菜单" : "Open profile menu"}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cover bg-center text-xs font-black text-[#E89B00]"
                style={
                  avatarDataUrl
                    ? {
                        backgroundImage: `url(${avatarDataUrl})`,
                      }
                    : undefined
                }
                aria-hidden="true"
              >
                {!avatarDataUrl &&
                  (displayName.trim() || (uiLanguage === "zh" ? "本" : "L"))
                    .slice(0, 1)
                    .toUpperCase()}
              </span>
              <span className="hidden max-w-24 truncate xl:inline">
                {displayName.trim() || (uiLanguage === "zh" ? "我的" : "Profile")}
              </span>
            </summary>
            <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-[1.25rem] border border-[#E8DED8] bg-white p-2 font-sans text-sm font-bold text-[#2F2B28] shadow-[0_18px_44px_rgba(47,43,40,0.12)] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100">
              {[
                ["/profile", uiLanguage === "zh" ? "个人中心" : "Profile"],
                ["/settings", uiLanguage === "zh" ? "设置" : "Settings"],
                ["/settings?tab=journey", uiLanguage === "zh" ? "阅读旅程" : "Journey"],
              ].map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  className="block rounded-2xl px-3 py-2 transition-colors hover:bg-[#FFF5D6] hover:text-[#E89B00] dark:hover:bg-gray-800"
                >
                  {label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>
    </nav>
  );
});

export const MobileNavigationHeader = memo(function MobileNavigationHeader() {
  const pathname = usePathname();
  const uiLanguage = usePreferencesStore(
    (state) => state.preferences.uiLanguage
  );
  const hidden =
    pathname.startsWith("/reader") ||
    pathname.startsWith("/workspace") ||
    pathname.startsWith("/share/");

  if (hidden) {
    return null;
  }

  const title = getMobilePageTitle(pathname, uiLanguage);
  const showSearch = !pathname.startsWith("/reader");

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8DED8]/80 bg-[#F6F1EE]/92 px-4 py-3 backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/88 md:hidden">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <Link href="/" className="flex min-w-0 items-center gap-2">
          <Image
            src="/brand/logo.png"
            alt="Goose Book"
            width={34}
            height={34}
            priority
            className="rounded-xl"
          />
          <span className="truncate font-sans text-lg font-black text-[#2F2B28] dark:text-gray-100">
            {title}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {showSearch && (
            <Link
              href="/explore"
              aria-label={uiLanguage === "zh" ? "搜索与探索" : "Search and explore"}
              className="gb-focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] bg-white text-[#7D746D] shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
            >
              <MagnifyingGlass size={18} weight="bold" />
            </Link>
          )}
          <Link
            href="/profile"
            aria-label={uiLanguage === "zh" ? "个人中心" : "Profile"}
            className="gb-focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E8DED8] bg-white text-[#7D746D] shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
          >
            <UserCircle size={20} weight="bold" />
          </Link>
        </div>
      </div>
    </header>
  );
});

export const MobileBottomBar = memo(function MobileBottomBar() {
  const pathname = usePathname();
  const uiLanguage = usePreferencesStore(
    (state) => state.preferences.uiLanguage
  );
  const hidden =
    pathname.startsWith("/reader") ||
    pathname.startsWith("/workspace") ||
    pathname.startsWith("/share/") ||
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/terms");

  if (hidden) {
    return null;
  }

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-[#E8DED8]/90 bg-[#FBF8F4]/94 px-2 pb-[calc(env(safe-area-inset-bottom)+0.35rem)] pt-2 shadow-[0_-10px_24px_rgba(47,43,40,0.08)] backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/92 md:hidden"
      aria-label={uiLanguage === "zh" ? "移动端主导航" : "Mobile primary navigation"}
    >
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
        {mobileNavItems.map((item) => {
          const active = isMobileNavActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`gb-focus-ring flex min-h-[3.35rem] flex-col items-center justify-center gap-1 rounded-2xl px-1 font-sans text-[0.68rem] font-black transition-colors ${
                active
                  ? "bg-white text-[#E89B00] shadow-[0_8px_20px_rgba(47,43,40,0.08)] dark:bg-gray-900 dark:text-goose-300"
                  : "text-[#7D746D] hover:bg-white/70 hover:text-[#2F2B28] dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-gray-100"
              }`}
            >
              <Icon size={20} weight={active ? "fill" : "bold"} />
              <span className="truncate">
                {uiLanguage === "zh" ? item.labelZh : item.labelEn}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
});
