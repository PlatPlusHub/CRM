import { expect, it } from "vitest";
import { typedFields } from "./use-action-state";

it("keeps what was typed: text once, several ticks joined, neither files nor the framework's own fields", () => {
  const data = new FormData();
  for (const [name, value] of [["$ACTION_ID_1", "x"], ["title", ""], ["month", "1"], ["month", "5"], ["month", "12"]]) data.append(name, value);
  data.append("file", new File(["a"], "a.pdf"));
  expect(typedFields(data)).toEqual({ title: "", month: "1,5,12" });
});
