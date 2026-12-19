import { Suspense } from "react";
import { getPermissionKeys } from "@/lib/dal";

type Props = { needs: string; children: React.ReactNode };

/** Offers an action only to a holder of its permission key, so nobody opens a form they cannot save; the database still decides. */
export function Allowed(props: Props) {
  return (
    <Suspense>
      <Held {...props} />
    </Suspense>
  );
}

async function Held({ needs, children }: Props) {
  return (await getPermissionKeys()).has(needs) ? children : null;
}
