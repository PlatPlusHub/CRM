"use client";

import {
  type Announcements,
  type CollisionDetection,
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type KeyboardCoordinateGetter,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { startTransition, useActionState, useId, useOptimistic, useState } from "react";
import { advanceBooking, advanceQuotation, type WriteState } from "@/app/actions/crm";
import { useHydrated } from "@/hooks/use-hydrated";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { WriteAlert } from "./write-forms";

/** One status as a column: its badge drawn by the server, its plain name for the screen reader, and the list link when more wait. */
export type BoardColumn = { status: string; name: string; badge: React.ReactNode; total: number; more: string | null };
/**
 * One record as a card. `targets` are the statuses this caller may move it to from the board (the move table and their
 * keys, already filtered by the server); the database still decides each move. `label` is the plain name read aloud.
 */
export type BoardCard = { id: string; status: string; label: string; href: string; targets: string[]; title: React.ReactNode; body: React.ReactNode };

type Move = { id: string; to: string };

/**
 * A pipeline as columns by status (Attio, Linear and Twenty boards): drag a card by its handle to a column its move
 * allows, by mouse, touch or keyboard (Space to lift, the arrow keys to pick a column, Space to drop, Escape to cancel).
 * The card moves at once and the move is sent through the same server action as the record page's buttons; a refusal
 * puts the card back and says why. The record link on every card is the single-pointer way to the same moves.
 */
export function Board({ kind, columns, cards }: { kind: "quotation" | "booking"; columns: BoardColumn[]; cards: BoardCard[] }) {
  const t = useTranslations("Board");
  const locale = useLocale();
  const id = useId();
  const hydrated = useHydrated();
  const [state, dispatch, pending] = useActionState<WriteState, FormData>(kind === "quotation" ? advanceQuotation : advanceBooking, undefined);
  const [placed, place] = useOptimistic(cards, (now: BoardCard[], move: Move) => now.map((c) => (c.id === move.id ? { ...c, status: move.to, targets: [] } : c)));
  const [active, setActive] = useState<BoardCard | null>(null);
  // A refusal shows until the next drag starts; a move that went through reloads the board instead of answering.
  const [seen, setSeen] = useState<WriteState>(undefined);
  const byId = new Map(placed.map((c) => [c.id, c]));
  const nameOf = new Map(columns.map((c) => [c.status, c.name]));
  const allowed = (card: BoardCard | undefined) => new Set(card ? [card.status, ...card.targets] : []);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: columnKeys(byId) }),
  );

  // Only the card's own column and the columns its moves reach can take it; the pointer must be inside one of them.
  const collide: CollisionDetection = (args) => {
    const open = allowed(byId.get(String(args.active.id)));
    const scoped = { ...args, droppableContainers: args.droppableContainers.filter((c) => open.has(String(c.id))) };
    return args.pointerCoordinates ? pointerWithin(scoped) : closestCenter(scoped);
  };

  const labelOf = (cardId: string | number) => byId.get(String(cardId))?.label ?? "";
  const columnOf = (status: string | number | undefined) => (status == null ? "" : (nameOf.get(String(status)) ?? String(status)));
  const announcements: Announcements = {
    onDragStart: ({ active: a }) => t("pickedUp", { card: labelOf(a.id) }),
    onDragOver: ({ active: a, over }) => (over ? t("over", { card: labelOf(a.id), column: columnOf(over.id) }) : t("overNone", { card: labelOf(a.id) })),
    onDragEnd: ({ active: a, over }) => (over ? t("dropped", { card: labelOf(a.id), column: columnOf(over.id) }) : t("cancelled", { card: labelOf(a.id) })),
    onDragCancel: ({ active: a }) => t("cancelled", { card: labelOf(a.id) }),
  };

  function drop({ active: a, over }: DragEndEvent) {
    setActive(null);
    const card = byId.get(String(a.id));
    const to = over ? String(over.id) : null;
    if (!card || !to || to === card.status || !card.targets.includes(to)) return;
    const form = new FormData();
    form.set("locale", locale);
    form.set(kind === "quotation" ? "quotationId" : "bookingId", card.id);
    form.set("from", card.status);
    form.set("to", to);
    form.set("back", "board");
    startTransition(() => {
      place({ id: card.id, to });
      dispatch(form);
    });
  }

  const error = state && state !== seen ? state.error : undefined;
  const open = allowed(active ?? undefined);
  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={collide}
      accessibility={{ announcements, screenReaderInstructions: { draggable: t("instructions") } }}
      onDragStart={({ active: a }) => {
        setSeen(state);
        setActive(byId.get(String(a.id)) ?? null);
      }}
      onDragEnd={drop}
      onDragCancel={() => setActive(null)}
    >
      <div className="flex flex-col gap-3" aria-busy={pending}>
        <WriteAlert error={error} />
        {/* The columns scroll sideways on a phone; the region takes focus so the keyboard can scroll it too. It is
            positioned so the screen-reader-only column names (absolute) are clipped by it instead of widening the page. */}
        <div role="region" aria-label={t("region")} tabIndex={0} className="relative -mx-4 overflow-x-auto px-4 pb-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 md:mx-0 md:px-0">
          <div className="flex w-max gap-3">
            {columns.map((column) => (
              <Column
                key={column.status}
                column={column}
                cards={placed.filter((c) => c.status === column.status)}
                state={!active ? "idle" : column.status === active.status ? "home" : open.has(column.status) ? "open" : "closed"}
                hydrated={hydrated && !pending}
              />
            ))}
          </div>
        </div>
      </div>
      <DragOverlay dropAnimation={null}>{active ? <CardFace card={active} lifted /> : null}</DragOverlay>
    </DndContext>
  );
}

