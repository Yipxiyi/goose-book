"use client";

import { memo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  CloudCheck,
  GearSix,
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
  { href: "/", labelKey: "nav.home", icon: House },
  { href: "/explore", labelKey: "nav.exploreLibrary", icon: Books },
  { href: "/goosehub", labelKey: "nav.goosehub", icon: GlobeHemisphereEast },
  { href: "/settings", labelKey: "nav.settings", icon: GearSix },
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
  const t = usePreferencesStore((state) => state.t);
  const isScheduled = useCloudSyncStore((state) => state.isScheduled);
  const isSyncing = useCloudSyncStore((state) => state.isSyncing);
  const phase = useCloudSyncStore((state) => state.phase);
  const isCloudSync = syncMode === "cloud";
  const isSyncActive = isCloudSync && isSyncing;
  const isSyncQueued = isCloudSync && isScheduled && !isSyncing;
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
    <nav className="sticky top-0 z-40 hidden border-b border-[#E8DED8]/80 bg-[#F6F1EE]/86 backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/82 md:block">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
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

        <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/explore"
                ? pathname.startsWith("/explore") ||
                  pathname.startsWith("/library")
                : item.href === "/goosehub"
                ? pathname.startsWith("/goosehub") ||
                  pathname.startsWith("/author")
                : pathname.startsWith(item.href);

            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onFocus={() => router.prefetch(item.href)}
                onPointerEnter={() => router.prefetch(item.href)}
                aria-label={t(item.labelKey)}
                className={`inline-flex h-10 w-10 items-center justify-center gap-1.5 rounded-full text-sm font-sans font-bold transition-colors sm:w-auto sm:px-3 sm:py-2 ${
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

          <Link
            href="/profile"
            onFocus={() => router.prefetch("/profile")}
            onPointerEnter={() => router.prefetch("/profile")}
            className={`ml-0.5 inline-flex min-h-10 w-10 items-center justify-center rounded-full border bg-white/90 p-1 font-sans text-sm font-black text-[#2F2B28] shadow-sm transition-colors hover:border-[#FBB929] hover:text-[#E89B00] dark:bg-gray-900 dark:text-gray-100 dark:hover:border-goose-500 dark:hover:text-goose-300 sm:ml-1 sm:w-auto sm:justify-start sm:gap-2 sm:pr-3 ${
              isSyncActive
                ? "border-[#FBB929] ring-2 ring-[#FBB929]/25"
                : isSyncQueued
                ? "border-[#FBB929]/70"
                : phase === "error"
                ? "border-red-300 dark:border-red-800"
                : "border-[#E8DED8] dark:border-gray-700"
            }`}
            title={
              uiLanguage === "zh"
                ? isSyncActive
                  ? "正在同步云端数据"
                  : isSyncQueued
                  ? "云同步已排队"
                  : "进入个人中心"
                : isSyncActive
                ? "Cloud sync is running"
                : isSyncQueued
                ? "Cloud sync is queued"
                : "Open personal center"
            }
            aria-label={
              uiLanguage === "zh"
                ? isSyncActive
                  ? "正在同步云端数据"
                  : isSyncQueued
                  ? "云同步已排队"
                  : "进入个人中心"
                : isSyncActive
                ? "Cloud sync is running"
                : isSyncQueued
                ? "Cloud sync is queued"
                : "Open personal center"
            }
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
                (displayName.trim() ||
                  (uiLanguage === "zh" ? "本" : "L"))
                  .slice(0, 1)
                  .toUpperCase()}
            </span>
            <span className="hidden items-center gap-1 sm:inline-flex" aria-live="polite">
              <SyncIcon
                size={15}
                weight="bold"
                className={isSyncActive ? "animate-spin" : undefined}
              />
              {syncLabel}
            </span>
          </Link>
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
