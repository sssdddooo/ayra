export const fmtMoney = (n: number, currency = "₽") =>
  `${n < 0 ? "−" : ""}${Math.abs(Math.round(n)).toLocaleString("ru-RU")} ${currency}`;

export const fmtNum = (n: number, digits = 0) =>
  n.toLocaleString("ru-RU", { maximumFractionDigits: digits, minimumFractionDigits: 0 });

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Безопасно превращает текст из поля ввода в число (понимает и запятую). */
export const parseNum = (s: string): number => {
  const n = parseFloat(s.replace(",", ".").replace(/\s/g, ""));
  return Number.isFinite(n) ? n : NaN;
};
