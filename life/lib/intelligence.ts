import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, type State, type Transaction } from "./store";
import { addDays, monthKey, periodStart, shortDate, todayKey } from "./date";
import { fmtMoney } from "./format";
import { fromMinor, toMinor } from "./money";
import { accountBalance, capital, dailyBudget, daysInMonth, daysUntil, goalSaved, plural, shiftMonth, totalInGoals, totalOnAccounts, upcoming } from "./finance";
import { comparePeriods, deltaPct } from "./analytics";
import { WORDS, parseQuick, type Parsed } from "./assistant";

// AYRA Intelligence — командный режим БЕЗ искусственного интеллекта.
// Вопрос разбирается по ключевым словам, ответ считается детерминированно из ваших данных
// теми же функциями, что и экраны приложения. Если вопрос не понят — так и говорим.
// Подключение настоящей языковой модели — через адаптер в lib/ai.ts (см. docs/AI.md).

export type Answer = {
  /** Короткий ответ одной-двумя фразами. */
  text: string;
  /** Подробности: подпись — значение. */
  lines?: { label: string; value: string }[];
  /** Как посчитано — чтобы ответ можно было проверить. */
  how?: string;
  /** Ссылка на экран с подробностями. */
  link?: { label: string; href: string };
  /** Фраза похожа на запись операции — предложить записать (после проверки). */
  draft?: Parsed;
  /** Вопрос не понят. */
  unknown?: boolean;
};

const norm = (q: string) => ` ${q.toLowerCase().replace(/ё/g, "е").replace(/[?!.,;:]/g, " ").replace(/\s+/g, " ").trim()} `;

