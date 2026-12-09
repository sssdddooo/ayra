"use client";

import { useState } from "react";
import { Droplet, Footprints, Minus, Moon, Plus, Ruler, Scale, Settings2, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/stat";
import { BarTrend } from "@/components/charts";
import { LineChart } from "@/components/ui/line-chart";
import { update, useAppState, type MeasureEntry, type Profile, type State } from "@/lib/store";
import { dayLabel, lastDays, shortDate, todayKey, weekday, addDays } from "@/lib/date";
import { fmtNum, parseNum } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Empty } from "@/components/empty";
import { Sheet } from "@/components/ui/sheet";
import { C } from "@/lib/colors";

type Tab = "body" | "sleep" | "water" | "steps";

// ---------------------------------------------------------------- оценка тела
export function bmiInfo(kg?: number, cm?: number) {
  if (!kg || !cm) return null;
  const bmi = kg / Math.pow(cm / 100, 2);
  const cat =
    bmi < 18.5
      ? { label: "Недостаток веса", tone: "warn" as const }
      : bmi < 25
        ? { label: "Норма", tone: "good" as const }
        : bmi < 30
          ? { label: "Избыточный вес", tone: "warn" as const }
          : { label: "Ожирение", tone: "bad" as const };
  const m = Math.pow(cm / 100, 2);
  return { bmi, ...cat, min: 18.5 * m, max: 24.9 * m };
}

/** Процент жира по формуле ВМС США (нужны шея, талия и для женщин — бёдра). */
function bodyFat(p: Profile, m?: MeasureEntry) {
  if (!m || !p.height || !m.waist || !m.neck) return null;
  if (p.sex === "m") {
    if (m.waist - m.neck <= 0) return null;
    return 495 / (1.0324 - 0.19077 * Math.log10(m.waist - m.neck) + 0.15456 * Math.log10(p.height)) - 450;
  }
  if (!m.hips || m.waist + m.hips - m.neck <= 0) return null;
  return 495 / (1.29579 - 0.35004 * Math.log10(m.waist + m.hips - m.neck) + 0.221 * Math.log10(p.height)) - 450;
}

function fatLabel(sex: Profile["sex"], f: number) {
  const [ath, fit, avg] = sex === "m" ? [14, 18, 25] : [21, 25, 32];
  if (f < ath) return "Спортивный";
  if (f < fit) return "Подтянутый";
  if (f < avg) return "Средний";
  return "Выше нормы";
}

const TONE = { good: "text-good", warn: "text-s4", bad: "text-bad" };

export function HealthView() {
  const s = useAppState();
  const [tab, setTab] = useState<Tab>("body");
  return (
    <main>
      <PageHeader title="Здоровье" subtitle={`${weekday(todayKey())}, ${shortDate(todayKey())}`} />
      <section className="space-y-3 px-4">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "body", label: "Тело" },
            { value: "sleep", label: "Сон" },
            { value: "water", label: "Вода" },
            { value: "steps", label: "Шаги" },
          ]}
        />
        {tab === "body" ? <Body s={s} /> : null}
        {tab === "sleep" ? <Sleep s={s} /> : null}
        {tab === "water" ? <Water s={s} /> : null}
        {tab === "steps" ? <Steps s={s} /> : null}
      </section>
    </main>
  );
}


