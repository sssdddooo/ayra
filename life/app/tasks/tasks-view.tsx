"use client";

import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Plus, Trash2, Target, Flame } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/stat";
import { BarTrend } from "@/components/charts";
import { ActivityHeatmap } from "@/components/ui/activity-heatmap";
import { Sparkline } from "@/components/ui/sparkline";
import { update, useAppState, type Goal, type Habit, type State, type Task } from "@/lib/store";
import {
  PERIOD_LABEL,
  addDays,
  dayLabel,
  fromKey,
  inPeriod,
  lastDays,
  monthLabel,
  periodEnd,
  periodStart,
  shortDate,
  todayKey,
  toKey,
  weekday,
  type Period,
} from "@/lib/date";
import { uid } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Empty } from "@/components/empty";
import { C } from "@/lib/colors";

type Tab = "tasks" | "habits" | "goals";

const PERIODS: { value: Period; label: string }[] = [
  { value: "day", label: "День" },
  { value: "week", label: "Неделя" },
  { value: "month", label: "Месяц" },
];

function periodTitle(anchor: string, p: Period) {
  const today = todayKey();
  if (p === "day") return anchor === today ? "Сегодня" : `${weekday(anchor)}, ${shortDate(anchor)}`;
  if (p === "week") return `${shortDate(periodStart(anchor, p))} — ${shortDate(periodEnd(anchor, p))}`;
  return monthLabel(anchor.slice(0, 7));
}

function shift(anchor: string, p: Period, dir: number) {
  if (p === "day") return addDays(anchor, dir);
  if (p === "week") return addDays(anchor, dir * 7);
  const d = fromKey(anchor);
  return toKey(new Date(d.getFullYear(), d.getMonth() + dir, 1));
}

/** Сколько раз привычка выполнена в периоде, куда попадает дата. */
export function habitCount(h: Habit, anchor: string) {
  return h.log.filter((d) => inPeriod(d, anchor, h.period)).length;
}

/** Доля выполненного за день: дневные задачи + дневные привычки. null — если ничего не было запланировано. */
export function dayCompletion(s: State, day: string): number | null {
  const tasks = s.tasks.filter((t) => t.period === "day" && t.date === day);
  const habits = s.habits.filter(
    (h) => !h.archived && h.period === "day" && ([h.createdAt, ...h.log].filter(Boolean).sort()[0] ?? todayKey())! <= day,
  );
  const total = tasks.length + habits.length;
  if (!total) return null;
  const done = tasks.filter((t) => t.done).length + habits.filter((h) => h.log.includes(day)).length;
  return Math.round((done / total) * 100);
}

export function goalProgress(g: Goal, tasks: Task[]) {
  const linked = tasks.filter((t) => t.goalId === g.id);
  if (g.done) return 100;
  if (!linked.length) return g.progress;
  return Math.round((linked.filter((t) => t.done).length / linked.length) * 100);
}

function plural(n: number, one: string, few: string, many: string) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}

