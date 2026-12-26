"use client";

import { formatINR, type GoalProgress } from "@app/core";
import { Target } from "lucide-react";
import { useActionState, useState } from "react";
import { Alert, Button, Card, Input } from "@/components/ui";
import { saveRevenueGoal } from "./goal-actions";

const LABEL = { reached: "Goal reached", on_track: "On track", behind: "Behind pace" } as const;
const TONE = { reached: "bg-green-100 text-green-800", on_track: "bg-brand-100 text-brand-800", behind: "bg-amber-100 text-amber-800" } as const;
const BAR = { reached: "bg-green-500", on_track: "bg-brand-600", behind: "bg-amber-500" } as const;

/** Monthly revenue goal: progress for everyone with access, and an inline editor for owners. */
export function GoalCard({ progress, goal, monthLabel, canEdit }: { progress: GoalProgress | null; goal: number; monthLabel: string; canEdit: boolean }) {
  const [state, action, pending] = useActionState(saveRevenueGoal, undefined);
  const [editing, setEditing] = useState(!progress);

  if (!progress && !canEdit) return null;
  return (
    <Card className="mt-6 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <Target className="h-4 w-4 text-brand-600" aria-hidden /> {monthLabel} goal
        </h2>
        {progress && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[progress.status]}`}>{LABEL[progress.status]}</span>}
      </div>
      {progress && (
        <div className="mt-4">
          <div className="flex items-end justify-between gap-3">
            <p className="text-2xl font-bold tabular-nums">{formatINR(progress.collected)}</p>
            <p className="text-sm text-neutral-500">of {formatINR(progress.goal)}</p>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-neutral-100" role="progressbar" aria-valuenow={progress.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Progress towards the monthly goal">
            <div className={`h-full rounded-full transition-[width] duration-700 ${BAR[progress.status]}`} style={{ width: `${progress.percent}%` }} />
          </div>
          <p className="mt-2 text-sm text-neutral-600">
            {progress.percent}% done · {progress.remaining > 0 ? `${formatINR(progress.remaining)} to go` : "target met"} · on this pace you will close the month near {formatINR(progress.projected)}
          </p>
        </div>
      )}
      {canEdit &&
        (editing ? (
          <form action={action} className="mt-4 flex flex-wrap items-start gap-2">
            <label className="sr-only" htmlFor="goal">
              Monthly revenue goal in rupees
            </label>
            <Input id="goal" name="goal" inputMode="numeric" placeholder="e.g. 150000" defaultValue={goal || ""} className="w-44" />
            <Button size="sm" disabled={pending}>
              {pending ? "Saving…" : "Save goal"}
            </Button>
            {progress && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            )}
            <p className="w-full text-xs text-neutral-500">Counts completed visits marked paid. Leave empty to remove the goal.</p>
            {state?.error && <div className="w-full"><Alert>{state.error}</Alert></div>}
          </form>
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="mt-3 cursor-pointer text-sm font-semibold text-brand-700 hover:underline">
            Change goal
          </button>
        ))}
    </Card>
  );
}
