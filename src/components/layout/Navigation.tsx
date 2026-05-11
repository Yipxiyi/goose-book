"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  CloudCheck,
  GearSix,
  HardDrives,
  Graph,
  GlobeHemisphereEast,
  House,
  Books,
  PencilSimpleLine,
  SpinnerGap,
} from "@phosphor-icons/react";
import { useCloudSyncStore } from "@/lib/stores/cloudSyncStore";
import { usePreferencesStore } from "@/lib/stores/preferencesStore";

const navItems = [
  { href: "/", labelKey: "nav.home", icon: House },
  { href: "/explore", labelKey: "nav.exploreLibrary", icon: Books },
  { href: "/workspace?new=1", labelKey: "nav.workspace", icon: PencilSimpleLine },
  { href: "/goosehub", labelKey: "nav.goosehub", icon: GlobeHemisphereEast },
  { href: "/journey", labelKey: "nav.journey", icon: Graph },
  { href: "/settings", labelKey: "nav.settings", icon: GearSix },
];

export function Navigation() {
  const pathname = usePathname();
  const { preferences, t } = usePreferencesStore();
  const { isScheduled, isSyncing, phase } = useCloudSyncStore();
  const isCloudSync = preferences.syncMode === "cloud";
  const isSyncActive = isCloudSync && isSyncing;
  const isSyncQueued = isCloudSync && isScheduled && !isSyncing;
  const syncLabel =
    preferences.uiLanguage === "zh"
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
    <nav className="sticky top-0 z-40 border-b border-[#E8DED8]/80 bg-[#F6F1EE]/86 backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/82">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-sans">
          <Image
            src="/brand/logo.png"
            alt="Goose Book"
            width={36}
            height={36}
            className="rounded-xl"
          />
          <span className="whitespace-nowrap font-sans text-lg font-black leading-none text-[#2F2B28] dark:text-gray-100">
            {preferences.uiLanguage === "zh" ? "故思书" : "Goose Book"}
          </span>
        </Link>

        <div className="flex items-center gap-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/explore"
                ? pathname.startsWith("/explore") ||
                  pathname.startsWith("/library")
                : item.href.startsWith("/workspace")
                ? pathname.startsWith("/workspace")
                : item.href === "/goosehub"
                ? pathname.startsWith("/goosehub") ||
                  pathname.startsWith("/author")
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

          <Link
            href="/profile"
            className={`ml-1 inline-flex min-h-10 w-10 items-center justify-center rounded-full border bg-white/90 p-1 font-sans text-sm font-black text-[#2F2B28] shadow-sm transition-colors hover:border-[#FBB929] hover:text-[#E89B00] dark:bg-gray-900 dark:text-gray-100 dark:hover:border-goose-500 dark:hover:text-goose-300 sm:w-auto sm:justify-start sm:gap-2 sm:pr-3 ${
              isSyncActive
                ? "border-[#FBB929] ring-2 ring-[#FBB929]/25"
                : isSyncQueued
                ? "border-[#FBB929]/70"
                : phase === "error"
                ? "border-red-300 dark:border-red-800"
                : "border-[#E8DED8] dark:border-gray-700"
            }`}
            title={
              preferences.uiLanguage === "zh"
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
              preferences.uiLanguage === "zh"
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
                preferences.profile.avatarDataUrl
                  ? {
                      backgroundImage: `url(${preferences.profile.avatarDataUrl})`,
                    }
                  : undefined
              }
              aria-hidden="true"
            >
              {!preferences.profile.avatarDataUrl &&
                (preferences.profile.displayName.trim() ||
                  (preferences.uiLanguage === "zh" ? "本" : "L"))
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
}
