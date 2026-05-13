import type { PublicAuthorProfile } from "@/types";

interface AuthorCardProps {
  author: PublicAuthorProfile;
  lang?: "zh" | "en";
}

export function AuthorCard({ author, lang = "en" }: AuthorCardProps) {
  const initials = author.displayName.slice(0, 1).toUpperCase();

  return (
    <section className="rounded-2xl border border-[#E8DED8] bg-[#FEFCF9] p-5">
      <div className="flex items-start gap-4">
        {author.avatarDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={author.avatarDataUrl}
            alt={author.displayName}
            className="h-14 w-14 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2F2B28] font-sans text-xl font-black text-white">
            {initials}
          </div>
        )}
        <div className="min-w-0">
          <div className="font-sans text-xs font-black uppercase tracking-[0.16em] text-[#E89B00]">
            {lang === "zh" ? "作者" : "Author"}
          </div>
          <h2 className="mt-1 font-sans text-xl font-black text-[#2F2B28]">
            {author.displayName}
          </h2>
          {author.bio && (
            <p className="mt-2 font-sans text-sm leading-6 text-[#7D746D]">
              {author.bio}
            </p>
          )}
        </div>
      </div>
      {author.themes.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {author.themes.map((theme) => (
            <span
              key={theme}
              className="rounded-full border border-[#E8DED8] bg-white px-3 py-1 font-sans text-xs font-bold text-[#7D746D]"
            >
              {theme}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