function streak(h: Habit) {
  if (h.period !== "day") return 0;
  let n = 0;
  let d = todayKey();
  if (!h.log.includes(d)) d = addDays(d, -1);
  while (h.log.includes(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function TasksView() {
  const s = useAppState();
  const [tab, setTab] = useState<Tab>("tasks");
  const [period, setPeriod] = useState<Period>("day");
  const [anchor, setAnchor] = useState(todayKey());

  const days = lastDays(14);
  const trend = useMemo(
    () => days.map((d) => ({ label: dayLabel(d), hint: `${weekday(d)}, ${shortDate(d)}`, value: dayCompletion(s, d) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s],
  );
  const today = dayCompletion(s, todayKey());
  const avg = (() => {
    const v = trend.map((t) => t.value).filter((x): x is number => x != null);
    return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
  })();
  const bestStreak = Math.max(0, ...s.habits.filter((h) => !h.archived).map(streak));

  // Активность за год: выполненные задачи + отметки привычек по дням.
  const activity = useMemo(() => {
    const m = new Map<string, number>();
    const add = (d: string) => m.set(d, (m.get(d) ?? 0) + 1);
    for (const t of s.tasks) if (t.done) add((t.doneAt ?? t.date).slice(0, 10));
    for (const h of s.habits) for (const d of h.log) add(d);
    return [...m.entries()].map(([date, count]) => ({ date, count }));
  }, [s]);
  const activityTotal = activity.reduce((a, d) => a + d.count, 0);

  return (
    <main>
      <PageHeader title="Задачи и привычки" subtitle={`${weekday(todayKey())}, ${shortDate(todayKey())}`} />

      <section className="space-y-3 px-4">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "tasks", label: "Задачи" },
            { value: "habits", label: "Привычки" },
            { value: "goals", label: "Цели" },
          ]}
        />

        {tab !== "habits" ? (
          <div className="space-y-1">
            <Segmented variant="pills" value={period} onChange={(p) => setPeriod(p)} options={PERIODS} />
            <div className="flex items-center justify-between">
              <Button variant="ghost" size="icon" aria-label="Назад" onClick={() => setAnchor(shift(anchor, period, -1))}>
                <ChevronLeft />
              </Button>
              <button className="text-body font-semibold" onClick={() => setAnchor(todayKey())}>
                {periodTitle(anchor, period)}
              </button>
              <Button variant="ghost" size="icon" aria-label="Вперёд" onClick={() => setAnchor(shift(anchor, period, 1))}>
                <ChevronRight />
              </Button>
            </div>
          </div>
        ) : null}

        {tab === "tasks" ? <TaskList s={s} period={period} anchor={anchor} /> : null}
        {tab === "habits" ? <HabitList s={s} /> : null}
        {tab === "goals" ? <GoalList s={s} period={period} anchor={anchor} /> : null}

        {/* Статистика — только когда есть что показать */}
        {trend.some((t) => t.value != null) ? (
          <>
            <h2 className="px-1 pt-4 text-title font-semibold tracking-tight">Статистика</h2>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Сегодня" value={today == null ? "—" : `${today}%`} />
              <Stat
                label="За 14 дней"
                value={avg == null ? "—" : `${avg}%`}
                hint={<Sparkline data={trend.map((t) => t.value ?? 0)} width="fill" height={22} min={0} max={100} label="Выполнение за 14 дней" />}
              />
              <Stat label="Серия" value={bestStreak ? `${bestStreak} дн.` : "—"} />
            </div>
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Прогресс по дням</CardTitle>
                  <CardDescription>Доля выполненных дневных задач и привычек</CardDescription>
                </div>
              </CardHeader>
              <BarTrend data={trend} unit="%" max={100} color={C.tasks} />
            </Card>
          </>
        ) : null}

        {activityTotal ? (
          <>
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Активность</CardTitle>
                  <CardDescription>Выполненные задачи и привычки по дням</CardDescription>
                </div>
              </CardHeader>
              <ActivityHeatmap
                data={activity}
                locale="ru-RU"
                label="Активность"
                formatCount={(n) => `${n} ${plural(n, "дело", "дела", "дел")}`}
                summary={`Всего: ${activityTotal}`}
                lessLabel="Меньше"
                moreLabel="Больше"
              />
            </Card>
          </>
        ) : null}
      </section>
    </main>
  );
}


function Check2({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-full border transition-colors",
        on ? "border-good bg-good text-black" : "border-white/25",
      )}
    >
      {on ? <Check className="size-4" strokeWidth={3} /> : null}
    </button>
  );
}

