import { describe, expect, it } from "vitest";
import { coversKey, type Manager, managesMember, managesRole, managesUnit, type Position, reaches, type RoleGrant, type Unit } from "./reach";

const whole: Unit = { scope: "tenant", branchId: null, departmentId: null };
const branch = (branchId: string): Unit => ({ scope: "branch", branchId, departmentId: null });
const department = (branchId: string, departmentId: string): Unit => ({ scope: "department", branchId, departmentId });
const holds = (role: string, unit: Unit): RoleGrant => ({ role, ...unit });
const who = (id: string, ...grants: RoleGrant[]): Manager => ({ id, grants });
const at = (grants: RoleGrant[], ...placements: Unit[]): Position => ({ grants, placements });

const owner = who("owner", holds("owner", whole));
const ceo = who("ceo", holds("ceo", whole));
const cairoManager = who("cairo", holds("branch_manager", branch("cairo")));
const salesManager = who("sales", holds("department_manager", department("cairo", "sales")));

describe("reaches", () => {
  it("lets a branch manager manage the people of that branch only", () => {
    expect(reaches(cairoManager, "x", at([holds("employee", branch("cairo"))], department("cairo", "sales")))).toBe(true);
    expect(reaches(cairoManager, "x", at([holds("employee", branch("alex"))], department("alex", "sales")))).toBe(false);
    expect(reaches(cairoManager, "x", at([holds("employee", branch("cairo"))], department("cairo", "sales"), branch("alex")))).toBe(false);
    expect(reaches(cairoManager, "x", at([holds("employee", whole)], department("cairo", "sales")))).toBe(false);
  });
  it("lets a department manager manage that department, not the whole branch", () => {
    expect(reaches(salesManager, "x", at([holds("employee", department("cairo", "sales"))], department("cairo", "sales")))).toBe(true);
    expect(reaches(salesManager, "x", at([], department("cairo", "visa")))).toBe(false);
    expect(reaches(salesManager, "x", at([], branch("cairo")))).toBe(false);
  });
  it("stops at an equal or higher role", () => {
    expect(reaches(cairoManager, "x", at([holds("finance_manager", branch("cairo"))]))).toBe(false);
    expect(reaches(ceo, "x", at([holds("ceo", whole)]))).toBe(false);
    expect(reaches(ceo, "x", at([holds("owner", whole)]))).toBe(false);
    expect(reaches(who("e", holds("employee", whole)), "x", at([]))).toBe(false);
  });
  it("lets a new member with no role or place be managed, and an owner manage everyone else", () => {
    expect(reaches(salesManager, "x", at([]))).toBe(true);
    expect(reaches(ceo, "x", at([holds("branch_manager", branch("alex"))]))).toBe(true);
    expect(reaches(owner, "x", at([holds("owner", whole)]))).toBe(true);
  });
  it("never includes oneself; only an owner changes their own roles and placements", () => {
    expect(reaches(owner, "owner", at(owner.grants))).toBe(false);
    expect(managesMember(owner, "owner", at(owner.grants))).toBe(true);
    expect(managesMember(ceo, "ceo", at(ceo.grants))).toBe(false);
  });
});

describe("managesUnit", () => {
  it("offers the company, a branch or a department only to whoever runs it", () => {
    expect(managesUnit(ceo, whole)).toBe(true);
    expect(managesUnit(cairoManager, whole)).toBe(false);
    expect(managesUnit(cairoManager, department("cairo", "visa"))).toBe(true);
    expect(managesUnit(cairoManager, branch("alex"))).toBe(false);
    expect(managesUnit(salesManager, branch("cairo"))).toBe(false);
    expect(managesUnit(who("b", holds("branch_manager", whole)), whole)).toBe(true);
    expect(managesUnit(who("e", holds("employee", branch("cairo"))), branch("cairo"))).toBe(false);
  });
});

describe("coversKey", () => {
  const carried = new Set(["CREATE_LEAD", "VIEW_ALL_BRANCHES", "VIEW_BRANCH_DATA", "VIEW_DEPARTMENT_RECORDS", "ISSUE_BOOKING"]);
  it("is a key one holds, or one that a wider key includes", () => {
    const keys = new Set(["CREATE_LEAD", "VIEW_BRANCH_DATA"]);
    expect(coversKey(cairoManager, keys, carried, "CREATE_LEAD")).toBe(true);
    expect(coversKey(cairoManager, keys, carried, "VIEW_DEPARTMENT_RECORDS")).toBe(true);
    expect(coversKey(cairoManager, keys, carried, "VIEW_ALL_BRANCHES")).toBe(false);
    expect(coversKey(owner, new Set(["VIEW_ALL_BRANCHES"]), carried, "ISSUE_BOOKING")).toBe(false);
  });
  it("leaves a key no role carries to whoever runs the whole company", () => {
    expect(coversKey(owner, new Set(), carried, "ACCESS_API_FULL")).toBe(true);
    expect(coversKey(ceo, new Set(), carried, "ACCESS_API_FULL")).toBe(true);
    expect(coversKey(cairoManager, new Set(), carried, "ACCESS_API_FULL")).toBe(false);
  });
});

describe("managesRole", () => {
  const keys = new Set(["CREATE_LEAD", "VIEW_BRANCH_DATA"]);
  it("needs a role below one's own and every permission it carries", () => {
    expect(managesRole(cairoManager, keys, { code: "employee", keys: ["CREATE_LEAD"] })).toBe(true);
    expect(managesRole(cairoManager, keys, { code: "employee", keys: ["CREATE_LEAD", "VIEW_DEPARTMENT_QUEUE"] })).toBe(true);
    expect(managesRole(cairoManager, keys, { code: "senior_employee", keys: ["ISSUE_BOOKING"] })).toBe(false);
    expect(managesRole(cairoManager, keys, { code: "finance_manager", keys: [] })).toBe(false);
  });
  it("leaves the owner and system administrator roles to an owner", () => {
    expect(managesRole(ceo, keys, { code: "system_administrator", keys: [] })).toBe(false);
    expect(managesRole(ceo, keys, { code: "owner", keys: [] })).toBe(false);
    expect(managesRole(owner, keys, { code: "owner", keys: ["CREATE_LEAD"] })).toBe(true);
  });
});
