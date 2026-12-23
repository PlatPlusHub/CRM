/**
 * Whom a manager may manage, as the staff pages offer it: the org-chart rule of SPEC-356 (app.can_reach_user and the
 * role and placement guards), read from the role grants and placements every colleague may read. It only decides what is
 * offered; the database decides every write again, so a difference here could show or hide a form, never allow a change.
 */

/** A role grant or a placement as a place in the company: the whole company, a branch, or one department of it. */
export type Unit = { scope: "tenant" | "branch" | "department"; branchId: string | null; departmentId: string | null };
export type RoleGrant = Unit & { role: string };
/** A person in the chart: their role grants and placements that have not ended. */
export type Position = { grants: RoleGrant[]; placements: Unit[] };
/** The person looking: their id and the role grants in force now. */
export type Manager = { id: string; grants: RoleGrant[] };

const RANK: Record<string, number> = { owner: 5, ceo: 4, system_administrator: 4, branch_manager: 3, finance_manager: 3, department_manager: 2 };
const rankOf = (role: string) => RANK[role] ?? 1;
const topRank = (grants: RoleGrant[]) => Math.max(0, ...grants.map((g) => rankOf(g.role)));
const isOwner = (manager: Manager) => manager.grants.some((g) => g.role === "owner");

/** Whether a place lies inside the parts of the company the manager runs. */
export function managesUnit(manager: Manager, unit: Unit) {
  if (topRank(manager.grants) >= 4) return true;
  return manager.grants.some(
    (g) =>
      rankOf(g.role) >= 2 &&
      (g.scope === "tenant" ||
        (unit.scope !== "tenant" &&
          g.branchId === unit.branchId &&
          (g.scope === "branch" || (g.scope === "department" && unit.departmentId !== null && g.departmentId === unit.departmentId)))),
  );
}

/** Whether the manager stands above another member, with every place of that member inside the manager's parts. */
export function reaches(manager: Manager, memberId: string, member: Position) {
  if (memberId === manager.id) return false;
  if (isOwner(manager)) return true;
  const rank = topRank(manager.grants);
  if (rank < 2 || topRank(member.grants) >= rank) return false;
  return [...member.grants, ...member.placements].every((unit) => managesUnit(manager, unit));
}

/** Whether the manager may change a member's roles and placements: those they reach, and an owner their own. */
export const managesMember = (manager: Manager, memberId: string, member: Position) =>
  reaches(manager, memberId, member) || (memberId === manager.id && isOwner(manager));

/** A key that another key already includes: whoever reads every branch, or a whole branch, reads its departments. */
const WIDER: Record<string, string[]> = {
  VIEW_BRANCH_DATA: ["VIEW_ALL_BRANCHES"],
  VIEW_DEPARTMENT_RECORDS: ["VIEW_ALL_BRANCHES", "VIEW_BRANCH_DATA"],
  VIEW_DEPARTMENT_QUEUE: ["VIEW_ALL_BRANCHES", "VIEW_BRANCH_DATA"],
};

const includesKey = (keys: ReadonlySet<string>, key: string) => keys.has(key) || (WIDER[key] ?? []).some((wider) => keys.has(wider));

/**
 * Whether the manager may give someone a key (app.caller_covers_key): one they hold, one a wider key of theirs includes,
 * or, for whoever runs the whole company, one that no role carries and so nobody could hold first.
 */
export const coversKey = (manager: Manager, keys: ReadonlySet<string>, carried: ReadonlySet<string>, key: string) =>
  includesKey(keys, key) || (!carried.has(key) && topRank(manager.grants) >= 4);

/** Whether the manager may grant or end a role: one below theirs, with no permission they do not hold themselves. */
export function managesRole(manager: Manager, keys: ReadonlySet<string>, role: { code: string; keys: string[] }) {
  if (!isOwner(manager) && (role.code === "owner" || role.code === "system_administrator" || rankOf(role.code) >= topRank(manager.grants))) return false;
  return role.keys.every((key) => includesKey(keys, key));
}