// ---------------------------------------------------------------- задачи
function TaskList({ s, period, anchor }: { s: State; period: Period; anchor: string }) {
  const [title, setTitle] = useState("");
  const [goalId, setGoalId] = useState("");
  const list = s.tasks.filter((t) => t.period === period && inPeriod(t.date, anchor, period));
  const done = list.filter((t) => t.done).length;
  const goals = s.goals.filter((g) => !g.done);

  const add = () => {
    const t = title.trim();
    if (!t) return;
    const date = period === "day" ? anchor : periodStart(anchor, period);
    update((st) => ({
      ...st,
      tasks: [...st.tasks, { id: uid(), title: t, period, date, goalId: goalId || undefined, done: false }],
    }));
    setTitle("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Задачи · {PERIOD_LABEL[period].toLowerCase()}
        </CardTitle>
        <span className="num text-sub text-muted-foreground">
          {done}/{list.length}
        </span>
      </CardHeader>
      <form
        className="mb-3 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <div className="flex gap-2">
          <Input placeholder="Новая задача" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Button type="submit" size="icon" aria-label="Добавить задачу" className="size-11 shrink-0">
            <Plus />
          </Button>
        </div>
        {goals.length ? (
          <Select value={goalId} onChange={(e) => setGoalId(e.target.value)} aria-label="Цель">
            <option value="">Без цели</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                Цель: {g.title}
              </option>
            ))}
          </Select>
        ) : null}
      </form>
      {list.length ? <Progress value={(done / list.length) * 100} color={C.tasks} className="mb-3" /> : null}

      <ul className="divide-y divide-border">
        {list.map((t) => {
          const goal = s.goals.find((g) => g.id === t.goalId);
          return (
            <li key={t.id} className="flex items-center gap-3 py-2.5">
              <Check2
                on={t.done}
                label={t.title}
                onClick={() =>
                  update((st) => ({
                    ...st,
                    tasks: st.tasks.map((x) =>
                      x.id === t.id ? { ...x, done: !x.done, doneAt: !x.done ? todayKey() : undefined } : x,
                    ),
                  }))
                }
              />
              <div className="min-w-0 flex-1">
                <p className={cn("truncate text-body", t.done && "text-muted-foreground line-through")}>{t.title}</p>
                {goal ? (
                  <p className="flex items-center gap-1 truncate text-caption text-muted-foreground">
                    <Target className="size-3" /> {goal.title}
                  </p>
                ) : null}
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Удалить задачу"
                onClick={() => update((st) => ({ ...st, tasks: st.tasks.filter((x) => x.id !== t.id) }))}
              >
                <Trash2 className="text-muted-foreground" />
              </Button>
            </li>
          );
        })}
      </ul>
      {!list.length ? <Empty text="Задач пока нет — впишите первую выше." /> : null}

    </Card>
  );
}

