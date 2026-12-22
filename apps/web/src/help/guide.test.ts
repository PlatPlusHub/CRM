import { describe, expect, it } from "vitest";
import arMessages from "../../messages/ar.json";
import enMessages from "../../messages/en.json";
import { guide as ar } from "@/help/ar";
import { guide as en } from "@/help/en";
import { type Guide, parts, topicOf, topicsFor } from "@/help/guide";

const lines = (guide: Guide) => Object.entries(guide).flatMap(([key, t]) => [t.about, ...t.steps, ...(t.tips ?? [])].map((line) => [key, line] as const));
const labels = (line: string) => parts(line).flatMap((p) => ("label" in p ? [p.label] : []));
const message = (messages: object, key: string) => key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], messages);

describe.each([
  ["en", en, enMessages],
  ["ar", ar, arMessages],
] as const)("the %s guide", (_, guide, messages) => {
  it("names only labels the app shows, without values to fill in", () => {
    const wrong = lines(guide).flatMap(([topic, line]) => labels(line).filter((key) => !/^[^{}]+$/.test(String(message(messages, key) ?? "{"))).map((key) => `${topic}: ${key}`));
    expect(wrong).toEqual([]);
  });
  it("leaves no stray bracket", () => {
    expect(lines(guide).filter(([, line]) => parts(line).some((p) => "text" in p && /[[\]]/.test(p.text)))).toEqual([]);
  });
});

it("says the same steps in both languages", () => {
  const shape = (guide: Guide) => Object.entries(guide).map(([key, t]) => [key, t.steps.map(labels), (t.tips ?? []).map(labels)]);
  expect(shape(ar)).toEqual(shape(en));
});

it("opens on the page's own topic", () => {
  expect(topicOf("/app")).toBe("workspace");
  expect(topicOf("/app/leads/123")).toBe("leads");
  expect(topicOf("/app/admin/users/new")).toBe("adminUsers");
  expect(topicOf("/app/import")).toBe("import");
  expect(topicOf("/app/unknown")).toBe("start");
});

it("offers only the topics the reader's modules open", () => {
  expect(topicsFor([])).toEqual(["start", "search", "notifications", "workspace", "agenda", "settings"]);
  expect(topicsFor(["Finance"])).not.toContain("bookings");
});