// ---------------------------------------------------------------- тело
function Body({ s }: { s: State }) {
  const p = s.profile;
  const weights = [...s.weights].sort((a, b) => a.date.localeCompare(b.date));
  const last = weights.at(-1);
  const monthAgo = addDays(todayKey(), -30);
  const base = weights.filter((w) => w.date <= monthAgo).at(-1) ?? weights[0];
  const diff = last && base && base !== last ? last.kg - base.kg : null;
  const bmi = bmiInfo(last?.kg, p.height);
  const measures = [...s.measures].sort((a, b) => a.date.localeCompare(b.date));
  const lastM = measures.at(-1);
  const fat = bodyFat(p, lastM);
  const whtr = lastM?.waist && p.height ? lastM.waist / p.height : null;
  // Профиль редактируется в шторке; пока рост не указан — над весом короткое приглашение заполнить.
  const [editProfile, setEditProfile] = useState(false);

  return (
    <>
      <Sheet open={editProfile} onClose={() => setEditProfile(false)} title="Профиль">
        <ProfileForm p={p} onDone={() => setEditProfile(false)} />
      </Sheet>
      {!p.height ? (
        <Card className="flex items-center justify-between gap-3">
          <div>
            <CardTitle>Заполните профиль</CardTitle>
            <CardDescription>Рост и цели нужны для ИМТ и дневных норм.</CardDescription>
          </div>
          <Button size="sm" className="shrink-0" onClick={() => setEditProfile(true)}>
            Заполнить
          </Button>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Scale className="size-4 text-d-body" />
            <CardTitle>Вес и оценка тела</CardTitle>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setEditProfile(true)}>
            <Settings2 /> Профиль
          </Button>
        </CardHeader>

        <AddValue
          label="Вес сегодня, кг"
          placeholder="Например, 72,5"
          onAdd={(v) =>
            update((st) => ({
              ...st,
              weights: [...st.weights.filter((w) => w.date !== todayKey()), { date: todayKey(), kg: v }],
            }))
          }
        />
        {weights.length ? (
          <div className="mt-3">
        <div className="mb-3 grid grid-cols-2 gap-2">
          <Stat
            label="Текущий вес"
            value={last ? `${fmtNum(last.kg, 1)} кг` : "—"}
            hint={
              diff != null ? (
                <span className="num">
                  {diff > 0 ? "+" : diff < 0 ? "−" : ""}
                  {fmtNum(Math.abs(diff), 1)} кг за месяц
                </span>
              ) : p.goalWeight ? (
                `цель ${p.goalWeight} кг`
              ) : undefined
            }
          />
          <Stat
            label="ИМТ"
            value={bmi ? fmtNum(bmi.bmi, 1) : "—"}
            hint={bmi ? <span className={TONE[bmi.tone]}>{bmi.label}</span> : p.height ? "Добавьте вес" : "Укажите рост"}
          />
          <Stat
            label="Жир (оценка)"
            value={fat ? `${fmtNum(fat, 1)}%` : "—"}
            hint={fat ? fatLabel(p.sex, fat) : "Нужны шея и талия"}
          />
          <Stat
            label="Талия / рост"
            value={whtr ? fmtNum(whtr, 2) : "—"}
            hint={
              whtr ? (
                <span className={whtr < 0.5 ? "text-good" : whtr < 0.6 ? "text-s4" : "text-bad"}>
                  {whtr < 0.5 ? "Норма" : whtr < 0.6 ? "Повышенный риск" : "Высокий риск"}
                </span>
              ) : (
                "Нужен обхват талии"
              )
            }
          />
        </div>
        {bmi ? (
          <p className="mb-3 text-caption text-muted-foreground">
            Здоровый вес при вашем росте: {fmtNum(bmi.min, 1)}–{fmtNum(bmi.max, 1)} кг. Это ориентир, а не диагноз.
          </p>
        ) : null}

        {weights.length > 1 ? (
          <LineChart
            labels={weights.slice(-60).map((w) => shortDate(w.date))}
            series={[
              { name: "Вес", data: weights.slice(-60).map((w) => w.kg) },
              ...(p.goalWeight
                ? [{ name: "Цель", data: weights.slice(-60).map(() => p.goalWeight!), dashed: true, color: "var(--lt-ink-3)" }]
                : []),
            ]}
            height={180}
            formatValue={(v) => `${fmtNum(v, 1)} кг`}
            formatTick={(v) => fmtNum(v, 1)}
            label="Вес"
          />
        ) : null}

          </div>
        ) : (
          <Empty text="Запишите вес — появятся ИМТ, оценка тела и график." />
        )}
        {weights.length ? (
          <History
            items={weights
              .slice(-5)
              .reverse()
              .map((w) => ({ key: w.date, text: `${shortDate(w.date)} — ${fmtNum(w.kg, 1)} кг` }))}
            onDelete={(k) => update((st) => ({ ...st, weights: st.weights.filter((w) => w.date !== k) }))}
          />
        ) : null}
      </Card>

      <Measures s={s} />
    </>
  );
}

function ProfileForm({ p, onDone }: { p: Profile; onDone: () => void }) {
  const [f, setF] = useState({
    sex: p.sex,
    birthYear: p.birthYear?.toString() ?? "",
    height: p.height?.toString() ?? "",
    goalWeight: p.goalWeight?.toString() ?? "",
    waterGoal: String(p.waterGoal),
    stepsGoal: String(p.stepsGoal),
    sleepGoal: String(p.sleepGoal),
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });
  const num = (x: string) => {
    const n = parseNum(x);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  return (
    <div>
      <CardDescription className="mb-3">Нужны для расчёта ИМТ, процента жира и дневных норм.</CardDescription>
      <form
        className="grid grid-cols-2 gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          update((st) => ({
            ...st,
            profile: {
              sex: f.sex,
              birthYear: num(f.birthYear),
              height: num(f.height),
              goalWeight: num(f.goalWeight),
              waterGoal: num(f.waterGoal) ?? 2000,
              stepsGoal: num(f.stepsGoal) ?? 10000,
              sleepGoal: num(f.sleepGoal) ?? 8,
            },
          }));
          onDone();
        }}
      >
        <div>
          <Label htmlFor="sex">Пол</Label>
          <Select id="sex" value={f.sex} onChange={set("sex")}>
            <option value="m">Мужской</option>
            <option value="f">Женский</option>
          </Select>
        </div>
        <Field id="by" label="Год рождения" value={f.birthYear} onChange={set("birthYear")} />
        <Field id="h" label="Рост, см" value={f.height} onChange={set("height")} />
        <Field id="gw" label="Цель по весу, кг" value={f.goalWeight} onChange={set("goalWeight")} decimal />
        <Field id="wg" label="Вода в день, мл" value={f.waterGoal} onChange={set("waterGoal")} />
        <Field id="sg" label="Шаги в день" value={f.stepsGoal} onChange={set("stepsGoal")} />
        <Field id="slg" label="Сон, часов" value={f.sleepGoal} onChange={set("sleepGoal")} decimal />
        <Button type="submit" className="col-span-2 mt-1">
          Сохранить
        </Button>
      </form>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  decimal,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  decimal?: boolean;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} inputMode={decimal ? "decimal" : "numeric"} value={value} onChange={onChange} />
    </div>
  );
}

