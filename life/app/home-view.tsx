"use client";

import { useRef, useState } from "react";
import { Download, Droplets, ListPlus, Settings2, Upload, Wallet } from "lucide-react";
import { FluidType } from "@/components/ui/fluid-type";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { FolderShelf } from "@/components/folder-shelf";
import { exportData, importData, update, useAppState, useHydrated } from "@/lib/store";
import { shortDate, todayKey, weekday } from "@/lib/date";
import { fmtNum, uid } from "@/lib/format";
import { dayCompletion } from "./tasks/tasks-view";
import { AddTransaction } from "./budget/budget-view";
import { C, MONO_GLASS } from "@/lib/colors";

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Доброй ночи";
  if (h < 12) return "Доброе утро";
  if (h < 18) return "Добрый день";
  return "Добрый вечер";
}

const WATER_STEP = 250; // мл за одно нажатие

/**
 * Главная — «пульт на день»: компактная надпись ayra, три кольца прогресса,
 * быстрые действия и папки лентой. Резервная копия данных — в «Настройках» (шестерёнка).
 */
export function HomeView() {
  const s = useAppState();
  const ready = useHydrated();
  const [sheet, setSheet] = useState<null | "task" | "expense" | "settings">(null);

  const today = todayKey();
  const done = dayCompletion(s, today);
  const water = s.water[today] ?? 0;
  const steps = s.steps[today] ?? 0;
  const tasksToday = s.tasks.filter((t) => t.period === "day" && t.date === today);

  return (
    <div>
      <header className="flex items-start justify-between gap-3 px-5 pt-[calc(env(safe-area-inset-top)+18px)]">
        <div>
          <p className="text-sub text-white/60">
            {weekday(today)}, {shortDate(today)}
          </p>
          <p className="text-display font-bold tracking-tight">{greeting()}</p>
        </div>
        <Button
          variant="secondary"
          size="icon"
          className="size-11 rounded-full bg-white/[0.07]"
          aria-label="Настройки"
          onClick={() => setSheet("settings")}
        >
          <Settings2 className="size-5" />
        </Button>
      </header>

      {/* Фирменная надпись: ярче контур и больше воздуха — это лицо приложения */}
      <div className="relative my-1 h-[150px]" data-no-swipe>
        {s.saver ? (
          // экономия энергии: та же надпись, но неподвижная
          <p className="grid h-full place-items-center text-[128px] font-bold leading-none tracking-[-0.04em] text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.6)]">
            ayra
          </p>
        ) : (
          <FluidType lines={["ayra"]} colors={MONO_GLASS} className="font-bold tracking-[-0.04em]" outline="rgba(255,255,255,0.6)" />
        )}
      </div>

      <section className="space-y-3 px-4">
        <Card>
          <div className="mb-4 flex items-baseline justify-between">
            <CardTitle>Сегодня</CardTitle>
            <span className="text-caption text-muted-foreground">
              {tasksToday.length ? `${tasksToday.filter((t) => t.done).length} из ${tasksToday.length} задач` : "задач нет"}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Ring
              pct={done ?? 0}
              color={C.tasks}
              value={done == null ? "—" : `${done}%`}
              label="Дела"
              sub={done == null ? "нет планов" : "на сегодня"}
            />
            <Ring
              pct={(water / Math.max(1, s.profile.waterGoal)) * 100}
              color={C.water}
              value={water >= 1000 ? `${fmtNum(Math.round(water / 100) / 10)} л` : fmtNum(water)}
              label="Вода"
              sub={`из ${fmtNum(s.profile.waterGoal)} мл`}
            />
            <Ring
              pct={(steps / Math.max(1, s.profile.stepsGoal)) * 100}
              color={C.steps}
              value={steps >= 1000 ? `${fmtNum(Math.round(steps / 100) / 10)}k` : fmtNum(steps)}
              label="Шаги"
              sub={`из ${fmtNum(s.profile.stepsGoal)}`}
            />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <Quick icon={<ListPlus />} color={C.tasks} label="Задача" onClick={() => setSheet("task")} />
            <Quick
              icon={<Droplets />}
              color={C.water}
              label={`+${WATER_STEP} мл`}
              onClick={() =>
                update((st) => ({ ...st, water: { ...st.water, [today]: (st.water[today] ?? 0) + WATER_STEP } }))
              }
            />
            <Quick icon={<Wallet />} color={C.money} label="Расход" onClick={() => setSheet("expense")} />
          </div>
        </Card>

        <h2 className="px-1 pt-3 text-title font-semibold tracking-tight">Мои папки</h2>
        {ready ? <FolderShelf folders={s.folders} layout="row" /> : <div className="h-[260px]" />}
      </section>

      <Sheet open={sheet === "task"} onClose={() => setSheet(null)} title="Задача на сегодня">
        <QuickTask onDone={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === "expense"} onClose={() => setSheet(null)} title="Новая операция">
        <AddTransaction s={s} onDone={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === "settings"} onClose={() => setSheet(null)} title="Настройки">
        <EnergySetting on={!!s.saver} />
        <div className="my-4 h-px bg-border" />
        <DataSettings />
      </Sheet>
    </div>
  );
}