/**
 * The arrow keys jump the lifted card straight to the next column it may enter (or back to its own), in the order the
 * columns are drawn on screen, so ArrowRight means right in English and in Arabic alike. Other keys do nothing here.
 */
function columnKeys(byId: Map<string, BoardCard>): KeyboardCoordinateGetter {
  return (event, { active, context, currentCoordinates }) => {
    if (event.code !== "ArrowRight" && event.code !== "ArrowLeft") return undefined;
    event.preventDefault();
    const card = byId.get(String(active));
    const rect = context.collisionRect;
    if (!card || !rect) return undefined;
    const open = new Set([card.status, ...card.targets]);
    const here = currentCoordinates.x + rect.width / 2;
    const centers = context.droppableContainers
      .getEnabled()
      .filter((c) => open.has(String(c.id)))
      .map((c) => context.droppableRects.get(c.id))
      .filter((r) => r != null)
      .map((r) => ({ x: r.left + r.width / 2, top: r.top }))
      .sort((a, b) => a.x - b.x);
    const next = event.code === "ArrowRight" ? centers.find((c) => c.x > here + 1) : centers.findLast((c) => c.x < here - 1);
    if (!next) return undefined;
    return { x: next.x - rect.width / 2, y: Math.max(currentCoordinates.y, next.top) };
  };
}

function Column({ column, cards, state, hydrated }: { column: BoardColumn; cards: BoardCard[]; state: "idle" | "home" | "open" | "closed"; hydrated: boolean }) {
  const t = useTranslations("Board");
  const { setNodeRef, isOver } = useDroppable({ id: column.status, disabled: state === "closed" });
  const heading = `board-${column.status}`;
  return (
    <section
      ref={setNodeRef}
      aria-labelledby={heading}
      data-testid={`column-${column.status}`}
      data-drop={state}
      className={cn(
        "flex w-72 shrink-0 flex-col gap-2 rounded-xl border bg-muted/40 p-2 transition-[opacity,box-shadow,background-color] duration-150 motion-reduce:transition-none",
        state === "open" && "border-mod/50 bg-mod/5",
        state === "open" && isOver && "ring-2 ring-mod",
        state === "closed" && "opacity-50",
      )}
    >
      <header className="flex items-center justify-between gap-2 px-1 pt-1">
        <h2 id={heading} className="flex items-center gap-2 text-sm font-medium">
          <span className="sr-only">{column.name}</span>
          <span aria-hidden>{column.badge}</span>
          <span className="text-xs text-muted-foreground tabular-nums">{column.total}</span>
        </h2>
        {column.more ? (
          <Link href={column.more} className="text-xs text-muted-foreground underline-offset-4 hover:text-mod hover:underline">
            {t("more", { count: column.total - cards.length })}
          </Link>
        ) : null}
      </header>
      {cards.length ? (
        <ul className="flex flex-col gap-2">
          {cards.map((card) => (
            <Card key={card.id} card={card} hydrated={hydrated} />
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">{t("emptyColumn")}</p>
      )}
    </section>
  );
}

function Card({ card, hydrated }: { card: BoardCard; hydrated: boolean }) {
  const t = useTranslations("Board");
  const movable = card.targets.length > 0;
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } = useDraggable({ id: card.id, disabled: !hydrated || !movable });
  return (
    <li ref={setNodeRef} data-testid="board-card" data-card={card.id} className={cn(isDragging && "opacity-40")}>
      <CardFace card={card}>
        {movable ? (
          <button
            ref={setActivatorNodeRef}
            type="button"
            {...attributes}
            {...listeners}
            disabled={!hydrated}
            aria-label={t("handle", { card: card.label })}
            className="-me-1 -mt-1 inline-flex size-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing disabled:cursor-default disabled:opacity-50"
          >
            <GripVertical aria-hidden className="size-4" />
          </button>
        ) : null}
      </CardFace>
    </li>
  );
}

/** The card as drawn in its column and under the pointer; `children` is the drag handle when the card can move. */
function CardFace({ card, lifted, children }: { card: BoardCard; lifted?: boolean; children?: React.ReactNode }) {
  return (
    <article className={cn("flex items-start gap-1 rounded-lg border bg-background p-3 shadow-xs", lifted && "rotate-1 shadow-lg ring-2 ring-mod")}>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Link href={card.href} className="font-medium tabular-nums underline-offset-4 hover:text-mod hover:underline">
          {card.title}
        </Link>
        {card.body}
      </div>
      {children ? (
        children
      ) : lifted ? (
        <GripVertical aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      ) : null}
    </article>
  );
}