function AddValue({ label, placeholder, onAdd }: { label: string; placeholder?: string; onAdd: (v: number) => void }) {
  const [v, setV] = useState("");
  return (
    <form
      className="mt-3 flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const n = parseNum(v);
        if (!Number.isFinite(n) || n <= 0) return;
        onAdd(n);
        setV("");
      }}
    >
      <div className="flex-1">
        <Label>{label}</Label>
        <Input inputMode="decimal" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
      </div>
      <Button type="submit" size="icon" className="size-11 shrink-0" aria-label="Сохранить">
        <Plus />
      </Button>
    </form>
  );
}

function History({ items, onDelete }: { items: { key: string; text: string }[]; onDelete: (k: string) => void }) {
  return (
    <ul className="mt-3 divide-y divide-border text-sub">
      {items.map((i) => (
        <li key={i.key} className="num flex items-center justify-between py-1.5 text-muted-foreground">
          {i.text}
          <button aria-label="Удалить запись" className="p-1.5" onClick={() => onDelete(i.key)}>
            <Trash2 className="size-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}

const MEASURES: { key: keyof Omit<MeasureEntry, "date">; label: string }[] = [
  { key: "neck", label: "Шея" },
  { key: "chest", label: "Грудь" },
  { key: "waist", label: "Талия" },
  { key: "hips", label: "Бёдра" },
  { key: "arm", label: "Бицепс" },
  { key: "thigh", label: "Бедро" },
];

function Measures({ s }: { s: State }) {
  const list = [...s.measures].sort((a, b) => a.date.localeCompare(b.date));
  const last = list.at(-1);
  const prev = list.at(-2);
  const [f, setF] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);
  const waist = list.filter((m) => m.waist);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Ruler className="size-4 text-d-body" />
          <CardTitle>Замеры тела, см</CardTitle>
        </div>
        {last ? <span className="text-caption text-muted-foreground">{shortDate(last.date)}</span> : null}
      </CardHeader>
      {last ? (
        <div className="mb-3 grid grid-cols-3 gap-2">
          {MEASURES.map(({ key, label }) => {
            const v = last[key];
            const d = v != null && prev?.[key] != null ? v - prev[key]! : null;
            return (
              <div key={key} className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-caption text-muted-foreground">{label}</p>
                <p className="num text-headline font-semibold">{v != null ? fmtNum(v, 1) : "—"}</p>
                {d ? (
                  <p className="num text-caption text-muted-foreground">
                    {d > 0 ? "+" : "−"}
                    {fmtNum(Math.abs(d), 1)}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <Empty text="Замеры помогают видеть прогресс, даже когда вес стоит на месте." />
      )}
      {waist.length > 1 ? (
        <>
          <p className="mb-1 text-caption text-muted-foreground">Обхват талии</p>
          <LineChart
            labels={waist.map((m) => shortDate(m.date))}
            series={[{ name: "Талия", data: waist.map((m) => m.waist!) }]}
            height={150}
            formatValue={(v) => `${fmtNum(v, 1)} см`}
            formatTick={(v) => fmtNum(v)}
            label="Обхват талии"
          />
        </>
      ) : null}
      {open ? (
        <form
          className="mt-3 grid grid-cols-3 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const entry: MeasureEntry = { date: todayKey() };
            for (const { key } of MEASURES) {
              const n = parseNum(f[key] ?? "");
              if (Number.isFinite(n) && n > 0) entry[key] = n;
            }
            if (Object.keys(entry).length === 1) return;
            update((st) => ({ ...st, measures: [...st.measures.filter((m) => m.date !== entry.date), entry] }));
            setF({});
            setOpen(false);
          }}
        >
          {MEASURES.map(({ key, label }) => (
            <div key={key}>
              <Label htmlFor={`m-${key}`}>{label}</Label>
              <Input
                id={`m-${key}`}
                inputMode="decimal"
                value={f[key] ?? ""}
                placeholder={last?.[key] != null ? String(last[key]) : ""}
                onChange={(e) => setF({ ...f, [key]: e.target.value })}
              />
            </div>
          ))}
          <Button type="submit" className="col-span-3 mt-1">
            Сохранить замеры
          </Button>
        </form>
      ) : (
        <Button variant="secondary" className="mt-3 w-full" onClick={() => setOpen(true)}>
          <Plus /> Новые замеры
        </Button>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- сон
function Sleep({ s }: { s: State }) {
  const goal = s.profile.sleepGoal;
  const map = new Map(s.sleep.map((e) => [e.date, e]));
  const days = lastDays(14);
  const data = days.map((d) => ({ label: dayLabel(d), hint: `${weekday(d)}, ${shortDate(d)}`, value: map.get(d)?.hours ?? null }));
  const vals = data.map((d) => d.value).filter((v): v is number => v != null);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const today = map.get(todayKey());
  const [hours, setHours] = useState("");
  const [quality, setQuality] = useState(3);

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Сегодня" value={today ? `${fmtNum(today.hours, 1)} ч` : "—"} />
        <Stat label="Среднее" value={avg ? `${fmtNum(avg, 1)} ч` : "—"} />
        <Stat label="Цель" value={`${goal} ч`} />
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Moon className="size-4 text-d-sleep" />
            <CardTitle>Сон за 2 недели</CardTitle>
          </div>
        </CardHeader>
        {vals.length ? (
          <BarTrend data={data} unit="ч" goal={goal} color={C.sleep} digits={1} />
        ) : (
          <Empty text="Записывайте, сколько спали, — увидите закономерности." />
        )}
        <p className="mt-1 text-caption text-muted-foreground">Пунктир — ваша цель.</p>
      </Card>
      <Card>
        <CardTitle className="mb-3">Как спали этой ночью?</CardTitle>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const h = parseNum(hours);
            if (!Number.isFinite(h) || h <= 0 || h > 24) return;
            update((st) => ({
              ...st,
              sleep: [...st.sleep.filter((x) => x.date !== todayKey()), { date: todayKey(), hours: h, quality }],
            }));
            setHours("");
          }}
        >
          <div>
            <Label htmlFor="sh">Часов сна</Label>
            <Input id="sh" inputMode="decimal" placeholder="Например, 7,5" value={hours} onChange={(e) => setHours(e.target.value)} />
          </div>
          <div>
            <Label>Качество</Label>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((q) => (
                <button
                  key={q}
                  type="button"
                  aria-pressed={quality === q}
                  onClick={() => setQuality(q)}
                  className={cn(
                    "h-10 rounded-md px-0.5 text-caption font-medium leading-tight",
                    quality === q ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground",
                  )}
                >
                  {["Плохо", "Так себе", "Норм", "Хорошо", "Отлично"][q - 1]}
                </button>
              ))}
            </div>
          </div>
          <Button type="submit" className="w-full">
            Сохранить
          </Button>
        </form>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------- вода
function Water({ s }: { s: State }) {
  const goal = s.profile.waterGoal;
  const today = s.water[todayKey()] ?? 0;
  const days = lastDays(14);
  const data = days.map((d) => ({ label: dayLabel(d), hint: `${weekday(d)}, ${shortDate(d)}`, value: s.water[d] ?? null }));
  const add = (ml: number) =>
    update((st) => ({ ...st, water: { ...st.water, [todayKey()]: Math.max(0, (st.water[todayKey()] ?? 0) + ml) } }));
  const pct = (today / goal) * 100;

  return (
    <>
      <Card>
        <div className="flex items-center gap-2">
          <Droplet className="size-4 text-d-water" />
          <CardTitle>Вода сегодня</CardTitle>
        </div>
        <p className="num mt-2 text-display font-bold leading-none tracking-tight">
          {fmtNum(today)} <span className="text-headline font-medium text-muted-foreground">/ {fmtNum(goal)} мл</span>
        </p>
        <Progress value={pct} color={pct >= 100 ? C.good : C.water} className="mt-3 h-3" />
        <div className="mt-4 grid grid-cols-4 gap-2">
          <Button variant="secondary" onClick={() => add(-250)} aria-label="Убрать 250 мл">
            <Minus />
          </Button>
          <Button variant="secondary" onClick={() => add(150)}>
            +150
          </Button>
          <Button variant="secondary" onClick={() => add(250)}>
            +250
          </Button>
          <Button onClick={() => add(500)}>+500</Button>
        </div>
      </Card>
      <Card>
        <CardTitle className="mb-3">Вода за 2 недели</CardTitle>
        {data.some((d) => d.value) ? (
          <BarTrend data={data} unit="мл" goal={goal} color={C.water} />
        ) : (
          <Empty text="Отмечайте каждый стакан — здесь появится график." />
        )}
      </Card>
    </>
  );
}

// ---------------------------------------------------------------- шаги
function Steps({ s }: { s: State }) {
  const goal = s.profile.stepsGoal;
  const today = s.steps[todayKey()] ?? 0;
  const days = lastDays(14);
  const data = days.map((d) => ({ label: dayLabel(d), hint: `${weekday(d)}, ${shortDate(d)}`, value: s.steps[d] ?? null }));
  const vals = data.map((d) => d.value).filter((v): v is number => v != null);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  const hit = vals.filter((v) => v >= goal).length;

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Сегодня" value={fmtNum(today)} />
        <Stat label="Среднее" value={avg ? fmtNum(avg) : "—"} />
        <Stat label="Цель выполнена" value={`${hit} дн.`} />
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Footprints className="size-4 text-d-steps" />
            <CardTitle>Шаги за 2 недели</CardTitle>
          </div>
        </CardHeader>
        <Progress value={(today / goal) * 100} color={today >= goal ? C.good : C.steps} className="mb-3" />
        {vals.length ? (
          <BarTrend data={data} unit="шагов" goal={goal} color={C.steps} />
        ) : (
          <Empty text="Внесите шаги из приложения «Здоровье» на iPhone — так увидите динамику." />
        )}
        <AddValue
          label="Шаги за сегодня"
          placeholder="Например, 8500"
          onAdd={(v) => update((st) => ({ ...st, steps: { ...st.steps, [todayKey()]: Math.round(v) } }))}
        />
        <p className="mt-2 text-caption text-muted-foreground">
          Сайт не может сам читать данные iPhone, поэтому шаги вводятся вручную.
        </p>
      </Card>
    </>
  );
}
