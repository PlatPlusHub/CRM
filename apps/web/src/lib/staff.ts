import { isUuid, searchTerm } from "./crm-params";

/** Where a member stands: signed up and active, invited but not yet signed up, or switched off (which wins over both). */
export const STAFF_STATUSES = ["active", "invited", "inactive"] as const;
export type StaffStatus = (typeof STAFF_STATUSES)[number];

type Raw = string | string[] | undefined;
type Member = { fullName: string; email: string; isActive: boolean; invited: boolean; roles: readonly string[]; branch: { id: string; name: string } | null };
export type StaffFilter = { q: string; status: StaffStatus | null; role: string | null; branch: string | null };

export const staffStatus = (member: Pick<Member, "isActive" | "invited">): StaffStatus => (!member.isActive ? "inactive" : member.invited ? "invited" : "active");

/** The team list's filters from its URL; anything it does not know is no filter, never an error. */
export function staffFilter(query: { q?: Raw; status?: Raw; role?: Raw; branch?: Raw }): StaffFilter {
  return {
    q: searchTerm(query.q),
    status: STAFF_STATUSES.find((s) => s === query.status) ?? null,
    role: typeof query.role === "string" && /^[a-z][a-z0-9_]{0,59}$/.test(query.role) ? query.role : null,
    branch: typeof query.branch === "string" && isUuid(query.branch) ? query.branch : null,
  };
}

/** The members a filter leaves, in their own order; the text is looked for in the name and the email. */
export function filterStaff<T extends Member>(members: readonly T[], { q, status, role, branch }: StaffFilter): T[] {
  const text = q.toLowerCase();
  return members.filter(
    (m) =>
      (!text || m.fullName.toLowerCase().includes(text) || m.email.toLowerCase().includes(text)) &&
      (!status || staffStatus(m) === status) &&
      (!role || m.roles.includes(role)) &&
      (!branch || m.branch?.id === branch),
  );
}

/** The roles and branches the team really has, so a filter never offers an empty answer. */
export function staffChoices(members: readonly Member[]) {
  const branches = new Map(members.flatMap((m) => (m.branch ? [[m.branch.id, m.branch.name] as const] : [])));
  return {
    roles: [...new Set(members.flatMap((m) => m.roles))].sort(),
    branches: [...branches].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
  };
}
