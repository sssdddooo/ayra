// Даты храним строкой "ГГГГ-ММ-ДД" по местному времени — так проще сравнивать и хранить.
export type Period = "day" | "week" | "month";

const pad = (n: number) => String(n).padStart(2, "0");

export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromKey(k: string): Date {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayKey(): string {
  return toKey(new Date());
}

export function addDays(k: string, n: number): string {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Начало периода, в который попадает дата: день, неделя (с понедельника) или месяц. */
export function periodStart(k: string, p: Period): string {
  const d = fromKey(k);
  if (p === "week") {
    const wd = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - wd);
  } else if (p === "month") {
    d.setDate(1);
  }
  return toKey(d);
}

export function periodEnd(k: string, p: Period): string {
  const s = fromKey(periodStart(k, p));
  if (p === "week") s.setDate(s.getDate() + 6);
  else if (p === "month") {
    s.setMonth(s.getMonth() + 1);
    s.setDate(0);
  }
  return toKey(s);
}

export function inPeriod(k: string, anchor: string, p: Period): boolean {
  return k >= periodStart(anchor, p) && k <= periodEnd(anchor, p);
}

/** Последние n дней, заканчивая сегодняшним (по возрастанию). */
export function lastDays(n: number, end = todayKey()): string[] {
  return Array.from({ length: n }, (_, i) => addDays(end, i - (n - 1)));
}

export function monthKey(k: string): string {
  return k.slice(0, 7);
}

export function lastMonths(n: number, end = todayKey()): string[] {
  const d = fromKey(end);
  d.setDate(1);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(toKey(x).slice(0, 7));
  }
  return out;
}

const MONTHS = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const MONTHS_FULL = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

export function shortDate(k: string): string {
  const d = fromKey(k);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function dayLabel(k: string): string {
  return String(fromKey(k).getDate());
}

export function weekday(k: string): string {
  return WEEKDAYS[fromKey(k).getDay()];
}

export function monthLabel(m: string): string {
  const [y, mm] = m.split("-").map(Number);
  return `${MONTHS_FULL[mm - 1]} ${y}`;
}

export function monthShort(m: string): string {
  return MONTHS[Number(m.split("-")[1]) - 1];
}

export const PERIOD_LABEL: Record<Period, string> = {
  day: "День",
  week: "Неделя",
  month: "Месяц",
};
