"use client";

import Image from "next/image";

interface GooseMessageProps {
  children: React.ReactNode;
  align?: "start" | "center";
  tone?: "quiet" | "warm";
}

export function GooseMessage({
  align = "start",
  children,
  tone = "warm",
}: GooseMessageProps) {
  return (
    <div
      className={`flex gap-3 rounded-[1.35rem] border p-4 font-sans text-sm leading-6 ${
        align === "center"
          ? "items-center justify-center text-center"
          : "items-start"
      } ${
        tone === "quiet"
          ? "border-[#E8DED8] bg-white text-[#7D746D] dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
          : "border-[#F8D98E] bg-[#FFF5D6] text-[#2F2B28] dark:border-goose-800/40 dark:bg-goose-900/20 dark:text-goose-100"
      }`}
    >
      <Image
        src="/brand/logo.png"
        alt="Goose Book"
        width={34}
        height={34}
        className="mt-0.5 rounded-xl"
      />
      <div>{children}</div>
    </div>
  );
}
