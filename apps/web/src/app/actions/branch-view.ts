"use server";

import { cookies } from "next/headers";
import { BRANCH_VIEW_COOKIE, getBranchChoices } from "@/lib/branch-view";

/** Narrow the lists and figures to one branch, or show all again (""); anything not offered to the caller is ignored. */
export async function setBranchView(branchId: string) {
  const jar = await cookies();
  if (branchId === "") jar.delete(BRANCH_VIEW_COOKIE);
  else if ((await getBranchChoices()).some((b) => b.id === branchId)) jar.set(BRANCH_VIEW_COOKIE, branchId, { httpOnly: true, sameSite: "lax", path: "/" });
}
