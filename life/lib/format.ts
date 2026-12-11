// Деньги форматируются в lib/money.ts (копейки, без «−0»). Экспорт оставлен для старых импортов.
export { fmtMoney } from "./money";

export const fmtNum = (n: number, digits = 0) =>
  n.toLocaleString("ru-RU", { maximumFractionDigits: digits, minimumFractionDigits: 0 });

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Безопасно превращает текст из поля ввода в число (понимает и запятую). */
export const parseNum = (s: string): number => {
  let t = s.replace(/[\s\u00a0\u202f]/g, "");
  // «1.200,50» — точка разделяет тысячи, запятая — копейки
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t)) t = t.replace(/\./g, "");
  t = t.replace(",", ".");
  if (!/^[-+]?\d*\.?\d+$/.test(t)) return NaN; // «12abc» — не число
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : NaN;
};
