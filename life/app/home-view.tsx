"use client";

import { useRef } from "react";
import { Download, Upload } from "lucide-react";
import { FluidType } from "@/components/ui/fluid-type";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { FolderShelf } from "@/components/folder-shelf";
import { exportData, importData, useAppState, useHydrated } from "@/lib/store";
import { shortDate, todayKey, weekday } from "@/lib/date";
import { fmtNum } from "@/lib/format";
import { dayCompletion } from "./tasks/tasks-view";

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Доброй ночи";
  if (h < 12) return "Доброе утро";
  if (h < 18) return "Добрый день";
  return "Добрый вечер";
}

export function HomeView() {
  const s = useAppState();
  const ready = useHydrated();
  const fileInput = useRef<HTMLInputElement>(null);

  const today = todayKey();
  const done = dayCompletion(s, today);
  const water = s.water[today] ?? 0;
  const steps = s.steps[today] ?? 0;

  return (
    <div>
          <div className="relative h-[38svh] min-h-[260px]">
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 px-5 pt-[calc(env(safe-area-inset-top)+18px)]">
              <p className="text-[13px] text-white/60">
                {weekday(today)}, {shortDate(today)}
              </p>
              <p className="text-[22px] font-semibold tracking-tight">{greeting()}</p>
            </div>
            <div className="absolute inset-x-0 bottom-4 top-16" data-no-swipe>
              <FluidType lines={["ayra"]} className="font-bold tracking-[-0.04em]" outline="rgba(255,255,255,0.28)" />
            </div>
          </div>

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

            <h2 className="px-1 pt-3 text-[20px] font-semibold tracking-tight">Мои папки</h2>
            {ready ? <FolderShelf folders={s.folders} /> : <div className="h-[900px]" />}

            <Card>
              <CardTitle>Ваши данные</CardTitle>
              <CardDescription className="mb-3">
                Всё хранится только на этом устройстве, в браузере. Иногда скачивайте копию записей — она пригодится
                при смене телефона. Файлы из папок в копию не входят: храните оригиналы важных документов.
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
    </div>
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
