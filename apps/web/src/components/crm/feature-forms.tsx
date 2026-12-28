"use client";

import { ChevronRight } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { type FormEvent, type ReactNode, useState } from "react";
import { addFeatureGroup, type FeatureState, removeFeatureGroup, saveCompanyFeatures, saveFeatureGroup, saveMemberFeatures } from "@/app/actions/admin";
import { Surface } from "@/components/app/page";
import { TICK, WriteAlert } from "@/components/crm/write-forms";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useActionState } from "@/hooks/use-action-state";
import { useHydrated } from "@/hooks/use-hydrated";
import { Link } from "@/i18n/navigation";
import { byGroup, type Feature, type FeatureGroup, featureLabel, groupLabel } from "@/lib/features";
import { cn } from "cn";

// Who can use what (F4): the ticks for people, for the whole company and for one group, each one form with one Save.
// Only the ticks that changed are sent, and the database decides every one of them.

const FORM = "surface p-4 sm:p-6";

/** The two forms that open another page post the locale to stay in. */
const LocaleField = () => <input type="hidden" name="locale" value={useLocale()} />;

type SaveTicks = (state: FeatureState, formData: FormData) => Promise<FeatureState>;

/** The ticks of one form: what the database holds, plus what was changed here (or proposed) and is not saved yet. */
function useTicks(save: SaveTicks, isHeld: (id: string) => boolean, proposed: ReadonlyMap<string, boolean> = new Map()) {
  const [state, action, pending] = useActionState(save, undefined);
  const [answered, setAnswered] = useState(state);
  const [wanted, setWanted] = useState(proposed);
  const [touched, setTouched] = useState(false);
  if (state !== answered) {
    setAnswered(state);
    if (state && "saved" in state) {
      setWanted(new Map());
      setTouched(false);
    }
  }
  const isOn = (id: string) => wanted.get(id) ?? isHeld(id);
  const set = (ids: readonly string[], on: boolean) => setWanted((was) => new Map([...was, ...ids.map((id) => [id, on] as const)]));
  const changes = [...wanted].filter(([id, on]) => on !== isHeld(id));
  const form = {
    action,
    onInput: () => setTouched(true),
    // React empties a form after its action; here that would undo the ticks a refused save has to keep.
    onReset: (e: FormEvent) => e.preventDefault(),
  };
  return { state, pending, touched, isOn, set, changes, form };
}
type Ticks = ReturnType<typeof useTicks>;

/** The changed ticks as posted, how many there are, the answer to the last save, and Save, kept in view. */
function SaveBar({ ticks, label, always = false }: { ticks: Ticks; label?: string; always?: boolean }) {
  const t = useTranslations("Features");
  const c = useTranslations("Crm.write");
  const hydrated = useHydrated();
  const { state, changes, pending, touched } = ticks;
  const refused = state && "error" in state ? state : undefined;
  const isSaved = state !== undefined && "saved" in state && changes.length === 0 && !touched;
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 flex flex-col gap-3 rounded-lg border pinned p-3 shadow-md md:bottom-4">
      {changes.map(([id, on]) => (
        <input key={id} type="hidden" name="change" value={`${id}:${on ? "on" : "off"}`} />
      ))}
      <WriteAlert error={refused?.error} message={refused?.partly ? t("partly") : undefined} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted-foreground">
          {isSaved ? t("saved") : t("changes", { count: changes.length })}
        </p>
        <Button type="submit" disabled={!hydrated || pending || (!always && changes.length === 0)}>
          {pending ? c("pending") : (label ?? t("save"))}
        </Button>
      </div>
    </div>
  );
}

/** One tick for several: on when all are, half when some are; it changes every one of `ids`. */
function GroupTick({ ticks, ids, shown, label }: { ticks: Ticks; ids: string[]; shown: string[]; label: string }) {
  const on = shown.filter(ticks.isOn).length;
  const isMixed = on > 0 && on < shown.length;
  return (
    <input
      type="checkbox"
      aria-label={label}
      className={TICK}
      checked={on > 0 && on === shown.length}
      ref={(box) => {
        if (box) box.indeterminate = isMixed;
      }}
      disabled={ids.length === 0}
      onChange={() => ticks.set(ids, !ids.every(ticks.isOn))}
    />
  );
}

const useNote = () => {
  const t = useTranslations();
  return (f: { planAllows: boolean; isOn: boolean }) => (!f.planAllows ? t("Admin.notInPlan") : !f.isOn ? t("Features.offForCompany") : null);
};

export type MemberTicks = { id: string; name: string; reached: boolean; on: string[] };

