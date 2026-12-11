"use client";

import { roundMoney } from "@/lib/money";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Check, ChevronRight, Copy, Download, Settings2, Upload } from "lucide-react";
import { FluidType } from "@/components/ui/fluid-type";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Select } from "@/components/ui/input";
import { SettingRow } from "@/components/ui/switch";
import { Money } from "@/components/ui/money";
import { FolderShelf } from "@/components/folder-shelf";
import { Accounts } from "@/components/accounts";
import { Assistant, DraftSheet, Toast, parsedDraft } from "@/components/assistant";
import { parseQuick, readAddParam } from "@/lib/assistant";
import { CategoryIcon, TxForm, TxRow } from "@/components/finance";
import { exportData, hasImportBackup, importData, undoImport, update, useAppState, useHydrated, type State, type Transaction, type TxType } from "@/lib/store";
import { addDays, monthKey, shortDate, todayKey, weekday } from "@/lib/date";
import { fmtMoney, uid } from "@/lib/format";
import { capital, daysUntil, futureTransactions, monthTotals, payRecurring, plural, totalInGoals, totalOnAccounts, upcoming, type PlannedItem } from "@/lib/finance";
import { DailyBudget } from "@/components/daily-budget";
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

  // Siri и «Команды»: ссылка вида …/life-app/?add=кофе%20250 открывает запись на проверку (E5)
  const [draft, setDraft] = useState<{ tx: Partial<Transaction>; note: string } | null>(null);
  const handled = useRef(false);
  useEffect(() => {
    if (!ready || handled.current) return;
    handled.current = true;
    const q = readAddParam(window.location.search);
    if (q == null) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("add");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    const p = parseQuick(q, s);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- одноразовая обработка ссылки из «Команд»
    setDraft(
      p
        ? { tx: parsedDraft(s, p), note: `Siri услышала: «${q}». Если всё верно — нажмите «Записать».` }
        : { tx: { type: "expense", note: q }, note: `Не нашли сумму в «${q}». Впишите её вручную.` },
    );
  }, [ready, s]);

  const today = todayKey();
  const m = monthKey(today);
  const cur = s.currency;
  const { income, expense } = monthTotals(s, m);
  const soon = comingUp(s, today);
  // Последние операции — только наступившие; будущие видны в «Скоро» и в «Операциях»
  const recent = s.transactions
    .filter((t) => t.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const inGoals = totalInGoals(s);

  return (
    <div>
      <header className="flex items-start justify-between gap-3 px-5 pt-[calc(env(safe-area-inset-top)+18px)]">
        <div>
          <p className="text-sub text-ink-3">
            {weekday(today)}, {shortDate(today)}
          </p>
          <p className="text-display font-bold tracking-tight">{greeting()}</p>
        </div>
        <Button
          variant="secondary"
          size="icon"
          className="size-11 rounded-full bg-surface"
          aria-label="Настройки"
          onClick={() => setSheet("settings")}
        >
          <Settings2 className="size-5" />
        </Button>
      </header>

      {/* Фирменная надпись — лицо приложения */}
      <div className="relative my-1 h-[112px]" data-no-swipe>
        {s.saver ? (
          <p className="grid h-full place-items-center text-[96px] font-bold leading-none tracking-[-0.04em] text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.6)]">
            ayra
          </p>
        ) : (
          <FluidType lines={["ayra"]} colors={MONO_GLASS} className="font-bold tracking-[-0.04em]" outline="rgba(255,255,255,0.6)" />
        )}
      </div>

      <section className="space-y-3 px-4">
        {/* 1. Сколько у меня денег */}
        <Card className="rise">
          <p className="text-sub text-ink-3">Всего денег</p>
          <Money value={capital(s)} currency={cur} size="xl" className="mt-1" />
          <p className="mt-1 text-caption text-ink-3">
            на счетах {fmtMoney(totalOnAccounts(s), cur)}
            {inGoals ? ` · в копилках ${fmtMoney(inGoals, cur)}` : ""}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4">
            <Mini label={`Доходы, ${monthShort(m)}`} value={fmtMoney(income, cur)} />
            <Mini label="Расходы" value={fmtMoney(expense, cur)} />
            <Mini label="Разница" value={`${roundMoney(income - expense) > 0 ? "+" : ""}${fmtMoney(income - expense, cur)}`} />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <Quick icon={<ArrowUpRight />} label="Расход" onClick={() => setSheet("expense")} />
            <Quick icon={<ArrowDownLeft />} label="Доход" onClick={() => setSheet("income")} />
            <Quick icon={<ArrowLeftRight />} label="Перевод" onClick={() => setSheet("transfer")} />
          </div>
        </Card>

        {/* 2. Сколько можно тратить сегодня и чем закончится месяц */}
        <DailyBudget s={s} onIncome={() => setSheet("income")} />

        <Assistant s={s} onAdded={setToast} />

        {/* 3. Что предстоит оплатить */}
        {soon.length ? (
          <Card>
            <div className="mb-1 flex items-baseline justify-between">
              <CardTitle>Скоро</CardTitle>
              <Link href="/plans/" className="flex h-10 items-center text-sub text-ink-3">
                Планы <ChevronRight className="size-4" />
              </Link>
            </div>
            <ul className="divide-y divide-border">
              {soon.slice(0, 5).map((p) => {
                const d = daysUntil(p.date);
                return (
                  <li key={p.key} className="flex items-center gap-3 py-2.5">
                    <CategoryIcon name={p.category} />
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => (p.tx ? setEdit(p.tx) : undefined)}
                      disabled={!p.tx}
                    >
                      <p className="truncate text-body">{p.name}</p>
                      <p className={cn("truncate text-caption", p.overdue ? "font-semibold text-ink" : "text-ink-3")}>
                        {p.overdue ? `просрочено · ${shortDate(p.date)}` : d === 0 ? "сегодня" : d === 1 ? "завтра" : `через ${d} ${plural(d, "день", "дня", "дней")}`}
                        {p.tx ? " · запланировано" : ""}
                      </p>
                    </button>
                    <span className="num shrink-0 text-body font-semibold">
                      {p.type === "income" ? "+" : "−"}
                      {fmtMoney(p.amount, cur)}
                    </span>
                    {p.recurring ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="shrink-0"
                        onClick={() => update((st) => payRecurring(st, p.recurring!, monthKey(p.date), uid()))}
                      >
                        {p.type === "income" ? "Пришло" : "Оплатил"}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : null}

        {/* 4. Счета — компактно */}
        <Accounts s={s} />

        {/* 5. Последние операции с датой и счётом */}
        <Card>
          <div className="mb-1 flex items-baseline justify-between">
            <CardTitle>Последние операции</CardTitle>
            {recent.length ? (
              <Link href="/operations/" className="flex h-10 items-center text-sub text-ink-3">
                Все <ChevronRight className="size-4" />
              </Link>
            ) : null}
          </div>
          {recent.length ? (
            <ul className="divide-y divide-border">
              {recent.map((t) => (
                <TxRow key={t.id} s={s} t={t} withDate onClick={() => setEdit(t)} />
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sub text-ink-3">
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
      <DraftSheet s={s} draft={draft?.tx ?? null} note={draft?.note} onClose={() => setDraft(null)} onSaved={setToast} />
      <Toast tx={toast} s={s} onClose={closeToast} />
      <Sheet open={sheet === "settings"} onClose={() => setSheet(null)} title="Настройки">
        <SiriSetting />
        <div className="my-4 h-px bg-border" />
        <CurrencySetting value={cur} />
        <div className="my-4 h-px bg-border" />
        <SettingRow
          title="Живой фон"
          text="Анимированные символы вместо спокойной геометрии."
          on={!!s.liveBg}
          onChange={(v) => update((st) => ({ ...st, liveBg: v }))}
        />
        <div className="my-4 h-px bg-border" />
        <SettingRow
          title="Экономия энергии"
          text="Без анимаций фона и живой надписи ayra."
          on={!!s.saver}
          onChange={(v) => update((st) => ({ ...st, saver: v }))}
        />
        <div className="my-4 h-px bg-border" />
        <Link href="/design-system/" className="flex items-center justify-between py-1 text-headline font-semibold" onClick={() => setSheet(null)}>
          Дизайн-система AYRA <ChevronRight className="size-5 text-ink-3" />
        </Link>
        <div className="my-4 h-px bg-border" />
        <DataSettings />
      </Sheet>
    </div>
  );
}

const MONTHS_SHORT = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const monthShort = (m: string) => MONTHS_SHORT[Number(m.slice(5, 7)) - 1];

/** Ближайшие 14 дней: неотмеченные регулярные платежи (и просроченные) + операции с будущей датой. */
function comingUp(s: State, today: string): PlannedItem[] {
  const limit = addDays(today, 14);
  const items: PlannedItem[] = upcoming(s, 14).map(({ r, date, overdue }) => ({
    key: `r:${r.id}:${date}`,
    date,
    name: r.name,
    category: r.category,
    type: r.type,
    amount: r.amount,
    overdue,
    recurring: r,
  }));
  for (const t of futureTransactions(s, today)) {
    if (t.date > limit || t.type === "transfer") continue;
    items.push({ key: `t:${t.id}`, date: t.date, name: t.note || t.category, category: t.category, type: t.type, amount: t.amount, overdue: false, tx: t });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date));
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
      className="flex h-12 items-center justify-center gap-1.5 rounded-tile border border-line bg-surface text-body font-semibold text-white transition-transform active:scale-[0.97] active:bg-surface-2 [&_svg]:size-[18px]"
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
        Скажете «Привет, Siri, ayra» → назовёте трату («такси 430») → ayra откроется с готовой записью, останется проверить и нажать «Записать». Настраивается один раз в приложении «Команды».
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
        <code className="min-w-0 flex-1 truncate rounded-field bg-surface px-3 py-2.5 text-caption">{link}</code>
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

function DataSettings() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [canUndo, setCanUndo] = useState(hasImportBackup);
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
            if (!confirm("Заменить текущие данные данными из файла? Текущие можно будет вернуть.")) return;
            try {
              const r = importData(await f.text());
              setCanUndo(true);
              alert(
                `Готово! Загружено операций: ${r.transactions}.` +
                  (r.dropped ? ` Повреждённых записей пропущено: ${r.dropped}.` : ""),
              );
            } catch {
              alert("Не получилось прочитать файл. Нужен файл, скачанный из ayra.");
            }
          }}
        />
      </div>
      {canUndo ? (
        <Button
          variant="ghost"
          className="mt-2 w-full text-ink-3"
          onClick={() => {
            if (!confirm("Вернуть данные, которые были до последней загрузки копии?")) return;
            undoImport();
            setCanUndo(false);
          }}
        >
          Вернуть данные до загрузки
        </Button>
      ) : null}
    </div>
  );
}
