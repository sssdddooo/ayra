"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Check, ChevronRight, Copy, Download, Settings2, Upload } from "lucide-react";
import { FluidType } from "@/components/ui/fluid-type";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Select } from "@/components/ui/input";
import { FolderShelf } from "@/components/folder-shelf";
import { Accounts } from "@/components/accounts";
import { Assistant, Toast, addParsed } from "@/components/assistant";
import { parseQuick } from "@/lib/assistant";
import { CategoryIcon, TxForm, TxRow } from "@/components/finance";
import { exportData, importData, update, useAppState, useHydrated, type Transaction, type TxType } from "@/lib/store";
import { monthKey, shortDate, todayKey, weekday } from "@/lib/date";
import { fmtMoney, uid } from "@/lib/format";
import { capital, daysInMonth, daysUntil, monthTotals, payRecurring, plural, totalInGoals, totalOnAccounts, upcoming } from "@/lib/finance";
import { MONO_GLASS } from "@/lib/colors";
import { cn } from "@/lib/utils";

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Доброй ночи";
  if (h < 12) return "Доброе утро";
  if (h < 18) return "Добрый день";
  return "Добрый вечер";
}

const CURRENCIES = ["₽", "$", "€", "₸", "₴", "Br", "сум", "₾", "֏", "£"];

/**
 * Главная — финансовая сводка: капитал, месяц в цифрах, сколько можно тратить в день,
 * быстрые действия, счета, ближайшие платежи и последние операции.
 */
