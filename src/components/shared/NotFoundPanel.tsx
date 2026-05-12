import Image from "next/image";
import Link from "next/link";

interface NotFoundPanelProps {
  eyebrow?: string;
  title?: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
}

export function NotFoundPanel({
  eyebrow = "Goose Book",
  title = "Page not found",
  description = "This page may have moved, been unpublished, or never existed.",
  actionHref = "/",
  actionLabel = "Back to home",
}: NotFoundPanelProps) {
  return (
    <main className="min-h-screen bg-[#F6F1EE] text-[#2F2B28] dark:bg-gray-950 dark:text-gray-100">
      <section className="mx-auto grid min-h-[78vh] max-w-6xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(18rem,1fr)] lg:px-8">
        <div>
          <p className="font-sans text-sm font-black uppercase tracking-[0.18em] text-[#E89B00]">
            {eyebrow}
          </p>
          <h1 className="mt-4 font-serif text-5xl font-bold leading-tight sm:text-6xl">
            {title}
          </h1>
          <p className="mt-5 max-w-xl font-sans text-base leading-7 text-[#7D746D] dark:text-gray-300">
            {description}
          </p>
          <Link
            href={actionHref}
            className="mt-7 inline-flex rounded-full bg-[#FBB929] px-5 py-3 font-sans text-sm font-black text-[#2F2B28] shadow-[0_12px_26px_rgba(232,155,0,0.18)] transition-colors hover:bg-[#E89B00]"
          >
            {actionLabel}
          </Link>
        </div>
        <Image
          src="/brand/illustrations/not-found.png"
          alt=""
          width={1536}
          height={1024}
          priority
          className="h-auto w-full select-none object-contain drop-shadow-[0_22px_40px_rgba(47,43,40,0.18)]"
        />
      </section>
    </main>
  );
}
