import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { type HomeCardId, isHomeCardId } from "../components/home/home.logic";
import { HomePage } from "../components/home/HomePage";

export interface HomeSearch {
  readonly section?: HomeCardId;
}

function HomeRouteView() {
  const { section } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <HomePage
      section={section}
      onSelect={(next) =>
        void navigate({ to: "/home", search: next ? { section: next } : {}, replace: true })
      }
    />
  );
}

export const Route = createFileRoute("/_chat/home")({
  validateSearch: (raw: Record<string, unknown>): HomeSearch =>
    isHomeCardId(raw.section) ? { section: raw.section } : {},
  component: HomeRouteView,
});
