"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  addHoliday,
  assignRole,
  createBranch,
  createDepartment,
  createMember,
  endPlacement,
  handOverWork,
  placeMember,
  removeHoliday,
  revokeRole,
  saveBranchHours,
  setStructureActive,
  updateBranch,
  updateDepartment,
  updateMember,
  userSecurity,
} from "@/app/actions/admin";
import { codeLabel } from "@/components/crm/display";
import { Check, CodeSelect, ReasonField, WriteAlert } from "@/components/crm/write-forms";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@/components/ui/native-select";
import { hoursField, type HoursPeriod, type SecurityAction } from "@/lib/crm-forms";

// FE-9: the company admin forms. Each posts to its own action in app/actions/admin.ts, which writes through the RPC as
// the signed-in user, so the database decides every key, tenant and code; a form shows only to the holder of its key,
// which spares a refusal but is not the control.

/** The branches and departments a form may name; `whole` where the viewer may also name the branch itself. */
type Structure = { id: string; name: string; whole: boolean; departments: { id: string; name: string }[] }[];

const FORM = "surface p-4 sm:p-6";

function Hidden({ since, userId }: { since?: string; userId?: string }) {
  const locale = useLocale();
  return (
    <>
      <input type="hidden" name="locale" value={locale} />
      {since ? <input type="hidden" name="since" value={since} /> : null}
      {userId ? <input type="hidden" name="userId" value={userId} /> : null}
    </>
  );
}

