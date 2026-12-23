import { expect, test } from "vitest";
import { filterStaff, staffChoices, staffFilter, staffStatus } from "./staff";

const CAIRO = { id: "11111111-1111-4111-8111-111111111111", name: "Cairo" };
const ALEX = { id: "22222222-2222-4222-8222-222222222222", name: "Alexandria" };
const team = [
  { fullName: "Amal Nour", email: "amal@example.test", isActive: true, invited: false, roles: ["ceo", "finance_manager"], branch: CAIRO },
  { fullName: "Basem Adel", email: "b.adel@example.test", isActive: true, invited: true, roles: ["employee"], branch: ALEX },
  { fullName: "سامية رفعت", email: "samia@example.test", isActive: false, invited: true, roles: [], branch: null },
];
const names = (query: Parameters<typeof staffFilter>[0]) => filterStaff(team, staffFilter(query)).map((m) => m.fullName);

test("a member who is switched off is inactive, even one who never signed up", () => {
  expect(team.map(staffStatus)).toEqual(["active", "invited", "inactive"]);
});

test("each filter narrows the team, and together they all apply", () => {
  expect(names({})).toHaveLength(3);
  expect(names({ q: "ADEL" })).toEqual(["Basem Adel"]);
  expect(names({ q: "samia@" })).toEqual(["سامية رفعت"]);
  expect(names({ q: "رفعت" })).toEqual(["سامية رفعت"]);
  expect(names({ status: "invited" })).toEqual(["Basem Adel"]);
  expect(names({ role: "ceo" })).toEqual(["Amal Nour"]);
  expect(names({ branch: ALEX.id })).toEqual(["Basem Adel"]);
  expect(names({ role: "ceo", branch: ALEX.id })).toEqual([]);
});

test("a filter the page does not know is no filter", () => {
  expect(staffFilter({ status: "sleeping", role: "Owner'; --", branch: "cairo", q: ["a", "b"] })).toMatchObject({ status: null, role: null, branch: null });
  expect(staffFilter({ role: ["ceo", "owner"] }).role).toBeNull();
});

test("the choices are the roles and branches the team has, each once and in order", () => {
  expect(staffChoices(team)).toEqual({ roles: ["ceo", "employee", "finance_manager"], branches: [ALEX, CAIRO] });
});
