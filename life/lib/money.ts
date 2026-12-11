// Денежная арифметика без ошибок округления.
// Суммы хранятся в рублях с двумя знаками (как раньше — данные не меняются),
// а складываются и вычитаются в копейках, то есть в целых числах.

/** Рубли → копейки (целое). */
export const toMinor = (n: number) => Math.round((Number.isFinite(n) ? n : 0) * 100);
/** Копейки → рубли. */
export const fromMinor = (m: number) => m / 100;
/** Округлить до копеек. */
export const roundMoney = (n: number) => fromMinor(toMinor(n));
/** Сумма списка без накопления ошибки: 0,1 + 0,2 = 0,3. */
export const sumMoney = (list: number[]) => fromMinor(list.reduce((acc, n) => acc + toMinor(n), 0));

export type CentsMode = "auto" | "always" | "never";

/**
 * «1 234 ₽», «1 234,50 ₽», «−56 ₽». Никогда не выводит «−0 ₽».
 * cents: auto — копейки, только если они есть; never — округлить до рубля (для средних и прогнозов).
 */
export function fmtMoney(n: number, currency = "₽", cents: CentsMode = "auto") {
  const parts = moneyParts(n, cents);
  return `${parts.sign}${parts.int}${parts.frac ? `,${parts.frac}` : ""} ${currency}`;
}

/** Части суммы для красивого вывода: знак, рубли с разрядами, копейки. */
export function moneyParts(n: number, cents: CentsMode = "auto") {
  let m = toMinor(n);
  if (cents === "never") m = Math.round(m / 100) * 100;
  const abs = Math.abs(m);
  const rub = Math.floor(abs / 100);
  const kop = abs % 100;
  return {
    sign: m < 0 ? "−" : "",
    int: rub.toLocaleString("ru-RU").replace(/\s/g, " "),
    frac: cents === "always" || (cents === "auto" && kop) ? String(kop).padStart(2, "0") : "",
    zero: m === 0,
  };
}
