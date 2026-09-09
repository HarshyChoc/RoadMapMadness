"use client";

import { useMemo, useState } from "react";
import { computeStreaks, isoDateLocal } from "@/lib/roadmap/progress";

type Props = {
  solvedByDate: Record<string, string[]>;
};

function monthLabel(d: Date) {
  return d.toLocaleString(undefined, { month: "long", year: "numeric" });
}

function daysInMonth(year: number, month0: number) {
  return new Date(year, month0 + 1, 0).getDate();
}

export function CalendarStreak({ solvedByDate }: Props) {
  const today = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

  const streaks = useMemo(() => computeStreaks(solvedByDate, today), [solvedByDate, today]);
  const solvedSet = useMemo(() => new Set(Object.keys(solvedByDate).filter((d) => (solvedByDate[d] ?? []).length > 0)), [
    solvedByDate,
  ]);

  const year = cursor.getFullYear();
  const month0 = cursor.getMonth();
  const totalDays = daysInMonth(year, month0);
  const firstDow = new Date(year, month0, 1).getDay(); // 0..6 (Sun..Sat)

  const cells: Array<{ day: number | null; iso?: string }> = [];
  for (let i = 0; i < firstDow; i++) cells.push({ day: null });
  for (let day = 1; day <= totalDays; day++) {
    const iso = isoDateLocal(new Date(year, month0, day));
    cells.push({ day, iso });
  }
  while (cells.length % 7 !== 0) cells.push({ day: null });

  const isThisMonth =
    today.getFullYear() === cursor.getFullYear() && today.getMonth() === cursor.getMonth();

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-[12px] font-semibold tracking-wide text-white/75">{monthLabel(cursor)}</div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="rounded-lg border border-white/10 bg-black/10 px-2 py-1 text-[12px] text-white/70 hover:bg-black/20"
            onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
            aria-label="Previous month"
          >
            {"<"}
          </button>
          <button
            type="button"
            className="rounded-lg border border-white/10 bg-black/10 px-2 py-1 text-[12px] text-white/70 hover:bg-black/20"
            onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
            aria-label="Next month"
            disabled={isThisMonth}
            title={isThisMonth ? "Current month" : "Next month"}
          >
            {">"}
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-white/35">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <div key={`${d}-${i}`} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((c, idx) => {
          if (!c.day) return <div key={idx} className="h-8 rounded-lg bg-transparent" />;
          const solved = c.iso ? solvedSet.has(c.iso) : false;
          const isToday = c.iso === isoDateLocal(today);
          return (
            <div
              key={idx}
              className={[
                "relative flex h-8 items-center justify-center rounded-lg border text-[11px] font-semibold",
                solved ? "border-emerald-300/25 bg-emerald-300/10 text-white/85" : "border-white/5 bg-white/3 text-white/45",
                isToday ? "ring-1 ring-cyan-300/30" : "",
              ].join(" ")}
              title={solved ? `${solvedByDate[c.iso!]?.length ?? 0} solved` : ""}
            >
              {c.day}
              {solved ? (
                <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-emerald-300/70" />
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-white/10 bg-black/10 p-3">
          <div className="text-[10px] font-semibold tracking-wide text-white/40">Current streak</div>
          <div className="mt-1 text-[14px] font-semibold text-white/80">{streaks.current} {streaks.current === 1 ? "day" : "days"}</div>
        </div>
        <div className="rounded-xl border border-white/10 bg-black/10 p-3">
          <div className="text-[10px] font-semibold tracking-wide text-white/40">Best streak</div>
          <div className="mt-1 text-[14px] font-semibold text-white/80">{streaks.best} {streaks.best === 1 ? "day" : "days"}</div>
        </div>
      </div>
    </div>
  );
}
