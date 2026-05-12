import { NotFoundPanel } from "@/components/shared/NotFoundPanel";

export default function NotFound() {
  return (
    <NotFoundPanel
      title="Lost between shelves"
      description="This story, author, or page is not available. Head back to the shelf and keep exploring."
      actionLabel="Open Goose Book"
    />
  );
}
