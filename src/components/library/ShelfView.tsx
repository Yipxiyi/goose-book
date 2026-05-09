"use client";

import type { Story, StoryShelf } from "@/types";
import { ShelfCard } from "./ShelfCard";

interface ShelfViewProps {
  shelves: StoryShelf[];
  stories: Story[];
  lang: "zh" | "en";
  onPinStoryToShelf?: (storyId: string, shelfId: string) => void;
}

export function ShelfView({
  shelves,
  stories,
  lang,
  onPinStoryToShelf,
}: ShelfViewProps) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {shelves.map((shelf) => (
        <ShelfCard
          key={shelf.id}
          shelf={shelf}
          allShelves={shelves}
          stories={stories}
          lang={lang}
          onPinStoryToShelf={onPinStoryToShelf}
        />
      ))}
    </div>
  );
}