export function HomeView() {
  const s = useAppState();
  const ready = useHydrated();
  const [sheet, setSheet] = useState<null | TxType | "settings">(null);
  const [edit, setEdit] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<Transaction | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  // Siri и «Команды»: ссылка вида …/life-app/?add=кофе%20250 сразу записывает операцию.
  const handled = useRef(false);
  useEffect(() => {
    if (!ready || handled.current) return;
    handled.current = true;
    const url = new URL(window.location.href);
    const q = url.searchParams.get("add");
    if (!q) return;
    url.searchParams.delete("add");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    const p = parseQuick(q, s);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- одноразовая обработка ссылки из «Команд»
    if (p) setToast(addParsed(s, p));
    else alert(`Не понял «${q}». Скажите, например: «кофе 250».`);
  }, [ready, s]);

  const today = todayKey();
  const m = monthKey(today);
  const cur = s.currency;
  const { income, expense } = monthTotals(s, m);
  const soon = upcoming(s, 14);
  const unpaidThisMonth = upcoming(s, 40)
    .filter((u) => monthKey(u.date) === m && u.r.type === "expense")
    .reduce((x, u) => x + u.r.amount, 0);
  const daysLeft = daysInMonth(m) - Number(today.slice(8, 10)) + 1;
  const free = income - expense - unpaidThisMonth;
  const perDay = free > 0 ? free / daysLeft : 0;
  const recent = [...s.transactions].sort((a, b) => b.date.localeCompare(a.date) || 0).slice(0, 5);
  const inGoals = totalInGoals(s);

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

      {/* Фирменная надпись — лицо приложения */}
      <div className="relative my-1 h-[130px]" data-no-swipe>
        {s.saver ? (
          <p className="grid h-full place-items-center text-[112px] font-bold leading-none tracking-[-0.04em] text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.6)]">
            ayra
          </p>
        ) : (
          <FluidType lines={["ayra"]} colors={MONO_GLASS} className="font-bold tracking-[-0.04em]" outline="rgba(255,255,255,0.6)" />
        )}
      </div>

      <section className="space-y-3 px-4">
        {/* Капитал и месяц */}
        <Card>
          <p className="text-sub text-muted-foreground">Всего денег</p>
          <p className="num mt-0.5 text-[40px] font-bold leading-[44px] tracking-tight">{fmtMoney(capital(s), cur)}</p>
          <p className="mt-1 text-caption text-muted-foreground">
            на счетах {fmtMoney(totalOnAccounts(s), cur)}
            {inGoals ? ` · в копилках ${fmtMoney(inGoals, cur)}` : ""}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-4">
            <Mini label="Доходы" value={fmtMoney(income, cur)} />
            <Mini label="Расходы" value={fmtMoney(expense, cur)} />
            <Mini label="Разница" value={`${income - expense > 0 ? "+" : ""}${fmtMoney(income - expense, cur)}`} />
          </div>
          {income > 0 ? (
            <p className="mt-3 rounded-lg bg-white/[0.05] px-3 py-2.5 text-sub">
              {free > 0 ? (
                <>
                  Можно тратить <b className="num">≈ {fmtMoney(perDay, cur)}</b> в день до конца месяца
                  {unpaidThisMonth ? <span className="text-muted-foreground"> (с учётом платежей)</span> : null}
                </>
              ) : (
                <>Расходы уже превысили доходы этого месяца на {fmtMoney(-free, cur)}</>
              )}
            </p>
          ) : null}

          <div className="mt-4 grid grid-cols-3 gap-2">
            <Quick icon={<ArrowUpRight />} label="Расход" onClick={() => setSheet("expense")} />
            <Quick icon={<ArrowDownLeft />} label="Доход" onClick={() => setSheet("income")} />
            <Quick icon={<ArrowLeftRight />} label="Перевод" onClick={() => setSheet("transfer")} />
          </div>
        </Card>

        <Assistant s={s} onAdded={setToast} />

        <Accounts s={s} />

        {soon.length ? (
          <Card>
            <div className="mb-1 flex items-baseline justify-between">
              <CardTitle>Скоро платить</CardTitle>
              <Link href="/plans/" className="text-sub text-muted-foreground">
                Все
              </Link>
            </div>
            <ul className="divide-y divide-border">
              {soon.slice(0, 4).map(({ r, date, overdue }) => {
                const d = daysUntil(date);
                return (
                  <li key={r.id + date} className="flex items-center gap-3 py-2.5">
                    <CategoryIcon name={r.category} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-body">{r.name}</p>
                      <p className={cn("text-caption", overdue ? "text-foreground" : "text-muted-foreground")}>
                        {overdue ? "просрочено · " : ""}
                        {d === 0 ? "сегодня" : d === 1 ? "завтра" : d > 0 ? `через ${d} ${plural(d, "день", "дня", "дней")}` : shortDate(date)}
                      </p>
                    </div>
                    <span className="num text-body font-semibold">
                      {r.type === "income" ? "+" : "−"}
                      {fmtMoney(r.amount, cur)}
                    </span>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => update((st) => payRecurring(st, r, monthKey(date), uid()))}
                    >
                      {r.type === "income" ? "Пришло" : "Оплатил"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : null}

        <Card>
          <div className="mb-1 flex items-baseline justify-between">
            <CardTitle>Последние операции</CardTitle>
            {recent.length ? (
              <Link href="/operations/" className="flex items-center text-sub text-muted-foreground">
                Все <ChevronRight className="size-4" />
              </Link>
            ) : null}
          </div>
          {recent.length ? (
            <ul className="divide-y divide-border">
              {recent.map((t) => (
                <TxRow key={t.id} s={s} t={t} onClick={() => setEdit(t)} />
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sub text-muted-foreground">
              Пока пусто. Нажмите «Расход» или «Доход» выше, чтобы записать первую операцию.
            </p>
          )}
        </Card>

        <h2 className="px-1 pt-3 text-title font-semibold tracking-tight">Чеки и документы</h2>
        {ready ? <FolderShelf folders={s.folders} layout="row" /> : <div className="h-[260px]" />}
      </section>

      <Sheet
        open={sheet === "expense" || sheet === "income" || sheet === "transfer"}
        onClose={() => setSheet(null)}
        title="Новая операция"
      >
        {sheet && sheet !== "settings" ? <TxForm key={sheet} s={s} defaultType={sheet} onDone={() => setSheet(null)} /> : null}
      </Sheet>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Операция">
        {edit ? <TxForm key={edit.id} s={s} initial={edit} onDone={() => setEdit(null)} /> : null}
      </Sheet>
      <Toast tx={toast} s={s} onClose={closeToast} />
      <Sheet open={sheet === "settings"} onClose={() => setSheet(null)} title="Настройки">
        <SiriSetting />
        <div className="my-4 h-px bg-border" />
        <CurrencySetting value={cur} />
        <div className="my-4 h-px bg-border" />
        <EnergySetting on={!!s.saver} />
        <div className="my-4 h-px bg-border" />
        <DataSettings />
      </Sheet>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-caption text-muted-foreground">{label}</p>
      <p className="num truncate text-body font-semibold">{value}</p>
    </div>
  );
}

function Quick({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-12 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.08] text-body font-semibold text-white transition-transform active:scale-[0.97] active:bg-white/[0.12] [&_svg]:size-[18px]"
    >
      {icon}
      {label}
    </button>
  );
}

/** Инструкция: запись расходов голосом через Siri и приложение «Команды». */
function SiriSetting() {
  const [copied, setCopied] = useState(false);
  const link = typeof window === "undefined" ? "" : `${window.location.origin}${window.location.pathname.replace(/[^/]*$/, "")}?add=`;
  return (
    <div>
      <CardTitle>Записывать голосом через Siri</CardTitle>
      <CardDescription className="mt-1">
        Скажете «Привет, Siri, ayra» → назовёте трату («такси 430») → она запишется сама. Настраивается один раз в приложении «Команды».
      </CardDescription>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sub">
        <li>Скопируйте ссылку кнопкой ниже.</li>
        <li>
          Откройте <b>Команды</b> → <b>+</b> → <b>Добавить действие</b> → найдите <b>«Диктовать текст»</b>, язык — русский.
        </li>
        <li>
          Добавьте действие <b>«Кодировать URL»</b> (в поиске — «кодир» или «URL Encode»): оно подготовит русские буквы для ссылки.
        </li>
        <li>
          Добавьте действие <b>«URL»</b>, вставьте ссылку и сразу после неё вставьте переменную <b>«Текст в кодировке URL»</b>.
        </li>
        <li>
          Добавьте действие <b>«Открыть URL-адреса»</b>.
        </li>
        <li>
          Назовите команду, например <b>«ayra»</b>, и нажмите «Готово».
        </li>
      </ol>
      <div className="mt-3 flex gap-2">
        <code className="min-w-0 flex-1 truncate rounded-md bg-white/[0.06] px-3 py-2.5 text-caption">{link}</code>
        <Button
          variant="secondary"
          className="shrink-0"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              prompt("Скопируйте ссылку:", link);
            }
          }}
        >
          {copied ? <Check /> : <Copy />} {copied ? "Готово" : "Копировать"}
        </Button>
      </div>
      <p className="mt-2 text-caption text-muted-foreground">
        Важно: команда открывает ayra в Safari. Если вы добавили ayra на экран «Домой», у иконки и у Safari на iPhone
        разная память — операции из Siri попадут туда, где открыт Safari. Чтобы всё было в одном месте, пользуйтесь ayra
        через Safari или переносите данные кнопками «Скачать / Загрузить» ниже.
      </p>
    </div>
  );
}

function CurrencySetting({ value }: { value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <CardTitle>Валюта</CardTitle>
        <CardDescription className="mt-1">Знак в суммах. Пересчёта по курсу нет.</CardDescription>
      </div>
      <Select
        value={value}
        onChange={(e) => update((st) => ({ ...st, currency: e.target.value }))}
        className="w-24 shrink-0 text-center"
        aria-label="Валюта"
      >
        {(CURRENCIES.includes(value) ? CURRENCIES : [value, ...CURRENCIES]).map((c) => (
          <option key={c}>{c}</option>
        ))}
      </Select>
    </div>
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
            a.download = `ayra-${todayKey()}.json`;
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
              alert("Не получилось прочитать файл. Нужен файл, скачанный из ayra.");
            }
          }}
        />
      </div>
    </div>
  );
}
