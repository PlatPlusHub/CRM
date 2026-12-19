import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { listBranches } from "@/lib/crm";
import { isUuid } from "@/lib/crm-params";
import { getPermissionKeys } from "@/lib/dal";

/** The session cookie holding the branch chosen in the top bar (a branch id, no secret); none means every branch. */
export const BRANCH_VIEW_COOKIE = "branch";

/**
 * The branches the caller may switch between: the company's, for a holder of VIEW_ALL_BRANCHES where there is more than
 * one; none for everybody else, whose view RLS already limits to their placements.
 */
export const getBranchChoices = cache(async () => {
  if (!(await getPermissionKeys()).has("VIEW_ALL_BRANCHES")) return [];
  const branches = await listBranches();
  return branches.length > 1 ? branches.map(({ id, name, is_active }) => ({ id, name, isActive: is_active })) : [];
});

/**
 * The one branch the lists and figures are narrowed to, or null for all. It only narrows what is shown: RLS alone
 * decides what may be read, so a forged, foreign or stale cookie shows no more than no cookie.
 */
export const getBranchView = cache(async () => {
  const id = (await cookies()).get(BRANCH_VIEW_COOKIE)?.value;
  if (!id || !isUuid(id)) return null;
  return (await getBranchChoices()).find((b) => b.id === id) ?? null;
});