/** Кольцо прогресса с числом в центре. */
function Ring({ pct, color, value, label, sub }: { pct: number; color: string; value: string; label: string; sub: string }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, pct));
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative size-[76px]">
        <svg viewBox="0 0 76 76" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
          <circle
            cx="38"
            cy="38"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - v / 100)}
            style={{ transition: "stroke-dashoffset .6s cubic-bezier(.22,1,.36,1)", opacity: v ? 1 : 0 }}
          />
        </svg>
        <span className="num absolute inset-0 grid place-items-center text-body font-semibold">{value}</span>
      </div>
      <p className="mt-1.5 text-sub font-medium">{label}</p>
      <p className="text-caption leading-tight text-muted-foreground">{sub}</p>
    </div>
  );
}

function Quick({ icon, color, label, onClick }: { icon: React.ReactNode; color: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.08] text-body font-semibold text-white transition-transform active:scale-[0.97] active:bg-white/[0.12] [&_svg]:size-[18px]"
    >
      <span style={{ color }} className="contents">
        {icon}
      </span>
      {label}
    </button>
  );
}

function QuickTask({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState("");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const t = title.trim();
        if (!t) return;
        update((st) => ({
          ...st,
          tasks: [...st.tasks, { id: uid(), title: t, period: "day", date: todayKey(), done: false }],
        }));
        onDone();
      }}
    >
      <Input autoFocus placeholder="Что нужно сделать?" value={title} onChange={(e) => setTitle(e.target.value)} />
      <Button type="submit" className="w-full">
        Добавить
      </Button>
    </form>
  );
}

function EnergySetting({ on }: { on: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <CardTitle>Экономия энергии</CardTitle>
        <CardDescription className="mt-1">Без анимированного фона, живой надписи и видео на картах.</CardDescription>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label="Экономия энергии"
        onClick={() => update((st) => ({ ...st, saver: !st.saver }))}
        className={
          "relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors " + (on ? "bg-primary" : "bg-white/[0.16]")
        }
      >
        <span
          className={
            "absolute top-[2px] size-[27px] rounded-full shadow transition-[left] " +
            (on ? "left-[22px] bg-black" : "left-[2px] bg-white")
          }
        />
      </button>
    </div>
  );
}

function DataSettings() {
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <div>
      <CardTitle>Резервная копия</CardTitle>
      <CardDescription className="mb-3 mt-1">
        Всё хранится только на этом устройстве. Иногда скачивайте копию — она пригодится при смене телефона. Файлы из
        папок в копию не входят.
      </CardDescription>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          onClick={() => {
            const blob = new Blob([exportData()], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `ayra-life-${todayKey()}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          }}
        >
          <Download /> Скачать
        </Button>
        <Button variant="secondary" onClick={() => fileInput.current?.click()}>
          <Upload /> Загрузить
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (!confirm("Заменить текущие данные данными из файла?")) return;
            try {
              importData(await f.text());
              alert("Готово! Данные загружены.");
            } catch {
              alert("Не получилось прочитать файл. Нужен файл, скачанный из ayra life.");
            }
          }}
        />
      </div>
    </div>
  );
}