// ---------------------------------------------------------------- привычки
function HabitList({ s }: { s: State }) {
  const [title, setTitle] = useState("");
  const [period, setPeriod] = useState<Period>("day");
  const [target, setTarget] = useState("1");
  const today = todayKey();
  const week = lastDays(7);
  const habits = s.habits.filter((h) => !h.archived);

  const toggleDay = (h: Habit, d: string) =>
    update((st) => ({
      ...st,
      habits: st.habits.map((x) =>
        x.id !== h.id ? x : { ...x, log: x.log.includes(d) ? x.log.filter((k) => k !== d) : [...x.log, d] },
      ),
    }));

  return (
    <>
      {habits.map((h) => {
        const count = habitCount(h, today);
        const pct = Math.min(100, (count / Math.max(1, h.target)) * 100);
        const st = streak(h);
        return (
          <Card key={h.id}>
            <CardHeader className="mb-2">
              <div className="min-w-0">
                <CardTitle className="truncate">{h.title}</CardTitle>
                <CardDescription>
                  {h.target} раз в {h.period === "day" ? "день" : h.period === "week" ? "неделю" : "месяц"}
                  {st ? (
                    <span className="ml-2 inline-flex items-center gap-0.5 text-s2">
                      <Flame className="size-3" /> {st}
                    </span>
                  ) : null}
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Удалить привычку"
                onClick={() => {
                  if (confirm(`Удалить привычку «${h.title}»?`))
                    update((x) => ({ ...x, habits: x.habits.filter((y) => y.id !== h.id) }));
                }}
              >
                <Trash2 className="text-muted-foreground" />
              </Button>
            </CardHeader>
            <div className="mb-3 flex items-center gap-3">
              <Progress value={pct} color={C.tasks} />
              <span className="num shrink-0 text-sub text-muted-foreground">
                {count}/{h.target}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {week.map((d) => {
                const on = h.log.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${weekday(d)} ${shortDate(d)}`}
                    onClick={() => toggleDay(h, d)}
                    className={cn(
                      "flex flex-col items-center gap-0.5 rounded-md py-1.5 text-caption transition-colors",
                      on ? "bg-good text-black" : "bg-secondary text-muted-foreground",
                      d === today && !on && "ring-1 ring-white/40",
                    )}
                  >
                    <span>{weekday(d)}</span>
                    <span className="num text-sub font-semibold">{dayLabel(d)}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        );
      })}
      {!habits.length ? <Empty text="Добавьте первую привычку — например, «Зарядка» или «Читать 20 минут»." /> : null}

      <Card>
        <CardTitle className="mb-3">Новая привычка</CardTitle>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            const t = title.trim();
            if (!t) return;
            update((st) => ({
              ...st,
              habits: [...st.habits, { id: uid(), title: t, period, target: Math.max(1, parseInt(target) || 1), log: [], createdAt: todayKey() }],
            }));
            setTitle("");
          }}
        >
          <Input placeholder="Название" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="flex gap-2">
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              aria-label="Сколько раз"
              className="w-20"
            />
            <Select value={period} onChange={(e) => setPeriod(e.target.value as Period)} aria-label="Период">
              <option value="day">раз в день</option>
              <option value="week">раз в неделю</option>
              <option value="month">раз в месяц</option>
            </Select>
          </div>
          <Button type="submit" className="w-full">
            <Plus /> Добавить привычку
          </Button>
        </form>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------- цели
function GoalList({ s, period, anchor }: { s: State; period: Period; anchor: string }) {
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const list = s.goals.filter((g) => g.period === period && inPeriod(g.date, anchor, period));

  return (
    <>
      {list.map((g) => {
        const linked = s.tasks.filter((t) => t.goalId === g.id);
        const p = goalProgress(g, s.tasks);
        return (
          <Card key={g.id}>
            <CardHeader className="mb-2">
              <div className="flex min-w-0 items-center gap-3">
                <Check2
                  on={g.done}
                  label={g.title}
                  onClick={() => update((st) => ({ ...st, goals: st.goals.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)) }))}
                />
                <div className="min-w-0">
                  <CardTitle className={cn("truncate", g.done && "text-muted-foreground line-through")}>{g.title}</CardTitle>
                  <CardDescription>
                    {linked.length ? `${linked.filter((t) => t.done).length} из ${linked.length} задач` : "Прогресс вручную"}
                    {g.deadline ? ` · до ${shortDate(g.deadline)}` : ""}
                  </CardDescription>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Удалить цель"
                onClick={() => {
                  if (confirm(`Удалить цель «${g.title}»? Задачи останутся.`))
                    update((st) => ({
                      ...st,
                      goals: st.goals.filter((x) => x.id !== g.id),
                      tasks: st.tasks.map((t) => (t.goalId === g.id ? { ...t, goalId: undefined } : t)),
                    }));
                }}
              >
                <Trash2 className="text-muted-foreground" />
              </Button>
            </CardHeader>
            <div className="flex items-center gap-3">
              <Progress value={p} color={C.tasks} />
              <span className="num w-10 shrink-0 text-right text-sub text-muted-foreground">{p}%</span>
            </div>
            {!linked.length && !g.done ? (
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={g.progress}
                aria-label="Прогресс цели"
                onChange={(e) =>
                  update((st) => ({
                    ...st,
                    goals: st.goals.map((x) => (x.id === g.id ? { ...x, progress: Number(e.target.value) } : x)),
                  }))
                }
                className="mt-3 w-full accent-[var(--c-tasks)]"
              />
            ) : null}
          </Card>
        );
      })}
      {!list.length ? <Empty text="Целей на этот период нет. Привяжите к цели задачи — прогресс посчитается сам." /> : null}

      <Card>
        <CardTitle className="mb-3">Новая цель · {PERIOD_LABEL[period].toLowerCase()}</CardTitle>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            const t = title.trim();
            if (!t) return;
            update((st) => ({
              ...st,
              goals: [
                ...st.goals,
                {
                  id: uid(),
                  title: t,
                  period,
                  date: periodStart(anchor, period),
                  deadline: deadline || periodEnd(anchor, period),
                  progress: 0,
                  done: false,
                },
              ],
            }));
            setTitle("");
            setDeadline("");
          }}
        >
          <Input placeholder="Чего хотите достичь?" value={title} onChange={(e) => setTitle(e.target.value)} />
          <label className="block text-caption text-muted-foreground">
            Срок (необязательно)
            <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="mt-1" />
          </label>
          <Button type="submit" className="w-full">
            <Plus /> Добавить цель
          </Button>
        </form>
      </Card>
    </>
  );
}
