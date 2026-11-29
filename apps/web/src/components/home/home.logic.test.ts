// Synthetic fixtures only.
import type { HomeSection } from "@t3tools/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  aiCard,
  cardFromSection,
  developmentCard,
  formatAge,
  isHomeCardId,
  scopeNote,
} from "./home.logic";

const section = (fields: Partial<HomeSection>): HomeSection => ({
  id: "reminders",
  state: "ready",
  reason: null,
  sourceAt: "2027-01-15T14:00:00.000Z",
  checkedAt: "2027-01-15T15:00:00.000Z",
  count: null,
  metric: null,
  items: [],
  truncated: false,
  ...fields,
});

describe("cardFromSection", () => {
  it("summarises a ready section by its metric, then its count", () => {
    expect(cardFromSection(section({ count: 3 })).summary).toBe("3 open");
    expect(
      cardFromSection(section({ id: "finances", metric: { label: "Net worth", value: "$1" } }))
        .summary,
    ).toBe("Net worth $1");
    expect(cardFromSection(section({ id: "messages", count: 1 })).summary).toBe(
      "1 awaiting a reply",
    );
  });

  it("names stale, unavailable and off states, and links Apple sections to their settings", () => {
    expect(cardFromSection(section({ state: "stale", count: 2 })).summary).toBe(
      "2 open · out of date",
    );
    expect(cardFromSection(section({ state: "unavailable" })).summary).toBe("Unavailable");
    const off = cardFromSection(section({ id: "calendar", state: "off", reason: "Choose" }));
    expect(off.summary).toBe("Not connected");
    expect(off.links).toEqual([{ label: "Apple apps", to: "/settings/apple-apps" }]);
  });
});

describe("client-built cards", () => {
  it("AI usage reuses the Usage figures and links to Usage", () => {
    const card = aiCard({
      answered: true,
      pending: false,
      readAt: "2027-01-15T15:00:00.000Z",
      costUsd: "$1.20",
      tokens: "3.4M",
      providers: [{ label: "Codex", detail: "$1.20 · 3.4M tokens" }],
    });
    expect(card.summary).toBe("$1.20 · 3.4M tokens");
    expect(card.links).toEqual([{ label: "Usage", to: "/usage" }]);
    expect(
      aiCard({
        answered: false,
        pending: true,
        readAt: null,
        costUsd: "",
        tokens: "",
        providers: [],
      }).summary,
    ).toBe("Loading…");
  });

  it("development counts runs and waiting items, and offers Activity and Approvals", () => {
    const card = developmentCard(
      {
        runs: [{ id: "t1", title: "Fix tests", state: "running" }],
        waiting: 2,
        projects: 4,
        pullRequestsSupported: false,
      },
      "2027-01-15T15:00:00.000Z",
    );
    expect(card.summary).toBe("1 running · 2 waiting on you");
    expect(card.links.map((link) => link.to)).toEqual(["/activity", "/approvals"]);
    expect(
      developmentCard({ runs: [], waiting: 0, projects: 1, pullRequestsSupported: true }, "x")
        .summary,
    ).toBe("1 project, nothing running");
  });
});

describe("helpers", () => {
  it("validates section ids from the URL", () => {
    expect(isHomeCardId("finances")).toBe(true);
    expect(isHomeCardId("passwords")).toBe(false);
    expect(isHomeCardId(undefined)).toBe(false);
  });

  it("formats source ages and explains the paired view", () => {
    const now = Date.parse("2027-01-15T15:00:00Z");
    expect(formatAge("2027-01-15T14:57:00Z", now)).toBe("3 min ago");
    expect(formatAge("2027-01-15T12:00:00Z", now)).toBe("3 h ago");
    expect(formatAge(null, now)).toBeNull();
    expect(scopeNote("paired")).toContain("owner's desktop");
    expect(scopeNote("owner-desktop")).toBeNull();
  });
});