// ---------------------------------------------------------------- период
const MONTHS = ["январ", "феврал", "март", "апрел", "ма", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр"];

export type Range = { from: string; to: string; label: string };

/** Период из вопроса. По умолчанию — этот месяц по сегодняшний день. */
export function parseRange(q: string, today = todayKey()): Range {
  const m = monthKey(today);
  const lastDay = (mm: string) => `${mm}-${String(daysInMonth(mm)).padStart(2, "0")}`;
  if (/\sсегодня\s/.test(q)) return { from: today, to: today, label: "сегодня" };
  if (/\sпозавчера\s/.test(q)) return { from: addDays(today, -2), to: addDays(today, -2), label: "позавчера" };
  if (/\sвчера\s/.test(q)) return { from: addDays(today, -1), to: addDays(today, -1), label: "вчера" };
  if (/прошл\S* недел/.test(q)) {
    const start = addDays(periodStart(today, "week"), -7);
    return { from: start, to: addDays(start, 6), label: "на прошлой неделе" };
  }
  if (/(эт\S*|текущ\S*) недел|\sза неделю\s|\sнеделю\s|\sнеделе\s/.test(q)) return { from: periodStart(today, "week"), to: today, label: "на этой неделе" };
  if (/прошл\S* месяц/.test(q)) {
    const pm = shiftMonth(m, -1);
    return { from: `${pm}-01`, to: lastDay(pm), label: "в прошлом месяце" };
  }
  if (/\s(за|в) (этом |текущем )?год|\sза год\s/.test(q)) return { from: `${today.slice(0, 4)}-01-01`, to: today, label: "в этом году" };
  if (/вс[её] время|\sвсего\s/.test(q)) return { from: "0000-01-01", to: today, label: "за всё время" };
  // «за ноябрь», «в марте»
  for (let i = 0; i < 12; i++) {
    const re = i === 4 ? /\s(в|за) ма[йея]\s/ : new RegExp(`\\s(в|за) ${MONTHS[i]}\\S*\\s`);
    if (re.test(q)) {
      let y = Number(today.slice(0, 4));
      if (i + 1 > Number(today.slice(5, 7))) y -= 1; // будущий месяц — значит прошлого года
      const mm = `${y}-${String(i + 1).padStart(2, "0")}`;
      const to = mm === m ? today : lastDay(mm);
      return { from: `${mm}-01`, to, label: `за ${["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"][i]}${y !== Number(today.slice(0, 4)) ? ` ${y}` : ""}` };
    }
  }
  return { from: `${m}-01`, to: today, label: "в этом месяце" };
}

// ---------------------------------------------------------------- категории
/** Категории из вопроса: по названию категории или по словарю («еда», «такси»). */
export function parseCategories(q: string): string[] {
  const out = new Set<string>();
  const tokens = q.trim().split(" ");
  for (const c of [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]) {
    const stem = c.toLowerCase().replace(/ё/g, "е").slice(0, Math.max(4, c.length - 2));
    if (c !== "Другое" && tokens.some((t) => t.startsWith(stem))) out.add(c);
  }
  // «на еду» — продукты и кафе вместе
  if (tokens.some((t) => /^ед[ау]?$|^питани/.test(t))) {
    out.add("Продукты");
    out.add("Кафе");
  }
  if (!out.size)
    for (const [cat, words] of WORDS) if (words.some((w) => (w.includes(" ") ? q.includes(w) : tokens.some((t) => t.startsWith(w))))) out.add(cat);
  return [...out];
}

// ---------------------------------------------------------------- суммы
function sumWhere(s: State, r: Range, pred: (t: Transaction) => boolean) {
  let sum = 0;
  let n = 0;
  for (const t of s.transactions) {
    if (t.date < r.from || t.date > r.to || !pred(t)) continue;
    sum += toMinor(t.amount);
    n++;
  }
  return { sum: fromMinor(sum), n };
}

const has = (q: string, ...words: string[]) => words.some((w) => q.includes(w));
const QUESTION = /\s(сколько|какие|какой|какая|когда|что|где|куда|покажи|сравни|хватит|прогноз|баланс|топ|итог)\S*\s/;

// ---------------------------------------------------------------- ответ
export function answer(question: string, s: State, today = todayKey()): Answer {
  const q = norm(question);
  const cur = s.currency;
  const money = (v: number, c: "auto" | "never" = "auto") => fmtMoney(v, cur, c);
  if (!q.trim()) return { text: "Спросите что-нибудь о деньгах, например: «Сколько я потратил на еду?»", unknown: true };

  // Запись операции: «кофе 250» без вопросительных слов
  if (!QUESTION.test(q) && /\d/.test(q)) {
    const p = parseQuick(question, s);
    if (p)
      return {
        text: `Похоже на запись: ${p.type === "income" ? "доход" : "расход"} ${money(p.amount)} · ${p.category}. Проверьте и запишите.`,
        draft: p,
      };
  }

  // Платежи
  if (has(q, "платеж", "платить", "оплат", "подписк", "счета за")) {
    const list = upcoming(s, 31);
    if (!list.length) return { text: "Неоплаченных регулярных платежей в ближайший месяц нет.", link: { label: "Планы", href: "/plans/" } };
    const sum = fromMinor(list.reduce((x, u) => x + (u.r.type === "expense" ? toMinor(u.r.amount) : 0), 0));
    return {
      text: `Впереди ${list.length} ${plural(list.length, "платёж", "платежа", "платежей")} на ${money(sum)}.`,
      lines: list.slice(0, 8).map((u) => {
        const d = daysUntil(u.date);
        return {
          label: `${u.r.name} · ${u.overdue ? "просрочено" : d === 0 ? "сегодня" : d === 1 ? "завтра" : shortDate(u.date)}`,
          value: `${u.r.type === "income" ? "+" : "−"}${money(u.r.amount)}`,
        };
      }),
      how: "Регулярные платежи из «Планов», ещё не отмеченные как оплаченные, на 31 день вперёд.",
      link: { label: "Открыть планы", href: "/plans/" },
    };
  }

  // Дневной лимит / прогноз
  if (has(q, "можно тратить", "можно потратить", "лимит на день", "в день можно", "дневн", "хватит", "прогноз", "конец месяца", "конца месяца")) {
    const b = dailyBudget(s, today);
    if (!b.hasBase)
      return { text: "Пока не из чего считать: запишите доход этого месяца или добавьте зарплату в «Планы».", link: { label: "Планы", href: "/plans/" } };
    return {
      text:
        b.forecast >= 0
          ? `Сегодня можно потратить ещё ${money(Math.max(0, b.leftToday), "never")}. При обычном темпе к концу месяца останется ≈ ${money(b.forecast, "never")}.`
          : `При обычном темпе до конца месяца не хватит ≈ ${money(-b.forecast, "never")}. Чтобы выйти в ноль, тратьте не больше ${money(b.limit, "never")} в день.`,
      lines: [
        { label: "Лимит в день", value: money(b.limit, "never") },
        { label: "Потрачено сегодня", value: money(b.spentToday) },
        { label: "Свободно до конца месяца", value: money(b.free) },
        { label: "Ожидаемые платежи", value: `−${money(b.plannedExpense)}` },
        { label: "Ожидаемые поступления", value: `+${money(b.plannedIncome)}` },
        { label: `Дней до конца месяца`, value: String(b.daysLeft) },
      ],
      how: "Свободно = доходы месяца − расходы до вчера + ожидаемые поступления − ожидаемые платежи. Лимит = свободно ÷ оставшиеся дни. Прогноз учитывает обычный темп трат без регулярных платежей и крупных разовых покупок.",
      link: { label: "Главная", href: "/" },
    };
  }

  // Копилки
  const goal = s.savings.find((g) => q.includes(` ${g.name.toLowerCase().replace(/ё/g, "е").slice(0, Math.max(3, g.name.length - 1))}`));
  if (goal || has(q, "копилк", "накопил", "отложил", "цел")) {
    const list = goal ? [goal] : s.savings;
    if (!list.length) return { text: "Копилок пока нет. Создайте цель в «Планах».", link: { label: "Планы", href: "/plans/" } };
    return {
      text: goal
        ? `В копилке «${goal.name}» ${money(goalSaved(s, goal.id, today))} из ${money(goal.target)}.`
        : `В копилках всего ${money(totalInGoals(s, today))}.`,
      lines: list.map((g) => {
        const saved = goalSaved(s, g.id, today);
        return { label: `${g.name}${g.deadline ? ` · до ${shortDate(g.deadline)}` : ""}`, value: `${money(saved)} · ${g.target ? Math.min(100, Math.round((saved / g.target) * 100)) : 0}%` };
      }),
      how: "Сумма копилки — пополнения минус снятия (переводы).",
      link: { label: "Планы", href: "/plans/" },
    };
  }

  // Баланс счёта или всего
  const acc = s.accounts.find((a) => {
    const n = a.name.toLowerCase().replace(/ё/g, "е");
    return q.includes(` ${n.length >= 4 ? n.slice(0, -1) : n}`);
  });
  if (acc && has(q, "сколько", "баланс", "остат", "денег", "есть")) {
    return {
      text: `На счёте «${acc.name}» ${money(accountBalance(s, acc.id, today))}.`,
      how: "Начальный остаток + доходы − расходы ± переводы, по сегодняшний день.",
      link: { label: "Операции счёта", href: `/operations/?account=${acc.id}` },
    };
  }
  if (has(q, "баланс", "капитал", "сколько денег", "сколько у меня", "всего денег", "остаток")) {
    return {
      text: `Всего ${money(capital(s, today))}: на счетах ${money(totalOnAccounts(s, today))}, в копилках ${money(totalInGoals(s, today))}.`,
      lines: s.accounts.map((a) => ({ label: a.name, value: money(accountBalance(s, a.id, today)) })),
      how: "Капитал = сумма балансов счетов + копилки. Будущие операции не учитываются.",
    };
  }

  const r = parseRange(q, today);
  const ref = r.to < today ? r : { ...r, to: today };

  // Сравнение
  if (has(q, "сравни", "сравнен", "больше чем", "меньше чем", "по сравнению")) {
    const c = comparePeriods(s, monthKey(today), today);
    const d = deltaPct(c.now.expense, c.before.expense);
    return {
      text:
        d == null
          ? `В этом месяце потрачено ${money(c.now.expense)}; в прошлом за те же дни расходов не было.`
          : `Расходы за 1–${c.days} число: ${money(c.now.expense)} — на ${Math.abs(d)}% ${d >= 0 ? "больше" : "меньше"}, чем за те же дни прошлого месяца (${money(c.before.expense)}).`,
      lines: [
        { label: "Доходы сейчас / тогда", value: `${money(c.now.income, "never")} / ${money(c.before.income, "never")}` },
        { label: "Расходы сейчас / тогда", value: `${money(c.now.expense, "never")} / ${money(c.before.expense, "never")}` },
      ],
      how: "Сравниваются одинаковые отрезки: с 1-го по сегодняшнее число этого и прошлого месяца.",
      link: { label: "Аналитика", href: "/analytics/" },
    };
  }

  // Самая большая трата
  if (has(q, "самая большая", "самую большую", "крупн", "максимальн")) {
    const list = s.transactions.filter((t) => t.type === "expense" && t.date >= ref.from && t.date <= ref.to).sort((a, b) => b.amount - a.amount);
    if (!list.length) return { text: `Расходов ${r.label} нет.` };
    const t = list[0];
    return {
      text: `Самая большая трата ${r.label}: ${money(t.amount)} — ${t.note || t.category}, ${shortDate(t.date)}.`,
      lines: list.slice(1, 5).map((x) => ({ label: `${x.note || x.category} · ${shortDate(x.date)}`, value: money(x.amount) })),
    };
  }

  // Топ категорий
  if (has(q, "больше всего", "на что", "куда уход", "топ", "структур", "категори")) {
    const sums = new Map<string, number>();
    let total = 0;
    for (const t of s.transactions)
      if (t.type === "expense" && t.date >= ref.from && t.date <= ref.to) {
        sums.set(t.category, (sums.get(t.category) ?? 0) + toMinor(t.amount));
        total += toMinor(t.amount);
      }
    const top = [...sums].sort((a, b) => b[1] - a[1]);
    if (!top.length) return { text: `Расходов ${r.label} нет.` };
    return {
      text: `Больше всего ${r.label} ушло на «${top[0][0]}»: ${money(fromMinor(top[0][1]))} — ${Math.round((top[0][1] / total) * 100)}% расходов.`,
      lines: top.slice(0, 6).map(([c, v]) => ({ label: c, value: `${money(fromMinor(v))} · ${Math.round((v / total) * 100)}%` })),
      how: `Расходы с ${shortDate(ref.from)} по ${shortDate(ref.to)}, без переводов.`,
      link: { label: "Аналитика", href: "/analytics/" },
    };
  }

  // Траты и доходы за период (в том числе по категориям)
  const income = has(q, "заработ", "доход", "получил", "пришло", "зарплат", "поступ");
  const spend = has(q, "потрат", "трат", "расход", "ушло", "спустил", "заплатил", "отдал");
  const cats = parseCategories(q).filter((c) => (income ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).includes(c));
  if (income || spend || (cats.length && has(q, "сколько"))) {
    const type = income && !spend ? "income" : "expense";
    const useCats = cats.filter((c) => (type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).includes(c));
    const res = sumWhere(s, ref, (t) => t.type === type && (!useCats.length || useCats.includes(t.category)));
    const what = useCats.length ? ` на ${useCats.map((c) => `«${c}»`).join(" и ")}` : "";
    const verb = type === "income" ? "Доходы" : "Потрачено";
    return {
      text: res.n
        ? `${verb}${type === "income" ? "" : what} ${r.label}: ${money(res.sum)} (${res.n} ${plural(res.n, "операция", "операции", "операций")}).`
        : `${type === "income" ? "Доходов" : "Расходов"}${type === "income" ? "" : what} ${r.label} не было.`,
      lines:
        useCats.length > 1
          ? useCats.map((c) => ({ label: c, value: money(sumWhere(s, ref, (t) => t.type === type && t.category === c).sum) }))
          : undefined,
      how: `Сумма ${type === "income" ? "доходов" : "расходов"} с ${shortDate(ref.from)} по ${shortDate(ref.to)}${useCats.length ? ` в категориях: ${useCats.join(", ")}` : ""}. Переводы и будущие операции не учитываются.`,
      link: { label: "Операции", href: "/operations/" },
    };
  }

  return {
    text: "Я пока не понимаю такой вопрос. Это командный режим без ИИ: он отвечает на вопросы о ваших деньгах по ключевым словам. Попробуйте один из примеров над ответами.",
    unknown: true,
  };
}

export const EXAMPLES = [
  "Сколько можно тратить сегодня?",
  "Сколько я потратил на еду в этом месяце?",
  "Какие платежи скоро?",
  "На что больше всего трачу?",
  "Хватит ли денег до конца месяца?",
  "Сравни с прошлым месяцем",
  "Сколько у меня денег?",
  "Самая большая трата за ноябрь",
  "Сколько заработал в прошлом месяце?",
  "Сколько в копилках?",
];
