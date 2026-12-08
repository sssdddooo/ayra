"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Upload } from "lucide-react";
import GlassFolder, { type FolderFile } from "@/components/ui/glass-folder-cards";
import { FluidType } from "@/components/ui/fluid-type";
import { GlyphBackground } from "@/components/ui/backgrounds-glyph";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { exportData, importData, useAppState, useHydrated, type State } from "@/lib/store";
import { monthKey, shortDate, todayKey, weekday } from "@/lib/date";
import { fmtMoney, fmtNum } from "@/lib/format";
import { dayCompletion, goalProgress, habitCount } from "./tasks/tasks-view";
import { bmiInfo } from "./health/health-view";
import { accountBalance, monthTotals } from "./budget/budget-view";

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Доброй ночи";
  if (h < 12) return "Доброе утро";
  if (h < 18) return "Добрый день";
  return "Добрый вечер";
}

function useFolderWidth() {
  const [w, setW] = useState(320);
  useEffect(() => {
    const f = () => setW(Math.min(340, window.innerWidth - 40));
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  return w;
}

function taskFiles(s: State): FolderFile[] {
  const today = todayKey();
  const tasks = s.tasks.filter((t) => t.period === "day" && t.date === today);
  const files: FolderFile[] = [];
  const goal = s.goals.find((g) => !g.done);
  if (goal) files.push({ name: `Цель: ${goal.title}`, meta: `${goalProgress(goal, s.tasks)}%`, art: "verdant" });
  const habits = s.habits.filter((h) => !h.archived);
  if (habits.length)
    files.push({
      name: "Привычки",
      meta: `${habits.filter((h) => habitCount(h, today) >= h.target).length}/${habits.length}`,
    });
  for (const t of tasks.filter((t) => !t.done).slice(0, 2)) files.push({ name: t.title, meta: "сегодня" });
  if (!files.length) files.push({ name: "Добавить задачу", meta: "＋" });
  return files;
}

function healthFiles(s: State): FolderFile[] {
  const today = todayKey();
  const w = [...s.weights].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const sleep = s.sleep.find((x) => x.date === today);
  return [
    { name: "Вода", meta: `${fmtNum(s.water[today] ?? 0)} мл`, art: "glacier" },
    { name: "Шаги", meta: fmtNum(s.steps[today] ?? 0) },
    { name: "Сон", meta: sleep ? `${fmtNum(sleep.hours, 1)} ч` : "—", art: "dusk" },
    { name: "Вес", meta: w ? `${fmtNum(w.kg, 1)} кг` : "—" },
  ];
}

function budgetFiles(s: State): FolderFile[] {
  const m = monthTotals(s, monthKey(todayKey()));
  const files: FolderFile[] = [
    { name: "Доходы за месяц", meta: fmtMoney(m.income, s.currency) },
    { name: "Расходы за месяц", meta: fmtMoney(m.expense, s.currency), art: "ember" },
  ];
  for (const a of s.accounts.slice(0, 2)) files.push({ name: a.name, meta: fmtMoney(accountBalance(s, a.id), s.currency) });
  return files;
}

export function HomeView() {
  const s = useAppState();
  const ready = useHydrated();
  const router = useRouter();
  const width = useFolderWidth();
  const fileInput = useRef<HTMLInputElement>(null);

  const today = todayKey();
  const done = dayCompletion(s, today);
  const water = s.water[today] ?? 0;
  const steps = s.steps[today] ?? 0;
  const w = [...s.weights].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const bmi = bmiInfo(w?.kg, s.profile.height);
  const m = monthTotals(s, monthKey(today));

  const folders = [
    { label: "Задачи", href: "/tasks/", art: "aurora" as const, seed: 3, files: taskFiles(s), meta: done == null ? "на сегодня" : `${done}% за день` },
    { label: "Здоровье", href: "/health/", art: "verdant" as const, seed: 7, files: healthFiles(s), meta: bmi ? `ИМТ ${fmtNum(bmi.bmi, 1)}` : "тело · сон · вода" },
    { label: "Бюджет", href: "/budget/", art: "ember" as const, seed: 11, files: budgetFiles(s), meta: `−${fmtMoney(m.expense, s.currency)}` },
  ];

  return (
    <main>
      {/* Шапка: символы реагируют на касание, буквы «стекленеют» под пальцем */}
      <GlyphBackground className="h-[42svh] min-h-[280px] bg-black text-white/90" glowColor="#cfcfcf" shapeColor="#338ced">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-5 pt-[calc(env(safe-area-inset-top)+18px)]">
          <p className="text-[13px] text-white/60">
            {weekday(today)}, {shortDate(today)}
          </p>
          <p className="text-[22px] font-semibold tracking-tight">{greeting()}</p>
        </div>
        <div className="absolute inset-x-0 bottom-6 top-16">
          <FluidType lines={["ayra"]} className="font-bold tracking-[-0.04em]" outline="rgba(255,255,255,0.28)" />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-black" />
      </GlyphBackground>

      <section className="space-y-3 px-4">
        <Card>
          <CardTitle className="mb-3">Сегодня</CardTitle>
          <div className="space-y-3 text-[13px]">
            <Row label="Задачи и привычки" value={done == null ? "нет планов" : `${done}%`} pct={done ?? 0} />
            <Row
              label="Вода"
              value={`${fmtNum(water)} / ${fmtNum(s.profile.waterGoal)} мл`}
              pct={(water / s.profile.waterGoal) * 100}
            />
            <Row
              label="Шаги"
              value={`${fmtNum(steps)} / ${fmtNum(s.profile.stepsGoal)}`}
              pct={(steps / s.profile.stepsGoal) * 100}
            />
          </div>
        </Card>

        <p className="px-1 pt-2 text-[12px] text-muted-foreground">Нажмите на папку, чтобы открыть, и на листок — чтобы перейти в раздел.</p>
        {ready ? (
          <div className="flex flex-col items-center gap-2">
            {folders.map((f, i) => (
              <GlassFolder
                key={f.label + JSON.stringify(f.files)}
                label={f.label}
                meta={f.meta}
                art={f.art}
                seed={f.seed}
                tone="dark"
                files={f.files}
                width={width}
                action="more"
                menu={[{ label: `Перейти: ${f.label}`, onSelect: () => router.push(f.href) }]}
                appearDelay={i * 120}
                onFileSelect={() => router.push(f.href)}
              />
            ))}
          </div>
        ) : (
          <div className="h-[900px]" />
        )}

        <Card>
          <CardTitle>Ваши данные</CardTitle>
          <CardDescription className="mb-3">
            Всё хранится только на этом устройстве, в браузере. Иногда скачивайте копию — она пригодится при смене
            телефона или очистке Safari.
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
              <Download /> Скачать копию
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
        </Card>
      </section>
    </main>
  );
}

function Row({ label, value, pct }: { label: string; value: string; pct: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between">
        <span className="text-muted-foreground">{label}</span>
        <span className="num font-medium">{value}</span>
      </div>
      <Progress value={pct} tone={pct >= 100 ? "good" : "default"} />
    </div>
  );
}