/** People side by side: a row per group with one tick each, opened to its single features. */
export function MemberFeaturesForm({ members, features, groups }: { members: MemberTicks[]; features: (Feature & { mayChange: boolean })[]; groups: FeatureGroup[] }) {
  const m = useTranslations();
  const t = useTranslations("Features");
  const note = useNote();
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const held = new Set(members.flatMap((u) => u.on.map((key) => `${u.id}:${key}`)));
  const ticks = useTicks(saveMemberFeatures, (id) => held.has(id));
  const toggle = (code: string) =>
    setOpen((was) => {
      const next = new Set(was);
      if (!next.delete(code)) next.add(code);
      return next;
    });
  const HEAD = "sticky start-0 z-[1] pinned p-3 text-start";
  return (
    <form {...ticks.form} aria-label={t("table")} className="flex flex-col gap-4">
      <Surface
        role="region"
        aria-label={t("table")}
        tabIndex={0}
        className="overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th scope="col" className={cn(HEAD, "min-w-44 font-medium")}>
                {t("feature")}
              </th>
              {members.map((u) => (
                <th key={u.id} scope="col" className="min-w-24 p-3 text-center align-bottom font-medium">
                  <Link href={`/app/admin/users/${u.id}`} className="underline-offset-4 hover:underline">
                    {u.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          {byGroup(features, groups).map(({ code, rows }) => {
            const group = groupLabel(groups, m, code);
            const isOpen = open.has(code);
            return (
              <tbody key={code} data-group={code} className="border-b last:border-b-0">
                <tr className="bg-muted/30">
                  <th scope="row" className={cn(HEAD, "p-0 font-semibold")}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-label={t("open", { group })}
                      onClick={() => toggle(code)}
                      className="flex min-h-11 w-full items-center gap-2 p-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
                    >
                      <ChevronRight aria-hidden className={cn("size-4 shrink-0 transition-transform", isOpen ? "rotate-90" : "rtl:rotate-180")} />
                      {group}
                    </button>
                  </th>
                  {members.map((u) => (
                    <td key={u.id} className="p-3 text-center align-middle">
                      <GroupTick
                        ticks={ticks}
                        shown={rows.map((f) => `${u.id}:${f.key}`)}
                        ids={u.reached ? rows.filter((f) => f.mayChange).map((f) => `${u.id}:${f.key}`) : []}
                        label={t("groupCell", { group, name: u.name })}
                      />
                    </td>
                  ))}
                </tr>
                {isOpen
                  ? rows.map((f) => {
                      const feature = featureLabel(m, f.key);
                      const why = note(f);
                      return (
                        <tr key={f.key} data-permission={f.key} className="border-t">
                          <th scope="row" className={cn(HEAD, "ps-9 font-normal")}>
                            {feature}
                            {why ? <span className="block text-xs text-muted-foreground">{why}</span> : null}
                          </th>
                          {members.map((u) => {
                            const id = `${u.id}:${f.key}`;
                            return (
                              <td key={u.id} className="p-3 text-center align-middle">
                                <input
                                  type="checkbox"
                                  className={TICK}
                                  aria-label={t("cell", { feature, name: u.name })}
                                  checked={ticks.isOn(id)}
                                  disabled={!u.reached || !f.mayChange}
                                  onChange={(e) => ticks.set([id], e.target.checked)}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  : null}
              </tbody>
            );
          })}
        </table>
      </Surface>
      <SaveBar ticks={ticks} />
    </form>
  );
}

/** One feature as a labelled tick with a short note beside it. */
function FeatureTick({ ticks, id, value, label, note, disabled, checked }: { ticks: Ticks; id: string; value: string; label: string; note: ReactNode; disabled: boolean; checked?: boolean }) {
  return (
    <li data-permission={value} className="flex flex-wrap items-center justify-between gap-x-3">
      <label className={cn("flex min-h-11 items-center gap-3", disabled ? "" : "cursor-pointer")}>
        <input type="checkbox" value={value} className={TICK} checked={checked ?? ticks.isOn(id)} disabled={disabled} onChange={(e) => ticks.set([id], e.target.checked)} />
        {label}
      </label>
      {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
    </li>
  );
}

/** What the whole company uses: a feature switched off here is off for everyone, whatever their role. */
export function CompanyFeaturesForm({ features, groups }: { features: Feature[]; groups: FeatureGroup[] }) {
  const m = useTranslations();
  const t = useTranslations("Features");
  const on = new Set(features.filter((f) => f.isOn).map((f) => f.key));
  const ticks = useTicks(saveCompanyFeatures, (key) => on.has(key));
  return (
    <form {...ticks.form} aria-label={t("company")} className="flex flex-col gap-4">
      <div className="grid gap-3 md:grid-cols-2">
        {byGroup(features, groups).map(({ code, rows }) => {
          const group = groupLabel(groups, m, code);
          return (
            <Surface key={code} data-group={code} className="p-4">
              <div className="mb-2 flex items-center gap-3 border-b pb-3">
                <GroupTick
                  ticks={ticks}
                  shown={rows.map((f) => f.key)}
                  ids={rows.filter((f) => f.planAllows && f.canSwitchOff).map((f) => f.key)}
                  label={t("allOf", { group })}
                />
                <h2 className="text-sm font-semibold">{group}</h2>
              </div>
              <ul className="flex flex-col text-sm">
                {rows.map((f) => (
                  <FeatureTick
                    key={f.key}
                    ticks={ticks}
                    id={f.key}
                    value={f.key}
                    label={featureLabel(m, f.key)}
                    disabled={!f.canSwitchOff || !f.planAllows}
                    note={!f.planAllows ? m("Admin.notInPlan") : f.canSwitchOff ? null : t("alwaysOn")}
                  />
                ))}
              </ul>
            </Surface>
          );
        })}
      </div>
      <SaveBar ticks={ticks} />
    </form>
  );
}

function GroupFields({ id, name, sortOrder }: { id: string; name?: string; sortOrder: string | number }) {
  const t = useTranslations("Features");
  return (
    <FieldGroup className="grid gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>{t("groupName")}</FieldLabel>
        <Input id={`${id}-name`} name="name" defaultValue={name} maxLength={60} required />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-order`}>{t("groupOrder")}</FieldLabel>
        <Input id={`${id}-order`} name="sortOrder" type="number" min={0} max={1000} step={1} defaultValue={sortOrder} required />
      </Field>
    </FieldGroup>
  );
}

/** One group: its name, its place, and which features are listed in it. Moving a feature changes nobody's access. */
export function FeatureGroupForm({ group, features, groups }: { group: FeatureGroup; features: Feature[]; groups: FeatureGroup[] }) {
  const m = useTranslations();
  const t = useTranslations("Features");
  const inside = new Set(features.filter((f) => f.group === group.code).map((f) => f.key));
  const ticks = useTicks(saveFeatureGroup, (key) => inside.has(key));
  const name = groupLabel(groups, m, group.code);
  const rows = [...features.filter((f) => inside.has(f.key)), ...byGroup(features, groups).flatMap((g) => g.rows.filter((f) => !inside.has(f.key)))];
  return (
    <form {...ticks.form} aria-label={t("editGroup", { group: name })} className={cn(FORM, "flex flex-col gap-5")}>
      <input type="hidden" name="code" value={group.code} />
      {group.isBuiltIn ? <input type="hidden" name="shown" value={groupLabel([], m, group.code)} /> : null}
      <GroupFields id="group" name={name} sortOrder={group.sortOrder} />
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">{t("inGroup")}</legend>
        <ul className="grid gap-x-6 text-sm md:grid-cols-2">
          {rows.map((f) => {
            const isHome = f.builtIn === group.code && inside.has(f.key);
            return (
              <FeatureTick
                key={f.key}
                ticks={ticks}
                id={f.key}
                value={f.key}
                label={featureLabel(m, f.key)}
                disabled={isHome}
                note={isHome ? t("homeGroup") : inside.has(f.key) ? null : t("nowIn", { group: groupLabel(groups, m, f.group) })}
              />
            );
          })}
        </ul>
      </fieldset>
      <SaveBar ticks={ticks} always />
    </form>
  );
}

export function NewGroupForm({ sortOrder }: { sortOrder: number }) {
  const t = useTranslations("Features");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(addFeatureGroup, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("newGroup")} className={cn(FORM, "flex flex-col gap-4")}>
      <LocaleField />
      <h2 className="font-semibold">{t("newGroup")}</h2>
      <WriteAlert error={state?.error} />
      <GroupFields id="new-group" name={state?.values.name} sortOrder={state?.values.sortOrder ?? sortOrder} />
      <Button type="submit" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("addGroup")}
      </Button>
    </form>
  );
}

/** Takes a company's own group away; the hint says what happens to its features. */
export function RemoveGroupForm({ code }: { code: string }) {
  const t = useTranslations("Features");
  const c = useTranslations("Crm.write");
  const [state, action, pending] = useActionState(removeFeatureGroup, undefined);
  const hydrated = useHydrated();
  return (
    <form action={action} aria-label={t("removeGroup")} className={cn(FORM, "flex flex-col gap-3")}>
      <LocaleField />
      <input type="hidden" name="code" value={code} />
      <WriteAlert error={state?.error} />
      <p className="text-sm text-muted-foreground">{t("removeHint")}</p>
      <Button type="submit" variant="outline" disabled={!hydrated || pending} className="w-fit">
        {pending ? c("pending") : t("removeGroup")}
      </Button>
    </form>
  );
}

export type PermissionRow = {
  key: string;
  group: string;
  effective: boolean;
  fromRole: boolean;
  grant: boolean;
  deny: boolean;
  planAllows: boolean;
  companyOff: boolean;
  mayChange: boolean;
};

/** Why a member can or cannot use a feature: what stops it first, then what gives it. */
function usePermissionStatus() {
  const m = useTranslations();
  return (p: PermissionRow) =>
    p.deny
      ? m("Admin.denied")
      : p.companyOff
        ? m("Features.offForCompany")
        : !p.planAllows
          ? m("Admin.notInPlan")
          : p.grant
            ? m("Admin.granted")
            : p.fromRole
              ? m("Admin.fromRole")
              : m("Admin.notAllowed");
}

/** Features by group with how each is held; `tick` draws the box of one that may be changed here. */
export function AccessList({ permissions, groups, tick }: { permissions: PermissionRow[]; groups: FeatureGroup[]; tick?: (p: PermissionRow, label: string) => ReactNode }) {
  const m = useTranslations();
  const status = usePermissionStatus();
  return (
    <div data-testid="member-permissions" className="grid gap-3 md:grid-cols-2">
      {byGroup(permissions, groups).map(({ code, rows }) => (
        <Surface key={code} className="p-4">
          <h3 className="mb-2 text-sm font-semibold">{groupLabel(groups, m, code)}</h3>
          <ul className="flex flex-col gap-1.5 text-xs">
            {rows.map((p) => {
              const label = featureLabel(m, p.key);
              return (
                <li key={p.key} data-permission={p.key} data-effective={p.effective} className="flex flex-wrap items-center justify-between gap-2">
                  {tick && p.mayChange ? tick(p, label) : <span className={p.effective ? "font-medium" : "text-muted-foreground line-through"}>{label}</span>}
                  <span className="text-muted-foreground">{status(p)}</span>
                </li>
              );
            })}
          </ul>
        </Surface>
      ))}
    </div>
  );
}

/** What a colleague can do now, offered for another member. */
type CopiedAccess = { name: string; keys: string[] };

/**
 * One member's features by group, each with how they hold it: ticks where the viewer may change them, plain text where
 * not, and no Save when nothing may be changed. `copied` is a colleague's access, marked for review and not yet saved.
 */
export function PermissionsForm({ userId, permissions, groups, copied }: { userId: string; permissions: PermissionRow[]; groups: FeatureGroup[]; copied?: CopiedAccess }) {
  const m = useTranslations();
  const t = useTranslations("Admin");
  const format = useFormatter();
  const held = new Set(permissions.filter((p) => p.effective).map((p) => `${userId}:${p.key}`));
  // What the colleague has and this member would still go without, since only someone who has a feature may give it.
  const notMarked = permissions.filter((p) => copied?.keys.includes(p.key) && !p.mayChange && !p.effective).map((p) => featureLabel(m, p.key));
  const proposed = new Map(copied ? permissions.filter((p) => p.mayChange).map((p) => [`${userId}:${p.key}`, copied.keys.includes(p.key)]) : []);
  const ticks = useTicks(saveMemberFeatures, (id) => held.has(id), proposed);
  const mayChange = permissions.some((p) => p.mayChange);
  if (!mayChange)
    return (
      <>
        <p className="text-sm text-muted-foreground">{t("permissionsIntro")}</p>
        <AccessList permissions={permissions} groups={groups} />
      </>
    );
  return (
    <form {...ticks.form} aria-label={t("savePermissions")} className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{t("permissionsEditIntro")}</p>
      {copied ? (
        <p data-testid="access-copied" className="text-sm font-medium">
          {t("accessCopied", { name: copied.name })}
          {notMarked.length > 0 ? ` ${t("accessNotMarked", { features: format.list(notMarked) })}` : null}
        </p>
      ) : null}
      <AccessList
        permissions={permissions}
        groups={groups}
        tick={(p, label) => {
          const id = `${userId}:${p.key}`;
          return (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
              <input type="checkbox" value={p.key} checked={ticks.isOn(id)} onChange={(e) => ticks.set([id], e.target.checked)} className={TICK} />
              {label}
            </label>
          );
        }}
      />
      <SaveBar ticks={ticks} label={t("savePermissions")} />
    </form>
  );
}
