interface RegistrySearchProps {
  query: string;
}

export function RegistrySearch({ query }: RegistrySearchProps) {
  return (
    <form
      action="/goosehub"
      className="flex flex-col gap-3 rounded-[1.5rem] border border-[#E8DED8] bg-white p-3 shadow-[0_12px_30px_rgba(47,43,40,0.07)] dark:border-gray-800 dark:bg-gray-900 sm:flex-row"
    >
      <label htmlFor="goosehub-search" className="sr-only">
        Search GooseHub
      </label>
      <input
        id="goosehub-search"
        name="q"
        defaultValue={query}
        placeholder="Search title, author, tag, genre..."
        className="min-h-12 flex-1 rounded-2xl border border-transparent bg-[#F6F1EE] px-4 font-sans text-sm font-bold text-[#2F2B28] outline-none focus:border-[#FBB929] dark:bg-gray-800 dark:text-gray-100"
      />
      <button
        type="submit"
        className="min-h-12 rounded-full bg-[#FBB929] px-5 font-sans text-sm font-black text-[#2F2B28] transition-colors hover:bg-[#E89B00] hover:text-white"
      >
        Search
      </button>
    </form>
  );
}