/** A new member (create_tenant_user): name and email, the email being the one they will sign in with. */
export function MemberForm({ since }: { since: string }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(createMember, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("newMember")} className={FORM}>
      <Hidden since={since} />
      <FieldGroup>
        <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("memberDuplicate") : undefined} />
        <Field>
          <FieldLabel htmlFor="fullName">{t("fullName")}</FieldLabel>
          <Input id="fullName" name="fullName" maxLength={200} required autoComplete="off" defaultValue={v?.fullName} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
            <Input id="email" name="email" type="email" maxLength={254} required dir="ltr" autoComplete="off" spellCheck={false} aria-describedby="email-hint" defaultValue={v?.email} />
            <FieldDescription id="email-hint">{t("emailHint")}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="phone">{t("phone")}</FieldLabel>
            <Input id="phone" name="phone" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.phone} />
          </Field>
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("createMember")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** A role over the company, one branch or one department (assign_user_role). Platform scope is never offered here. */
export function RoleAssignForm({ userId, since, roles, structure, wholeCompany }: { userId: string; since: string; roles: string[]; structure: Structure; wholeCompany: boolean }) {
  const t = useTranslations("Admin");
  const s = useTranslations("Settings");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(assignRole, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("assignRole")} className="flex flex-col gap-4">
      <Hidden since={since} userId={userId} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="role">{t("role")}</FieldLabel>
            <NativeSelect id="role" name="role" required defaultValue={v?.role ?? ""} className="w-full">
              <NativeSelectOption value="" disabled>
                {c("choose")}
              </NativeSelectOption>
              {roles.map((r) => (
                <NativeSelectOption key={r} value={r}>
                  {codeLabel(s, "role", r)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="scope">{t("scope")}</FieldLabel>
            <NativeSelect id="scope" name="scope" required defaultValue={v?.scope ?? (wholeCompany ? "tenant" : "")} className="w-full" aria-describedby="scope-hint">
              {wholeCompany ? (
                <NativeSelectOption value="tenant">{t("scopeTenant")}</NativeSelectOption>
              ) : (
                <NativeSelectOption value="" disabled>
                  {c("choose")}
                </NativeSelectOption>
              )}
              {structure.map((b) => (
                <NativeSelectOptGroup key={b.id} label={b.name}>
                  {b.whole ? <NativeSelectOption value={`branch:${b.id}`}>{t("scopeBranch", { branch: b.name })}</NativeSelectOption> : null}
                  {b.departments.map((d) => (
                    <NativeSelectOption key={d.id} value={`department:${d.id}`}>
                      {t("scopeDepartment", { branch: b.name, department: d.name })}
                    </NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              ))}
            </NativeSelect>
            <FieldDescription id="scope-hint">{t("scopeHint")}</FieldDescription>
          </Field>
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("grant")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** Ending one live role or one open placement (revoke_user_role, end_user_branch); both stay on record with their end. */
export function EndForm({ of, userId, assignmentId, label }: { of: "role" | "placement"; userId: string; assignmentId: string; label: string }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(of === "role" ? revokeRole : endPlacement, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={of === "role" ? t("revokeLabel", { role: label }) : t("endPlacementLabel", { place: label })} className="flex flex-col items-start gap-2">
      <Hidden userId={userId} />
      <input type="hidden" name="assignmentId" value={assignmentId} />
      <WriteAlert error={state?.error} />
      <Button type="submit" variant="outline" size="sm" disabled={!hydrated || pending}>
        {pending ? c("pending") : t("revoke")}
      </Button>
    </form>
  );
}

/** A member's open work, all of it, to one colleague (hand_over_work). */
export function HandoverForm({ userId, colleagues }: { userId: string; colleagues: { id: string; name: string }[] }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(handOverWork, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("handover")} className="w-full max-w-lg">
      <Hidden userId={userId} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <Field>
          <FieldLabel htmlFor="toUserId">{t("handoverTo")}</FieldLabel>
          <NativeSelect id="toUserId" name="toUserId" required defaultValue={v?.toUserId ?? ""} className="w-full">
            <NativeSelectOption value="" disabled>
              {c("choose")}
            </NativeSelectOption>
            {colleagues.map((m) => (
              <NativeSelectOption key={m.id} value={m.id}>
                {m.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <ReasonField id="handover-reason" label={t("handoverReason")} required value={v?.reason} />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("handoverSave")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/**
 * One account-control button (userSecurity): suspend or unsuspend, a password-reset email, a TOTP reset, or the invitation. The database
 * decides whether this member is below the viewer in the chart; the button only spares an obvious refusal. Suspending and
 * lifting a suspension take a short note, which the activity log keeps.
 */
export function AccountSecurityForm({ userId, action }: { userId: string; action: SecurityAction }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, formAction, pending] = useActionState(userSecurity, undefined);
  const hydrated = useHydrated();
  const label = { suspend: t("suspend"), unsuspend: t("unsuspend"), reset_password: t("resetPassword"), reset_mfa: t("resetMfa"), invite: t("invite") }[action];
  const noted = action === "suspend" || action === "unsuspend";
  return (
    <form action={formAction} aria-label={label} className={noted ? "flex basis-full flex-col items-start gap-2" : "flex flex-col items-start gap-2"}>
      <Hidden userId={userId} />
      <input type="hidden" name="action" value={action} />
      {state && "error" in state ? (
        <Alert variant="destructive">
          <AlertDescription data-error={state.error}>{t(`securityError.${state.error}`)}</AlertDescription>
        </Alert>
      ) : null}
      {state && "done" in state ? (
        <p role="status" className="text-sm text-muted-foreground">
          {state.done === "reset_password" ? t("resetPasswordDone") : state.done === "invite" ? t("inviteDone") : t("resetMfaDone")}
        </p>
      ) : null}
      {noted ? (
        <div className="w-full max-w-lg">
          <ReasonField id={`${action}-reason`} label={t("securityReason")} hint={t("securityReasonHint")} value={state && "error" in state ? state.values.reason : undefined} />
        </div>
      ) : null}
      <Button type="submit" variant={action === "suspend" ? "destructive" : "outline"} size="sm" disabled={!hydrated || pending}>
        {pending ? c("pending") : label}
      </Button>
    </form>
  );
}

/** A placement in a branch or one of its departments (assign_user_branch); a new primary replaces the open one. */
export function PlacementForm({ userId, since, structure, transferTypes }: { userId: string; since: string; structure: Structure; transferTypes: string[] }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(placeMember, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("placeMember")} className="flex flex-col gap-4">
      <Hidden since={since} userId={userId} />
      <FieldGroup>
        <WriteAlert error={state?.error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="place">{t("place")}</FieldLabel>
            <NativeSelect id="place" name="place" required defaultValue={v?.place ?? ""} className="w-full">
              <NativeSelectOption value="" disabled>
                {c("choose")}
              </NativeSelectOption>
              {structure.map((b) => (
                <NativeSelectOptGroup key={b.id} label={b.name}>
                  {b.whole ? <NativeSelectOption value={b.id}>{t("wholeBranch", { branch: b.name })}</NativeSelectOption> : null}
                  {b.departments.map((d) => (
                    <NativeSelectOption key={d.id} value={`${b.id}|${d.id}`}>
                      {t("scopeDepartment", { branch: b.name, department: d.name })}
                    </NativeSelectOption>
                  ))}
                </NativeSelectOptGroup>
              ))}
            </NativeSelect>
          </Field>
          <CodeSelect id="transferType" label={t("transferType")} group="transferType" codes={transferTypes} value={v?.transferType} empty={t("noTransfer")} />
        </div>
        <Check id="primary" label={t("primaryPlacement")} hint={t("primaryHint")} defaultChecked={v ? v.primary === "on" : true} />
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("place")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** A new branch (create_branch); its short name is unique in the company. */
export function BranchForm({ since }: { since: string }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(createBranch, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("newBranch")} className={FORM}>
      <Hidden since={since} />
      <FieldGroup>
        <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("branchDuplicate") : undefined} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="branchName">{t("branchName")}</FieldLabel>
            <Input id="branchName" name="branchName" maxLength={200} required autoComplete="off" defaultValue={v?.branchName} />
          </Field>
          <Field>
            <FieldLabel htmlFor="slug">{t("slug")}</FieldLabel>
            <Input
              id="slug"
              name="slug"
              maxLength={60}
              required
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              aria-describedby="slug-hint"
              defaultValue={v?.slug}
            />
            <FieldDescription id="slug-hint">{t("slugHint")}</FieldDescription>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="phone">{t("phone")}</FieldLabel>
            <Input id="phone" name="phone" type="tel" maxLength={40} dir="ltr" autoComplete="off" defaultValue={v?.phone} />
          </Field>
          <Field>
            <FieldLabel htmlFor="address">{t("address")}</FieldLabel>
            <Input id="address" name="address" maxLength={500} autoComplete="off" defaultValue={v?.address} />
          </Field>
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("createBranch")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** A new department in an active branch (create_department); its name is unique among the branch's active ones. */
export function DepartmentForm({ since, branches, departmentTypes }: { since: string; branches: { id: string; name: string }[]; departmentTypes: string[] }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(createDepartment, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("newDepartment")} className="flex flex-col gap-4">
      <Hidden since={since} />
      <FieldGroup>
        <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("departmentDuplicate") : undefined} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="branchId">{t("branch")}</FieldLabel>
            <NativeSelect id="branchId" name="branchId" required defaultValue={v?.branchId ?? ""} className="w-full">
              <NativeSelectOption value="" disabled>
                {c("choose")}
              </NativeSelectOption>
              {branches.map((b) => (
                <NativeSelectOption key={b.id} value={b.id}>
                  {b.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <CodeSelect id="departmentType" label={t("departmentType")} group="departmentType" codes={departmentTypes} required value={v?.departmentType} />
          <Field>
            <FieldLabel htmlFor="departmentName">{t("departmentName")}</FieldLabel>
            <Input id="departmentName" name="departmentName" maxLength={200} required autoComplete="off" defaultValue={v?.departmentName} />
          </Field>
        </div>
        <Button type="submit" disabled={!hydrated || pending} className="w-fit">
          {pending ? c("pending") : t("createDepartment")}
        </Button>
      </FieldGroup>
    </form>
  );
}

/** A member's name and phone (update_tenant_user). */
export function MemberEditForm({ userId, fullName, phone }: { userId: string; fullName: string; phone: string | null }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(updateMember, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("editMember")} className="flex flex-col gap-4">
      <Hidden userId={userId} />
      <WriteAlert error={state?.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="fullName">{t("fullName")}</FieldLabel>
          <Input id="fullName" name="fullName" maxLength={200} required autoComplete="off" defaultValue={v?.fullName ?? fullName} />
        </Field>
        <Field>
          <FieldLabel htmlFor="phone">{t("phone")}</FieldLabel>
          <Input id="phone" name="phone" type="tel" maxLength={40} dir="ltr" autoComplete="off" aria-describedby="phone-hint" defaultValue={v?.phone ?? phone ?? ""} />
          <FieldDescription id="phone-hint">{t("keepHint")}</FieldDescription>
        </Field>
      </div>
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("saveChanges")}
      </Button>
    </form>
  );
}

/** A branch's name, phone and address (update_branch). One page holds one form per branch, so each id ends in the branch's. */
export function BranchEditForm({ branch }: { branch: { id: string; name: string; primary_phone: string | null; address: string | null } }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(updateBranch, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const at = (field: string) => `${field}-${branch.id}`;
  return (
    <form action={action} aria-label={t("editNamed", { name: branch.name })} className="flex flex-col gap-4">
      <Hidden />
      <input type="hidden" name="branchId" value={branch.id} />
      <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("branchDuplicate") : undefined} />
      <Field>
        <FieldLabel htmlFor={at("branchName")}>{t("branchName")}</FieldLabel>
        <Input id={at("branchName")} name="branchName" maxLength={200} required autoComplete="off" defaultValue={v?.branchName ?? branch.name} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={at("phone")}>{t("phone")}</FieldLabel>
          <Input id={at("phone")} name="phone" type="tel" maxLength={40} dir="ltr" autoComplete="off" aria-describedby={at("keep")} defaultValue={v?.phone ?? branch.primary_phone ?? ""} />
        </Field>
        <Field>
          <FieldLabel htmlFor={at("address")}>{t("address")}</FieldLabel>
          <Input id={at("address")} name="address" maxLength={500} autoComplete="off" aria-describedby={at("keep")} defaultValue={v?.address ?? branch.address ?? ""} />
        </Field>
      </div>
      <FieldDescription id={at("keep")}>{t("keepHint")}</FieldDescription>
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("saveChanges")}
      </Button>
    </form>
  );
}

/**
 * A branch's opening hours, one group per day in the order of the week. Two shifts a day are offered, more where the
 * branch already has them; a day left blank is closed, and "no fixed hours" clears the set, so the lead clock always runs.
 * `always` is how the branch stands now: a branch that is only marked closed has no period and is not always running.
 */
export function BranchHoursForm({ branch, days, periods, always }: { branch: { id: string; name: string }; days: { day: number; label: string }[]; periods: HoursPeriod[]; always: boolean }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(saveBranchHours, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const at = (field: string) => `${field}-${branch.id}`;
  return (
    <form action={action} aria-label={t("hoursNamed", { name: branch.name })} className="flex flex-col gap-4">
      <Hidden />
      <input type="hidden" name="branchId" value={branch.id} />
      <WriteAlert error={state?.error} message={state?.error === "invalid" ? t("hoursInvalid") : undefined} />
      <FieldDescription>{t("hoursHint")}</FieldDescription>
      <Check id={at("always")} name="always" label={t("hoursAlways")} defaultChecked={v ? v.always === "on" : always} />
      {days.map(({ day, label }) => {
        const own = periods.filter((p) => p.day === day);
        const shifts = Math.max(2, own.length);
        return (
          <fieldset key={day} className="flex flex-col gap-2 rounded-lg border p-3">
            <legend className="px-1 text-sm font-medium">{label}</legend>
            {Array.from({ length: shifts }, (_, n) => (
              <div key={hoursField(day, n, "opens")} className="grid grid-cols-2 gap-3">
                {(["opens", "closes"] as const).map((edge) => {
                  const name = hoursField(day, n, edge);
                  const first = edge === "opens" ? "hoursOpens" : "hoursCloses";
                  const later = edge === "opens" ? "hoursOpensShift" : "hoursClosesShift";
                  const value = v?.[name] ?? own[n]?.[edge] ?? "";
                  return (
                    <Field key={name}>
                      <FieldLabel htmlFor={at(name)}>{n === 0 ? t(first) : t(later, { n: n + 1 })}</FieldLabel>
                      <Input id={at(name)} name={name} type="time" step={value.length > 5 ? 1 : undefined} dir="ltr" defaultValue={value} />
                    </Field>
                  );
                })}
              </div>
            ))}
          </fieldset>
        );
      })}
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("saveChanges")}
      </Button>
    </form>
  );
}

/** A holiday of the whole company, or of one branch. */
export function HolidayForm({ branches }: { branches: { id: string; name: string }[] }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(addHoliday, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  return (
    <form action={action} aria-label={t("holidayAdd")} className="flex flex-col gap-4">
      <Hidden />
      <WriteAlert error={state?.error} message={state?.error === "invalid" ? t("holidayInvalid") : undefined} />
      <Field>
        <FieldLabel htmlFor="holidayName">{t("holidayName")}</FieldLabel>
        <Input id="holidayName" name="holidayName" maxLength={120} required autoComplete="off" defaultValue={v?.holidayName} />
      </Field>
      <Field>
        <FieldLabel htmlFor="holidayDate">{t("holidayDate")}</FieldLabel>
        <Input id="holidayDate" name="holidayDate" type="date" required dir="ltr" defaultValue={v?.holidayDate} />
      </Field>
      <Field>
        <FieldLabel htmlFor="holidayBranch">{t("holidayWhere")}</FieldLabel>
        <NativeSelect id="holidayBranch" name="holidayBranch" defaultValue={v?.holidayBranch ?? ""}>
          <NativeSelectOption value="">{t("holidayWholeCompany")}</NativeSelectOption>
          {branches.map((b) => (
            <NativeSelectOption key={b.id} value={b.id}>
              {b.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Check id="recurring" label={t("holidayYearly")} defaultChecked={v?.recurring === "on"} />
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("holidayAdd")}
      </Button>
    </form>
  );
}

/** Takes one holiday off the list. */
export function HolidayRemoveForm({ id, name }: { id: string; name: string }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(removeHoliday, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} className="flex flex-col items-start gap-2">
      <Hidden />
      <input type="hidden" name="holidayId" value={id} />
      <WriteAlert error={state?.error} />
      <Button type="submit" variant="outline" size="sm" aria-label={t("holidayRemoveNamed", { name })} disabled={!hydrated || pending}>
        {pending ? c("pending") : t("holidayRemove")}
      </Button>
    </form>
  );
}

/** A department's name and type (update_department), one form per department as above. */
export function DepartmentEditForm({ department, departmentTypes }: { department: { id: string; name: string; department_type_code: string }; departmentTypes: string[] }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(updateDepartment, undefined);
  const hydrated = useHydrated();
  const v = state?.values;
  const at = (field: string) => `${field}-${department.id}`;
  return (
    <form action={action} aria-label={t("editNamed", { name: department.name })} className="flex flex-col gap-4">
      <Hidden />
      <input type="hidden" name="departmentId" value={department.id} />
      <WriteAlert error={state?.error} message={state?.error === "duplicate" ? t("departmentDuplicate") : undefined} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={at("departmentName")}>{t("departmentName")}</FieldLabel>
          <Input id={at("departmentName")} name="departmentName" maxLength={200} required autoComplete="off" defaultValue={v?.departmentName ?? department.name} />
        </Field>
        <CodeSelect
          id={at("departmentType")}
          name="departmentType"
          label={t("departmentType")}
          group="departmentType"
          codes={departmentTypes}
          required
          value={v?.departmentType ?? department.department_type_code}
        />
      </div>
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("saveChanges")}
      </Button>
    </form>
  );
}

/** Closing or reopening a branch or department, with what that changes said beside the button. */
export function StructureActiveForm({ kind, id, name, active }: { kind: "branch" | "department"; id: string; name: string; active: boolean }) {
  const t = useTranslations("Admin");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(setStructureActive, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t(active ? "closeNamed" : "reopenNamed", { name })} className="flex flex-col items-start gap-3 border-t pt-4">
      <Hidden />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="active" value={String(!active)} />
      <WriteAlert error={state?.error} />
      <p className="text-sm text-muted-foreground">{active ? t(kind === "branch" ? "closeBranchHint" : "closeDepartmentHint") : t("reopenHint")}</p>
      <Button type="submit" variant={active ? "destructive" : "outline"} size="sm" disabled={!hydrated || pending}>
        {pending ? c("pending") : t(active ? "close" : "reopen")}
      </Button>
    </form>
  );
}
