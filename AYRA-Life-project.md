# AYRA Life — полный проект для продолжения работы

Этот файл содержит всё, что нужно ИИ-помощнику (ChatGPT или другому), чтобы продолжить разработку:
- описание проекта;
- правила работы;
- как он публикуется;
- **полный исходный код** — в конце файла.

---

## 0. Инструкция для ИИ-помощника (прочитай первой)

Ты продолжаешь разработку приложения **AYRA Life**. Учитывай пользователя:
- **Устройство.** Пользователь — начинающий, работает **только с iPhone** (Safari, приложения), компьютера нет.
- **Как объяснять.** Объясняй пошагово, простым русским языком.
- **Как давать код.** Давай **полный код файла целиком** и точный путь, куда его вставить. Не давай фрагменты вида «замени строку 120».
- **Инструменты.** Сначала бесплатные. О платном предупреждай заранее.
- **Осторожность.** Не ломай работающие функции. Перед сложными изменениями объясняй последствия.
- **Честность.** Не выдумывай возможности сервисов.

Правила проекта (из технического задания «AYRA LIFE 2.0»):
- Не удалять существующие функции, не терять пользовательские данные, не ломать адреса страниц.
- Не создавать фиктивные данные вместо реальных.
- Не оставлять кнопки без действия.
- Не дублировать бизнес-логику. Все расчёты — в `lib/`.
- **Палитра строго монохромная** (см. раздел 4). Никаких цветных акцентов.
- **Деньги считаются в копейках**, через `lib/money.ts` (`toMinor`, `fromMinor`, `sumMoney`, `roundMoney`). Никаких прямых сложений дробных сумм.
- **Переводы** (между счетами и в копилки) — это не доход и не расход.
- **Балансы и итоги — «по сегодняшний день».** Операции с будущей датой — «запланированные».
- **Ассистент не имитирует ИИ заготовленными фразами.** Ответы — детерминированные расчёты по данным.
- **Мобильная вёрстка:**
  - проверять ширину 320–430 px;
  - цели касания не меньше 40 px;
  - шрифт в полях ввода не меньше 16 px (иначе Safari приближает страницу).
- **Фиксированные окна** (шторки, тосты) рендерятся через portal в `document.body`.

---

## 1. Что это

**AYRA Life** — личные финансы на телефоне:
- счета, доходы, расходы, переводы;
- копилки, регулярные платежи, лимиты;
- аналитика, дневной бюджет, ассистент.

Данные хранятся **только на устройстве пользователя** (localStorage), сервера и регистрации нет. Резервная копия — JSON-файл (скачать / загрузить в настройках).

- **Сайт:** https://sssdddooo.github.io/ayra/life-app/
- **Репозиторий:** https://github.com/sssdddooo/ayra (публичный)
- **Код приложения:** папка `life/`. **Готовый собранный сайт:** папка `life-app/`.

Экраны:

| Адрес | Экран |
|---|---|
| `/` | Главная: капитал, «Сегодня можно потратить», ближайшие платежи, счета, последние операции, папки для чеков |
| `/operations/` | Операции: список по дням, фильтры (тип, счёт, категория, даты, поиск), `?account=ID` |
| `/analytics/` | Аналитика: сравнение с прошлым месяцем, кольцо категорий, капитал, тепловая карта, доходы и расходы |
| `/plans/` | Планы: копилки, регулярные платежи, разовые траты, лимиты |
| `/assistant/` | Ассистент: вопросы и команды, ответы из расчётов, «Как посчитано» |
| `/design-system/` | Витрина компонентов |
| `/tasks/`, `/health/`, `/budget/` | Старые адреса, перенаправляют на новые |

---

## 2. Технологии

- **Основа:** Next.js 16 (App Router) в режиме статического экспорта `output: "export"`, React 19, TypeScript.
- **Стили:** Tailwind CSS v4, токены в `app/globals.css` (`@theme`).
- **Иконки и анимации:** lucide-react — иконки; motion — анимации (только графики и «живой фон»).
- **Шрифт:** Manrope из пакета `@fontsource-variable/manrope`.
- **Тесты:** `npm test` — файлы `tests/*.test.ts` через `tsx`, 111 проверок.

### Структура
```
life/
  app/          страницы (каждая: page.tsx + *-view.tsx), globals.css, layout.tsx
  components/   экранные блоки (finance.tsx — форма и строки операций, accounts.tsx, daily-budget.tsx …)
  components/ui базовые компоненты (Card, Button, Input, Sheet, Segmented, графики, шаблоны-эффекты)
  lib/          ВСЯ логика и расчёты:
    store.ts        модель данных State, хранение, useAppState(), update()
    money.ts        денежная арифметика в копейках, fmtMoney
    finance.ts      балансы, итоги, регулярные платежи, dailyBudget
    analytics.ts    сравнение периодов, средние
    accounts.ts     типы счетов, удаление счёта (перенос / удаление операций)
    filters.ts      фильтры операций
    assistant.ts    разбор фраз «кофе 250» → черновик операции, советы
    intelligence.ts ответы ассистента на вопросы
    ai.ts           слой-адаптер для будущего настоящего ИИ (сейчас локальные команды)
    sanitize.ts     проверка и очистка загруженных данных
    date.ts, format.ts, files.ts (IndexedDB для файлов в папках)
  tests/        автотесты логики
  docs/         AUDIT-2.0.md (аудит), REPORT-2.0.md (итоговый отчёт), AI.md (как подключить ИИ)
  DESIGN.md     дизайн-система
```

### Данные
- **Где хранятся:** один объект `State` в localStorage под ключом `ayra-life-v1`.
- **Обязательное поле:** `version: 1`.
- **Основные поля:** `accounts`, `transactions`, `savings` (копилки), `recurring`, `budgets` (лимиты), `folders`, `currency`, настройки (`saver`, `liveBg`, `accountsView`).
- **Старые поля** задач и здоровья сохраняются, удалять их нельзя.
- **Как читать и менять:** читать через `useAppState()`, менять через `update(st => новыйState)`.

---

## 3. Как публикуется сайт — ВАЖНО

Сайт работает на GitHub Pages и раздаёт **готовые файлы из папки `life-app/`** в корне репозитория. Автоматической сборки нет. Поэтому после изменения кода в `life/` нужно пересобрать сайт:

```
cd life
npm install
npm run build:pages   # собирает и кладёт результат в ../life-app
```

…и сохранить (закоммитить) изменения в `life/` **и** в `life-app/`.

**Без компьютера** собрать сайт можно так:
- **(а) GitHub Actions.** Добавить в репозиторий файл автоматической сборки. После каждого изменения GitHub сам соберёт сайт. Для публичных репозиториев бесплатно.
- **(б) GitHub Codespaces.** Терминал в браузере, есть бесплатная месячная квота. На iPhone пользоваться неудобно.

Если просто изменить файл в `life/` через сайт GitHub, **на сайте ничего не изменится**, пока он не пересобран.

---

## 4. Дизайн-система (кратко, полностью — DESIGN.md)

- **Цвета:**
  - фон `#050505`;
  - поверхности `#101010` / `#151515` / `#1D1D1D` / `#262626`;
  - линии `#292929`;
  - текст `#F5F5F5` / `#C4C4C4` / `#929292` / `#5E5E5E`.
- **Смысл без цвета.** Смысл передаётся словами, знаком +/− и иконкой, не цветом.
- **Радиусы:** карточки 20, кнопки и поля 16.
- **Шрифт:** классы `text-display` / `title` / `headline` / `body` / `sub` / `caption`.
- **Цифры:** класс `.num` (табличные цифры), суммы — компонент `Money`.
- **Сборка экранов:** только из компонентов `components/ui` (Card, Button, Input, Select, Segmented, Sheet, Progress, Switch) и состояний Empty / Loading / Error.

---

## 5. Состояние проекта (декабрь 2026)

Редизайн «AYRA Life 2.0» завершён, этапы 1–7. Подробности — в `docs/REPORT-2.0.md` ниже в этом файле.

**Не сделано (кандидаты на следующие шаги):**
1. Выбор периода (неделя / любые даты) на экране «Аналитика». Сейчас аналитика по месяцам.
2. Своя валюта у каждого счёта. Нужен источник курсов.
3. Настоящий ИИ в ассистенте. Платно, нужен сервер-посредник для ключа; см. `docs/AI.md`.
4. Анимация «живых» цифр при изменении баланса.
5. Синхронизация между устройствами. Сейчас только файл резервной копии.

Не входит в этот файл:
- картинки и иконки;
- `package-lock.json`;
- папка `design/` со скриншотами;
- готовая сборка `life-app/`.

Всё это есть в репозитории.

---

## 6. Полный исходный код

Ниже — каждый файл папки `life/`, путь указан в заголовке.

Список файлов:

- `life/.gitignore`
- `life/.npmrc`
- `life/DESIGN.md`
- `life/README.md`
- `life/app/analytics/analytics-view.tsx`
- `life/app/analytics/page.tsx`
- `life/app/assistant/assistant-view.tsx`
- `life/app/assistant/page.tsx`
- `life/app/budget/page.tsx`
- `life/app/design-system/design-system-view.tsx`
- `life/app/design-system/page.tsx`
- `life/app/error.tsx`
- `life/app/globals.css`
- `life/app/health/page.tsx`
- `life/app/home-view.tsx`
- `life/app/layout.tsx`
- `life/app/manifest.ts`
- `life/app/not-found.tsx`
- `life/app/operations/operations-view.tsx`
- `life/app/operations/page.tsx`
- `life/app/page.tsx`
- `life/app/plans/page.tsx`
- `life/app/plans/plans-view.tsx`
- `life/app/tasks/page.tsx`
- `life/components.json`
- `life/components/accounts.tsx`
- `life/components/app-shell.tsx`
- `life/components/assistant.tsx`
- `life/components/bottom-nav.tsx`
- `life/components/charts.tsx`
- `life/components/daily-budget.tsx`
- `life/components/empty.tsx`
- `life/components/finance.tsx`
- `life/components/folder-shelf.tsx`
- `life/components/geometry-bg.tsx`
- `life/components/page-header.tsx`
- `life/components/redirect.tsx`
- `life/components/splash.tsx`
- `life/components/stat.tsx`
- `life/components/ui/3d-card-carousel.tsx`
- `life/components/ui/activity-heatmap.tsx`
- `life/components/ui/backgrounds-glyph.tsx`
- `life/components/ui/button.tsx`
- `life/components/ui/card.tsx`
- `life/components/ui/donut-chart.tsx`
- `life/components/ui/fluid-type.tsx`
- `life/components/ui/glass-folder-cards.tsx`
- `life/components/ui/input.tsx`
- `life/components/ui/line-chart.tsx`
- `life/components/ui/money.tsx`
- `life/components/ui/progress.tsx`
- `life/components/ui/segmented.tsx`
- `life/components/ui/sheet.tsx`
- `life/components/ui/sparkline.tsx`
- `life/components/ui/switch.tsx`
- `life/docs/AI.md`
- `life/docs/AUDIT-2.0.md`
- `life/docs/REPORT-2.0.md`
- `life/eslint.config.mjs`
- `life/lib/accounts.ts`
- `life/lib/ai.ts`
- `life/lib/analytics.ts`
- `life/lib/assistant.ts`
- `life/lib/colors.ts`
- `life/lib/date.ts`
- `life/lib/files.ts`
- `life/lib/filters.ts`
- `life/lib/finance.ts`
- `life/lib/format.ts`
- `life/lib/intelligence.ts`
- `life/lib/money.ts`
- `life/lib/sanitize.ts`
- `life/lib/splash.ts`
- `life/lib/store.ts`
- `life/lib/utils.ts`
- `life/next.config.ts`
- `life/package.json`
- `life/tests/accounts.test.ts`
- `life/tests/budget.test.ts`
- `life/tests/filters.test.ts`
- `life/tests/intelligence.test.ts`
- `life/tests/parser.test.ts`
- `life/tests/sanitize.test.ts`
- `life/tsconfig.json`


### life/.gitignore

```
# See https://help.github.com/articles/ignoring-files/ for more about ignoring files.

# dependencies
/node_modules
/.pnp
.pnp.*
.yarn/*
!.yarn/patches
!.yarn/plugins
!.yarn/releases
!.yarn/versions

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.pnpm-debug.log*

# env files (can opt-in for committing if needed)
.env*

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts
```


### life/.npmrc

```
legacy-peer-deps=true
```


### life/DESIGN.md

```markdown
# Дизайн-система AYRA 2.0

**Luxury Tech · Architectural Editorial · Monochrome Geometry.**
Правило: один цвет — одна роль, один размер — одна роль. Новые экраны собираются только из этих токенов и компонентов.
Живая витрина: экран **«Дизайн-система»** (Настройки → «Дизайн-система AYRA», адрес `/design-system/`).

Все токены — в `app/globals.css` (`:root` и `@theme`). Меняете значение там — меняется всё приложение.

## Цвета — строгий монохром

| Токен | Класс | Значение | Роль |
|---|---|---|---|
| `--bg` | `bg-bg` | `#050505` | фон приложения |
| `--bg-2` | `bg-bg-2` | `#101010` | шторки, дорожка переключателя |
| `--card` | `bg-card` | `#151515` | карточки |
| `--surface` | `bg-surface` | `#1D1D1D` | поля, плитки, вторичные кнопки внутри карточек |
| `--surface-2` | `bg-surface-2` | `#262626` | активный сегмент, нажатие |
| `--line` | `border-line` | `#292929` | разделители |
| `--line-soft` | `border-line-soft` | `#1F1F1F` | контур карточек |
| `--ink` | `text-ink` | `#F5F5F5` | основной текст, главная кнопка, прогресс |
| `--ink-2` | `text-ink-2` | `#C4C4C4` | текст чуть тише |
| `--ink-3` | `text-ink-3` | `#929292` | вторичный текст |
| `--ink-4` | `text-ink-4` | `#5E5E5E` | неактивное, подсказки в полях |

Ряды графиков — ступени серого `--series-1…6` (от `#F5F5F5` до `#444`).

Никаких синих, зелёных и оранжевых акцентов. Смысл передаётся словами, знаком (+/−) и иконкой. Например, перерасход — это штриховка на полосе и подпись «Перерасход».

## Шрифт

**Manrope Variable** — хранится в проекте (`@fontsource-variable/manrope`), Google не используется. Цифры табличные (класс `.num`).

| Класс | Размер / строка | Роль |
|---|---|---|
| `text-display` | 32 / 38, −3% | заголовок экрана |
| `text-title` | 21 / 26, −2% | заголовок раздела, шторки |
| `text-headline` | 17 / 22 | заголовок карточки |
| `text-body` | 15 / 21 | основной текст, списки, кнопки |
| `text-sub` | 13 / 18 | пояснения |
| `text-caption` | 12 / 16 | подписи, даты |

Исключения: поля ввода 16 px (иначе iPhone увеличивает страницу), подписи нижнего меню 11 px.

### Деньги — отдельная шкала и компонент `<Money>`

| Размер | Класс | Где |
|---|---|---|
| `xl` | `text-money-xl` 46 / 50 | главный баланс |
| `l` | `text-money-l` 30 / 34 | крупные показатели |
| `m` | `text-money-m` 21 / 26 | плитки |
| `body`, `sub` | 15 / 13 | списки |

- Рубли выводятся крупно, а копейки и знак валюты — мельче и цветом `--ink-3`.
- Копейки показываются, только если они есть.
- Средние значения и прогнозы — без копеек (`cents="never"`).
- «−0 ₽» не бывает.

## Геометрия

| Токен | Класс | Значение |
|---|---|---|
| `--r-card` | `rounded-card` | 22 |
| `--r-tile` | `rounded-tile` | 16 |
| `--r-btn` | `rounded-btn` | 16 (маленькая кнопка — 12) |
| `--r-field` | `rounded-field` | 14 |
| `--r-sheet` | `rounded-sheet` | 28 |

- **Отступы:** края экрана 16; внутри карточки 20; между карточками 12; между элементами 8 / 12.
- **Цели касания:** не меньше 44 px (кнопка — 48, маленькая — 40, круглая иконка — 44).

## Движение

- **Скорость:** `--ease-out` cubic-bezier(.22, 1, .36, 1); быстро — 160 мс, обычно — 280 мс.
- **Карточки** появляются один раз (`.rise`), шторка выезжает снизу.
- **Переключатель** «бегунок» переезжает плавно, кнопки при нажатии слегка сжимаются (0.97).
- **Reduce Motion:** при этой системной настройке все анимации отключаются.

## Компоненты

| Компонент | Файл |
|---|---|
| Card, CardHeader, CardTitle, CardDescription | `components/ui/card.tsx` |
| Button (default / secondary / outline / ghost; sm / icon / lg) | `components/ui/button.tsx` |
| Input, Select, Field | `components/ui/input.tsx` |
| Segmented (box — вкладки, pills — фильтры) | `components/ui/segmented.tsx` |
| Switch, SettingRow | `components/ui/switch.tsx` |
| Sheet (шторка) | `components/ui/sheet.tsx` |
| Progress (с режимом `over`) | `components/ui/progress.tsx` |
| Money | `components/ui/money.tsx` |
| Stat (плитка показателя) | `components/stat.tsx` |
| Empty, Skeleton, ErrorState, Divider | `components/empty.tsx` |
| PageHeader, SectionTitle | `components/page-header.tsx` |
| CategoryIcon, TxRow, TxForm, MonthNav | `components/finance.tsx` |
| Графики: DonutChart, LineChart, Sparkline, ActivityHeatmap | `components/ui/*` (токены `--lt-*` ссылаются на основные) |
| Нижнее меню | `components/bottom-nav.tsx` + стили `.lg-*` |
| Фон | `components/geometry-bg.tsx` (статичный), «живой» — по желанию в настройках |

## Деньги в коде

- **Хранение:** суммы хранятся в рублях с двумя знаками.
- **Расчёты:** считаются в копейках (`lib/money.ts`: `toMinor`, `sumMoney`, `roundMoney`).
- **Где считать:** все финансовые расчёты — в `lib/finance.ts`. Экраны только показывают результат.
```


### life/README.md

````markdown
# ayra life

Личный трекер: **задачи, привычки и цели**, **здоровье** (вес, ИМТ, замеры, сон,
вода, шаги) и **бюджет** (счета, доходы и расходы, лимиты по категориям).
Всё с графиками прогресса.

Данные хранятся только в браузере на устройстве (localStorage). Регистрации и
сервера нет. На главной есть кнопки «Скачать копию» и «Загрузить».

## Где открыть

Сайт публикуется через GitHub Pages: **https://sssdddooo.github.io/ayra/life-app/**

Готовые файлы лежат в папке `life-app/` в корне репозитория. После изменений в
`life/` их нужно пересобрать командой `npm run build:pages` (из папки `life`) —
она соберёт сайт и положит его в `life-app/`.

## Другой вариант: Vercel

1. Откройте https://vercel.com и войдите через GitHub.
2. Add New… → Project → выберите репозиторий `ayra` → Import.
3. В поле **Root Directory** нажмите Edit и выберите папку `life`.
4. Нажмите Deploy. Через 1–2 минуты появится ссылка на сайт.
5. Откройте ссылку в Safari → «Поделиться» → «На экран Домой», чтобы
   запускать сайт как приложение.

Тариф Hobby на Vercel бесплатный для личных проектов.

## Структура

```
app/            страницы: / (главная), /tasks, /health, /budget
components/ui/  компоненты интерфейса (shadcn-структура) + 4 шаблона
components/     графики, нижнее меню, общие блоки
lib/store.ts    все данные и их сохранение
lib/date.ts     работа с датами и периодами (день/неделя/месяц)
```

## Команды (для компьютера или Codespaces)

```
npm install
npm run dev     # запуск для разработки
npm run build   # сборка статического сайта в папку out/
```
````


### life/app/analytics/analytics-view.tsx

```tsx
"use client";

import { roundMoney } from "@/lib/money";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/stat";
import { Empty } from "@/components/empty";
import { PairBars, SERIES } from "@/components/charts";
import { DonutChart } from "@/components/ui/donut-chart";
import { LineChart } from "@/components/ui/line-chart";
import { ActivityHeatmap } from "@/components/ui/activity-heatmap";
import { Sparkline } from "@/components/ui/sparkline";
import { CategoryIcon, MonthNav } from "@/components/finance";
import { useAppState, type State } from "@/lib/store";
import { addDays, lastMonths, monthKey, monthLabel, monthShort, todayKey } from "@/lib/date";
import { fmtMoney } from "@/lib/format";
import { byCategory, capital, daysInMonth, monthTotals, plural } from "@/lib/finance";
import { averageMonths, comparePeriods, deltaPct, monthStats } from "@/lib/analytics";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Аналитика: куда уходят деньги, как меняется месяц к месяцу, капитал, дни трат и методика. */
export function AnalyticsView() {
  const s = useAppState();
  const [month, setMonth] = useState(monthKey(todayKey()));
  const cur = s.currency;
  const st = monthStats(s, month);

  return (
    <main>
      <PageHeader title="Аналитика" />
      <section className="space-y-3 px-4">
        <MonthNav month={month} onChange={setMonth} />
        <div className="grid grid-cols-3 gap-2">
          <Stat label="В день" value={<span className="text-headline">{fmtMoney(st.perDay, cur, "never")}</span>} hint="в среднем" />
          <Stat
            label={st.isNow ? "Прогноз" : "Расходы"}
            value={<span className="text-headline">{fmtMoney(st.forecast, cur, "never")}</span>}
            hint={st.isNow ? "расходов" : "за месяц"}
          />
          <Stat
            label="Сбережения"
            value={<span className="text-headline">{st.rate == null ? "—" : `${st.rate}%`}</span>}
            hint={st.rate == null ? "нет доходов" : "от доходов"}
          />
        </div>
        <Comparison s={s} month={month} />
        <Structure s={s} month={month} />
        <Compare s={s} month={month} />
        <History s={s} month={month} />
        <Capital s={s} />
        <Spending s={s} />
        <Method />
      </section>
    </main>
  );
}

// ---------------------------------------------------------------- сравнение периодов
function Comparison({ s, month }: { s: State; month: string }) {
  const c = comparePeriods(s, month);
  const avg = averageMonths(s, month);
  if (!c.now.income && !c.now.expense && !c.before.income && !c.before.expense) return null;
  const cur = s.currency;
  const net = (x: { income: number; expense: number }) => x.income - x.expense;
  const period = c.isNow
    ? `1–${c.days} ${monthGen(month)} против 1–${Math.min(c.days, daysInMonth(c.prev))} ${monthGen(c.prev)}`
    : `${monthLabel(month)} против ${monthLabel(c.prev).toLowerCase()}`;
  const rows: { label: string; now: number; before: number; good: "up" | "down" }[] = [
    { label: "Доходы", now: c.now.income, before: c.before.income, good: "up" },
    { label: "Расходы", now: c.now.expense, before: c.before.expense, good: "down" },
    { label: "Разница", now: net(c.now), before: net(c.before), good: "up" },
  ];
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Сравнение с прошлым месяцем</CardTitle>
          <CardDescription>{period}</CardDescription>
        </div>
      </CardHeader>
      <ul className="space-y-2.5">
        {rows.map((r) => {
          const d = r.label === "Разница" ? null : deltaPct(r.now, r.before);
          const diff = r.now - r.before;
          return (
            <li key={r.label} className="flex items-baseline gap-3">
              <span className="w-[76px] shrink-0 text-sub text-ink-3">{r.label}</span>
              <span className="num min-w-0 flex-1 truncate text-body font-semibold">
                {r.label === "Разница" && r.now > 0 ? "+" : ""}
                {fmtMoney(r.now, cur)}
              </span>
              <span className="num shrink-0 text-right text-caption text-ink-3">
                {!diff && (r.before || r.now)
                  ? "без изменений"
                  : r.before || r.now
                  ? `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${fmtMoney(Math.abs(diff), cur, "never")}${d != null && d !== 0 ? ` · ${d > 0 ? "+" : "−"}${Math.abs(d)}%` : ""}`
                  : "—"}
              </span>
            </li>
          );
        })}
      </ul>
      {avg ? (
        <p className="mt-4 border-t border-line pt-3 text-caption text-ink-3">
          В среднем за {avg.months} {plural(avg.months, "прошлый месяц", "прошлых месяца", "прошлых месяцев")}: доходы{" "}
          <span className="num text-ink-2">{fmtMoney(avg.income, cur, "never")}</span>, расходы{" "}
          <span className="num text-ink-2">{fmtMoney(avg.expense, cur, "never")}</span>.
        </p>
      ) : null}
    </Card>
  );
}

const GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const monthGen = (m: string) => GEN[Number(m.slice(5, 7)) - 1];

// ---------------------------------------------------------------- структура расходов/доходов
function Structure({ s, month }: { s: State; month: string }) {
  const [type, setType] = useState<"expense" | "income">("expense");
  const sorted = byCategory(s, month, type);
  const top = sorted.slice(0, 6);
  const rest = sorted.slice(6).reduce((x, [, v]) => x + v, 0);
  const data = top.map(([name, value], i) => ({ name, value, color: SERIES[i] }));
  if (rest) data.push({ name: "Прочее", value: rest, color: "#36363a" });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Структура</CardTitle>
        <Segmented
          variant="pills"
          value={type}
          onChange={setType}
          options={[
            { value: "expense", label: "Расходы" },
            { value: "income", label: "Доходы" },
          ]}
        />
      </CardHeader>
      {data.length ? (
        <DonutChart
          key={type + month}
          data={data}
          size={190}
          thickness={20}
          caption="всего"
          formatValue={(v) => fmtMoney(v, s.currency)}
          label={type === "expense" ? "Расходы по категориям" : "Доходы по категориям"}
        />
      ) : (
        <Empty text={type === "expense" ? "Расходов в этом месяце нет." : "Доходов в этом месяце нет."} />
      )}
    </Card>
  );
}

// ---------------------------------------------------------------- сравнение с прошлым месяцем
function Compare({ s, month }: { s: State; month: string }) {
  const c = comparePeriods(s, month);
  const now = [...c.now.byCategory].sort((x, y) => y[1] - x[1]);
  if (!now.length) return null;
  const before = c.before.byCategory;
  const months = lastMonths(6, `${month}-01`);
  const series = (c: string) => months.map((m) => byCategory(s, m).find(([n]) => n === c)?.[1] ?? 0);
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>По категориям</CardTitle>
          <CardDescription>
            {c.isNow ? `Сравнение с теми же ${c.days} ${plural(c.days, "днём", "днями", "днями")} прошлого месяца` : "Сравнение с прошлым месяцем"} · график за полгода
          </CardDescription>
        </div>
      </CardHeader>
      <ul className="divide-y divide-border">
        {now.slice(0, 8).map(([c, v]) => {
          const b = before.get(c) ?? 0;
          const d = b ? Math.round(((v - b) / b) * 100) : null;
          return (
            <li key={c} className="flex items-center gap-3 py-2.5">
              <CategoryIcon name={c} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-body">{c}</p>
                <p className="text-caption text-muted-foreground">
                  {d == null ? "новое" : d === 0 ? "как раньше" : `${d > 0 ? "+" : "−"}${Math.abs(d)}%`}
                </p>
              </div>
              <Sparkline data={series(c)} width={56} height={22} min={0} label={`${c} за полгода`} />
              <span className="num w-[92px] shrink-0 text-right text-body font-semibold">{fmtMoney(v, s.currency)}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// ---------------------------------------------------------------- капитал по месяцам
function Capital({ s }: { s: State }) {
  const months = lastMonths(12);
  const points = months.map((m) => {
    const end = m === monthKey(todayKey()) ? todayKey() : `${m}-${String(daysInMonth(m)).padStart(2, "0")}`;
    return capital(s, end);
  });
  if (!s.transactions.length) return null;
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Капитал</CardTitle>
          <CardDescription>Счета и копилки на конец каждого месяца</CardDescription>
        </div>
      </CardHeader>
      <LineChart
        labels={months.map(monthShort)}
        series={[{ name: "Капитал", data: points }]}
        height={170}
        formatValue={(v) => fmtMoney(v, s.currency)}
        formatTick={(v) => (Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}к` : String(Math.round(v)))}
        label="Капитал по месяцам"
      />
    </Card>
  );
}

// ---------------------------------------------------------------- тепловая карта расходов
function Spending({ s }: { s: State }) {
  const data = useMemo(() => {
    const m = new Map<string, number>();
    const today = todayKey();
    for (const t of s.transactions) if (t.type === "expense" && t.date <= today) m.set(t.date, roundMoney((m.get(t.date) ?? 0) + t.amount));
    return [...m.entries()].map(([date, count]) => ({ date, count }));
  }, [s.transactions]);
  if (!data.length) return null;
  const since = addDays(todayKey(), -182);
  const total = data.filter((d) => d.date >= since).reduce((x, d) => roundMoney(x + d.count), 0);
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Траты по дням</CardTitle>
          <CardDescription>Чем светлее день, тем больше потрачено</CardDescription>
        </div>
      </CardHeader>
      <ActivityHeatmap
        data={data}
        locale="ru-RU"
        label="Траты по дням"
        formatCount={(n) => fmtMoney(n, s.currency)}
        summary={`За полгода: ${fmtMoney(total, s.currency)}`}
        lessLabel="Меньше"
        moreLabel="Больше"
      />
    </Card>
  );
}

// ---------------------------------------------------------------- доходы/расходы за полгода
function History({ s, month }: { s: State; month: string }) {
  const months = lastMonths(6, `${month}-01`);
  const data = months.map((m) => {
    const t = monthTotals(s, m, m === monthKey(todayKey()) ? todayKey() : `${m}-${String(daysInMonth(m)).padStart(2, "0")}`);
    return { label: monthShort(m), hint: monthLabel(m), a: t.income, b: t.expense };
  });
  if (!data.some((d) => d.a || d.b)) return null;
  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Доходы и расходы за полгода</CardTitle>
          <CardDescription>Нажмите на месяц, чтобы увидеть суммы</CardDescription>
        </div>
      </CardHeader>
      <PairBars key={month} data={data} a={{ name: "Доходы", color: "#f4f4f2" }} b={{ name: "Расходы", color: "#6e6e73" }} unit={s.currency} />
    </Card>
  );
}

// ---------------------------------------------------------------- методика
function Method() {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-10 w-full items-center justify-between text-left">
        <CardTitle>Как считаются показатели</CardTitle>
        <ChevronDown className={cn("size-5 text-ink-3 transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sub text-ink-3">
          <li>Учитываются только наступившие операции: запланированные на будущие даты войдут в свой день.</li>
          <li>Переводы между счетами и в копилки — не доход и не расход, поэтому не искажают итоги.</li>
          <li>
            <b className="text-ink-2">В среднем в день</b> — расходы месяца ÷ прошедшие дни (для текущего — включая сегодня).
          </li>
          <li>
            <b className="text-ink-2">Прогноз расходов</b> — уже потрачено + обычный темп × оставшиеся дни + ожидаемые платежи.
            Регулярные платежи и крупные разовые траты (больше пяти обычных) в темп не входят — так одна покупка
            техники не раздувает прогноз. Тот же расчёт — в карточке «Сегодня» на главной.
          </li>
          <li>
            <b className="text-ink-2">Сбережения</b> — (доходы − расходы) ÷ доходы.
          </li>
          <li>
            <b className="text-ink-2">Сравнение</b> для текущего месяца — с тем же числом дней прошлого месяца (1–11 против 1–11),
            иначе начало месяца всегда выглядело бы «лучше».
          </li>
          <li>Все суммы складываются в копейках — без ошибок округления.</li>
        </ul>
      ) : null}
    </Card>
  );
}
```


### life/app/analytics/page.tsx

```tsx
import { AnalyticsView } from "./analytics-view";

export const metadata = { title: "Аналитика — ayra" };

export default function Page() {
  return <AnalyticsView />;
}
```


### life/app/assistant/assistant-view.tsx

```tsx
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, ChevronDown, ChevronLeft, ChevronRight, Info, Mic, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DraftSheet, Toast, getRecognition, parsedDraft, type Rec } from "@/components/assistant";
import { useAppState, type Transaction } from "@/lib/store";
import { currentProvider } from "@/lib/ai";
import { EXAMPLES, type Answer } from "@/lib/intelligence";
import { cn } from "@/lib/utils";

type Msg = { id: number; q: string; a: Answer | null };

/** AYRA Intelligence: вопросы о деньгах и точные ответы из ваших данных (командный режим, без ИИ). */
export function AssistantView() {
  const s = useAppState();
  const provider = currentProvider();
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [about, setAbout] = useState(false);
  const [draft, setDraft] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<Transaction | null>(null);
  const [canMic, setCanMic] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Rec | null>(null);
  const next = useRef(1);
  const closeToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- проверка возможностей браузера после загрузки
    setCanMic(!!getRecognition());
  }, []);

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question) return;
    const id = next.current++;
    setMsgs((m) => [{ id, q: question, a: null }, ...m].slice(0, 30));
    setText("");
    const a = await provider.ask(question, s);
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, a } : x)));
  };

  const listen = () => {
    if (listening) return rec.current?.stop();
    const r = getRecognition();
    if (!r) return;
    rec.current = r;
    r.lang = "ru-RU";
    r.interimResults = false;
    r.onresult = (e) => setText(e.results[0][0].transcript); // сначала видно, что распознано
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    setListening(true);
    r.start();
  };

  return (
    <main>
      <header className="flex items-center gap-2 px-3 pb-3 pt-[calc(env(safe-area-inset-top)+14px)]">
        <Link href="/" aria-label="На главную" className="grid size-11 place-items-center rounded-full text-ink-2 active:bg-surface">
          <ChevronLeft className="size-6" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-title font-bold">Помощник</h1>
          <p className="truncate text-caption text-ink-3">{provider.label}</p>
        </div>
        <button
          type="button"
          onClick={() => setAbout(!about)}
          aria-expanded={about}
          aria-label="Как работает помощник"
          className="grid size-11 place-items-center rounded-full bg-surface text-ink-2"
        >
          <Info className="size-5" />
        </button>
      </header>

      <section className="space-y-3 px-4">
        {about ? (
          <Card className="text-sub text-ink-3">
            <p className="mb-2 text-headline font-semibold text-ink">Как это работает</p>
            <p>
              Это <b className="text-ink-2">командный режим без искусственного интеллекта</b>. Помощник узнаёт вопрос по
              ключевым словам и считает ответ по вашим данным — теми же формулами, что и экраны приложения. У каждого ответа
              есть «Как посчитано».
            </p>
            <p className="mt-2">Работает без интернета и бесплатно, данные не покидают телефон. Если вопрос не понят — помощник так и скажет.</p>
            <p className="mt-2">
              Настоящий ИИ можно подключить позже: для этого нужен свой сервер-посредник и платный доступ к языковой модели.
            </p>
          </Card>
        ) : null}

        <form
          className="relative"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(text);
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={listening ? "Говорите…" : "Спросите о своих деньгах"}
            aria-label="Вопрос помощнику"
            enterKeyHint="send"
            autoComplete="off"
            className="h-12 w-full rounded-full border border-line bg-surface pl-4 pr-[92px] text-base outline-none placeholder:text-ink-4 focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 gap-1">
            {canMic ? (
              <button
                type="button"
                onClick={listen}
                aria-label={listening ? "Остановить запись голоса" : "Спросить голосом"}
                className={cn("grid size-9 place-items-center rounded-full", listening ? "animate-pulse bg-ink text-bg" : "bg-surface-2")}
              >
                <Mic className="size-[18px]" />
              </button>
            ) : null}
            <button
              type="submit"
              disabled={!text.trim()}
              aria-label="Спросить"
              className="grid size-9 place-items-center rounded-full bg-ink text-bg transition-opacity disabled:opacity-25"
            >
              <ArrowUp className="size-[18px]" />
            </button>
          </div>
        </form>

        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4" data-no-swipe>
          {EXAMPLES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void ask(q)}
              className="h-9 shrink-0 rounded-full bg-surface px-3.5 text-sub text-ink-2 active:bg-surface-2"
            >
              {q}
            </button>
          ))}
        </div>

        {msgs.length ? (
          <ul className="space-y-3" aria-live="polite">
            {msgs.map((m) => (
              <li key={m.id} className="space-y-2">
                <p className="ml-auto w-fit max-w-[85%] rounded-[18px] rounded-br-[6px] bg-surface-2 px-3.5 py-2 text-body">{m.q}</p>
                {m.a ? (
                  <AnswerCard a={m.a} onDraft={() => m.a?.draft && setDraft(parsedDraft(s, m.a.draft))} />
                ) : (
                  <div className="skeleton h-16 rounded-card" />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Card className="text-center">
            <Sparkles className="mx-auto size-6 text-ink-3" />
            <p className="mt-2 text-headline font-semibold">Спросите о своих деньгах</p>
            <p className="mt-1 text-sub text-ink-3">
              Траты по категориям и датам, доходы, баланс счёта, ближайшие платежи, дневной лимит, прогноз, копилки. Можно
              записать операцию: «такси 430».
            </p>
          </Card>
        )}
      </section>

      <DraftSheet s={s} draft={draft} onClose={() => setDraft(null)} onSaved={setToast} />
      <Toast tx={toast} s={s} onClose={closeToast} />
    </main>
  );
}

function AnswerCard({ a, onDraft }: { a: Answer; onDraft: () => void }) {
  const [how, setHow] = useState(false);
  return (
    <Card className={cn("rise p-4", a.unknown && "bg-bg-2")}>
      <p className="text-body">{a.text}</p>
      {a.lines?.length ? (
        <ul className="mt-3 divide-y divide-border">
          {a.lines.map((l, i) => (
            <li key={i} className="flex items-baseline justify-between gap-3 py-2 text-sub">
              <span className="min-w-0 text-ink-3">{l.label}</span>
              <span className="num shrink-0 font-semibold">{l.value}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-x-4">
        {a.draft ? (
          <button type="button" onClick={onDraft} className="mt-1 h-10 rounded-full bg-ink px-4 text-sub font-semibold text-bg">
            Проверить и записать
          </button>
        ) : null}
        {a.link ? (
          <Link href={a.link.href} className="flex h-10 items-center text-sub font-semibold">
            {a.link.label} <ChevronRight className="size-4" />
          </Link>
        ) : null}
        {a.how ? (
          <button type="button" onClick={() => setHow(!how)} aria-expanded={how} className="flex h-10 items-center gap-1 text-sub text-ink-3">
            Как посчитано <ChevronDown className={cn("size-4 transition-transform", how && "rotate-180")} />
          </button>
        ) : null}
      </div>
      {how && a.how ? <p className="text-caption text-ink-3">{a.how}</p> : null}
    </Card>
  );
}
```


### life/app/assistant/page.tsx

```tsx
import { AssistantView } from "./assistant-view";

export const metadata = { title: "Помощник — ayra" };

export default function Page() {
  return <AssistantView />;
}
```


### life/app/budget/page.tsx

```tsx
import { Redirect } from "@/components/redirect";

export const metadata = { title: "ayra", robots: { index: false } };

// Старый адрес из ayra life 1.0 — перенаправляем, чтобы ярлыки и закладки не ломались.
export default function Page() {
  return <Redirect to="/operations/" note="«Бюджет» теперь называется «Операции». Открываем…" />;
}
```


### life/app/design-system/design-system-view.tsx

```tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Inbox, Plus } from "lucide-react";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Progress } from "@/components/ui/progress";
import { Sheet } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Money } from "@/components/ui/money";
import { Stat } from "@/components/stat";
import { Divider, Empty, ErrorState, Skeleton } from "@/components/empty";
import { CategoryIcon } from "@/components/finance";
import { DonutChart } from "@/components/ui/donut-chart";
import { Sparkline } from "@/components/ui/sparkline";
import { EXPENSE_CATEGORIES } from "@/lib/store";

const COLORS = [
  ["--bg", "#050505", "Фон приложения"],
  ["--bg-2", "#101010", "Шторки"],
  ["--card", "#151515", "Карточки"],
  ["--surface", "#1D1D1D", "Поверхности"],
  ["--surface-2", "#262626", "Активное, нажатие"],
  ["--line", "#292929", "Разделители"],
  ["--ink-4", "#5E5E5E", "Неактивное"],
  ["--ink-3", "#929292", "Вторичный текст"],
  ["--ink-2", "#C4C4C4", "Тише основного"],
  ["--ink", "#F5F5F5", "Основной текст"],
];

const TYPE = [
  ["text-display", "Display 32/38", "Заголовок экрана"],
  ["text-title", "Title 21/26", "Заголовок раздела"],
  ["text-headline", "Headline 17/22", "Заголовок карточки"],
  ["text-body", "Body 15/21", "Основной текст и списки"],
  ["text-sub", "Sub 13/18", "Пояснения"],
  ["text-caption", "Caption 12/16", "Подписи и даты"],
];

/**
 * Витрина дизайн-системы AYRA 2.0: все токены и компоненты на одной странице.
 * Значения в примерах графиков — демонстрационные, это не ваши данные.
 */
export function DesignSystemView() {
  const [seg, setSeg] = useState("month");
  const [chip, setChip] = useState("all");
  const [sw, setSw] = useState(true);
  const [sheet, setSheet] = useState(false);
  return (
    <main>
      <PageHeader
        title="Дизайн-система"
        subtitle="AYRA 2.0"
        right={
          <Link href="/" aria-label="На главную" className="grid size-11 place-items-center rounded-full bg-surface">
            <ChevronLeft className="size-5" />
          </Link>
        }
      />
      <section className="space-y-3 px-4">
        <p className="px-1 text-sub text-ink-3">
          Luxury Tech · Monochrome Geometry. Все цвета, размеры и радиусы — токены в <code>app/globals.css</code>, правила — в{" "}
          <code>DESIGN.md</code>.
        </p>

        <SectionTitle>Цвета</SectionTitle>
        <Card className="grid grid-cols-2 gap-3">
          {COLORS.map(([name, hex, role]) => (
            <div key={name} className="flex items-center gap-3">
              <span className="size-10 shrink-0 rounded-[12px] ring-1 ring-line" style={{ background: hex }} />
              <div className="min-w-0">
                <p className="truncate text-sub font-semibold">{role}</p>
                <p className="num truncate text-caption text-ink-3">
                  {name} · {hex}
                </p>
              </div>
            </div>
          ))}
        </Card>

        <SectionTitle>Типографика</SectionTitle>
        <Card className="space-y-3">
          <p className="text-caption text-ink-3">Manrope Variable · цифры табличные</p>
          {TYPE.map(([cls, name, role]) => (
            <div key={cls} className="flex items-baseline justify-between gap-3">
              <span className={`${cls} font-semibold`}>{name}</span>
              <span className="shrink-0 text-caption text-ink-3">{role}</span>
            </div>
          ))}
        </Card>

        <SectionTitle>Деньги</SectionTitle>
        <Card className="space-y-3">
          <Money value={262063.5} size="xl" />
          <Money value={90000} size="l" sign />
          <div className="flex gap-6">
            <Money value={-44425} size="m" />
            <Money value={1234.5} size="body" />
            <Money value={-0.4} size="body" />
          </div>
          <p className="text-caption text-ink-3">Рубли крупно, копейки и знак валюты тише. Никогда не «−0 ₽». Средние и прогнозы — без копеек.</p>
        </Card>

        <SectionTitle>Кнопки</SectionTitle>
        <Card className="space-y-3">
          <Button className="w-full">
            <Plus /> Главное действие
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary">Вторичная</Button>
            <Button variant="outline">Контурная</Button>
            <Button variant="ghost">Без фона</Button>
            <Button disabled>Недоступна</Button>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm">Маленькая</Button>
            <Button size="sm" variant="secondary">
              Маленькая
            </Button>
            <Button size="icon" variant="secondary" aria-label="Пример иконки">
              <Plus />
            </Button>
          </div>
        </Card>

        <SectionTitle>Поля и переключатели</SectionTitle>
        <Card className="space-y-4">
          <Field label="Название">
            <Input placeholder="Например, «Отпуск»" />
          </Field>
          <Field label="Категория">
            <Select defaultValue={EXPENSE_CATEGORIES[0]}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Segmented
            value={seg}
            onChange={setSeg}
            options={[
              { value: "week", label: "Неделя" },
              { value: "month", label: "Месяц" },
              { value: "year", label: "Год" },
            ]}
          />
          <Segmented
            variant="pills"
            value={chip}
            onChange={setChip}
            options={[
              { value: "all", label: "Все" },
              { value: "expense", label: "Расходы" },
              { value: "income", label: "Доходы" },
              { value: "transfer", label: "Переводы" },
            ]}
          />
          <div className="flex items-center justify-between">
            <span className="text-body">Переключатель</span>
            <Switch on={sw} onChange={setSw} label="Пример переключателя" />
          </div>
        </Card>

        <SectionTitle>Карточки и показатели</SectionTitle>
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Заголовок карточки</CardTitle>
              <CardDescription>Пояснение в одну строку</CardDescription>
            </div>
            <Button size="sm" variant="secondary">
              Действие
            </Button>
          </CardHeader>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Доходы" value={<Money value={90000} size="sub" />} />
            <Stat label="Расходы" value={<Money value={44425} size="sub" />} />
            <Stat label="Отложено" value="51%" hint="от доходов" />
          </div>
          <Divider className="my-4" />
          <div className="space-y-2">
            <div className="flex justify-between text-sub">
              <span className="text-ink-3">Прогресс</span>
              <span className="num font-semibold">62%</span>
            </div>
            <Progress value={62} />
            <div className="flex justify-between text-sub">
              <span className="text-ink-3">Перерасход</span>
              <span className="num font-semibold">112%</span>
            </div>
            <Progress value={100} over />
          </div>
        </Card>

        <SectionTitle>Иконки категорий</SectionTitle>
        <Card className="grid grid-cols-4 gap-3">
          {EXPENSE_CATEGORIES.map((c) => (
            <div key={c} className="flex flex-col items-center gap-1.5 text-center">
              <CategoryIcon name={c} />
              <span className="w-full truncate text-caption text-ink-3">{c}</span>
            </div>
          ))}
        </Card>

        <SectionTitle>Графики</SectionTitle>
        <Card className="space-y-5">
          <p className="text-caption text-ink-3">Демонстрационные значения</p>
          <DonutChart
            data={[
              { name: "Жильё", value: 30000, color: "var(--series-1)" },
              { name: "Продукты", value: 12000, color: "var(--series-2)" },
              { name: "Кафе", value: 5000, color: "var(--series-3)" },
              { name: "Транспорт", value: 3000, color: "var(--series-4)" },
            ]}
            size={170}
            thickness={18}
            caption="всего"
            formatValue={(v) => `${v.toLocaleString("ru-RU")} ₽`}
            label="Пример кольцевой диаграммы"
          />
          <div className="flex items-center justify-between">
            <span className="text-sub text-ink-3">Мини-график</span>
            <Sparkline data={[4, 6, 5, 8, 7, 9, 12, 10]} width={120} height={32} label="Пример мини-графика" />
          </div>
        </Card>

        <SectionTitle>Состояния</SectionTitle>
        <Card>
          <Empty icon={Inbox} title="Пока пусто" text="Пустое состояние: что здесь появится и как начать." action={<Button size="sm" variant="secondary">Действие</Button>} />
          <Divider />
          <div className="space-y-2 py-4">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-16 w-full" />
          </div>
          <Divider />
          <ErrorState text="Не получилось прочитать файл. Проверьте, что это копия из ayra." onRetry={() => alert("Это образец. В приложении эта кнопка повторяет действие, которое не удалось.")} />
        </Card>

        <SectionTitle>Шторка</SectionTitle>
        <Card>
          <Button variant="secondary" className="w-full" onClick={() => setSheet(true)}>
            Открыть шторку
          </Button>
        </Card>

        <SectionTitle>Радиусы</SectionTitle>
        <Card className="flex items-end gap-3">
          {[
            ["Карточка", "rounded-card", "22"],
            ["Плитка", "rounded-tile", "16"],
            ["Кнопка", "rounded-btn", "16"],
            ["Поле", "rounded-field", "14"],
          ].map(([n, cls, r]) => (
            <div key={n} className="flex flex-1 flex-col items-center gap-1.5">
              <div className={`h-14 w-full border border-line bg-surface ${cls}`} />
              <span className="text-caption text-ink-3">
                {n} · {r}
              </span>
            </div>
          ))}
        </Card>
      </section>
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Шторка">
        <p className="text-body text-ink-3">Выезжает снизу, закрывается крестиком, тапом по фону или клавишей Esc. Учитывает «вырез» и нижнюю полосу iPhone.</p>
        <Button className="mt-5 w-full" onClick={() => setSheet(false)}>
          Понятно
        </Button>
      </Sheet>
    </main>
  );
}
```


### life/app/design-system/page.tsx

```tsx
import { DesignSystemView } from "./design-system-view";

export const metadata = { title: "Дизайн-система — ayra" };

export default function Page() {
  return <DesignSystemView />;
}
```


### life/app/error.tsx

```tsx
"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/empty";

/** Если экран упал — показываем понятное сообщение вместо белого экрана. Данные не трогаем. */
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="px-4 pt-[calc(env(safe-area-inset-top)+40px)]">
      <Card>
        <ErrorState
          text="Этот экран не открылся из-за ошибки. Ваши данные на месте. Попробуйте ещё раз или вернитесь на главную."
          onRetry={reset}
        />
        <Link href="/" className="block py-2 text-center text-sub text-ink-3 underline underline-offset-4">
          На главную
        </Link>
      </Card>
    </main>
  );
}
```


### life/app/globals.css

```css
@import "tailwindcss";

/* ═══════════════════════════════════════════════════════════════════════════
   AYRA 2.0 — дизайн-токены. Единственный источник цветов, размеров и радиусов.
   Описание и правила — в DESIGN.md. Меняете здесь → меняется всё приложение.
   ═══════════════════════════════════════════════════════════════════════════ */
:root {
  /* Цвета: строгий монохром */
  --bg: #050505;          /* фон приложения */
  --bg-2: #101010;        /* вторичный фон: шторки, поля внутри шторок */
  --card: #151515;        /* карточки */
  --surface: #1d1d1d;     /* поверхности внутри карточек: поля, плитки, кнопки */
  --surface-2: #262626;   /* приподнятое: активный сегмент, нажатие */
  --ink: #f5f5f5;         /* основной текст */
  --ink-2: #c4c4c4;       /* текст чуть тише основного */
  --ink-3: #929292;       /* вторичный текст */
  --ink-4: #5e5e5e;       /* неактивное, подписи осей */
  --line: #292929;        /* разделители */
  --line-soft: #1f1f1f;   /* контур карточек */
  --focus: rgba(245, 245, 245, 0.55);

  /* Радиусы */
  --r-card: 22px;
  --r-tile: 16px;
  --r-btn: 16px;
  --r-field: 14px;
  --r-sheet: 28px;

  /* Движение */
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --dur-fast: 160ms;
  --dur: 280ms;

  /* Ступени яркости для графиков: от белого к тёмно-серому */
  --series-1: #f5f5f5;
  --series-2: #c4c4c4;
  --series-3: #9a9a9a;
  --series-4: #767676;
  --series-5: #595959;
  --series-6: #444444;

  /* ── Совместимость: старые имена ссылаются на новые токены ── */
  --background: var(--bg);
  --foreground: var(--ink);
  --card-foreground: var(--ink);
  --secondary: var(--surface);
  --secondary-foreground: var(--ink);
  --muted-foreground: var(--ink-3);
  --border: var(--line);
  --input: var(--surface);
  --ring: var(--focus);
  --primary: var(--ink);
  --primary-foreground: var(--bg);
  --accent-soft: var(--surface-2);
  --destructive: var(--ink);
  --good: var(--ink);
  --bad: var(--ink);
  --c-money: var(--ink);

  /* Графики (activity-heatmap, donut-chart, line-chart, sparkline) */
  --lt-bg: var(--card);
  --lt-ink: var(--ink);
  --lt-ink-2: var(--ink-2);
  --lt-ink-3: var(--ink-3);
  --lt-ink-4: var(--ink-4);
  --lt-surface-2: var(--surface-2);
  --lt-surface-3: #3a3a3a;
  --lt-accent: var(--ink);
  --lt-line: rgba(255, 255, 255, 0.06);
  --lt-line-2: rgba(255, 255, 255, 0.14);
  --lt-focus: var(--ink);
  --lt-radius: 12px;
  --lt-ease-out: var(--ease-out);
}

@theme inline {
  --color-bg: var(--bg);
  --color-bg-2: var(--bg-2);
  --color-card: var(--card);
  --color-surface: var(--surface);
  --color-surface-2: var(--surface-2);
  --color-ink: var(--ink);
  --color-ink-2: var(--ink-2);
  --color-ink-3: var(--ink-3);
  --color-ink-4: var(--ink-4);
  --color-line: var(--line);
  --color-line-soft: var(--line-soft);

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card-foreground: var(--card-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted-foreground: var(--muted-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-accent-soft: var(--accent-soft);
  --color-destructive: var(--destructive);
  --color-good: var(--good);
  --color-bad: var(--bad);
  --color-d-money: var(--c-money);

  --radius-card: var(--r-card);
  --radius-tile: var(--r-tile);
  --radius-btn: var(--r-btn);
  --radius-field: var(--r-field);
  --radius-sheet: var(--r-sheet);

  /* Шкала текста. Исключения: поля ввода 16px (иначе iPhone увеличивает страницу), подписи меню 11px. */
  --text-display: 32px;  --text-display--line-height: 38px;  --text-display--letter-spacing: -0.03em;
  --text-title: 21px;    --text-title--line-height: 26px;    --text-title--letter-spacing: -0.02em;
  --text-headline: 17px; --text-headline--line-height: 22px; --text-headline--letter-spacing: -0.01em;
  --text-body: 15px;     --text-body--line-height: 21px;
  --text-sub: 13px;      --text-sub--line-height: 18px;
  --text-caption: 12px;  --text-caption--line-height: 16px;
  /* Шкала денег: только для сумм (см. компонент <Money>) */
  --text-money-xl: 46px; --text-money-xl--line-height: 50px; --text-money-xl--letter-spacing: -0.045em;
  --text-money-l: 30px;  --text-money-l--line-height: 34px;  --text-money-l--letter-spacing: -0.035em;
  --text-money-m: 21px;  --text-money-m--line-height: 26px;  --text-money-m--letter-spacing: -0.025em;

  --font-sans: "Manrope Variable", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", system-ui, sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, monospace;
}

html {
  color-scheme: dark;
  -webkit-text-size-adjust: 100%;
  -webkit-tap-highlight-color: transparent;
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

/* Цифры: табличные (одинаковой ширины), чтобы суммы не «прыгали» */
.num {
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1;
}

/* Появление карточек: быстро и один раз */
@keyframes rise { from { opacity: 0; transform: translate3d(0, 8px, 0); } }
.rise { animation: rise var(--dur) var(--ease-out) both; }
.rise:nth-child(2) { animation-delay: 40ms; }
.rise:nth-child(3) { animation-delay: 80ms; }
.rise:nth-child(4) { animation-delay: 120ms; }
.rise:nth-child(n + 5) { animation-delay: 160ms; }

/* Шторка выезжает снизу */
@keyframes sheet-in { from { transform: translate3d(0, 100%, 0); } }
@keyframes fade-in { from { opacity: 0; } }
.sheet-panel { animation: sheet-in 340ms var(--ease-out) both; }
.sheet-backdrop { animation: fade-in 220ms ease both; }

/* Скелетон загрузки */
@keyframes shimmer { 0% { background-position: 100% 0; } 100% { background-position: -100% 0; } }
.skeleton {
  background: linear-gradient(90deg, var(--surface) 25%, var(--surface-2) 50%, var(--surface) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .rise, .sheet-panel, .sheet-backdrop { animation: none; }
  .skeleton { animation: none; }
}

/* recharts: убрать рамку фокуса вокруг графика при нажатии */
.recharts-wrapper,
.recharts-surface {
  outline: none;
}

/* ---- Прозрачные папки на главной ------------------------------------------
   Переопределяем вид шаблона GlassFolder через класс .gf-clear, сам шаблон не меняем. */
.gf-root.gf-clear[data-tone="dark"] .gf-back {
  background: rgba(255, 255, 255, 0.035);
}
.gf-root.gf-clear[data-tone="dark"] .gf-back-rim path {
  stroke: rgba(255, 255, 255, 0.22);
}
.gf-root.gf-clear[data-tone="dark"] .gf-tint {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.07) 0%, rgba(255, 255, 255, 0.03) 60%, rgba(0, 0, 0, 0.25) 100%);
}
.gf-root.gf-clear .gf-front {
  -webkit-backdrop-filter: blur(6px) saturate(1.2);
  backdrop-filter: blur(6px) saturate(1.2);
}
.gf-root.gf-clear[data-tone="dark"] .gf-front-rim {
  opacity: 0.45;
}
.gf-root.gf-clear[data-tone="dark"] .gf-shadow {
  background: rgba(0, 0, 0, 0.25);
}
.gf-root.gf-clear[data-tone="dark"] .gf-key--more {
  background: rgba(255, 255, 255, 0.08);
}

/* ---- Переход между вкладками ------------------------------------------------ */
@keyframes page-from-right { from { opacity: 0.2; transform: translate3d(28%, 0, 0); } }
@keyframes page-from-left { from { opacity: 0.2; transform: translate3d(-28%, 0, 0); } }
.page-enter-right { animation: page-from-right 0.42s cubic-bezier(0.22, 1, 0.36, 1) both; }
.page-enter-left { animation: page-from-left 0.42s cubic-bezier(0.22, 1, 0.36, 1) both; }
@media (prefers-reduced-motion: reduce) {
  .page-enter-right, .page-enter-left { animation: none; }
}

/* ── Нижний островок «жидкое стекло» (по мотивам шаблона liquid-glass-tab-bar) ──
   Линза — стеклянная «капля» внутри панели, в её рост; переезжает между вкладками на пружине. */
.lg-bar {
  --n: 4;                /* число вкладок */
  --h: 62px;             /* высота капсулы */
  --pad: 4px;            /* отступ линзы от краёв панели */
  --lw: calc((100% - var(--pad) * 2) / var(--n)); /* ширина линзы = одна вкладка */
  position: relative;
  width: 100%;
  max-width: 26rem;
  height: var(--h);
  -webkit-tap-highlight-color: transparent;
}
.lg-pill {
  position: absolute; inset: 0; border-radius: 999px;
  /* AYRA 2.0: полупрозрачная тёмная поверхность, без «жидкого» блеска */
  background: rgba(16,16,16,.84);
  -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px);
  box-shadow: 0 0 0 1px rgba(255,255,255,.07), 0 14px 36px rgba(0,0,0,.6);
}
.lg-lens, .lg-rim {
  position: absolute; top: var(--pad); bottom: var(--pad);
  width: var(--lw);
  left: calc(var(--pad) + var(--p) * var(--lw));
  border-radius: 999px; pointer-events: none;
}
.lg-lens {
  z-index: 2; overflow: hidden;
  background: rgba(245,245,245,.1);
}
.lg-rim {
  z-index: 4;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.07);
}
.lg-glow { display: none; }
.lg-item {
  position: absolute; z-index: 3; top: 0; height: 100%;
  width: var(--lw);
  left: calc(var(--pad) + var(--j) * var(--lw));
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
  color: #6f6f6f; outline: none;
  transform: translate3d(var(--o, 0px), 0, 0);
}
.lg-item > * { transition: transform .32s cubic-bezier(.2,.8,.2,1), opacity .24s ease, color .24s ease, filter .24s ease; }
.lg-ic { width: 22px; height: 22px; }
.lg-lbl {
  font-size: 11px; line-height: 13px; font-weight: 700;
  letter-spacing: -.01em; white-space: nowrap;
}
.lg-item.on, .lg-item.on .lg-lbl { color: var(--ink); }
.lg-item:active .lg-ic { transform: scale(.9); }
.lg-item:focus-visible .lg-ic { outline: 2px solid rgba(255,255,255,.8); outline-offset: 5px; border-radius: 6px; }
@media (prefers-reduced-motion: reduce) {
  .lg-item > * { transition: none; }
}

/* Прячем системную кнопку «Play» поверх видео на iPhone (видео запускаются кодом). */
video::-webkit-media-controls-start-playback-button { display: none !important; -webkit-appearance: none; }
video::-webkit-media-controls { display: none !important; }

/* ── Заставка при запуске (components/splash.tsx): надпись ayra как на главной ── */
.splash {
  position: fixed; inset: 0; z-index: 300; background: var(--bg); overflow: hidden;
  transition: opacity .5s ease, transform .5s ease;
  /* запасной вариант: если скрипт не загрузился, заставка всё равно исчезнет */
  animation: splash-fallback .4s ease 5s forwards;
}
.splash.done { opacity: 0; transform: scale(1.04); pointer-events: none; }
.no-splash .splash { display: none; }
@keyframes splash-fallback { to { opacity: 0; visibility: hidden; } }

/* Горизонтальные ленты без полосы прокрутки */
.no-scrollbar { scrollbar-width: none; }
.no-scrollbar::-webkit-scrollbar { display: none; }

/* Папки в ленте на главной уменьшены (~0.7), поэтому меню и подписи внутри делаем крупнее,
   чтобы на экране они остались читаемыми и в пункты меню было легко попасть. */
.gf-root.gf-row .gf-menu { min-width: 240px; padding: 8px; border-radius: 20px; }
.gf-root.gf-row .gf-menu-item { font-size: 19px; padding: 13px 16px; border-radius: 13px; }
.gf-root.gf-row .gf-label { font-size: 23px; }
.gf-root.gf-row .gf-meta { font-size: 16px; }
.gf-root.gf-row .gf-key { width: 70px; height: 70px; right: 18px; bottom: 18px; }
/* Папка на главной уменьшена — расширяем невидимую зону нажатия кнопки «⋯» до ~44 px на экране */
.gf-root.gf-row .gf-key::before { content: ""; position: absolute; inset: -28px; }

/* Монохром: видео на банковских картах — чёрно-белые */
.mono-video video { filter: grayscale(1) contrast(1.05); }
.gf-root .gf-menu-item--danger { color: #f4f4f2 !important; }

/* Стрелка у выпадающего списка (отдельным классом: так tailwind-merge не убирает фон поля) */
.select-chevron {
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23929292' stroke-width='2.5'><path d='m6 9 6 6 6-6'/></svg>");
  background-size: 12px;
  background-position: right 14px center;
  background-repeat: no-repeat;
}
```


### life/app/health/page.tsx

```tsx
import { Redirect } from "@/components/redirect";

export const metadata = { title: "ayra", robots: { index: false } };

// Старый адрес из ayra life 1.0 — перенаправляем, чтобы ярлыки и закладки не ломались.
export default function Page() {
  return <Redirect to="/" note="Раздел «Здоровье» убран — ayra теперь про финансы. Открываем главную…" />;
}
```


### life/app/home-view.tsx

```tsx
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
```


### life/app/layout.tsx

```tsx
import type { Metadata, Viewport } from "next";
// Шрифт Manrope хранится внутри проекта (без запросов к Google): кириллица и латиница.
import "@fontsource-variable/manrope/wght.css";
import "./globals.css";
import { BottomNav } from "@/components/bottom-nav";
import { AppShell } from "@/components/app-shell";
import { Splash } from "@/components/splash";
import { SPLASH_KEY } from "@/lib/splash";

export const metadata: Metadata = {
  title: "ayra — личные финансы",
  description: "Учёт денег на телефоне: счета, расходы и доходы, копилки, регулярные платежи и аналитика.",
  appleWebApp: { capable: true, title: "ayra", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#050505",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Заставку показываем один раз за сеанс: при повторном открытии прячем её сразу, до отрисовки. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("${SPLASH_KEY}"))document.documentElement.classList.add("no-splash")}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full">
        <Splash />
        <AppShell>{children}</AppShell>
        <BottomNav />
      </body>
    </html>
  );
}
```


### life/app/manifest.ts

```ts
import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ayra — финансы",
    short_name: "ayra — финансы",
    description: "Личные финансы: счета, расходы, копилки и аналитика",
    start_url: ".",
    scope: ".",
    display: "standalone",
    background_color: "#050505",
    theme_color: "#050505",
    icons: [
      { src: "icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
```


### life/app/not-found.tsx

```tsx
import Link from "next/link";

export const metadata = { title: "Страница не найдена — ayra" };

export default function NotFound() {
  return (
    <main className="px-5 pt-[calc(env(safe-area-inset-top)+60px)] text-center">
      <p className="text-display font-bold">Нет такой страницы</p>
      <p className="mt-2 text-sub text-ink-3">Возможно, ссылка устарела.</p>
      <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-btn bg-ink px-6 font-semibold text-bg">
        На главную
      </Link>
    </main>
  );
}
```


### life/app/operations/operations-view.tsx

```tsx
"use client";

import { useEffect, useState } from "react";
import { Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import { Segmented } from "@/components/ui/segmented";
import { Stat } from "@/components/stat";
import { Empty } from "@/components/empty";
import { MonthNav, TxDays, TxForm, txTitle } from "@/components/finance";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, useAppState, type State, type Transaction } from "@/lib/store";
import { monthLabel, shortDate, todayKey } from "@/lib/date";
import { fmtMoney } from "@/lib/format";
import { activeCount, emptyFilter, filterTransactions, listTotals, type PeriodMode, type TxFilter } from "@/lib/filters";
import { cn } from "@/lib/utils";

/** Операции: поиск, фильтры по типу, счёту, категории и датам; итоги по отобранному; правка по нажатию. */
export function OperationsView() {
  const s = useAppState();
  const [f, setF] = useState<TxFilter>(() => emptyFilter());
  const [filters, setFilters] = useState(false);
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<Transaction | null>(null);
  const cur = s.currency;
  const set = (patch: Partial<TxFilter>) => setF((x) => ({ ...x, ...patch }));

  // Переход из шторки счёта: /operations/?account=ID — все операции этого счёта за всё время
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("account");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- одноразовое чтение адреса после загрузки
    if (id) setF((x) => ({ ...x, account: id, period: "all" }));
  }, []);

  const list = filterTransactions(s, f, (t) => txTitle(s, t));
  const tot = listTotals(list);
  const searching = !!f.query.trim();
  const n = activeCount(f);
  const chips = filterChips(s, f);

  return (
    <main>
      <PageHeader
        title="Операции"
        right={
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus /> Добавить
          </Button>
        }
      />
      <section className="space-y-3 px-4">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <Input
              placeholder="Название, заметка, сумма"
              value={f.query}
              onChange={(e) => set({ query: e.target.value })}
              className="pl-9 pr-10"
              aria-label="Поиск"
              enterKeyHint="search"
            />
            {f.query ? (
              <button
                aria-label="Очистить поиск"
                className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center text-ink-3"
                onClick={() => set({ query: "" })}
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setFilters(true)}
            aria-label={n ? `Фильтры, включено: ${n}` : "Фильтры"}
            className={cn(
              "relative grid size-12 shrink-0 place-items-center rounded-field",
              n ? "bg-ink text-bg" : "bg-surface text-ink",
            )}
          >
            <SlidersHorizontal className="size-5" />
            {n ? (
              <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-bg text-[11px] font-bold text-ink ring-2 ring-ink">
                {n}
              </span>
            ) : null}
          </button>
        </div>

        <Segmented
          variant="pills"
          value={f.type}
          onChange={(type) => set({ type, category: type === "transfer" ? "" : f.category })}
          options={[
            { value: "all", label: "Все" },
            { value: "expense", label: "Расходы" },
            { value: "income", label: "Доходы" },
            { value: "transfer", label: "Переводы" },
          ]}
        />

        {chips.length ? (
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4" data-no-swipe>
            {chips.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => set(c.clear)}
                className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-surface-2 pl-3.5 pr-2.5 text-sub font-medium"
                aria-label={`Убрать фильтр: ${c.label}`}
              >
                {c.label}
                <X className="size-3.5 text-ink-3" />
              </button>
            ))}
            <button type="button" className="h-9 shrink-0 px-2 text-sub text-ink-3" onClick={() => setF({ ...emptyFilter(), query: f.query })}>
              Сбросить
            </button>
          </div>
        ) : null}

        {f.period === "month" && !searching ? <MonthNav month={f.month} onChange={(month) => set({ month })} /> : null}

        {searching ? (
          <p className="px-1 text-sub text-ink-3">
            Найдено: {list.length}
            {f.period === "month" ? " · по всем датам" : ""}
          </p>
        ) : null}

        <div className="grid grid-cols-3 gap-2">
          <Stat label="Доходы" value={<span className="text-headline">{fmtMoney(tot.income, cur)}</span>} />
          <Stat label="Расходы" value={<span className="text-headline">{fmtMoney(tot.expense, cur)}</span>} />
          <Stat
            label="Разница"
            value={
              <span className="text-headline">
                {tot.net > 0 ? "+" : ""}
                {fmtMoney(tot.net, cur)}
              </span>
            }
          />
        </div>
        {tot.planned || f.type === "transfer" ? (
          <p className="px-1 text-caption text-ink-3">
            {f.type === "transfer" ? "Переводы не считаются ни доходом, ни расходом. " : ""}
            {tot.planned ? `Запланированных операций: ${tot.planned} — войдут в итоги в свой день.` : ""}
          </p>
        ) : null}

        <Card>
          {list.length ? (
            <TxDays s={s} list={list} onEdit={setEdit} />
          ) : (
            <Empty
              text={searching || n || f.type !== "all" ? "По этим условиям ничего не нашлось." : "Операций за этот месяц нет."}
              action={
                searching || n ? (
                  <Button size="sm" variant="secondary" onClick={() => setF(emptyFilter())}>
                    Сбросить фильтры
                  </Button>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
                    <Plus /> Добавить операцию
                  </Button>
                )
              }
            />
          )}
        </Card>
        {list.length ? <p className="px-1 text-caption text-ink-3">Нажмите на операцию, чтобы изменить или удалить её.</p> : null}
      </section>

      <Sheet open={filters} onClose={() => setFilters(false)} title="Фильтры">
        <FilterForm s={s} f={f} onApply={(x) => (setF(x), setFilters(false))} />
      </Sheet>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Новая операция">
        {adding ? <TxForm s={s} onDone={() => setAdding(false)} /> : null}
      </Sheet>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Операция">
        {edit ? <TxForm key={edit.id} s={s} initial={edit} onDone={() => setEdit(null)} /> : null}
      </Sheet>
    </main>
  );
}

function filterChips(s: State, f: TxFilter) {
  const out: { key: string; label: string; clear: Partial<TxFilter> }[] = [];
  if (f.account) out.push({ key: "a", label: s.accounts.find((a) => a.id === f.account)?.name ?? "Счёт", clear: { account: "" } });
  if (f.category) out.push({ key: "c", label: f.category, clear: { category: "" } });
  if (f.period === "week") out.push({ key: "p", label: "7 дней", clear: { period: "month" } });
  if (f.period === "all") out.push({ key: "p", label: "Всё время", clear: { period: "month" } });
  if (f.period === "custom") out.push({ key: "p", label: `${shortDate(f.from)} – ${shortDate(f.to)}`, clear: { period: "month" } });
  return out;
}

/** Шторка фильтров: правки применяются по кнопке, чтобы список не прыгал при каждом выборе. */
function FilterForm({ s, f, onApply }: { s: State; f: TxFilter; onApply: (f: TxFilter) => void }) {
  const [d, setD] = useState(f);
  const used = new Set(s.transactions.filter((t) => t.type !== "transfer").map((t) => t.category));
  const cats = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])].filter((c) => used.has(c) || c === d.category);
  const today = todayKey();
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onApply(d);
      }}
    >
      <Field label="Период">
        <Segmented<PeriodMode>
          value={d.period}
          onChange={(period) => setD({ ...d, period })}
          options={[
            { value: "month", label: "Месяц" },
            { value: "week", label: "7 дней" },
            { value: "custom", label: "Даты" },
            { value: "all", label: "Всё" },
          ]}
        />
      </Field>
      {d.period === "month" ? (
        <p className="-mt-2 text-caption text-ink-3">{monthLabel(d.month)} — месяц переключается стрелками на экране.</p>
      ) : null}
      {d.period === "custom" ? (
        <div className="grid grid-cols-2 gap-2">
          <Field label="С">
            <Input type="date" value={d.from} max={today} onChange={(e) => setD({ ...d, from: e.target.value || d.from })} />
          </Field>
          <Field label="По">
            <Input type="date" value={d.to} onChange={(e) => setD({ ...d, to: e.target.value || d.to })} />
          </Field>
        </div>
      ) : null}
      <Field label="Счёт">
        <Select value={d.account} onChange={(e) => setD({ ...d, account: e.target.value })}>
          <option value="">Все счета</option>
          {s.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Категория">
        <Select value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })} disabled={d.type === "transfer"}>
          <option value="">Все категории</option>
          {cats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button variant="secondary" onClick={() => setD({ ...emptyFilter(), query: d.query, type: d.type, month: d.month })}>
          Сбросить
        </Button>
        <Button type="submit">Показать</Button>
      </div>
    </form>
  );
}
```


### life/app/operations/page.tsx

```tsx
import { OperationsView } from "./operations-view";

export const metadata = { title: "Операции — ayra" };

export default function Page() {
  return <OperationsView />;
}
```


### life/app/page.tsx

```tsx
import { HomeView } from "./home-view";

export default function Page() {
  return <HomeView />;
}
```


### life/app/plans/page.tsx

```tsx
import { PlansView } from "./plans-view";

export const metadata = { title: "Планы — ayra" };

export default function Page() {
  return <PlansView />;
}
```


### life/app/plans/plans-view.tsx

```tsx
"use client";

import { roundMoney } from "@/lib/money";
import { useState } from "react";
import { CalendarClock, Check, Minus, Pencil, PiggyBank, Plus, Repeat, Target, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { Empty } from "@/components/empty";
import { CategoryIcon, TxForm, TxRow } from "@/components/finance";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, update, useAppState, type Recurring, type SavingGoal, type State, type Transaction } from "@/lib/store";
import { addDays, monthKey, monthLabel, shortDate, todayKey } from "@/lib/date";
import { fmtMoney, parseNum, uid } from "@/lib/format";
import { byCategory, daysUntil, futureTransactions, goalSaved, payRecurring, plural, recurringStatus } from "@/lib/finance";
import { sumMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Планы: лимиты на месяц, регулярные платежи и копилки. */
export function PlansView() {
  const s = useAppState();
  return (
    <main>
      <PageHeader title="Планы" subtitle={monthLabel(monthKey(todayKey()))} />
      <section className="space-y-3 px-4">
        <Goals s={s} />
        <Payments s={s} />
        <OneOff s={s} />
        <Limits s={s} />
      </section>
    </main>
  );
}

// ---------------------------------------------------------------- копилки
function Goals({ s }: { s: State }) {
  const [adding, setAdding] = useState(false);
  const [move, setMove] = useState<{ id: string; out: boolean } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const editGoal = s.savings.find((g) => g.id === editing);
  const cur = s.currency;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <PiggyBank className="size-4" />
          <div>
            <CardTitle>Копилки</CardTitle>
            <CardDescription>Откладывайте на цель со своих счетов</CardDescription>
          </div>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
          <Plus /> Цель
        </Button>
      </CardHeader>
      {s.savings.length ? (
        <ul className="space-y-4">
          {s.savings.map((g) => {
            const saved = goalSaved(s, g.id);
            const pct = g.target ? (saved / g.target) * 100 : 0;
            const left = Math.max(0, g.target - saved);
            const months = g.deadline ? Math.max(1, Math.ceil(daysUntil(g.deadline) / 30.4)) : null;
            return (
              <li key={g.id} className="rounded-tile bg-surface p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-headline font-semibold">{g.name}</p>
                    <p className="num text-sub text-muted-foreground">
                      {fmtMoney(saved, cur)} из {fmtMoney(g.target, cur)}
                    </p>
                  </div>
                  <span className="num text-title font-bold">{Math.min(100, Math.round(pct))}%</span>
                </div>
                <Progress value={pct} className="mt-3" />
                <p className="mt-2 text-caption text-muted-foreground">
                  {left === 0
                    ? "Цель достигнута 🎉"
                    : months && g.deadline
                      ? `До ${shortDate(g.deadline)}: откладывайте ≈ ${fmtMoney(left / months, cur, "never")} в месяц`
                      : `Осталось ${fmtMoney(left, cur)}`}
                </p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" className="min-w-0 flex-1 px-3" onClick={() => setMove({ id: g.id, out: false })}>
                    <Plus /> Пополнить
                  </Button>
                  <Button size="sm" variant="secondary" className="min-w-0 flex-1 px-3" disabled={saved <= 0} onClick={() => setMove({ id: g.id, out: true })}>
                    <Minus /> Снять
                  </Button>
                  <Button size="icon" variant="ghost" className="size-10 shrink-0" aria-label={`Изменить копилку ${g.name}`} onClick={() => setEditing(g.id)}>
                    <Pencil className="text-ink-3" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty text="Например: «Отпуск — 100 000 ₽ к июлю». Приложение посчитает, сколько откладывать в месяц." />
      )}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Новая копилка">
        {adding ? <GoalForm s={s} onDone={() => setAdding(false)} /> : null}
      </Sheet>
      <Sheet open={!!editGoal} onClose={() => setEditing(null)} title="Копилка">
        {editGoal ? <GoalForm key={editGoal.id} s={s} initial={editGoal} onDone={() => setEditing(null)} /> : null}
      </Sheet>
      <Sheet open={!!move} onClose={() => setMove(null)} title={move?.out ? "Снять из копилки" : "Пополнить копилку"}>
        {move ? <TxForm key={move.id + move.out} s={s} defaultGoal={move.id} goalOut={move.out} onDone={() => setMove(null)} /> : null}
      </Sheet>
    </Card>
  );
}

function GoalForm({ s, initial, onDone }: { s: State; initial?: SavingGoal; onDone: () => void }) {
  const [name, setName] = useState(initial?.name ?? "");
  const [target, setTarget] = useState(initial ? String(initial.target) : "");
  const [deadline, setDeadline] = useState(initial?.deadline ?? "");
  const [back, setBack] = useState(s.accounts[0]?.id ?? "");
  const [error, setError] = useState("");
  const saved = initial ? goalSaved(s, initial.id) : 0;
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const n = parseNum(target);
        if (!name.trim()) return setError("Назовите цель.");
        if (!Number.isFinite(n) || n <= 0) return setError("Введите сумму цели больше нуля.");
        const g: SavingGoal = { id: initial?.id ?? uid(), name: name.trim(), target: n, deadline: deadline || undefined };
        update((st) => ({
          ...st,
          savings: initial ? st.savings.map((x) => (x.id === g.id ? g : x)) : [...st.savings, g],
        }));
        onDone();
      }}
    >
      <Field label="Название">
        <Input placeholder="На что копим? Например, «Отпуск»" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label={`Сколько нужно, ${s.currency}`}>
        <Input inputMode="decimal" placeholder="100 000" value={target} onChange={(e) => setTarget(e.target.value)} />
      </Field>
      <Field label="К какой дате (необязательно)">
        <Input type="date" value={deadline} min={todayKey()} onChange={(e) => setDeadline(e.target.value)} />
      </Field>
      {error ? <p className="text-sub text-ink-2">{error}</p> : null}
      <Button type="submit" className="w-full">
        {initial ? "Сохранить" : "Создать"}
      </Button>
      {initial ? (
        <div className="space-y-2 border-t border-line pt-4">
          {saved > 0 && s.accounts.length ? (
            <Field label={`При удалении ${fmtMoney(saved, s.currency)} вернутся на счёт`}>
              <Select value={back} onChange={(e) => setBack(e.target.value)}>
                {s.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              const acc = s.accounts.find((a) => a.id === back);
              if (saved > 0 && !acc) return setError("Сначала добавьте счёт, куда вернуть деньги.");
              if (!confirm(saved > 0 ? `Удалить копилку? ${fmtMoney(saved, s.currency)} вернутся на «${acc!.name}».` : "Удалить копилку?")) return;
              update((st) => ({
                ...st,
                savings: st.savings.filter((x) => x.id !== initial.id),
                // деньги не исчезают: возвращаем остаток переводом на выбранный счёт
                transactions:
                  saved > 0
                    ? [
                        ...st.transactions,
                        {
                          id: uid(),
                          type: "transfer",
                          amount: saved,
                          category: "Перевод",
                          accountId: "",
                          toAccountId: acc!.id,
                          goalId: initial.id,
                          date: todayKey(),
                          note: `Закрыта копилка «${initial.name}»`,
                        },
                      ]
                    : st.transactions,
              }));
              onDone();
            }}
          >
            <Trash2 /> Удалить копилку
          </Button>
        </div>
      ) : null}
    </form>
  );
}

// ---------------------------------------------------------------- регулярные платежи
function Payments({ s }: { s: State }) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const editR = s.recurring.find((r) => r.id === editing);
  const cur = s.currency;
  const out = s.recurring.filter((r) => r.type === "expense").reduce((x, r) => roundMoney(x + r.amount), 0);
  const inc = s.recurring.filter((r) => r.type === "income").reduce((x, r) => roundMoney(x + r.amount), 0);
  const list = [...s.recurring].sort((a, b) => a.day - b.day);
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Repeat className="size-4" />
          <div>
            <CardTitle>Регулярные платежи</CardTitle>
            <CardDescription>
              {s.recurring.length
                ? `В месяц: −${fmtMoney(out, cur)}${inc ? ` · +${fmtMoney(inc, cur)}` : ""}`
                : "Подписки, аренда, зарплата"}
            </CardDescription>
          </div>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
          <Plus /> Платёж
        </Button>
      </CardHeader>
      {list.length ? (
        <ul className="divide-y divide-border">
          {list.map((r) => {
            // E3: если платёж добавлен после своей даты, ждём его уже в следующем месяце
            const { m: rm, date, paid } = recurringStatus(r);
            const d = daysUntil(date);
            return (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-70"
                  onClick={() => setEditing(r.id)}
                  aria-label={`Изменить ${r.name}`}
                >
                <CategoryIcon name={r.category} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body">{r.name}</p>
                  <p className={cn("text-caption", !paid && d < 0 ? "text-foreground" : "text-muted-foreground")}>
                    {r.day}-го числа{rm !== monthKey(todayKey()) ? ` · ${shortDate(date)}` : ""} ·{" "}
                    {paid
                      ? r.type === "income"
                        ? "получено"
                        : "оплачено"
                      : d < 0
                        ? "просрочено"
                        : d === 0
                          ? "сегодня"
                          : `через ${d} ${plural(d, "день", "дня", "дней")}`}
                  </p>
                </div>
                </button>
                <span className="num text-body font-semibold">
                  {r.type === "income" ? "+" : "−"}
                  {fmtMoney(r.amount, cur)}
                </span>
                {paid ? (
                  <span className="grid size-8 place-items-center rounded-full bg-surface" aria-label="Отмечено">
                    <Check className="size-4" />
                  </span>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => update((st) => payRecurring(st, r, rm, uid()))}>
                    {r.type === "income" ? "Пришло" : "Оплатил"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty text="Добавьте подписки и счета — приложение напомнит на главной, когда платить, и учтёт их в дневном лимите." />
      )}
      {list.length ? <p className="mt-2 text-caption text-ink-3">Нажмите на платёж, чтобы изменить сумму, день или удалить его.</p> : null}
      <Sheet open={adding} onClose={() => setAdding(false)} title="Регулярный платёж">
        {adding ? <RecurringForm s={s} onDone={() => setAdding(false)} /> : null}
      </Sheet>
      <Sheet open={!!editR} onClose={() => setEditing(null)} title="Регулярный платёж">
        {editR ? <RecurringForm key={editR.id} s={s} initial={editR} onDone={() => setEditing(null)} /> : null}
      </Sheet>
    </Card>
  );
}

function RecurringForm({ s, initial, onDone }: { s: State; initial?: Recurring; onDone: () => void }) {
  const [type, setType] = useState<Recurring["type"]>(initial?.type ?? "expense");
  const [name, setName] = useState(initial?.name ?? "");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [category, setCategory] = useState(initial?.category ?? "Подписки");
  const [accountId, setAccountId] = useState(initial?.accountId ?? s.accounts[0]?.id ?? "");
  const [day, setDay] = useState(String(initial?.day ?? new Date().getDate()));
  const [error, setError] = useState("");
  const cats = type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const n = parseNum(amount);
        const dd = Math.round(parseNum(day));
        if (!name.trim()) return setError("Введите название.");
        if (!Number.isFinite(n) || n <= 0) return setError("Введите сумму больше нуля.");
        if (!Number.isFinite(dd) || dd < 1 || dd > 31) return setError("День месяца — число от 1 до 31.");
        if (!accountId) return setError("Сначала добавьте счёт.");
        const r: Recurring = {
          id: initial?.id ?? uid(),
          name: name.trim(),
          type,
          amount: n,
          category,
          accountId,
          day: dd,
          // отметки об оплате и дата создания сохраняются при правке
          paid: initial?.paid ?? [],
          createdAt: initial ? initial.createdAt : todayKey(),
        };
        update((st) => ({
          ...st,
          recurring: initial ? st.recurring.map((x) => (x.id === r.id ? r : x)) : [...st.recurring, r],
        }));
        onDone();
      }}
    >
      <Segmented
        value={type}
        onChange={(t) => {
          setType(t);
          setCategory(t === "expense" ? "Подписки" : "Зарплата");
          setError("");
        }}
        options={[
          { value: "expense", label: "Платёж" },
          { value: "income", label: "Поступление" },
        ]}
      />
      <Input placeholder={type === "expense" ? "Например, «Интернет»" : "Например, «Зарплата»"} value={name} onChange={(e) => setName(e.target.value)} aria-label="Название" />
      <div className="grid grid-cols-2 gap-2">
        <Input inputMode="decimal" placeholder={`Сумма, ${s.currency}`} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Сумма" />
        <label className="flex items-center gap-2">
          <Input inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value)} aria-label="День месяца" className="w-16 text-center" />
          <span className="text-sub text-muted-foreground">числа</span>
        </label>
        <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Категория">
          {cats.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select value={accountId} onChange={(e) => setAccountId(e.target.value)} aria-label="Счёт">
          {s.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </Select>
      </div>
      {error ? <p className="text-sub text-ink-2">{error}</p> : null}
      <Button type="submit" className="w-full">
        {initial ? "Сохранить" : "Добавить"}
      </Button>
      {initial ? (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            if (!confirm(`Удалить «${initial.name}»? Прошлые операции останутся.`)) return;
            update((st) => ({ ...st, recurring: st.recurring.filter((x) => x.id !== initial.id) }));
            onDone();
          }}
        >
          <Trash2 /> Удалить платёж
        </Button>
      ) : null}
    </form>
  );
}

// ---------------------------------------------------------------- разовые планы (операции с будущей датой)
function OneOff({ s }: { s: State }) {
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<Transaction | null>(null);
  const list = futureTransactions(s);
  const out = sumMoney(list.filter((t) => t.type === "expense").map((t) => t.amount));
  const inc = sumMoney(list.filter((t) => t.type === "income").map((t) => t.amount));
  const cur = s.currency;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CalendarClock className="size-4" />
          <div>
            <CardTitle>Разовые планы</CardTitle>
            <CardDescription>
              {list.length
                ? `Впереди: ${out ? `−${fmtMoney(out, cur)}` : ""}${out && inc ? " · " : ""}${inc ? `+${fmtMoney(inc, cur)}` : ""}`
                : "Крупная покупка, отпуск, налог, ожидаемый аванс"}
            </CardDescription>
          </div>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
          <Plus /> План
        </Button>
      </CardHeader>
      {list.length ? (
        <ul className="divide-y divide-border">
          {list.map((t) => (
            <TxRow key={t.id} s={s} t={t} withDate onClick={() => setEdit(t)} />
          ))}
        </ul>
      ) : (
        <Empty text="Запишите будущую трату с датой — она не тронет баланс до своего дня, но сразу уменьшит дневной лимит, если она в этом месяце." />
      )}
      {list.length ? (
        <p className="mt-2 text-caption text-ink-3">
          В свой день план станет обычной операцией. Если оплатили раньше — откройте его и поставьте сегодняшнюю дату.
        </p>
      ) : null}
      <Sheet open={adding} onClose={() => setAdding(false)} title="Разовый план">
        {adding ? (
          <TxForm s={s} draft={{ type: "expense", date: addDays(todayKey(), 7) }} submitLabel="Запланировать" onDone={() => setAdding(false)} />
        ) : null}
      </Sheet>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title="Разовый план">
        {edit ? <TxForm key={edit.id} s={s} initial={edit} onDone={() => setEdit(null)} /> : null}
      </Sheet>
    </Card>
  );
}

// ---------------------------------------------------------------- лимиты по категориям
function Limits({ s }: { s: State }) {
  const [cat, setCat] = useState(EXPENSE_CATEGORIES[0]);
  const [limit, setLimit] = useState("");
  const month = monthKey(todayKey());
  // только наступившие расходы месяца, в копейках (как везде в приложении)
  const spentMap = new Map(byCategory(s, month));
  const spent = (c: string) => spentMap.get(c) ?? 0;
  const totalLimit = sumMoney(s.budgets.map((b) => b.limit));
  const totalSpent = sumMoney(s.budgets.map((b) => spent(b.category)));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Target className="size-4" />
          <div>
            <CardTitle>Лимиты на месяц</CardTitle>
            <CardDescription>Сколько готовы тратить по категориям</CardDescription>
          </div>
        </div>
      </CardHeader>
      {s.budgets.length ? (
        <>
          <div className="mb-3 rounded-tile bg-surface p-3">
            <div className="mb-1.5 flex justify-between text-sub">
              <span className="text-muted-foreground">Потрачено из плана</span>
              <span className="num font-medium">
                {fmtMoney(totalSpent, s.currency)} / {fmtMoney(totalLimit, s.currency)}
              </span>
            </div>
            <Progress value={(totalSpent / totalLimit) * 100} over={totalSpent > totalLimit} />
          </div>
          <ul className="space-y-3">
            {s.budgets.map((b) => {
              const sp = spent(b.category);
              const over = sp > b.limit;
              return (
                <li key={b.category}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sub">
                    <button
                      type="button"
                      className="-my-2 inline-flex h-10 items-center font-medium underline decoration-ink-4 decoration-dotted underline-offset-4"
                      onClick={() => {
                        setCat(b.category);
                        setLimit(String(b.limit));
                      }}
                      aria-label={`Изменить лимит ${b.category}`}
                    >
                      {b.category}
                    </button>
                    <span className="flex items-center gap-1">
                      <span className={cn("num", over ? "text-foreground" : "text-muted-foreground")}>
                        {fmtMoney(sp, s.currency)} / {fmtMoney(b.limit, s.currency)}
                      </span>
                      <button
                        aria-label={`Убрать лимит ${b.category}`}
                        className="grid size-9 place-items-center text-muted-foreground"
                        onClick={() => update((st) => ({ ...st, budgets: st.budgets.filter((x) => x.category !== b.category) }))}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </span>
                  </div>
                  <Progress value={(sp / b.limit) * 100} over={over} />
                  <p className={cn("mt-1 text-caption", over ? "text-foreground" : "text-muted-foreground")}>
                    {over ? `Перерасход ${fmtMoney(sp - b.limit, s.currency)}` : `Осталось ${fmtMoney(b.limit - sp, s.currency)}`}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <Empty text="Задайте лимит, например «Кафе — 5 000 ₽», и следите, чтобы не выйти за него." />
      )}
      {s.budgets.length ? <p className="mt-3 text-caption text-ink-3">Нажмите на название категории, чтобы изменить лимит.</p> : null}
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const n = parseNum(limit);
          if (!Number.isFinite(n) || n <= 0) return;
          update((st) => ({ ...st, budgets: [...st.budgets.filter((b) => b.category !== cat), { category: cat, limit: n }] }));
          setLimit("");
        }}
      >
        <Select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Категория" className="flex-1">
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Input inputMode="decimal" placeholder="Лимит" value={limit} onChange={(e) => setLimit(e.target.value)} className="w-28" />
        <Button type="submit" size="icon" className="size-12 shrink-0" aria-label="Сохранить лимит">
          <Plus />
        </Button>
      </form>
    </Card>
  );
}
```


### life/app/tasks/page.tsx

```tsx
import { Redirect } from "@/components/redirect";

export const metadata = { title: "ayra", robots: { index: false } };

// Старый адрес из ayra life 1.0 — перенаправляем, чтобы ярлыки и закладки не ломались.
export default function Page() {
  return <Redirect to="/" note="Раздел «Задачи» убран — ayra теперь про финансы. Открываем главную…" />;
}
```


### life/components.json

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "app/globals.css",
    "baseColor": "neutral",
    "cssVariables": true,
    "prefix": ""
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  },
  "iconLibrary": "lucide"
}
```


### life/components/accounts.tsx

```tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { Banknote, ChevronRight, CreditCard, LayoutList, Landmark, Plus, Trash2, Wallet, WalletCards } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { TxRow } from "@/components/finance";
import { Sheet } from "@/components/ui/sheet";
import { Money } from "@/components/ui/money";
import dynamic from "next/dynamic";

// Этап 6: 3D-карты загружаются, только если выбран вид «Картами» (по умолчанию — список).
const CardCarousel = dynamic(() => import("@/components/ui/3d-card-carousel").then((m) => m.Component), {
  ssr: false,
  loading: () => <div className="skeleton h-full w-full" />,
});
import { update, type Account, type AccountKind, type State } from "@/lib/store";
import { ACCOUNT_KINDS, accountKind, accountUses, deleteAccountDrop, deleteAccountMove } from "@/lib/accounts";
import { fmtMoney, parseNum, uid } from "@/lib/format";
import { accountBalance, plural } from "@/lib/finance";
import { cn } from "@/lib/utils";

/**
 * Счета на главной. По умолчанию — компактный список (имя и баланс),
 * по кнопке — 3D-карты. Нажатие на счёт открывает шторку с действиями.
 */
export function Accounts({ s }: { s: State }) {
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const cardsView = s.accountsView === "cards";
  const acc = s.accounts[Math.min(active, s.accounts.length - 1)];
  const opened = s.accounts.find((a) => a.id === open) ?? null;

  const cards = s.accounts.map((a) => ({
    name: a.name,
    brand: a.name,
    number: fmtMoney(accountBalance(s, a.id), s.currency),
    cvv: String(s.transactions.filter((t) => t.accountId === a.id || t.toAccountId === a.id).length),
    // AYRA 2.0: свои монохромные узоры вместо видео со сторонних серверов (работает без интернета)
    video: "",
    pattern: a.video,
  }));

  return (
    <Card className={cn(cardsView && "overflow-hidden p-0")}>
      <div className={cn("mb-1 flex items-center justify-between", cardsView && "px-5 pt-5")}>
        <CardTitle>Счета</CardTitle>
        {s.accounts.length ? (
          <button
            type="button"
            className="-mr-2 flex h-10 items-center gap-1.5 rounded-field px-2 text-sub text-ink-3 active:bg-surface"
            onClick={() => update((st) => ({ ...st, accountsView: cardsView ? "list" : "cards" }))}
          >
            {cardsView ? <LayoutList className="size-4" /> : <WalletCards className="size-4" />}
            {cardsView ? "Списком" : "Картами"}
          </button>
        ) : null}
      </div>

      {cardsView ? (
        <>
          {cards.length ? (
            <div className="mono-video relative h-[250px]" data-no-swipe>
              <CardCarousel cards={cards} metaLabel="Операций" onActiveChange={setActive} />
            </div>
          ) : null}
          {acc ? (
            <button
              type="button"
              onClick={() => setOpen(acc.id)}
              className="flex w-full items-center justify-between gap-3 px-5 pt-3 text-left active:opacity-70"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sub text-ink-3">
                  <CreditCard className="size-3.5" /> {acc.name}
                </p>
                <Money value={accountBalance(s, acc.id)} currency={s.currency} size="l" />
              </div>
              <ChevronRight className="size-5 shrink-0 text-ink-3" />
            </button>
          ) : null}
          {cards.length > 1 ? <p className="px-5 pt-1 text-caption text-ink-3">Листайте карты вверх-вниз, чтобы выбрать счёт.</p> : null}
        </>
      ) : (
        <ul className="divide-y divide-border">
          {s.accounts.map((a) => {
            const b = accountBalance(s, a.id);
            return (
              <li key={a.id}>
                <button type="button" onClick={() => setOpen(a.id)} className="flex w-full items-center gap-3 py-3 text-left active:opacity-70">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface">
                    <KindIcon kind={accountKind(a)} className="size-[18px] text-ink-2" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body">{a.name}</span>
                    <span className="block text-caption text-ink-3">{kindLabel(accountKind(a))}</span>
                  </span>
                  <span className={cn("num shrink-0 text-body font-semibold", b < 0 && "underline decoration-ink-4 underline-offset-4")}>
                    {fmtMoney(b, s.currency)}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-ink-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className={cn("pt-3", cardsView && "px-5 pb-5")}>
        {adding ? (
          <NewAccount onDone={() => setAdding(false)} />
        ) : (
          <Button variant="secondary" className="w-full" onClick={() => setAdding(true)}>
            <Plus /> Новый счёт
          </Button>
        )}
      </div>

      <Sheet open={!!opened} onClose={() => setOpen(null)} title={opened?.name ?? "Счёт"}>
        {opened ? (
          <AccountActions
            key={opened.id}
            s={s}
            acc={opened}
            onDone={() => {
              setOpen(null);
              setActive(0);
            }}
          />
        ) : null}
      </Sheet>
    </Card>
  );
}

export function KindIcon({ kind, className }: { kind: AccountKind; className?: string }) {
  const I = { card: CreditCard, cash: Banknote, savings: Landmark, other: Wallet }[kind];
  return <I className={className} />;
}
const kindLabel = (k: AccountKind) => ACCOUNT_KINDS.find((x) => x.value === k)?.label ?? "Счёт";

function NewAccount({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const [kind, setKind] = useState<AccountKind>("card");
  return (
    <form
      className="grid grid-cols-2 gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const n = name.trim();
        if (!n) return;
        const st0 = parseNum(start);
        update((st) => ({
          ...st,
          accounts: [...st.accounts, { id: uid(), name: n, start: Number.isFinite(st0) ? st0 : 0, video: st.accounts.length, kind }],
        }));
        onDone();
      }}
    >
      <div className="col-span-2">
        <Segmented variant="pills" value={kind} onChange={setKind} options={ACCOUNT_KINDS} />
      </div>
      <Input autoFocus placeholder="Название счёта" value={name} onChange={(e) => setName(e.target.value)} className="col-span-2" />
      <Input
        placeholder="Начальный остаток"
        inputMode="decimal"
        value={start}
        onChange={(e) => setStart(e.target.value)}
        className="col-span-2"
      />
      <Button variant="secondary" onClick={onDone}>
        Отмена
      </Button>
      <Button type="submit">Добавить</Button>
    </form>
  );
}

/** Шторка счёта: баланс, тип, название, начальный остаток, последние операции, удаление без потери денег. */
function AccountActions({ s, acc, onDone }: { s: State; acc: Account; onDone: () => void }) {
  const [name, setName] = useState(acc.name);
  const [start, setStart] = useState(String(acc.start));
  const [kind, setKind] = useState<AccountKind>(accountKind(acc));
  const [removing, setRemoving] = useState(false);
  const [moveTo, setMoveTo] = useState(s.accounts.find((a) => a.id !== acc.id)?.id ?? "");
  const [error, setError] = useState("");
  const n = accountUses(s, acc.id);
  const balance = accountBalance(s, acc.id);
  const history = s.transactions
    .filter((t) => t.accountId === acc.id || t.toAccountId === acc.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const others = s.accounts.filter((a) => a.id !== acc.id);
  const target = others.find((a) => a.id === moveTo);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sub text-ink-3">Баланс на сегодня</p>
        <Money value={balance} currency={s.currency} size="l" />
        <p className="mt-1 text-caption text-ink-3">операций: {n}</p>
      </div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const v = name.trim();
          const st0 = parseNum(start || "0");
          if (!v) return setError("Введите название.");
          if (!Number.isFinite(st0)) return setError("Начальный остаток — число, например 12 500 или −3000.");
          update((st) => ({ ...st, accounts: st.accounts.map((a) => (a.id === acc.id ? { ...a, name: v, start: st0, kind } : a)) }));
          onDone();
        }}
      >
        <Segmented variant="pills" value={kind} onChange={setKind} options={ACCOUNT_KINDS} />
        <Field label="Название">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={`Начальный остаток, ${s.currency}`}>
          <Input inputMode="decimal" value={start} onChange={(e) => setStart(e.target.value.replace("−", "-"))} />
        </Field>
        <p className="-mt-1 px-1 text-caption text-ink-3">
          Сколько было на счёте до первой записи. Если баланс расходится с банком — поправьте здесь.
        </p>
        {error ? <p className="text-sub text-ink-2">{error}</p> : null}
        <Button type="submit" className="w-full">
          Сохранить
        </Button>
      </form>

      {history.length ? (
        <div className="border-t border-line pt-3">
          <div className="flex items-baseline justify-between">
            <p className="text-headline font-semibold">Последние операции</p>
            <Link href={`/operations/?account=${acc.id}`} className="flex h-10 items-center text-sub text-ink-3" onClick={onDone}>
              Все <ChevronRight className="size-4" />
            </Link>
          </div>
          <ul className="divide-y divide-border">
            {history.map((t) => (
              <TxRow key={t.id} s={s} t={t} withDate />
            ))}
          </ul>
        </div>
      ) : null}

      <div className="border-t border-line pt-4">
        {others.length === 0 ? (
          <p className="text-caption text-ink-3">Это единственный счёт — его нельзя удалить.</p>
        ) : !removing ? (
          <Button variant="outline" className="w-full" onClick={() => setRemoving(true)}>
            <Trash2 /> Удалить счёт
          </Button>
        ) : (
          <div className="space-y-3">
            <p className="text-headline font-semibold">Удалить «{acc.name}»?</p>
            {n || balance ? (
              <>
                <Field label="Перенести баланс и операции на счёт">
                  <Select value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                    {others.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Button
                  className="w-full"
                  onClick={() => {
                    update((st) => deleteAccountMove(st, acc.id, moveTo));
                    onDone();
                  }}
                >
                  Перенести и удалить
                </Button>
                <p className="px-1 text-caption text-ink-3">
                  {fmtMoney(balance, s.currency)} и {n} {plural(n, "операция", "операции", "операций")} перейдут на «{target?.name}». Общий капитал не изменится.
                </p>
                <Button
                  variant="ghost"
                  className="w-full text-ink-3"
                  onClick={() => {
                    if (!confirm(`Удалить счёт вместе с его доходами и расходами? Капитал уменьшится на ${fmtMoney(balance, s.currency)}. Переводы в копилки и на другие счета останутся.`)) return;
                    update((st) => deleteAccountDrop(st, acc.id));
                    onDone();
                  }}
                >
                  Удалить вместе с доходами и расходами
                </Button>
              </>
            ) : (
              <Button
                className="w-full"
                onClick={() => {
                  update((st) => deleteAccountDrop(st, acc.id));
                  onDone();
                }}
              >
                Удалить пустой счёт
              </Button>
            )}
            <Button variant="secondary" className="w-full" onClick={() => setRemoving(false)}>
              Отмена
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
```


### life/components/app-shell.tsx

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { GeometryBackground } from "@/components/geometry-bg";
import { useAppState } from "@/lib/store";

/** Порядок вкладок — такой же, как в нижнем меню. */
export const TABS = ["/", "/operations/", "/analytics/", "/plans/"];

const tabIndex = (path: string) => {
  const p = path.endsWith("/") ? path : path + "/";
  const i = TABS.indexOf(p);
  return i < 0 ? 0 : i;
};

// Свайп не начинается на этих элементах: поля ввода, графики, карусель карт, надпись ayra.
const IGNORE = "input, textarea, select, [data-no-swipe]";
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Общий каркас всех страниц: фон из символов закреплён на весь экран,
 * а содержимое прокручивается поверх него.
 *
 * Свайп между вкладками «живой»: страница едет за пальцем, а при отпускании
 * либо уезжает (и открывается соседняя вкладка), либо мягко возвращается.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const path = usePathname();
  const pathRef = useRef(path);

  // Направление анимации считаем прямо при смене адреса, чтобы страница не мигнула.
  const [nav, setNav] = useState<{ path: string; dir: "left" | "right" | null }>({ path, dir: null });
  if (nav.path !== path) {
    const a = tabIndex(nav.path);
    const b = tabIndex(path);
    setNav({ path, dir: a === b ? null : b > a ? "right" : "left" });
  }
  const dir = nav.dir;

  // При смене вкладки — наверх и заранее подгружаем соседние вкладки, чтобы переход был мгновенным.
  useEffect(() => {
    pathRef.current = path;
    scroller.current?.scrollTo(0, 0);
    const i = tabIndex(path);
    [TABS[i - 1], TABS[i + 1]].forEach((t) => t && router.prefetch(t));
  }, [path, router]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x0 = 0;
    let y0 = 0;
    let lastX = 0;
    let lastT = 0;
    let speed = 0;
    let mode: "idle" | "wait" | "drag" | "scroll" = "idle";

    const set = (x: number, animate: boolean) => {
      const p = page.current;
      if (!p) return;
      p.style.transition = animate ? `transform .34s ${EASE}, opacity .34s ${EASE}` : "none";
      p.style.transform = x ? `translate3d(${x}px,0,0)` : "";
      p.style.opacity = x ? String(1 - Math.min(0.35, Math.abs(x) / el.clientWidth / 2)) : "";
    };

    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      const skip = e.touches.length > 1 || t.clientX < 24 || !!(e.target as Element).closest?.(IGNORE);
      mode = skip ? "idle" : "wait";
      x0 = lastX = t.clientX;
      y0 = t.clientY;
      lastT = performance.now();
      speed = 0;
    };

    const move = (e: TouchEvent) => {
      if (mode === "idle" || mode === "scroll") return;
      const t = e.touches[0];
      const dx = t.clientX - x0;
      const dy = t.clientY - y0;
      if (mode === "wait") {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        // Решаем один раз: горизонтальный жест — свайп, вертикальный — обычная прокрутка.
        mode = Math.abs(dx) > Math.abs(dy) * 1.2 ? "drag" : "scroll";
        if (mode === "scroll") return;
      }
      e.preventDefault();
      const now = performance.now();
      speed = (t.clientX - lastX) / Math.max(1, now - lastT);
      lastX = t.clientX;
      lastT = now;
      const i = tabIndex(pathRef.current);
      const hasNext = dx < 0 ? i < TABS.length - 1 : i > 0;
      // Если дальше вкладок нет — «резинка»: страница тянется с сопротивлением.
      set(hasNext ? dx : dx * 0.25, false);
    };

    const end = () => {
      if (mode !== "drag") {
        mode = "idle";
        return;
      }
      mode = "idle";
      const dx = lastX - x0;
      const w = el.clientWidth;
      const i = tabIndex(pathRef.current);
      const next = dx < 0 ? i + 1 : i - 1;
      const go = (Math.abs(dx) > w * 0.28 || (Math.abs(speed) > 0.45 && Math.abs(dx) > 30)) && next >= 0 && next < TABS.length;
      if (!go) {
        set(0, true);
        return;
      }
      if (reduce) {
        set(0, false);
        router.push(TABS[next]);
        return;
      }
      // Досматываем страницу за край и открываем соседнюю вкладку.
      set(dx < 0 ? -w : w, true);
      window.setTimeout(() => router.push(TABS[next]), 180);
    };

    el.addEventListener("touchstart", start, { passive: true });
    // passive: false — чтобы во время свайпа страница не прокручивалась вертикально
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end, { passive: true });
    el.addEventListener("touchcancel", end, { passive: true });
    return () => {
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, [router]);

  // Фон: по умолчанию статичная геометрия; «живой» фон из символов — по желанию в настройках.
  // В режиме экономии энергии — просто тёмный.
  const { saver, liveBg } = useAppState();
  const live = liveBg && !saver;
  // Этап 6: «живой» фон (с библиотекой анимаций, ~50 КБ) загружается, только когда он включён.
  // Пока грузится — показываем статичную геометрию.
  const [Glyph, setGlyph] = useState<BgComponent | null>(null);
  useEffect(() => {
    if (!live || Glyph) return;
    let alive = true;
    import("@/components/ui/backgrounds-glyph").then((m) => alive && setGlyph(() => m.GlyphBackground as BgComponent));
    return () => {
      alive = false;
    };
  }, [live, Glyph]);
  const Root: BgComponent = saver ? PlainBackground : live && Glyph ? Glyph : GeometryBackground;

  return (
    <Root className="fixed inset-0 bg-bg text-ink" glowColor="#cfcfcf" shapeColor="#6f6f6f">
      {live && Glyph ? (
        // Приглушаем символы под содержимым: ярко они видны только вверху.
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(5,5,5,0)_0px,rgba(5,5,5,0.2)_220px,rgba(5,5,5,0.7)_380px,rgba(5,5,5,0.8)_100%)]"
        />
      ) : null}
      <div id="app-scroll" ref={scroller} className="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-contain">
        <div
          key={path}
          ref={page}
          className={
            "mx-auto w-full max-w-xl pb-[calc(env(safe-area-inset-bottom)+110px)] will-change-transform " +
            (dir === "right" ? "page-enter-right" : dir === "left" ? "page-enter-left" : "")
          }
        >
          {children}
        </div>
      </div>
    </Root>
  );
}

type BgComponent = React.ComponentType<{ className?: string; children: React.ReactNode; glowColor?: string; shapeColor?: string }>;

function PlainBackground({ className, children }: { className?: string; children: React.ReactNode; glowColor?: string; shapeColor?: string }) {
  return <div className={className}>{children}</div>;
}
```


### life/components/assistant.tsx

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AlertCircle, ArrowUp, ChevronRight, Lightbulb, Mic, Sparkles, ThumbsUp, X } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { CategoryIcon, TxForm } from "@/components/finance";
import { Sheet } from "@/components/ui/sheet";
import { update, type State, type Transaction } from "@/lib/store";
import { insights, parseQuick, type Insight, type Parsed } from "@/lib/assistant";
import { addDays, monthKey, shortDate, todayKey } from "@/lib/date";
import { fmtMoney, uid } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Черновик операции из разобранной фразы. */
export function parsedDraft(s: State, p: Parsed): Transaction {
  return {
    id: uid(),
    type: p.type,
    amount: p.amount,
    category: p.category,
    accountId: p.accountId ?? s.accounts[0]?.id ?? "",
    date: p.date,
    note: p.note && p.note !== p.category ? p.note : undefined,
  };
}

/** Записать разобранную фразу как операцию. Возвращает созданную операцию. */
export function addParsed(s: State, p: Parsed): Transaction {
  const tx = parsedDraft(s, p);
  update((st) => ({ ...st, transactions: [...st.transactions, tx] }));
  return tx;
}

/** Шторка «Проверьте запись»: все поля можно поправить до сохранения. */
export function DraftSheet({
  s,
  draft,
  note,
  onClose,
  onSaved,
}: {
  s: State;
  draft: Partial<Transaction> | null;
  note?: string;
  onClose: () => void;
  onSaved: (tx: Transaction) => void;
}) {
  return (
    <Sheet open={!!draft} onClose={onClose} title="Проверьте запись">
      {draft ? (
        <>
          {note ? <p className="-mt-1 mb-3 text-sub text-ink-3">{note}</p> : null}
          <TxForm
            key={JSON.stringify(draft)}
            s={s}
            draft={draft}
            submitLabel="Записать"
            onDone={(tx) => {
              onClose();
              onSaved(tx);
            }}
          />
        </>
      ) : null}
    </Sheet>
  );
}

// ---------------------------------------------------------------- всплывающее «Записано · Отменить»
export function Toast({ tx, s, onClose }: { tx: Transaction | null; s: State; onClose: () => void }) {
  useEffect(() => {
    if (!tx) return;
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [tx, onClose]);
  if (!tx) return null;
  // через портал: страница во время свайпа сдвигается, и «fixed» внутри неё уехал бы вместе с ней
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+96px)] z-[60] flex justify-center px-4">
      <div
        role="status"
        className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-card border border-line bg-[#1c1c1f]/95 p-2.5 pl-3 shadow-2xl backdrop-blur"
      >
        <CategoryIcon name={tx.category} className="size-9" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sub font-semibold">
            Записано: {tx.type === "income" ? "+" : "−"}
            {fmtMoney(tx.amount, s.currency)}
          </p>
          <p className="truncate text-caption text-muted-foreground">
            {tx.category} · {s.accounts.find((a) => a.id === tx.accountId)?.name}
            {tx.date !== todayKey() ? ` · ${shortDate(tx.date)}` : ""}
          </p>
        </div>
        <button
          className="h-9 rounded-full bg-surface-2 px-3.5 text-sub font-semibold"
          onClick={() => {
            update((st) => ({ ...st, transactions: st.transactions.filter((x) => x.id !== tx.id) }));
            onClose();
          }}
        >
          Отменить
        </button>
      </div>
    </div>,
    document.body,
  );
}

// ---------------------------------------------------------------- голосовой ввод (если браузер умеет)
export type Rec = { lang: string; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
export function getRecognition(): Rec | null {
  if (typeof window === "undefined") return null;
  const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  const C = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  return C ? new C() : null;
}

// ---------------------------------------------------------------- карточка помощника
export function Assistant({ s, onAdded }: { s: State; onAdded: (tx: Transaction) => void }) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [canMic, setCanMic] = useState(false);
  const [all, setAll] = useState(false);
  const [review, setReview] = useState<Transaction | null>(null);
  const rec = useRef<Rec | null>(null);
  const parsed = text.trim() ? parseQuick(text, s) : null;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- проверка возможностей браузера после загрузки
    setCanMic(!!getRecognition());
  }, []);

  const submit = (value = text) => {
    const p = parseQuick(value, s);
    if (!p) return;
    onAdded(addParsed(s, p));
    setText("");
  };

  const listen = () => {
    if (listening) return rec.current?.stop();
    const r = getRecognition();
    if (!r) return;
    rec.current = r;
    r.lang = "ru-RU";
    r.interimResults = false;
    r.onresult = (e) => {
      // E5: голос только заполняет строку — запись после проверки и нажатия «Записать»
      setText(e.results[0][0].transcript);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    setListening(true);
    r.start();
  };

  const today = todayKey();
  const hidden = s.dismissed ?? {};
  const list = insights(s).filter((i) => !hidden[i.id] || hidden[i.id] < addDays(today, -7));
  const shown = all ? list : list.slice(0, 3);

  return (
    <Card>
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="size-4" />
        <CardTitle>Помощник</CardTitle>
        <Link href="/assistant/" className="-mr-2 ml-auto flex h-10 items-center gap-0.5 rounded-field px-2 text-sub text-ink-3 active:bg-surface">
          Спросить <ChevronRight className="size-4" />
        </Link>
      </div>
      <form
        className="relative"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={listening ? "Говорите…" : "Например: кофе 250"}
          aria-label="Быстрая запись: что и сколько"
          enterKeyHint="done"
          autoComplete="off"
          className="h-12 w-full rounded-full border border-line bg-surface pl-4 pr-[92px] text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 gap-1">
          {canMic ? (
            <button
              type="button"
              onClick={listen}
              aria-label={listening ? "Остановить запись голоса" : "Сказать голосом"}
              className={cn("grid size-9 place-items-center rounded-full", listening ? "animate-pulse bg-primary text-primary-foreground" : "bg-surface")}
            >
              <Mic className="size-[18px]" />
            </button>
          ) : null}
          <button
            type="submit"
            disabled={!parsed}
            aria-label="Записать"
            className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-25"
          >
            <ArrowUp className="size-[18px]" />
          </button>
        </div>
      </form>
      <div className="mt-2 min-h-5" aria-live="polite">
        {parsed ? (
          <div className="flex items-center gap-3 rounded-tile bg-surface p-2.5 pl-3">
            <CategoryIcon name={parsed.category} className="size-9 bg-surface-2" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sub font-semibold">
                {parsed.type === "income" ? "+" : "−"}
                <span className="num">{fmtMoney(parsed.amount, s.currency)}</span> · {parsed.category}
              </p>
              <p className="truncate text-caption text-ink-3">
                {parsed.type === "income" ? "Доход" : "Расход"} ·{" "}
                {s.accounts.find((a) => a.id === (parsed.accountId ?? s.accounts[0]?.id))?.name}
                {parsed.date !== today ? ` · ${shortDate(parsed.date)}` : ""}
                {parsed.note && parsed.note !== parsed.category ? ` · ${parsed.note}` : ""}
              </p>
            </div>
            <button
              type="button"
              className="h-10 shrink-0 rounded-full bg-surface-2 px-3.5 text-sub font-semibold"
              onClick={() => setReview(parsedDraft(s, parsed))}
            >
              Исправить
            </button>
          </div>
        ) : (
          <p className="px-1 text-caption text-ink-3">
            {text.trim()
              ? "Добавьте сумму, например «такси 430»"
              : "Пишите как в заметках: «вчера продукты 1200», «iphone за 90 000». Проверьте строку ниже и нажмите ↑"}
          </p>
        )}
      </div>
      <DraftSheet
        s={s}
        draft={review}
        onClose={() => setReview(null)}
        onSaved={(tx) => {
          setText("");
          onAdded(tx);
        }}
      />

      {shown.length ? (
        <ul className="mt-3 space-y-2">
          {shown.map((i) => (
            <InsightRow key={i.id} i={i} s={s} />
          ))}
        </ul>
      ) : null}
      {list.length > 3 ? (
        <button className="mt-1 h-10 w-full text-sub text-muted-foreground" onClick={() => setAll(!all)}>
          {all ? "Свернуть" : `Ещё советы: ${list.length - 3}`}
        </button>
      ) : null}
    </Card>
  );
}

function InsightRow({ i, s }: { i: Insight; s: State }) {
  const Icon = i.tone === "warn" ? AlertCircle : i.tone === "good" ? ThumbsUp : Lightbulb;
  const m = monthKey(todayKey());
  return (
    <li className={cn("flex gap-3 rounded-tile p-3", i.tone === "warn" ? "bg-surface-2" : "bg-surface")}>
      <Icon className={cn("mt-0.5 size-[18px] shrink-0", i.tone === "warn" ? "text-foreground" : "text-muted-foreground")} />
      <div className="min-w-0 flex-1">
        <p className="text-sub font-semibold leading-snug">{i.title}</p>
        <p className="mt-0.5 text-caption text-muted-foreground">{i.text}</p>
        {i.action ? (
          i.action.href ? (
            <Link href={i.action.href} className="mt-0.5 inline-flex h-9 items-center text-caption font-semibold underline underline-offset-2">
              {i.action.label}
            </Link>
          ) : i.action.recurring ? (
            <button
              className="mt-0.5 h-9 text-caption font-semibold underline underline-offset-2"
              onClick={() => {
                const r = i.action!.recurring!;
                const paidNow = s.transactions.some(
                  (t) => t.type === "expense" && t.note?.toLowerCase() === r.name.toLowerCase() && monthKey(t.date) === m,
                );
                update((st) => ({
                  ...st,
                  recurring: [...st.recurring, { id: uid(), type: "expense", paid: paidNow ? [m] : [], createdAt: todayKey(), ...r }],
                }));
              }}
            >
              {i.action.label}
            </button>
          ) : null
        ) : null}
      </div>
      <button
        aria-label="Скрыть совет"
        className="-m-2.5 grid size-10 shrink-0 place-items-center self-start text-muted-foreground"
        onClick={() => update((st) => ({ ...st, dismissed: { ...st.dismissed, [i.id]: todayKey() } }))}
      >
        <X className="size-4" />
      </button>
    </li>
  );
}
```


### life/components/bottom-nav.tsx

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ArrowLeftRight, PieChart, Target } from "lucide-react";

/**
 * Нижний островок в стиле «жидкого стекла».
 * Основан на шаблоне components/ui/liquid-glass-tab-bar.tsx:
 * тёмная капсула, по которой на «пружине» переезжает стеклянная линза,
 * активная иконка приподнимается, светится и показывает подпись.
 * Шаблон рассчитан на 3 вкладки и большую сцену 1920×1080, поэтому здесь
 * та же идея переложена на 4 вкладки и размер телефона.
 */
const ITEMS = [
  { href: "/", label: "Главная", icon: Home },
  { href: "/operations/", label: "Операции", icon: ArrowLeftRight },
  { href: "/analytics/", label: "Аналитика", icon: PieChart },
  { href: "/plans/", label: "Планы", icon: Target },
];

const indexOf = (path: string) => {
  const p = path.endsWith("/") ? path : path + "/";
  const i = ITEMS.findIndex((it) => it.href === p);
  return i < 0 ? 0 : i;
};

// Затухающая пружина из шаблона: перелёт ~14%, пик через 0.33 с.
const Z = 0.53;
const WN = 11.1;
const WD = WN * Math.sqrt(1 - Z * Z);
const K = Z / Math.sqrt(1 - Z * Z);
const spring = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-Z * WN * t) * (Math.cos(WD * t) + K * Math.sin(WD * t)));

export function BottomNav() {
  const path = usePathname();
  const bar = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const pos = useRef(indexOf(path)); // где линза сейчас (в «номерах вкладок», дробное во время движения)
  const raf = useRef(0);
  // Активная вкладка: меняется сразу при нажатии, не дожидаясь загрузки страницы.
  const [active, setActive] = useState(() => indexOf(path));
  const [seen, setSeen] = useState(path);
  if (seen !== path) {
    setSeen(path);
    setActive(indexOf(path));
  }

  const paint = (p: number) => {
    bar.current?.style.setProperty("--p", String(p));
    items.current.forEach((el, j) => {
      // соседние иконки слегка «расступаются» перед линзой
      const d = Math.max(-1, Math.min(1, j - p));
      el?.style.setProperty("--o", (d * 5).toFixed(2) + "px");
    });
  };

  useEffect(() => {
    const from = pos.current;
    const to = active;
    cancelAnimationFrame(raf.current);
    if (from === to || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      pos.current = to;
      paint(to);
      return;
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      const k = t > 1.2 ? 1 : spring(t);
      pos.current = from + (to - from) * k;
      paint(pos.current);
      if (k !== 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [active]);

  return (
    <nav
      aria-label="Разделы"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+14px)]"
    >
      <div ref={bar} className="lg-bar pointer-events-auto" style={{ "--p": active } as React.CSSProperties}>
        <div className="lg-pill" />
        <div className="lg-lens" aria-hidden="true">
          <div className="lg-glow" />
        </div>
        {ITEMS.map(({ href, label, icon: Icon }, j) => (
          <Link
            key={href}
            href={href}
            ref={(el) => {
              items.current[j] = el;
            }}
            onClick={() => setActive(j)}
            aria-current={active === j ? "page" : undefined}
            className={"lg-item" + (active === j ? " on" : "")}
            style={{ "--j": j } as React.CSSProperties}
          >
            <Icon className="lg-ic" strokeWidth={2} aria-hidden="true" />
            <span className="lg-lbl">{label}</span>
          </Link>
        ))}
        <div className="lg-rim" aria-hidden="true" />
      </div>
    </nav>
  );
}
```


### life/components/charts.tsx

```tsx
"use client";

import { useState } from "react";
import { fmtMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

// AYRA 2.0: свои лёгкие графики без recharts (−100 КБ на странице «Аналитика»).

// Цвета серий (монохром) — в фиксированном порядке, проверены на различимость.
export const SERIES = ["#f4f4f2", "#c7c7cc", "#9d9da3", "#7a7a80", "#5c5c61", "#46464b", "#e3e3e6", "#b0b0b5"];

type PairPoint = { label: string; hint: string; a: number; b: number };

/**
 * Парные столбцы (доходы и расходы по месяцам). Нажатие на месяц показывает точные суммы.
 * По умолчанию выбран последний месяц.
 */
export function PairBars({
  data,
  a,
  b,
  unit = "₽",
  height = 160,
}: {
  data: PairPoint[];
  a: { name: string; color: string };
  b: { name: string; color: string };
  unit?: string;
  height?: number;
}) {
  const [sel, setSel] = useState(data.length - 1);
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));
  const cur = data[Math.min(sel, data.length - 1)];
  const net = cur.a - cur.b;
  const tick = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}к` : String(Math.round(v)));

  return (
    <div>
      <div className="mb-3 flex gap-4 text-caption text-ink-3">
        {[a, b].map((s) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
        <span className="num ml-auto">макс. {tick(max)}</span>
      </div>
      <div className="relative flex items-end gap-1 border-b border-line" style={{ height }} role="group" aria-label={`${a.name} и ${b.name} по месяцам`}>
        {/* направляющие 50% и 100% */}
        <span className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line-soft" />
        <span className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line-soft" />
        {data.map((d, i) => (
          <button
            key={d.label + i}
            type="button"
            onClick={() => setSel(i)}
            aria-pressed={i === sel}
            aria-label={`${d.hint}: ${a.name.toLowerCase()} ${fmtMoney(d.a, unit)}, ${b.name.toLowerCase()} ${fmtMoney(d.b, unit)}`}
            className={cn(
              "relative flex h-full flex-1 items-end justify-center gap-[3px] rounded-t-[10px] pt-2 transition-colors",
              i === sel ? "bg-surface" : "active:bg-surface",
            )}
          >
            {[
              [d.a, a.color],
              [d.b, b.color],
            ].map(([v, c], k) => (
              <span
                key={k}
                className="w-[min(14px,30%)] rounded-t-[4px] transition-[height] duration-500 ease-[var(--ease-out)]"
                style={{ height: `${Math.max((Number(v) / max) * 100, Number(v) > 0 ? 2 : 0)}%`, background: String(c) }}
              />
            ))}
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1">
        {data.map((d, i) => (
          <span key={d.label + i} className={cn("flex-1 text-center text-caption", i === sel ? "font-semibold text-ink" : "text-ink-3")}>
            {d.label}
          </span>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 rounded-tile bg-surface p-3" aria-live="polite">
        <p className="col-span-3 text-caption text-ink-3">{cur.hint}</p>
        <Val label={a.name} value={fmtMoney(cur.a, unit)} />
        <Val label={b.name} value={fmtMoney(cur.b, unit)} />
        <Val label="Разница" value={`${net > 0 ? "+" : ""}${fmtMoney(net, unit)}`} />
      </div>
    </div>
  );
}

function Val({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-caption text-ink-3">{label}</p>
      <p className="num truncate text-sub font-semibold">{value}</p>
    </div>
  );
}
```


### life/components/daily-budget.tsx

```tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Money } from "@/components/ui/money";
import { Progress } from "@/components/ui/progress";
import type { State } from "@/lib/store";
import { dailyBudget, plural } from "@/lib/finance";
import { fmtMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * «Сегодня»: сколько можно потратить сегодня, сколько уже потрачено, сколько дней осталось,
 * что ещё предстоит оплатить и чем закончится месяц. Всё считается в lib/finance.ts → dailyBudget.
 */
export function DailyBudget({ s, onIncome }: { s: State; onIncome: () => void }) {
  const [how, setHow] = useState(false);
  const b = dailyBudget(s);
  const cur = s.currency;

  if (!b.hasBase) {
    return (
      <Card>
        <CardTitle>Дневной бюджет</CardTitle>
        <p className="mt-2 text-sub text-ink-3">
          Запишите доход этого месяца или добавьте регулярную зарплату в «Планах» — и AYRA посчитает, сколько можно
          тратить каждый день, чтобы дотянуть до конца месяца.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onIncome}>
            Записать доход
          </Button>
          <Link href="/plans/" className={buttonVariants({ variant: "secondary" })}>
            Открыть планы
          </Link>
        </div>
      </Card>
    );
  }

  const over = b.leftToday < 0;
  const usedPct = b.limit > 0 ? (b.spentToday / b.limit) * 100 : b.spentToday > 0 ? 100 : 0;

  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sub text-ink-3">{over ? "Сегодня сверх лимита" : "Сегодня можно потратить"}</p>
        <p className="text-caption text-ink-3">
          ещё {b.daysLeft} {plural(b.daysLeft, "день", "дня", "дней")}
        </p>
      </div>
      <Money value={over ? -b.leftToday : b.leftToday} currency={cur} size="xl" cents="never" className="mt-1" />
      <Progress value={usedPct} over={over} className="mt-3" />

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Cell label="Лимит в день" value={fmtMoney(b.limit, cur, "never")} />
        <Cell label="Потрачено" value={fmtMoney(b.spentToday, cur)} />
        <Cell label="Свободно" value={fmtMoney(Math.max(0, b.free), cur, "never")} />
      </div>

      {b.free <= 0 ? (
        <p className="mt-3 rounded-tile bg-surface-2 px-3 py-2.5 text-sub">
          Свободных денег до конца месяца нет: расходы и платежи больше доходов на{" "}
          <b className="num">{fmtMoney(-b.free, cur)}</b>.
        </p>
      ) : null}

      <ul className="mt-4 space-y-2 border-t border-line pt-4 text-sub">
        <Line
          label={`Ожидается платежей${countOf(b.planned, "expense")}`}
          value={b.plannedExpense ? `−${fmtMoney(b.plannedExpense, cur)}` : "нет"}
        />
        <Line
          label={`Ожидается поступлений${countOf(b.planned, "income")}`}
          value={b.plannedIncome ? `+${fmtMoney(b.plannedIncome, cur)}` : "нет"}
        />
        <Line
          label="Прогноз на конец месяца"
          strong
          value={b.forecast >= 0 ? `+${fmtMoney(b.forecast, cur, "never")}` : `не хватит ${fmtMoney(-b.forecast, cur, "never")}`}
        />
      </ul>

      <button
        type="button"
        onClick={() => setHow((v) => !v)}
        aria-expanded={how}
        className="-mx-1 mt-3 flex h-10 items-center gap-1 px-1 text-sub text-ink-3"
      >
        Как считается
        <ChevronDown className={cn("size-4 transition-transform", how && "rotate-180")} />
      </button>
      {how ? (
        <div className="space-y-1.5 text-caption text-ink-3">
          <p>
            <b className="text-ink-2">Свободно</b> — доходы этого месяца минус расходы до вчерашнего дня,
            плюс ожидаемые поступления, минус ожидаемые платежи до конца месяца.
          </p>
          <p>
            <b className="text-ink-2">Лимит в день</b> — свободные деньги, поделённые на оставшиеся дни (включая сегодня).
            Траты сегодня уменьшают остаток только на сегодня, а завтра лимит пересчитается.
          </p>
          <p>
            <b className="text-ink-2">Прогноз</b> — что останется, если тратить в обычном темпе:{" "}
            {b.pace ? `≈ ${fmtMoney(b.pace, cur, "never")} в день` : "темп пока неизвестен"}. Регулярные и
            запланированные платежи в темп не входят — они учтены отдельно. Крупные разовые траты (больше пяти обычных)
            тоже не растягиваются на оставшиеся дни.
          </p>
          <p>Переводы между счетами и в копилки не считаются ни доходом, ни расходом. Операции с будущей датой ждут своего дня.</p>
        </div>
      ) : null}
    </Card>
  );
}

const countOf = (list: { type: string }[], type: string) => {
  const n = list.filter((p) => p.type === type).length;
  return n ? ` (${n})` : "";
};

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-tile bg-surface px-3 py-2.5">
      <p className="truncate text-caption text-ink-3">{label}</p>
      <p className="num truncate text-body font-semibold">{value}</p>
    </div>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <li className="flex items-baseline justify-between gap-3">
      <span className={strong ? "font-semibold" : "text-ink-3"}>{label}</span>
      <span className={cn("num shrink-0 text-right", strong ? "font-bold" : "font-semibold")}>{value}</span>
    </li>
  );
}
```


### life/components/empty.tsx

```tsx
import { AlertTriangle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/** Пустое состояние: иконка в круге, короткий текст, по желанию — действие. */
export function Empty({
  text,
  title,
  icon: Icon,
  action,
  className,
}: {
  text: string;
  title?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-3 py-6 text-center", className)}>
      {Icon ? (
        <span className="grid size-12 place-items-center rounded-full bg-surface text-ink-3">
          <Icon className="size-5" />
        </span>
      ) : null}
      <div className="space-y-1">
        {title ? <p className="text-body font-semibold">{title}</p> : null}
        <p className="mx-auto max-w-[30ch] text-sub text-ink-3">{text}</p>
      </div>
      {action}
    </div>
  );
}

/** Скелетон: серый блок с мягким переливом, пока данные загружаются. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-tile", className)} />;
}

/** Состояние ошибки: что случилось и что можно сделать. */
export function ErrorState({ text, onRetry, className }: { text: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-3 px-3 py-6 text-center", className)}>
      <span className="grid size-12 place-items-center rounded-full bg-surface text-ink">
        <AlertTriangle className="size-5" />
      </span>
      <p className="max-w-[30ch] text-sub text-ink-3">{text}</p>
      {onRetry ? (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Повторить
        </Button>
      ) : null}
    </div>
  );
}

/** Тонкий разделитель. */
export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-line", className)} />;
}
```


### life/components/finance.tsx

```tsx
"use client";

import { roundMoney } from "@/lib/money";
import { useState } from "react";
import {
  ArrowLeftRight,
  Briefcase,
  Bus,
  ChevronLeft,
  ChevronRight,
  Circle,
  Coffee,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Percent,
  PiggyBank,
  Repeat,
  Shirt,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, update, type State, type Transaction, type TxType } from "@/lib/store";
import { addDays, monthKey, monthLabel, shortDate, todayKey, weekday } from "@/lib/date";
import { fmtMoney, parseNum, uid } from "@/lib/format";
import { shiftMonth } from "@/lib/finance";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------- иконки категорий
const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Продукты: ShoppingCart,
  Кафе: Coffee,
  Транспорт: Bus,
  Жильё: Home,
  Связь: Smartphone,
  Здоровье: HeartPulse,
  Одежда: Shirt,
  Развлечения: Gamepad2,
  Подписки: Repeat,
  Образование: GraduationCap,
  Красота: Sparkles,
  Подарки: Gift,
  Зарплата: Briefcase,
  Подработка: Laptop,
  Кэшбэк: Percent,
  Проценты: TrendingUp,
  Перевод: ArrowLeftRight,
  Копилка: PiggyBank,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Circle;
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-full bg-surface", className)}>
      <Icon className="size-[18px]" />
    </span>
  );
}

// ---------------------------------------------------------------- выбор месяца
export function MonthNav({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="flex items-center justify-between">
      <Button variant="ghost" size="icon" aria-label="Предыдущий месяц" onClick={() => onChange(shiftMonth(month, -1))}>
        <ChevronLeft />
      </Button>
      <button className="h-11 rounded-field px-3 text-body font-semibold active:bg-surface" onClick={() => onChange(monthKey(todayKey()))}>
        {monthLabel(month)}
      </button>
      <Button variant="ghost" size="icon" aria-label="Следующий месяц" onClick={() => onChange(shiftMonth(month, 1))}>
        <ChevronRight />
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------- строка операции
export function txTitle(s: State, t: Transaction) {
  if (t.type !== "transfer") return t.note || t.category;
  const g = t.goalId ? s.savings.find((x) => x.id === t.goalId)?.name ?? "копилка" : null;
  if (g && t.accountId) return t.note || `В копилку «${g}»`;
  if (g) return t.note || `Из копилки «${g}»`;
  return t.note || "Перевод";
}

function txSub(s: State, t: Transaction) {
  const acc = (id?: string) => s.accounts.find((a) => a.id === id)?.name ?? "удалённый счёт";
  if (t.type === "transfer") {
    if (t.goalId && t.accountId) return acc(t.accountId);
    if (t.goalId) return `на ${acc(t.toAccountId)}`;
    return `${acc(t.accountId)} → ${acc(t.toAccountId)}`;
  }
  return `${t.note ? `${t.category} · ` : ""}${acc(t.accountId)}`;
}

/** Короткая дата для списков: «сегодня», «вчера», «9 дек». */
export function dayLabel(k: string) {
  const today = todayKey();
  if (k === today) return "сегодня";
  if (k === addDays(today, -1)) return "вчера";
  if (k === addDays(today, 1)) return "завтра";
  return shortDate(k);
}

export function TxRow({ s, t, onClick, withDate }: { s: State; t: Transaction; onClick?: () => void; withDate?: boolean }) {
  const icon = t.type === "transfer" ? (t.goalId ? "Копилка" : "Перевод") : t.category;
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-3 py-2.5 text-left active:opacity-70">
        <CategoryIcon name={icon} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-body">{txTitle(s, t)}</p>
          <p className="truncate text-caption text-muted-foreground">
            {withDate ? `${dayLabel(t.date)} · ` : ""}
            {t.date > todayKey() ? "запланировано · " : ""}
            {txSub(s, t)}
          </p>
        </div>
        <span
          className={cn(
            "num shrink-0 text-body font-semibold",
            t.type === "transfer" && "text-muted-foreground",
          )}
        >
          {t.type === "income" ? "+" : t.type === "expense" ? "−" : ""}
          {fmtMoney(t.amount, s.currency)}
        </span>
      </button>
    </li>
  );
}

/** Операции, сгруппированные по дням (новые сверху). */
export function TxDays({ s, list, onEdit }: { s: State; list: Transaction[]; onEdit: (t: Transaction) => void }) {
  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date));
  const byDay = new Map<string, Transaction[]>();
  for (const t of sorted) byDay.set(t.date, [...(byDay.get(t.date) ?? []), t]);
  return (
    <div>
      {[...byDay.entries()].map(([day, items]) => {
        const net = items.reduce((x, t) => roundMoney(x + (t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0)), 0);
        return (
          <div key={day} className="mb-1">
            <p className="flex justify-between py-1.5 text-caption text-muted-foreground">
              <span>
                {day === todayKey() ? "Сегодня" : `${weekday(day)}, ${shortDate(day)}`}
                {day > todayKey() ? " · запланировано" : ""}
              </span>
              {net ? (
                <span className="num">
                  {net > 0 ? "+" : ""}
                  {fmtMoney(net, s.currency)}
                </span>
              ) : null}
            </p>
            <ul className="divide-y divide-border">
              {items.map((t) => (
                <TxRow key={t.id} s={s} t={t} onClick={() => onEdit(t)} />
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- форма операции (новая и правка)
const endOf = (t?: Transaction, side: "from" | "to" = "from") => {
  if (!t || t.type !== "transfer") return "";
  if (side === "from") return t.accountId ? `a:${t.accountId}` : t.goalId ? `g:${t.goalId}` : "";
  return t.toAccountId ? `a:${t.toAccountId}` : t.goalId ? `g:${t.goalId}` : "";
};

export function TxForm({
  s,
  initial,
  defaultType = "expense",
  defaultGoal,
  goalOut,
  draft,
  submitLabel,
  onDone,
}: {
  s: State;
  initial?: Transaction;
  /** Черновик новой операции (из помощника или Siri): поля заполнены, сохраняется как новая. */
  draft?: Partial<Transaction>;
  submitLabel?: string;
  defaultType?: TxType;
  /** Открыть сразу как пополнение этой копилки. */
  defaultGoal?: string;
  /** Вместе с defaultGoal: снять деньги из копилки на счёт. */
  goalOut?: boolean;
  onDone?: (tx: Transaction) => void;
}) {
  const pre = initial ?? draft;
  const [type, setType] = useState<TxType>(pre?.type ?? (defaultGoal ? "transfer" : defaultType));
  const [amount, setAmount] = useState(pre?.amount ? String(pre.amount) : "");
  const [category, setCategory] = useState(
    pre?.type !== "transfer" && pre?.category
      ? pre.category
      : ((pre?.type ?? defaultType) === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0],
  );
  const [accountId, setAccountId] = useState(pre?.accountId || s.accounts[0]?.id || "");
  const firstAcc = s.accounts[0] ? `a:${s.accounts[0].id}` : "";
  const [from, setFrom] = useState(endOf(initial, "from") || (defaultGoal && goalOut ? `g:${defaultGoal}` : firstAcc));
  const [to, setTo] = useState(
    endOf(initial, "to") ||
      (defaultGoal
        ? goalOut
          ? firstAcc
          : `g:${defaultGoal}`
        : s.accounts[1]
          ? `a:${s.accounts[1].id}`
          : s.savings[0]
            ? `g:${s.savings[0].id}`
            : ""),
  );
  const [date, setDate] = useState(pre?.date ?? todayKey());
  const [note, setNote] = useState(pre?.note ?? "");
  const [error, setError] = useState("");
  const cats = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const acc = s.accounts.some((a) => a.id === accountId) ? accountId : s.accounts[0]?.id;

  const ends = [
    ...s.accounts.map((a) => ({ value: `a:${a.id}`, label: a.name })),
    ...s.savings.map((g) => ({ value: `g:${g.id}`, label: `Копилка «${g.name}»` })),
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseNum(amount);
    if (!Number.isFinite(n) || n <= 0) return setError("Введите сумму больше нуля.");
    let tx: Transaction;
    const id = initial?.id ?? uid();
    const base = { id, amount: Math.round(n * 100) / 100, date, note: note.trim() || undefined };
    if (type === "transfer") {
      if (!from || !to || from === to) return setError("Выберите разные «откуда» и «куда».");
      if (from.startsWith("g:") && to.startsWith("g:")) return setError("Между копилками переводить нельзя — сначала на счёт.");
      const [fk, fid] = from.split(":");
      const [tk, tid] = to.split(":");
      tx = {
        ...base,
        type: "transfer",
        category: "Перевод",
        accountId: fk === "a" ? fid : "",
        toAccountId: tk === "a" ? tid : undefined,
        goalId: fk === "g" ? fid : tk === "g" ? tid : undefined,
      };
    } else {
      if (!acc) return setError("Сначала добавьте счёт.");
      tx = { ...base, type, category, accountId: acc };
    }
    update((st) => ({
      ...st,
      transactions: initial ? st.transactions.map((x) => (x.id === id ? tx : x)) : [...st.transactions, tx],
    }));
    onDone?.(tx);
  };

  return (
    <form className="space-y-3" onSubmit={submit}>
      <Segmented
        value={type}
        onChange={(t) => {
          setType(t);
          setError("");
          if (t !== "transfer") setCategory((t === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES)[0]);
        }}
        options={[
          { value: "expense", label: "Расход" },
          { value: "income", label: "Доход" },
          { value: "transfer", label: "Перевод" },
        ]}
      />
      <Input
        inputMode="decimal"
        placeholder={`0 ${s.currency}`}
        value={amount}
        onChange={(e) => {
          setAmount(e.target.value);
          setError("");
        }}
        aria-label="Сумма"
        className="h-14 text-center text-display font-bold"
      />

      {type === "transfer" ? (
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-caption text-muted-foreground">Откуда</span>
            <Select value={from} onChange={(e) => setFrom(e.target.value)}>
              {ends.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </label>
          <label className="space-y-1">
            <span className="text-caption text-muted-foreground">Куда</span>
            <Select value={to} onChange={(e) => setTo(e.target.value)}>
              {ends.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </label>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Категория">
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={category === c}
                onClick={() => setCategory(c)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-tile px-1 py-2 text-[11px] leading-tight transition-colors",
                  category === c ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground",
                )}
              >
                <CategoryIcon name={c} className={cn("size-8 bg-transparent", category === c && "text-primary-foreground")} />
                <span className="w-full truncate text-center">{c}</span>
              </button>
            ))}
          </div>
          {s.accounts.length > 1 ? (
            <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1" role="radiogroup" aria-label="Счёт">
              {s.accounts.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={acc === a.id}
                  onClick={() => setAccountId(a.id)}
                  className={cn(
                    "h-9 shrink-0 rounded-full px-3.5 text-sub font-medium",
                    acc === a.id ? "bg-primary text-primary-foreground" : "bg-surface text-muted-foreground",
                  )}
                >
                  {a.name}
                </button>
              ))}
            </div>
          ) : null}
        </>
      )}

      <div className="grid grid-cols-2 gap-2">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value || todayKey())} aria-label="Дата" />
        <Input placeholder="Заметка" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Заметка" />
      </div>
      {error ? <p className="text-sub text-muted-foreground">{error}</p> : null}
      <div className="flex gap-2">
        {initial ? (
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="size-11 shrink-0"
            aria-label="Удалить операцию"
            onClick={() => {
              if (!confirm("Удалить операцию?")) return;
              update((st) => ({ ...st, transactions: st.transactions.filter((x) => x.id !== initial.id) }));
              onDone?.(initial);
            }}
          >
            <Trash2 />
          </Button>
        ) : null}
        <Button type="submit" className="h-11 flex-1">
          {submitLabel ?? (initial ? "Сохранить" : "Добавить")}
        </Button>
      </div>
    </form>
  );
}
```


### life/components/folder-shelf.tsx

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, FileText, FolderPlus, Pencil, Share2, Trash2, Upload } from "lucide-react";
import GlassFolder, { type FolderFile } from "@/components/ui/glass-folder-cards";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { update, type DocFolder, type FolderArt, type FolderItem } from "@/lib/store";
import { askPersist, deleteFile, fmtSize, getFile, kindOf, putFile } from "@/lib/files";
import { shortDate, todayKey } from "@/lib/date";
import { uid } from "@/lib/format";

const ARTS: FolderArt[] = ["aurora", "ember", "verdant", "dusk", "glacier"];

function plural(n: number) {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return "файл";
  if (a >= 2 && a <= 4 && (b < 10 || b >= 20)) return "файла";
  return "файлов";
}

function useFolderWidth(row: boolean) {
  const [w, setW] = useState(row ? 230 : 320);
  useEffect(() => {
    // В ленте папка чуть уже экрана, чтобы была видна следующая и было ясно, что ленту можно листать.
    const f = () => setW(row ? Math.min(210, Math.round(window.innerWidth * 0.52)) : Math.min(340, window.innerWidth - 40));
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, [row]);
  return w;
}

/** Ссылки на картинки для превью внутри папок (создаются из файлов в IndexedDB). */
function useThumbs(folders: DocFolder[]) {
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const ids = folders.flatMap((f) => f.files.filter((x) => x.type.startsWith("image/")).map((x) => x.id)).join(",");
  useEffect(() => {
    let live = true;
    const made: string[] = [];
    (async () => {
      const next: Record<string, string> = {};
      for (const id of ids ? ids.split(",") : []) {
        const blob = await getFile(id).catch(() => undefined);
        if (blob) {
          next[id] = URL.createObjectURL(blob);
          made.push(next[id]);
        }
      }
      if (live) setThumbs(next);
    })();
    return () => {
      live = false;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [ids]);
  return thumbs;
}

export function FolderShelf({ folders, layout = "column" }: { folders: DocFolder[]; layout?: "column" | "row" }) {
  const row = layout === "row";
  const width = useFolderWidth(row);
  const thumbs = useThumbs(folders);
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<string>("");
  const [openId, setOpenId] = useState<string | null>(null);
  // какую папку открывали последней: кнопка «Добавить файл» кладёт файл туда
  const lastOpen = useRef<string | null>(null);
  const [listId, setListId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<{ folder: string; file: FolderItem } | null>(null);
  const [renaming, setRenaming] = useState<{ folder: string; file?: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const pick = (folderId: string) => {
    target.current = folderId;
    input.current?.click();
  };

  const onFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    const folderId = target.current;
    setBusy(true);
    askPersist();
    const items: FolderItem[] = [];
    try {
      for (const f of Array.from(list)) {
        const id = uid();
        await putFile(id, f);
        items.push({ id, name: f.name || "Файл", type: f.type, size: f.size, date: todayKey() });
      }
    } catch {
      alert("Не удалось сохранить файл. Возможно, на телефоне закончилось место.");
    }
    update((s) => ({
      ...s,
      folders: s.folders.map((x) => (x.id === folderId ? { ...x, files: [...x.files, ...items] } : x)),
    }));
    lastOpen.current = folderId;
    setOpenId(folderId);
    setBusy(false);
  };

  const removeFile = async (folderId: string, file: FolderItem) => {
    if (!confirm(`Удалить «${file.name}»?`)) return;
    await deleteFile(file.id).catch(() => {});
    update((s) => ({
      ...s,
      folders: s.folders.map((x) => (x.id === folderId ? { ...x, files: x.files.filter((y) => y.id !== file.id) } : x)),
    }));
    setViewing(null);
  };

  const removeFolder = async (f: DocFolder) => {
    if (!confirm(`Удалить папку «${f.name}»${f.files.length ? ` и ${f.files.length} ${plural(f.files.length)} в ней` : ""}?`)) return;
    for (const x of f.files) await deleteFile(x.id).catch(() => {});
    update((s) => ({ ...s, folders: s.folders.filter((x) => x.id !== f.id) }));
  };

  const addFolder = () => {
    const name = prompt("Название папки", "Новая папка")?.trim();
    if (!name) return;
    update((s) => ({
      ...s,
      folders: [
        ...s.folders,
        { id: uid(), name, art: ARTS[s.folders.length % ARTS.length], seed: 3 + s.folders.length * 4, files: [] },
      ],
    }));
  };

  const listFolder = folders.find((f) => f.id === listId);

  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.txt"
        className="hidden"
        onChange={(e) => {
          onFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div
        className={
          row
            ? "no-scrollbar -mx-4 flex snap-x snap-mandatory items-end gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain px-4 pb-7"
            : "flex flex-col items-center gap-2"
        }
        data-no-swipe={row ? "" : undefined}
      >
        {folders.map((f, i) => {
          const files: FolderFile[] = f.files.map((x) => ({
            name: x.name,
            meta: x.type.startsWith("image/") ? shortDate(x.date) : kindOf(x.type, x.name),
            image: thumbs[x.id],
          }));
          // Папка читает список файлов один раз, поэтому при изменениях пересоздаём её (key).
          const key = f.id + "|" + f.files.map((x) => x.id + (thumbs[x.id] ? "+" : "")).join(",") + "|" + f.name + "|" + width;
          return (
            <GlassFolder
              key={key}
              label={f.name}
              meta={f.files.length ? `${f.files.length} ${plural(f.files.length)}` : "пусто"}
              art="none"
              seed={f.seed}
              tone="dark"
              files={files}
              width={width}
              action="more"
              appear={i < 3}
              className={row ? "gf-clear gf-row shrink-0 snap-start" : "gf-clear"}
              appearDelay={i * 120}
              open={openId === f.id}
              onOpenChange={(o) => {
                if (o) lastOpen.current = f.id;
                setOpenId(o ? f.id : null);
              }}
              menu={[
                { label: "Добавить файл или фото", onSelect: () => pick(f.id) },
                ...(f.files.length ? [{ label: `Все файлы (${f.files.length})`, onSelect: () => setListId(f.id) }] : []),
                { label: "Переименовать", onSelect: () => setRenaming({ folder: f.id, name: f.name }) },
                { label: "Удалить папку", danger: true, onSelect: () => removeFolder(f) },
              ]}
              onFileSelect={(_, idx) => setViewing({ folder: f.id, file: f.files[idx] })}
            />
          );
        })}
        {row ? (
          // Последняя плитка ленты — «Новая папка». Видно, что лента продолжается, без подсказок текстом.
          <button
            type="button"
            onClick={addFolder}
            className="mb-[6%] flex shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-tile bg-surface text-sub text-muted-foreground transition-colors active:bg-surface-2"
            style={{ width: Math.round(width * 0.62), height: Math.round(width * 0.72) }}
          >
            <span className="grid size-10 place-items-center rounded-full bg-surface text-foreground">
              <FolderPlus className="size-5" />
            </span>
            {busy ? "Сохраняю…" : "Новая папка"}
          </button>
        ) : null}
      </div>

      {row ? null : (
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={addFolder}>
          <FolderPlus /> Новая папка
        </Button>
        <Button
          variant="secondary"
          disabled={!folders.length || busy}
          onClick={() => pick(folders.find((x) => x.id === lastOpen.current)?.id ?? folders[0].id)}
        >
          <Upload /> {busy ? "Сохраняю…" : "Добавить файл"}
        </Button>
      </div>
      )}
      {row ? null : (
        <p className="px-1 text-caption text-muted-foreground">
          Нажмите на папку, чтобы открыть, на «···» — чтобы добавить файл, переименовать или удалить.
        </p>
      )}

      {/* все файлы папки */}
      <Sheet open={!!listFolder} onClose={() => setListId(null)} title={listFolder?.name}>
        <ul className="divide-y divide-border">
          {listFolder?.files.map((x) => (
            <li key={x.id}>
              <button
                className="flex w-full items-center gap-3 py-3 text-left"
                onClick={() => setViewing({ folder: listFolder.id, file: x })}
              >
                {thumbs[x.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumbs[x.id]} alt="" className="size-11 rounded-tile object-cover" />
                ) : (
                  <span className="grid size-11 place-items-center rounded-tile bg-secondary">
                    <FileText className="size-5 text-muted-foreground" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body">{x.name}</span>
                  <span className="block text-caption text-muted-foreground">
                    {kindOf(x.type, x.name)} · {fmtSize(x.size)} · {shortDate(x.date)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {listFolder ? (
          <Button className="mt-3 w-full" onClick={() => pick(listFolder.id)}>
            <Upload /> Добавить файл
          </Button>
        ) : null}
      </Sheet>

      {/* просмотр файла */}
      <FileViewer
        viewing={viewing}
        onClose={() => setViewing(null)}
        onDelete={(v) => removeFile(v.folder, v.file)}
        onRename={(v) => setRenaming({ folder: v.folder, file: v.file.id, name: v.file.name })}
      />

      {/* переименование папки или файла */}
      <Sheet open={!!renaming} onClose={() => setRenaming(null)} title="Новое название">
        {renaming ? (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const name = renaming.name.trim();
              if (!name) return;
              update((s) => ({
                ...s,
                folders: s.folders.map((x) =>
                  x.id !== renaming.folder
                    ? x
                    : renaming.file
                      ? { ...x, files: x.files.map((y) => (y.id === renaming.file ? { ...y, name } : y)) }
                      : { ...x, name },
                ),
              }));
              if (renaming.file && viewing) setViewing({ ...viewing, file: { ...viewing.file, name } });
              setRenaming(null);
            }}
          >
            <Input autoFocus value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} />
            <Button type="submit" className="w-full">
              Сохранить
            </Button>
          </form>
        ) : null}
      </Sheet>
    </>
  );
}

function FileViewer({
  viewing,
  onClose,
  onDelete,
  onRename,
}: {
  viewing: { folder: string; file: FolderItem } | null;
  onClose: () => void;
  onDelete: (v: { folder: string; file: FolderItem }) => void;
  onRename: (v: { folder: string; file: FolderItem }) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const id = viewing?.file.id;

  useEffect(() => {
    if (!id) return;
    let live = true;
    let made = "";
    getFile(id)
      .then((b) => {
        if (!live || !b) return;
        made = URL.createObjectURL(b);
        setBlob(b);
        setUrl(made);
      })
      .catch(() => {});
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
      setUrl(null);
      setBlob(null);
    };
  }, [id]);

  if (!viewing) return null;
  const f = viewing.file;
  const isImage = f.type.startsWith("image/");
  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  return (
    <Sheet open onClose={onClose} title={f.name}>
      <p className="mb-3 text-caption text-muted-foreground">
        {kindOf(f.type, f.name)} · {fmtSize(f.size)} · добавлен {shortDate(f.date)}
      </p>
      {isImage && url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={f.name} className="mb-3 max-h-[55svh] w-full rounded-tile object-contain" />
      ) : !url ? (
        <p className="mb-3 rounded-tile bg-surface p-4 text-center text-sub text-muted-foreground">
          Файл не найден на этом устройстве.
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            download={isImage ? undefined : f.name}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-field bg-primary text-body font-medium text-primary-foreground"
          >
            <ExternalLink className="size-4" /> Открыть
          </a>
        ) : null}
        {canShare && blob ? (
          <Button
            variant="secondary"
            onClick={() => {
              const file = new File([blob], f.name, { type: f.type || blob.type });
              navigator.share({ files: [file], title: f.name }).catch(() => {});
            }}
          >
            <Share2 /> Поделиться
          </Button>
        ) : null}
        <Button variant="secondary" onClick={() => onRename(viewing)}>
          <Pencil /> Переименовать
        </Button>
        <Button variant="destructive" onClick={() => onDelete(viewing)}>
          <Trash2 /> Удалить
        </Button>
      </div>
    </Sheet>
  );
}
```


### life/components/geometry-bg.tsx

```tsx
/**
 * Статичный фон AYRA 2.0 — «архитектурная геометрия»: тонкие окружности и линии сетки в верхней части экрана,
 * плавно растворяются вниз. Ничего не движется и не грузит процессор.
 */
export function GeometryBackground({ className, children }: { className?: string; children: React.ReactNode; glowColor?: string; shapeColor?: string }) {
  return (
    <div className={className}>
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] w-full [mask-image:linear-gradient(to_bottom,black,transparent)]"
        viewBox="0 0 400 420"
        preserveAspectRatio="xMidYMin slice"
        fill="none"
      >
        <g stroke="#ffffff" strokeOpacity="0.07" strokeWidth="1" vectorEffect="non-scaling-stroke">
          {[60, 120, 180, 240, 300].map((r) => (
            <circle key={r} cx="340" cy="40" r={r} />
          ))}
          {[100, 200, 300].map((y) => (
            <line key={y} x1="0" x2="400" y1={y} y2={y} strokeOpacity="0.04" />
          ))}
          <line x1="340" y1="0" x2="340" y2="420" strokeOpacity="0.05" />
          <line x1="0" y1="40" x2="400" y2="40" strokeOpacity="0.05" />
        </g>
      </svg>
      {children}
    </div>
  );
}
```


### life/components/page-header.tsx

```tsx
/** Заголовок экрана: крупный, с подзаголовком сверху и действием справа. */
export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 px-5 pb-5 pt-[calc(env(safe-area-inset-top)+22px)]">
      <div className="min-w-0">
        {subtitle ? <p className="text-sub font-medium text-ink-3">{subtitle}</p> : null}
        <h1 className="truncate text-display font-bold">{title}</h1>
      </div>
      {right}
    </header>
  );
}

/** Заголовок раздела внутри экрана. */
export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-1 pb-1 pt-4">
      <h2 className="text-title font-bold">{children}</h2>
      {action}
    </div>
  );
}
```


### life/components/redirect.tsx

```tsx
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Старый адрес → новый раздел. Нужен, чтобы закладки и ярлыки со старыми адресами не вели на 404. */
export function Redirect({ to, note }: { to: string; note: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(to);
  }, [router, to]);
  return <p className="px-5 pt-[calc(env(safe-area-inset-top)+40px)] text-sub text-ink-3">{note}</p>;
}
```


### life/components/splash.tsx

```tsx
"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FluidType } from "@/components/ui/fluid-type";
import { SPLASH_KEY } from "@/lib/splash";
import { MONO_GLASS } from "@/lib/colors";

/**
 * Заставка при запуске — та же надпись «ayra», что на главной (шаблон FluidType):
 * контурные буквы, по которым проходит «жидкое стекло» с цветными переливами.
 * Через ~2,9 с заставка растворяется. Касание пропускает её.
 * Показывается один раз за сеанс (ключ в sessionStorage).
 */
const SHOW_FOR = 2900; // мс

const noop = () => () => {};
// Скрипт в <head> ставит класс no-splash, если заставку уже показывали в этом сеансе.
const wanted = () => !document.documentElement.classList.contains("no-splash");

export function Splash() {
  const show = useSyncExternalStore(noop, wanted, () => true);
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!show) return;
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {}
    const node = root.current;
    let t2 = 0;
    const close = () => {
      node?.classList.add("done");
      t2 = window.setTimeout(() => setGone(true), 500);
    };
    const t1 = window.setTimeout(close, SHOW_FOR);
    node?.addEventListener("click", close, { once: true });
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      node?.removeEventListener("click", close);
    };
  }, [show]);

  if (!show || gone) return null;

  return (
    <div ref={root} className="splash" aria-hidden="true">
      <div className="absolute inset-x-0 top-1/2 h-[46vh] -translate-y-[56%]">
        <FluidType lines={["ayra"]} colors={MONO_GLASS} className="font-bold tracking-[-0.04em]" outline="rgba(255,255,255,0.28)" />
      </div>
    </div>
  );
}
```


### life/components/stat.tsx

```tsx
import { cn } from "@/lib/utils";

/** Плитка показателя: подпись сверху, значение крупно, пояснение снизу. Внутри карточки — на поверхности. */
export function Stat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 rounded-tile bg-card p-3.5 ring-1 ring-line-soft", className)}>
      <p className="truncate text-caption font-medium text-ink-3">{label}</p>
      <div className="num mt-1.5 truncate text-title font-bold">{value}</div>
      {hint ? <div className="mt-1 text-caption text-ink-3">{hint}</div> : null}
    </div>
  );
}
```


### life/components/ui/3d-card-carousel.tsx

```tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';

/**
 * 3D Card Carousel — стопка банковских карт, которую листают свайпом вверх/вниз,
 * колесом мыши или стрелками.
 *
 * Изменения относительно оригинала (чтобы не ломать прокрутку страницы на iPhone):
 * - события колеса и касаний слушаются только внутри самого блока, а не на всём окне;
 * - стрелки клавиатуры работают, только когда блок в фокусе;
 * - добавлен необязательный проп `metaLabel` (подпись вместо «CVV») и `onActiveChange`;
 * - видео на iPhone запускаются принудительно (muted + play), без значка «Play»;
 * - если video = "" — карта без видео (режим экономии энергии);
 * - играет только видео карты в центре, на обороте вместо второго видео — градиент (бережём батарею);
 * - у карты есть поле `brand`: если оно задано, на лицевой стороне пишется этот текст вместо логотипа.
 */

export interface BankCardDetails {
  number: string;
  name: string;
  cvv: string;
  video?: string;
  /** Надпись на лицевой стороне вместо логотипа (например, название банка). */
  brand?: string;
  /** AYRA: номер монохромного геометрического узора вместо видео (0–3). */
  pattern?: number;
}

/** AYRA 2.0: монохромные «архитектурные» узоры для лицевой стороны карт — без внешних видео. */
function CardPattern({ i }: { i: number }) {
  const k = ((i % 4) + 4) % 4;
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id={`cp-bg-${k}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={k % 2 ? "#202020" : "#1a1a1a"} />
          <stop offset="1" stopColor="#090909" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill={`url(#cp-bg-${k})`} />
      <g fill="none" stroke="#ffffff" strokeWidth="0.8">
        {k === 0 && [40, 80, 120, 160, 200, 240].map((r, j) => <circle key={r} cx="300" cy="-10" r={r} strokeOpacity={0.16 - j * 0.02} />)}
        {k === 1 && Array.from({ length: 22 }, (_, j) => <line key={j} x1={j * 20 - 120} y1="200" x2={j * 20 + 80} y2="0" strokeOpacity="0.07" />)}
        {k === 2 && (
          <>
            {Array.from({ length: 9 }, (_, j) => <line key={`v${j}`} x1={j * 40} y1="0" x2={j * 40} y2="200" strokeOpacity="0.05" />)}
            {Array.from({ length: 6 }, (_, j) => <line key={`h${j}`} x1="0" y1={j * 40} x2="320" y2={j * 40} strokeOpacity="0.05" />)}
            <circle cx="240" cy="120" r="70" strokeOpacity="0.18" />
            <circle cx="240" cy="120" r="40" strokeOpacity="0.1" />
          </>
        )}
        {k === 3 && [0, 1, 2, 3, 4, 5].map((j) => <path key={j} d={`M -20 ${210 - j * 22} Q 160 ${60 - j * 22} 340 ${210 - j * 22}`} strokeOpacity={0.14 - j * 0.015} />)}
      </g>
    </svg>
  );
}

export interface BankCardCarouselProps {
  cards?: BankCardDetails[];
  className?: string;
  /** Подпись перед полем `cvv` на обороте карты. По умолчанию «CVV». */
  metaLabel?: string;
  /** Вызывается, когда в центре оказывается другая карта. */
  onActiveChange?: (index: number) => void;
}

const DEFAULT_CARD_VIDEOS = [
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260506_030111_a9e15665-d379-4a7f-8116-695bbe452ad1.mp4',
  'https://cdn.21st.dev/assets/mirror/41/411414503858dc4e6cdc16c745bf97fc2f193682974a8bd60129e588a3c3cf71.mp4',
  'https://cdn.21st.dev/assets/mirror/b3/b3b33a6e27dfcc09904dd89bce008009318faaca678acfef7a1edb8a4f2441d5.mp4',
  'https://cdn.21st.dev/assets/mirror/e8/e826a0ded2ebaca867be8ab7d16f4a72c4b1591e0e92a076562fb8c0da76408b.mp4',
  'https://cdn.21st.dev/assets/mirror/51/51caf262b7f176c29946a01b94f7c03ac6bd50969743730f413f9a14fe4c8e93.mp4',
];

export const CARD_VIDEOS = DEFAULT_CARD_VIDEOS;

const DEFAULT_CARD_DETAILS: BankCardDetails[] = [
  { number: '4232 8908 1121 4892', name: 'ZACHARY MERCER', cvv: '382', video: DEFAULT_CARD_VIDEOS[0] },
  { number: '4154 7831 9904 5124', name: 'SOPHIA MARTINEZ', cvv: '109', video: DEFAULT_CARD_VIDEOS[1] },
  { number: '5457 4120 7733 9035', name: 'BENJAMIN CARTER', cvv: '764', video: DEFAULT_CARD_VIDEOS[2] },
  { number: '4441 5567 1223 2468', name: 'EMILY MORRISON', cvv: '491', video: DEFAULT_CARD_VIDEOS[3] },
  { number: '5375 8891 2234 7713', name: 'JACKSON REID', cvv: '255', video: DEFAULT_CARD_VIDEOS[4] },
];

export function Component({
  cards = DEFAULT_CARD_DETAILS,
  className = '',
  metaLabel = 'CVV',
  onActiveChange,
}: BankCardCarouselProps) {
  const cardCount = cards.length;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardsRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frameId = useRef<number>(0);

  const progress = useRef<number>(0);
  const targetProgress = useRef<number>(0);
  const lastScrollTime = useRef<number>(0);
  const touchStartY = useRef<number | null>(null);
  const isTouching = useRef<boolean>(false);
  const lastActive = useRef<number>(-1);
  const onActiveRef = useRef(onActiveChange);
  useEffect(() => {
    onActiveRef.current = onActiveChange;
  });

  const mouse = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const syncVideos = useRef<() => void>(() => {});

  const [metrics, setMetrics] = useState({
    cardW: 336,
    cardH: 211,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rx = (e.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
      const ry = (e.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
      mouse.current.targetX = Math.max(-1, Math.min(1, rx));
      mouse.current.targetY = Math.max(-1, Math.min(1, ry));
    };

    const handleMouseLeave = () => {
      mouse.current.targetX = 0;
      mouse.current.targetY = 0;
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 32;
      else if (e.deltaMode === 2) delta *= window.innerHeight;
      if (Math.abs(delta) < 0.01 && Math.abs(e.deltaX) > 0.01) {
        delta = e.deltaX;
      }
      targetProgress.current -= delta * 0.0018;
      lastScrollTime.current = performance.now();
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        isTouching.current = true;
        touchStartY.current = e.touches[0].clientY;
        lastScrollTime.current = performance.now();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStartY.current === null || e.touches.length === 0) return;
      e.preventDefault();
      const currentY = e.touches[0].clientY;
      const dy = currentY - touchStartY.current;
      touchStartY.current = currentY;
      targetProgress.current += dy * 0.0045;
      lastScrollTime.current = performance.now();
    };

    const handleTouchEnd = () => {
      isTouching.current = false;
      touchStartY.current = null;
      lastScrollTime.current = performance.now();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        targetProgress.current -= 1;
        lastScrollTime.current = performance.now();
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        targetProgress.current += 1;
        lastScrollTime.current = performance.now();
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd);
    el.addEventListener('touchcancel', handleTouchEnd);
    el.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
      el.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // iPhone: запуск видео. React не пишет атрибут `muted` в готовый HTML, поэтому Safari
  // считает видео «со звуком» и не запускает его само. Включаем звук-выкл. вручную и
  // запускаем. В режиме энергосбережения iOS разрешает видео только после касания —
  // поэтому пробуем ещё раз при первом прикосновении к экрану.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    // Играет только видео карты в центре, остальные на паузе — так меньше нагрузка на батарею.
    const playAll = () => {
      cardsRefs.current.forEach((card, i) => {
        card?.querySelectorAll('video').forEach((v) => {
          v.muted = true;
          v.defaultMuted = true;
          v.setAttribute('muted', '');
          v.setAttribute('playsinline', '');
          const front = i === Math.max(0, lastActive.current);
          if (front && v.paused) v.play().catch(() => {});
          if (!front && !v.paused) v.pause();
        });
      });
    };
    syncVideos.current = playAll;
    playAll();
    const opts = { passive: true } as const;
    document.addEventListener('touchend', playAll, opts);
    document.addEventListener('click', playAll, opts);
    document.addEventListener('visibilitychange', playAll);
    return () => {
      document.removeEventListener('touchend', playAll);
      document.removeEventListener('click', playAll);
      document.removeEventListener('visibilitychange', playAll);
    };
  }, [cardCount]);

  useEffect(() => {
    const handleResize = () => {
      const w = containerRef.current?.clientWidth || window.innerWidth;
      const h = containerRef.current?.clientHeight || window.innerHeight;

      let cardW = Math.round(w * 0.16 + 130);
      const heightFactor = Math.min(1.0, Math.max(0.65, h / 850));
      cardW = Math.round(cardW * heightFactor);
      cardW = Math.min(336, Math.max(150, cardW));
      const cardH = Math.round(cardW / 1.5925);

      setMetrics({ cardW, cardH });
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const renderLoop = () => {
      const now = performance.now();
      if (!isTouching.current && now - lastScrollTime.current > 180) {
        const nearestCard = Math.round(targetProgress.current);
        targetProgress.current += (nearestCard - targetProgress.current) * 0.08;
      }

      progress.current += (targetProgress.current - progress.current) * 0.1;
      mouse.current.x += (mouse.current.targetX - mouse.current.x) * 0.08;
      mouse.current.y += (mouse.current.targetY - mouse.current.y) * 0.08;

      if (cardCount > 0) {
        const active = ((Math.round(progress.current) % cardCount) + cardCount) % cardCount;
        if (active !== lastActive.current) {
          lastActive.current = active;
          onActiveRef.current?.(active);
          syncVideos.current();
        }
      }

      const cardEls = cardsRefs.current;
      const h = containerRef.current?.clientHeight || window.innerHeight;
      const { cardH } = metrics;
      const virtualActiveIndex = progress.current;

      for (let i = 0; i < cardCount; i++) {
        const card = cardEls[i];
        if (!card) continue;

        let offset = i - virtualActiveIndex;
        const halfCount = cardCount / 2;
        while (offset > halfCount) offset -= cardCount;
        while (offset < -halfCount) offset += cardCount;

        const absOffset = Math.abs(offset);
        const sign = Math.sign(offset);

        if (absOffset > 3.0) {
          card.style.visibility = 'hidden';
          continue;
        } else {
          card.style.visibility = 'visible';
        }

        const gap = 36;
        const peekAmount = -55;
        const D = 1350;

        let y = 0;
        let z = 0;
        let rot = 0;

        if (absOffset <= 1) {
          const t = absOffset;
          const easedT = t * t * (3 - 2 * t);
          const targetY = cardH + gap;
          y = -sign * (easedT * targetY);
          z = 400 + easedT * (220 - 400);
          rot = easedT * 132;
        } else if (absOffset <= 2) {
          const t = absOffset - 1;
          const easedT = t * t * (3 - 2 * t);
          const yStart = cardH + gap;
          const zStart = 220;
          const rotStart = 132;
          const zEnd = -60;
          const rotEnd = 175;
          const sEnd = D / (D - zEnd);
          const yEnd = (h / 2 - peekAmount) / sEnd - cardH / 2;
          const currentY = yStart + easedT * (yEnd - yStart);
          y = -sign * currentY;
          z = zStart + easedT * (zEnd - zStart);
          rot = rotStart + easedT * (rotEnd - rotStart);
        } else {
          const t = Math.min(absOffset - 2, 1);
          const easedT = t * t * (3 - 2 * t);
          const zStart = -60;
          const rotStart = 175;
          const zEnd3 = -250;
          const rotEnd3 = 195;
          const sEnd2 = D / (D - zStart);
          const yEnd2 = (h / 2 - peekAmount) / sEnd2 - cardH / 2;
          const sEnd3 = D / (D - zEnd3);
          const yEnd3 = (h / 2 + 100) / sEnd3 + cardH / 2;
          const currentY = yEnd2 + easedT * (yEnd3 - yEnd2);
          y = -sign * currentY;
          z = zStart + easedT * (zEnd3 - zStart);
          rot = rotStart + easedT * (rotEnd3 - rotStart);
        }

        const localCardRotation = -sign * rot;
        const centerFactor = Math.max(0, 1 - absOffset);
        const maxTiltY = 15;
        const maxTiltX = 12;

        const activeTiltX = -mouse.current.y * maxTiltX * centerFactor;
        const activeTiltY = mouse.current.x * maxTiltY * centerFactor;

        const totalRotX = localCardRotation + activeTiltX;
        const totalRotY = activeTiltY;

        card.style.zIndex = Math.round(z).toString();
        card.style.opacity = '1';
        card.style.transform = `translateY(${y.toFixed(2)}px) translateZ(${z.toFixed(2)}px) rotateX(${totalRotX.toFixed(2)}deg) rotateY(${totalRotY.toFixed(2)}deg) rotateZ(-3deg)`;
      }
    };

    // AYRA 2.0: кадры рисуем только пока карты видны на экране и вкладка активна — экономия батареи
    let visible = true;
    const tick = () => {
      renderLoop();
      frameId.current = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
    };
    const resume = () => {
      if (visible && !document.hidden && !frameId.current) frameId.current = requestAnimationFrame(tick);
    };
    const io =
      typeof IntersectionObserver !== 'undefined' && containerRef.current
        ? new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            resume();
          })
        : null;
    if (io && containerRef.current) io.observe(containerRef.current);
    document.addEventListener('visibilitychange', resume);

    frameId.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frameId.current);
      frameId.current = 0;
      io?.disconnect();
      document.removeEventListener('visibilitychange', resume);
    };
  }, [metrics, cardCount]);

  const thicknessLayers = [-1.47, -0.73, 0, 0.73, 1.47];

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      aria-label="Карусель карт: листайте вверх или вниз"
      className={`relative w-full h-full bg-[#000000] text-white flex items-center justify-center overflow-hidden select-none outline-none ${className}`}
      style={{ touchAction: 'none' }}
    >
      <div
        className="relative w-full h-full flex items-center justify-center pointer-events-none"
        style={{ perspective: '1350px' }}
      >
        <div
          className="absolute"
          style={{
            width: `${metrics.cardW}px`,
            height: `${metrics.cardH}px`,
            transformStyle: 'preserve-3d',
          }}
        >
          {cards.map((details, i) => (
            <div
              key={i}
              ref={(el) => {
                cardsRefs.current[i] = el;
              }}
              className="absolute inset-0"
              style={{
                width: `${metrics.cardW}px`,
                height: `${metrics.cardH}px`,
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'visible',
              }}
            >
              {thicknessLayers.map((zOffset, layerIdx) => {
                const isFrontFace = layerIdx === thicknessLayers.length - 1;
                const isBackFace = layerIdx === 0;
                const videoSrc = details.video ?? DEFAULT_CARD_VIDEOS[i % DEFAULT_CARD_VIDEOS.length];

                if (!isFrontFace && !isBackFace) {
                  return (
                    <div
                      key={layerIdx}
                      className="absolute inset-0 rounded-[16px] border border-[#808080] pointer-events-none overflow-hidden"
                      style={{
                        backgroundColor: '#808080',
                        transform: `translateZ(${zOffset}px)`,
                      }}
                    />
                  );
                }

                if (isFrontFace) {
                  return (
                    <div
                      key={layerIdx}
                      className="absolute inset-0 rounded-[16px] border border-white/15 pointer-events-none overflow-hidden"
                      style={{
                        backgroundColor: '#0f0f0f',
                        transform: `translateZ(${zOffset}px)`,
                        backfaceVisibility: 'hidden',
                        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.15)',
                      }}
                    >
                      {details.pattern != null && !details.video ? <CardPattern i={details.pattern} /> : null}
                      {videoSrc ? (
                        <video
                          src={videoSrc}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="absolute inset-0 w-full h-full object-cover rounded-[16px]"
                        />
                      ) : null}

                      <div className="absolute inset-0 p-5 sm:p-6 text-white h-full w-full font-sans z-10 bg-black/15">
                        <div className="absolute left-5 sm:left-6 top-1/2 -translate-y-1/2">
                          <svg
                            className="w-6 h-6 sm:w-[29px] sm:h-[29px]"
                            viewBox="0 0 60 60"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              fillRule="evenodd"
                              clipRule="evenodd"
                              d="M20 8H40V14C40.0016 14.5299 40.2128 15.0377 40.5875 15.4125C40.9623 15.7872 41.4701 15.9984 42 16H59V24H42C41.4701 24.0016 40.9623 24.2128 40.5875 24.5875C40.2128 24.9623 40.0016 25.4701 40 26V52H20V8ZM18 8H8.00039C4.47435 8 1.56576 10.6083 1.08 14H18V8ZM1 16V24V26V34V36V44H18V36H1V34H18V26H1V24H18V16H1ZM1.08 46C1.56576 49.3917 4.47435 52 8.00039 52H18V46H1.08ZM42 14V8H52.0004C55.5264 8 58.4342 10.6084 58.92 14H42ZM59 26H42V34H59V26ZM59 36H42V44H59V36ZM52.0004 52H42V46H58.92C58.4342 49.3916 55.5264 52 52.0004 52Z"
                              fill={`url(#paint0_linear_chip_${i})`}
                            />
                            <path
                              fillRule="evenodd"
                              clipRule="evenodd"
                              d="M1.02453 14.4146C1.00608 14.609 0.998061 14.8045 1.00039 15C1.00039 14.8028 1.00854 14.6076 1.02453 14.4146ZM1.00039 45C0.998061 45.1955 1.00608 45.391 1.02453 45.5854C1.00854 45.3924 1.00039 45.1972 1.00039 45ZM59.0004 15C59.0026 14.8176 58.9955 14.6353 58.9794 14.4538C58.9933 14.634 59.0004 14.8162 59.0004 15ZM59.0004 45C59.0004 45.1838 58.9933 45.366 58.9794 45.5462C58.9955 45.3647 59.0026 45.1824 59.0004 45Z"
                              fill="#B7B7B7"
                            />
                            <defs>
                              <linearGradient
                                id={`paint0_linear_chip_${i}`}
                                x1="30"
                                y1="8"
                                x2="30"
                                y2="52"
                                gradientUnits="userSpaceOnUse"
                              >
                                <stop stopColor="white" />
                                <stop offset="1" stopColor="#999999" />
                              </linearGradient>
                            </defs>
                          </svg>
                        </div>

                        <div className="absolute right-5 sm:right-6 top-5 sm:top-6 opacity-95">
                          {details.brand ? (
                            <span className="block max-w-[180px] truncate text-right text-[17px] sm:text-[22px] font-semibold tracking-tight text-white drop-shadow">
                              {details.brand}
                            </span>
                          ) : (
                          <svg
                            className="w-[84px] sm:w-[120px] h-auto"
                            viewBox="0 0 341 49"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M8.75294 47.68C6.10761 47.68 4.10227 47.04 2.73694 45.76C1.41427 44.48 0.582275 42.7733 0.240941 40.64C-0.100392 38.464 -0.0790588 36.0747 0.304941 33.472C0.731608 30.8267 1.37161 28.1813 2.22494 25.536C3.07827 22.848 3.99561 20.3307 4.97694 17.984C6.00094 15.5947 6.93961 13.5893 7.79294 11.968C8.26227 11.072 8.88094 10.56 9.64894 10.432C10.4169 10.2613 11.1423 10.368 11.8249 10.752C12.5503 11.136 13.0623 11.6907 13.3609 12.416C13.7023 13.1413 13.6383 13.9307 13.1689 14.784C11.2916 18.368 9.79828 21.7813 8.68894 25.024C7.57961 28.2667 6.85427 31.1467 6.51294 33.664C6.21427 36.1387 6.23561 38.1013 6.57694 39.552C6.96094 40.96 7.68628 41.664 8.75294 41.664C9.73428 41.664 10.8009 41.3013 11.9529 40.576C13.1049 39.8507 14.3423 38.5493 15.6649 36.672C17.0303 34.6667 18.3529 32.064 19.6329 28.864C20.9556 25.6213 22.1289 21.8667 23.1529 17.6C23.4089 16.6187 23.8783 15.9573 24.5609 15.616C25.2863 15.2747 26.0329 15.2107 26.8009 15.424C27.5689 15.6373 28.1876 16.064 28.6569 16.704C29.1263 17.3013 29.2543 18.0693 29.0409 19.008C27.9316 23.616 27.3769 27.5627 27.3769 30.848C27.4196 34.1333 27.7609 36.5227 28.4009 38.016C28.8703 39.0827 29.4249 39.8507 30.0649 40.32C30.7476 40.7893 31.4943 41.024 32.3049 41.024C33.1156 41.024 33.9689 40.7253 34.8649 40.128C35.8036 39.488 36.7209 38.4 37.6169 36.864C38.5556 35.328 39.3876 33.216 40.1129 30.528C37.6809 28.48 35.6756 25.7707 34.0969 22.4C32.5183 19.0293 31.7289 15.168 31.7289 10.816C31.7289 8.93867 31.9423 7.21067 32.3689 5.632C32.7956 4.05333 33.5209 2.79467 34.5449 1.856C35.5689 0.874666 36.9769 0.383999 38.7689 0.383999C40.9449 0.383999 42.7156 1.17333 44.0809 2.752C45.4463 4.288 46.4489 6.37867 47.0889 9.024C47.7289 11.6267 48.0063 14.5493 47.9209 17.792C47.8783 21.0347 47.5369 24.3413 46.8969 27.712C47.5369 28.0107 48.2196 28.2453 48.9449 28.416C49.7129 28.5867 50.4809 28.672 51.2489 28.672C52.9983 28.672 54.7903 28.416 56.6249 27.904C58.5023 27.3493 60.1023 26.6453 61.4249 25.792C62.2783 25.2373 63.0676 25.088 63.7929 25.344C64.5183 25.5573 65.0943 26.0053 65.521 26.688C65.9476 27.328 66.1183 28.0533 66.0329 28.864C65.9903 29.632 65.5636 30.272 64.7529 30.784C62.8756 32.0213 60.7423 33.0027 58.3529 33.728C56.0063 34.4533 53.6383 34.816 51.2489 34.816C49.2863 34.816 47.3449 34.4533 45.4249 33.728C44.1876 37.7387 42.5023 40.96 40.3689 43.392C38.2356 45.824 35.5476 47.04 32.3049 47.04C30.2569 47.04 28.3583 46.4427 26.6089 45.248C24.9023 44.0107 23.6223 42.4107 22.7689 40.448C22.5983 40.064 22.4276 39.6587 22.2569 39.232C22.1289 38.8053 22.0223 38.4 21.9369 38.016C21.7236 38.4 21.4889 38.7627 21.2329 39.104C21.0196 39.4453 20.7849 39.7867 20.5289 40.128C18.9503 42.3467 17.1796 44.16 15.2169 45.568C13.2969 46.976 11.1423 47.68 8.75294 47.68ZM41.5849 23.104C42.0116 19.9893 42.1183 17.3653 41.9049 15.232C41.6916 13.0987 41.3503 11.392 40.8809 10.112C40.4116 8.78933 39.9423 7.85067 39.4729 7.296C39.0463 6.69867 38.8116 6.4 38.7689 6.4C38.7689 6.4 38.6836 6.42133 38.5129 6.464C38.3849 6.464 38.2356 6.76267 38.0649 7.36C37.9369 7.91467 37.8729 9.06667 37.8729 10.816C37.8729 12.992 38.1929 15.168 38.8329 17.344C39.4729 19.4773 40.3903 21.3973 41.5849 23.104Z"
                              fill="white"
                            />
                            <path
                              d="M91.5429 48.768C89.5376 48.768 87.9163 48.3627 86.6789 47.552C85.4843 46.784 84.6096 45.76 84.0549 44.48C83.5003 43.1573 83.2016 41.7493 83.1589 40.256C81.3243 42.4747 79.2763 44.224 77.0149 45.504C74.7963 46.7413 72.4709 47.36 70.0389 47.36C68.1189 47.36 66.3056 46.912 64.5989 46.016C62.8923 45.0773 61.5056 43.6907 60.4389 41.856C59.4149 39.9787 58.9029 37.6107 58.9029 34.752C58.9029 31.7653 59.5216 28.8427 60.7589 25.984C62.0389 23.0827 63.7669 20.48 65.9429 18.176C68.1616 15.8293 70.6789 13.9733 73.4949 12.608C76.3536 11.2 79.3403 10.496 82.4549 10.496C84.5029 10.496 86.5296 10.752 88.5349 11.264C90.5403 11.776 92.2896 12.5227 93.7829 13.504C94.6363 14.0587 95.1056 14.72 95.1909 15.488C95.2763 16.256 95.0843 16.9813 94.6149 17.664C94.1883 18.304 93.6123 18.752 92.8869 19.008C92.1616 19.264 91.3936 19.136 90.5829 18.624C89.7723 18.112 88.5563 17.6427 86.9349 17.216C85.3563 16.7467 83.8629 16.512 82.4549 16.512C80.0229 16.512 77.7616 17.0667 75.6709 18.176C73.5803 19.2853 71.7243 20.736 70.1029 22.528C68.5243 24.32 67.2869 26.2827 66.3909 28.416C65.4949 30.5493 65.0469 32.6613 65.0469 34.752C65.0469 35.8187 65.1749 36.864 65.4309 37.888C65.7296 38.8693 66.2416 39.7013 66.9669 40.384C67.6923 41.024 68.7163 41.344 70.0389 41.344C71.3189 41.344 72.7483 40.9173 74.3269 40.064C75.9483 39.168 77.4843 37.76 78.9349 35.84C79.8309 34.6453 80.7696 33.216 81.7509 31.552C82.7323 29.8453 83.6283 28.16 84.4389 26.496C85.2923 24.7893 85.9749 23.3387 86.4869 22.144C86.8283 21.2907 87.3403 20.736 88.0229 20.48C88.7483 20.224 89.4736 20.224 90.1989 20.48C90.9243 20.6933 91.5003 21.0987 91.9269 21.696C92.3536 22.2933 92.4816 23.04 92.3109 23.936L89.4949 37.632C89.1963 39.1253 89.1963 40.2347 89.4949 40.96C89.7936 41.6853 90.1776 42.176 90.6469 42.432C91.1163 42.6453 91.4149 42.752 91.5429 42.752C92.2256 42.752 93.1003 42.432 94.1669 41.792C95.2336 41.1093 96.5563 39.8507 98.1349 38.016C99.4576 36.5227 100.823 34.7733 102.231 32.768C103.682 30.72 105.068 28.6293 106.391 26.496C107.756 24.32 108.972 22.272 110.039 20.352C111.148 18.3893 112.023 16.768 112.663 15.488C113.09 14.592 113.687 14.0587 114.455 13.888C115.223 13.7173 115.948 13.824 116.631 14.208C117.356 14.5493 117.868 15.0827 118.167 15.808C118.508 16.4907 118.466 17.28 118.039 18.176C117.356 19.584 116.439 21.2907 115.287 23.296C114.178 25.3013 112.919 27.4347 111.511 29.696C110.146 31.9147 108.695 34.0907 107.159 36.224C105.666 38.3573 104.194 40.2773 102.743 41.984C101.036 43.9467 99.2869 45.568 97.4949 46.848C95.7456 48.128 93.7616 48.768 91.5429 48.768Z"
                              fill="white"
                            />
                            <path
                              d="M118.45 48.448C115.549 48.448 113.351 47.6373 111.858 46.016C110.407 44.352 109.533 42.0267 109.234 39.04C108.978 36.0533 109.17 32.5547 109.81 28.544C110.493 24.5333 111.517 20.16 112.882 15.424C113.181 14.4427 113.693 13.8027 114.418 13.504C115.143 13.1627 115.89 13.12 116.658 13.376C117.426 13.632 118.023 14.08 118.45 14.72C118.919 15.36 119.026 16.1493 118.77 17.088C117.191 22.464 116.146 26.8373 115.634 30.208C115.165 33.536 115.037 36.096 115.25 37.888C115.463 39.6373 115.869 40.832 116.466 41.472C117.106 42.112 117.767 42.432 118.45 42.432C119.303 42.432 120.413 41.9413 121.778 40.96C123.143 39.936 124.594 38.5067 126.13 36.672C127.666 34.8373 129.138 32.7253 130.546 30.336C129.778 27.904 129.394 25.152 129.394 22.08C129.394 20.2027 129.501 18.176 129.714 16C129.97 13.7813 130.397 11.6907 130.994 9.728C131.634 7.76533 132.509 6.18667 133.618 4.992C134.77 3.79733 136.242 3.264 138.034 3.392C139.485 3.52 140.573 4.032 141.298 4.928C142.066 5.824 142.535 6.95467 142.706 8.32C142.919 9.68533 142.941 11.1573 142.77 12.736C142.599 14.272 142.343 15.808 142.002 17.344C141.661 18.8373 141.319 20.16 140.978 21.312C139.954 24.8107 138.781 28.032 137.458 30.976C138.61 33.024 140.061 34.432 141.81 35.2C143.559 35.968 145.33 36.2453 147.122 36.032C148.914 35.776 150.45 35.2427 151.73 34.432C152.583 33.8773 153.373 33.728 154.098 33.984C154.823 34.1973 155.399 34.6453 155.826 35.328C156.295 35.968 156.487 36.6933 156.402 37.504C156.317 38.272 155.869 38.912 155.058 39.424C152.967 40.7893 150.642 41.6427 148.082 41.984C145.565 42.3253 143.09 42.0907 140.658 41.28C138.226 40.4693 136.093 39.04 134.258 36.992C132.039 40.576 129.586 43.392 126.898 45.44C124.253 47.4453 121.437 48.448 118.45 48.448ZM135.666 18.112C136.391 15.5947 136.882 13.7173 137.138 12.48C137.394 11.2427 137.522 10.432 137.522 10.048C137.522 9.62133 137.522 9.408 137.522 9.408C137.522 9.408 137.394 9.68533 137.138 10.24C136.882 10.752 136.605 11.648 136.306 12.928C136.007 14.1653 135.794 15.8933 135.666 18.112Z"
                              fill="white"
                            />
                            <path
                              d="M164.834 48.512C161.762 48.512 159.117 47.808 156.898 46.4C154.68 44.9493 152.973 43.008 151.778 40.576C150.584 38.1013 149.986 35.328 149.986 32.256C149.986 29.2267 150.562 26.3893 151.714 23.744C152.866 21.056 154.36 18.7093 156.194 16.704C158.072 14.656 160.056 13.0773 162.146 11.968C164.28 10.816 166.306 10.24 168.226 10.24C169.762 10.24 171.17 10.5387 172.45 11.136C173.73 11.7333 174.754 12.5867 175.522 13.696C176.333 14.8053 176.738 16.1493 176.738 17.728C176.738 20.0747 176.034 22.1227 174.626 23.872C173.261 25.5787 171.384 27.4773 168.994 29.568C167.202 31.1467 165.325 32.64 163.362 34.048C161.4 35.456 159.352 36.8427 157.218 38.208C158.584 41.0667 161.122 42.496 164.834 42.496C165.858 42.496 166.946 42.3467 168.098 42.048C169.25 41.7067 170.552 41.024 172.002 40C173.453 38.976 175.16 37.376 177.122 35.2C177.762 34.4747 178.466 34.1333 179.234 34.176C180.045 34.2187 180.749 34.5173 181.346 35.072C181.944 35.584 182.285 36.2453 182.37 37.056C182.498 37.824 182.242 38.5707 181.602 39.296C178.445 42.7947 175.458 45.2053 172.642 46.528C169.869 47.8507 167.266 48.512 164.834 48.512ZM156.13 31.744C157.752 30.6773 159.309 29.6107 160.802 28.544C162.296 27.4347 163.704 26.2827 165.026 25.088C167.245 23.1253 168.738 21.504 169.506 20.224C170.317 18.9013 170.722 18.0693 170.722 17.728C170.722 17.5573 170.594 17.28 170.338 16.896C170.082 16.4693 169.378 16.256 168.226 16.256C167.16 16.256 165.944 16.6613 164.578 17.472C163.256 18.24 161.954 19.328 160.674 20.736C159.437 22.144 158.392 23.7867 157.538 25.664C156.685 27.5413 156.216 29.568 156.13 31.744Z"
                              fill="white"
                            />
                            <path
                              d="M201.487 13.248C204.773 13.248 207.717 13.9733 210.319 15.424C212.922 16.8747 214.949 18.9013 216.399 21.504C217.893 24.1067 218.639 27.1147 218.639 30.528C218.639 33.9413 217.893 36.9707 216.399 39.616C214.949 42.2187 212.922 44.2453 210.319 45.696C207.717 47.1467 204.773 47.872 201.487 47.872C198.97 47.872 196.666 47.3813 194.575 46.4C192.485 45.4187 190.757 43.9893 189.391 42.112V47.488H183.503V0H189.647V18.688C191.013 16.896 192.719 15.552 194.767 14.656C196.815 13.7173 199.055 13.248 201.487 13.248ZM200.975 42.496C203.151 42.496 205.093 42.0053 206.799 41.024C208.549 40 209.914 38.592 210.895 36.8C211.919 34.9653 212.431 32.8747 212.431 30.528C212.431 28.1813 211.919 26.112 210.895 24.32C209.914 22.4853 208.549 21.0773 206.799 20.096C205.093 19.1147 203.151 18.624 200.975 18.624C198.842 18.624 196.901 19.1147 195.151 20.096C193.402 21.0773 192.037 22.4853 191.055 24.32C190.074 26.112 189.583 28.1813 189.583 30.528C189.583 32.8747 190.074 34.9653 191.055 36.8C192.037 38.592 193.402 40 195.151 41.024C196.901 42.0053 198.842 42.496 200.975 42.496Z"
                              fill="white"
                            />
                            <path
                              d="M256.568 13.568V47.488H250.68V42.112C249.315 43.9893 247.587 45.4187 245.496 46.4C243.406 47.3813 241.102 47.872 238.584 47.872C235.299 47.872 232.355 47.1467 229.752 45.696C227.15 44.2453 225.102 42.2187 223.608 39.616C222.158 36.9707 221.432 33.9413 221.432 30.528C221.432 27.1147 222.158 24.1067 223.608 21.504C225.102 18.9013 227.15 16.8747 229.752 15.424C232.355 13.9733 235.299 13.248 238.584 13.248C241.016 13.248 243.256 13.7173 245.304 14.656C247.352 15.552 249.059 16.896 250.424 18.688V13.568H256.568ZM239.096 42.496C241.23 42.496 243.171 42.0053 244.92 41.024C246.67 40 248.035 38.592 249.016 36.8C249.998 34.9653 250.488 32.8747 250.488 30.528C250.488 28.1813 249.998 26.112 249.016 24.32C248.035 22.4853 246.67 21.0773 244.92 20.096C243.171 19.1147 241.23 18.624 239.096 18.624C236.92 18.624 234.958 19.1147 233.208 20.096C231.502 21.0773 230.136 22.4853 229.112 24.32C228.131 26.112 227.64 28.1813 227.64 30.528C227.64 32.8747 228.131 34.9653 229.112 36.8C230.136 38.592 231.502 40 233.208 41.024C234.958 42.0053 236.92 42.496 239.096 42.496Z"
                              fill="white"
                            />
                            <path
                              d="M283.745 13.248C288.055 13.248 291.468 14.5067 293.985 17.024C296.545 19.4987 297.825 23.1467 297.825 27.968V47.488H291.681V28.672C291.681 25.3867 290.892 22.912 289.313 21.248C287.735 19.584 285.473 18.752 282.529 18.752C279.201 18.752 276.577 19.7333 274.657 21.696C272.737 23.616 271.777 26.3893 271.777 30.016V47.488H265.633V13.568H271.521V18.688C272.759 16.9387 274.423 15.5947 276.513 14.656C278.647 13.7173 281.057 13.248 283.745 13.248ZM319.82 31.68L312.78 38.208V47.488H306.636V0H312.78V30.464L331.276 13.568H338.7L324.428 27.584L340.108 47.488H332.556L319.82 31.68Z"
                              fill="white"
                            />
                          </svg>
                          )}
                        </div>

                        <div className="absolute right-5 sm:right-6 bottom-5 sm:bottom-6 flex -space-x-3 items-center opacity-90">
                          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/20 backdrop-blur-[1px] border border-white/10" />
                          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/35 backdrop-blur-[1px] border border-white/10" />
                        </div>
                      </div>
                    </div>
                  );
                }

                if (isBackFace) {
                  return (
                    <div
                      key={layerIdx}
                      className="absolute inset-0 rounded-[16px] border border-white/15 pointer-events-none overflow-hidden"
                      style={{
                        backgroundColor: '#0f0f0f',
                        transform: `translateZ(${zOffset}px) rotateX(180deg)`,
                        backfaceVisibility: 'hidden',
                        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.15)',
                      }}
                    >
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            'radial-gradient(120% 90% at 20% 10%, rgba(255,255,255,.10), transparent 60%), radial-gradient(90% 80% at 90% 100%, rgba(255,255,255,.05), transparent 60%), #0f0f0f',
                        }}
                      />

                      <div className="absolute left-0 right-0 top-4 sm:top-5 h-7 sm:h-9 bg-black/85 backdrop-blur-md z-10" />

                      <div
                        className="absolute left-4 sm:left-6 bottom-4 sm:bottom-5 z-20 flex flex-col gap-0.5 sm:gap-1 text-left"
                        style={{ fontFamily: '"JetBrains Mono", monospace' }}
                      >
                        <div className="font-mono text-[12px] sm:text-[13px] font-medium tracking-[0.12em] text-white select-none">
                          {details.number}
                        </div>
                        <div className="font-mono text-[11px] font-medium text-white/70 tracking-wide flex items-center gap-2 select-none">
                          <span className="uppercase">{details.name}</span>
                          <span className="text-white/40 font-light">•</span>
                          <span>
                            {metaLabel}: {details.cvv}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }

                return null;
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Component;
```


### life/components/ui/activity-heatmap.tsx

```tsx
'use client';
/*
 * Activity heatmap. unstill core library, authored by unstill (Craftwork).
 * Deps: react, motion.
 * A year of days as a grid of weeks. Each day takes one of five steps from `--lt-surface-2` to `--lt-accent`. The
 * grid fades in week by week the first time it is seen. Hovering a day moves one ring to it and a tooltip glides
 * along. In a narrow container it keeps the cell size and shows the most recent weeks that fit. Arrow keys walk the
 * days; a hidden summary carries the totals for screen readers.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

// ── Chart family (identical in every core chart: line-chart, bar-chart, donut-chart, sparkline, metric-card, activity-heatmap) ──
const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(' ');

/** Series colours when the caller passes none: the accent first, then ink steps. Never a rainbow. */
const SERIES = ['var(--lt-accent)', 'var(--lt-ink-2)', 'var(--lt-ink-4)', 'var(--lt-surface-3)'] as const;
const seriesColor = (i: number, own?: string) => own ?? SERIES[i % SERIES.length];

/** Draw-in on first view (900 ms ease-out); the glide of a crosshair, highlight or tooltip (600 / 40); data changes (500 / 36); digits (520 / 40). */
const DRAW = { duration: 0.9, ease: [0.22, 1, 0.36, 1] } as const;
const GLIDE = { type: 'spring', stiffness: 600, damping: 40 } as const;
const SPRING = { type: 'spring', stiffness: 500, damping: 36 } as const;
const ROLL = { type: 'spring', stiffness: 520, damping: 40 } as const;
const NOW = { duration: 0 } as const;

/** The element's inner size, kept current by a ResizeObserver; 0 until it is measured. Charts lay out in real pixels. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((was) => (was.w === el.clientWidth && was.h === el.clientHeight ? was : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return [ref, size] as const;
}

/** True once the element has been on screen: a chart draws in the first time it is seen and never again. */
function useSeen(ref: RefObject<Element | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (seen || !el) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}

/** True in a render where the size changed: geometry then jumps to the new layout instead of springing after it. */
function useResized(w: number, h: number) {
  const was = useRef({ w, h });
  const changed = was.current.w !== w || was.current.h !== h;
  useEffect(() => { was.current = { w, h }; });
  return changed;
}
// ── end of the chart family ──

// ── Chart highlight (identical in line-chart, bar-chart, donut-chart and activity-heatmap) ──
function useControlled<T>(value: T | undefined, fallback: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(fallback);
  const current = value === undefined ? inner : value;
  const set = useCallback((v: T) => { if (value === undefined) setInner(v); onChange?.(v); }, [value, onChange]);
  return [current, set] as const;
}

/** A highlight set by touch stays after the finger lifts; a press outside the plot clears it. */
function useOutsidePress(ref: RefObject<Element | null>, on: boolean, clear: () => void) {
  const live = useRef(clear);
  live.current = clear;
  useEffect(() => {
    if (!on) return;
    const down = (e: PointerEvent) => { if (e.isTrusted && !ref.current?.contains(e.target as Node)) live.current(); };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [ref, on]);
}

/** The plot is one tab stop: 2 px `--lt-focus` ring at 4 px offset, the family focus ring. */
const PLOT_FOCUS = 'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--lt-focus)';
// ── end of the chart highlight ──

// ── Chart tooltip (identical in line-chart, bar-chart and activity-heatmap) ──
interface ChartTipProps {
  /** The anchor point inside the plot, in px. */
  x: number;
  y: number;
  /** The plot's size: the tooltip stays inside its width. */
  width: number;
  height: number;
  /** `top`: centred above the anchor, beside it when there is no room. `side`: beside the anchor, flipped at the edge. */
  side?: 'top' | 'side';
  /** Gap to the anchor. Default 10. */
  gap?: number;
  /** How far the tooltip may rise above the plot before it moves beside the anchor. Default 0. */
  rise?: number;
  reduced: boolean;
  children: ReactNode;
}

/**
 * The look of the core Tooltip (ink panel, 12 px / 500, padding 4 x 8), drawn inside the plot. It fades in 150 ms where
 * it first shows and then glides to each new anchor on 600 / 40. It is `aria-hidden`: a live region speaks the value.
 */
function ChartTip({ x, y, width, height, side = 'top', gap = 10, rise = 0, reduced, children }: ChartTipProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    setBox((was) => (was && was.w === w && was.h === h ? was : { w, h }));
  });
  useEffect(() => { if (box) placed.current = true; }, [box]);
  const fit = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  let left = 0, top = 0;
  if (box) {
    if (side === 'top' && y - box.h - gap >= -rise) {
      left = fit(x - box.w / 2, 0, width - box.w);
      top = y - box.h - gap;
    } else {
      left = x + gap + box.w > width ? x - gap - box.w : x + gap;
      left = fit(left, 0, width - box.w);
      top = fit(y - box.h / 2, 0, height - box.h);
    }
  }
  const fade = { duration: reduced ? 0.08 : 0.15 };
  return (
    <motion.div
      ref={ref}
      aria-hidden
      data-slot="chart-tooltip"
      className="pointer-events-none absolute top-0 left-0 z-10 flex w-max flex-col gap-0.5 rounded-[calc(var(--lt-radius)*0.8)] bg-(--lt-ink) px-2 py-1 text-[12px] leading-4 font-medium whitespace-nowrap text-(--lt-bg) tabular-nums shadow-[0_2px_8px_-2px_rgb(0_0_0/0.3)]"
      style={{ visibility: box ? 'visible' : 'hidden' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, x: Math.round(left), y: Math.round(top) }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={reduced || !placed.current ? { duration: 0, opacity: fade } : { ...GLIDE, opacity: fade }}
    >
      {children}
    </motion.div>
  );
}

/** A series mark inside the tooltip: the series colour with a faint ring, so an ink-coloured series still shows on the ink panel. */
function TipMark({ color }: { color: string }) {
  return <span className="size-1.5 shrink-0 rounded-full shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--lt-bg)_55%,transparent)]" style={{ background: color }} />;
}
// ── end of the chart tooltip ──

export interface HeatmapDay {
  /** A day as `YYYY-MM-DD` (local time) or a Date. */
  date: string | Date;
  count: number;
}

export interface ActivityHeatmapProps extends Omit<ComponentProps<'div'>, 'children'> {
  data: HeatmapDay[];
  /** The last day shown. Default: today. */
  to?: string | Date;
  /** How many weeks back. Default 53, a year. A narrow container shows the most recent weeks that fit. */
  weeks?: number;
  /** First day of the week: 1 Monday (default) or 0 Sunday. */
  weekStart?: 0 | 1;
  /** The count that reaches the darkest step. Default: the highest count in the data. */
  max?: number;
  /** Cell size in px at most; cells shrink to 9 px before weeks are dropped. Default 12. */
  cellSize?: number;
  /** "14 deploys" in the tooltip and the summary. Default: "14 events". */
  formatCount?: (count: number) => string;
  /** The date in the tooltip. Default: "Tue, Mar 3". */
  formatDate?: (date: Date) => string;
  /** Month and weekday names. Default `en-US`. */
  locale?: string;
  /** Text on the left of the legend row: "2,481 deploys in the last year". */
  summary?: ReactNode;
  /** Show the Less / More legend. Default true. */
  legend?: boolean;
  /** The highlighted day as `YYYY-MM-DD`, or null. */
  activeDate?: string | null;
  defaultActiveDate?: string | null;
  onActiveDateChange?: (date: string | null) => void;
  /** Accessible name. Default "Activity". */
  label?: string;
  /** Legend words. Default "Less" / "More". */
  lessLabel?: string;
  moreLabel?: string;
}

/** Five steps from the well to the accent. Customize restyles them through `--lt-accent`. */
const STEPS = [
  'var(--lt-surface-2)',
  'color-mix(in srgb, var(--lt-accent) 22%, var(--lt-surface-2))',
  'color-mix(in srgb, var(--lt-accent) 45%, var(--lt-surface-2))',
  'color-mix(in srgb, var(--lt-accent) 70%, var(--lt-surface-2))',
  'var(--lt-accent)',
] as const;
const GAP = 3, MIN_CELL = 9, AXIS = 34; // AXIS: the weekday column and its gap

const toDay = (d: string | Date) => {
  if (d instanceof Date) return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, (m || 1) - 1, day || 1);
};
const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function ActivityHeatmap({
  data, to, weeks = 53, weekStart = 1, max, cellSize = 12, formatCount = (n) => `${n.toLocaleString('en-US')} ${n === 1 ? 'event' : 'events'}`, formatDate, locale = 'en-US',
  summary, legend = true, activeDate, defaultActiveDate = null, onActiveDateChange, label = 'Activity', lessLabel = 'Less', moreLabel = 'More', className, ref, ...rest
}: ActivityHeatmapProps) {
  const reduced = !!useReducedMotion();
  const [root, size] = useSize<HTMLDivElement>();
  const seen = useSeen(root);
  const grid = useRef<HTMLDivElement | null>(null);
  const [active, setActiveRaw] = useControlled<string | null>(activeDate, defaultActiveDate, onActiveDateChange);
  const setActive = (k: string | null) => { if (k !== active) setActiveRaw(k); };
  useOutsidePress(grid, active != null, () => setActive(null));

  const toKey = to == null ? null : keyOf(toDay(to));
  const model = useMemo(() => {
    const end = toKey ? toDay(toKey) : toDay(new Date());
    const start = addDays(end, -((end.getDay() - weekStart + 7) % 7) - (weeks - 1) * 7);
    const counts = new Map<string, number>();
    for (const d of data) { const k = keyOf(toDay(d.date)); counts.set(k, (counts.get(k) ?? 0) + (+d.count || 0)); }
    const days: Array<{ key: string; date: Date; count: number; col: number; row: number } | null> = [];
    for (let i = 0; i < weeks * 7; i++) {
      const date = addDays(start, i);
      days.push(date > end ? null : { key: keyOf(date), date, count: counts.get(keyOf(date)) ?? 0, col: Math.floor(i / 7), row: i % 7 });
    }
    return { days, top: Math.max(0, ...days.map((d) => d?.count ?? 0)) };
  }, [data, toKey, weeks, weekStart]);

  // cells keep a readable size: shrink to 9 px first, then show only the most recent weeks that fit
  const room = Math.max(0, size.w - AXIS);
  const shown = size.w > 0 ? Math.max(1, Math.min(weeks, Math.floor((room + GAP) / (MIN_CELL + GAP)))) : weeks;
  const cell = size.w > 0 ? Math.max(MIN_CELL, Math.min(cellSize, Math.floor((room + GAP) / shown) - GAP)) : cellSize;
  const step = cell + GAP, first = weeks - shown;
  const gridW = shown * step - GAP, gridH = 7 * step - GAP;
  const resized = useResized(gridW, gridH);
  const visible = model.days.filter((d) => d && d.col >= first) as Array<NonNullable<(typeof model.days)[number]>>;
  const top = max ?? model.top;
  const level = (count: number) => (count <= 0 || top <= 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((count / top) * 4))));
  const at = active ? visible.find((d) => d.key === active) ?? null : null;
  const dateText = formatDate ?? ((d: Date) => d.toLocaleDateString(locale, { weekday: 'short', month: 'short', day: 'numeric' }));

  // month names over the first week that starts in a new month; a name too close to the next one is dropped
  const months: Array<{ col: number; name: string }> = [];
  for (let c = first; c < weeks; c++) {
    const d = model.days[c * 7];
    const prev = c > first ? model.days[(c - 1) * 7] : null;
    if (d && (!prev || prev.date.getMonth() !== d.date.getMonth())) months.push({ col: c - first, name: d.date.toLocaleDateString(locale, { month: 'short' }) });
  }
  const monthLabels = months.filter((m, i) => (i === months.length - 1 || months[i + 1].col - m.col >= Math.ceil(30 / step)) && m.col * step + 26 <= gridW);
  const weekdays = [0, 1, 2, 3, 4, 5, 6].map((r) => new Date(2024, 0, 7 + ((r + weekStart) % 7)).toLocaleDateString(locale, { weekday: 'short' })); // 7 Jan 2024 is a Sunday
  const labelled = weekStart === 1 ? [0, 2, 4] : [1, 3, 5];

  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    const k = (e.target as HTMLElement).closest?.('[data-day]')?.getAttribute('data-day');
    if (k) setActive(k);
  };
  const keyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!visible.length) return;
    const last = visible.length - 1, i = at ? visible.indexOf(at) : -1;
    const to = e.key === 'ArrowRight' ? (i < 0 ? last : Math.min(last, i + 7))
      : e.key === 'ArrowLeft' ? (i < 0 ? last : Math.max(0, i - 7))
      : e.key === 'ArrowDown' ? (i < 0 ? last : Math.min(last, i + 1))
      : e.key === 'ArrowUp' ? (i < 0 ? last : Math.max(0, i - 1))
      : e.key === 'Home' ? 0 : e.key === 'End' ? last : e.key === 'Escape' ? null : undefined;
    if (to === undefined) return;
    e.preventDefault();
    setActive(to == null ? null : visible[to].key);
  };

  const total = visible.reduce((s, d) => s + d.count, 0);
  const busiest = visible.reduce<(typeof visible)[number] | null>((b, d) => (!b || d.count > b.count ? d : b), null);
  const glide = reduced || resized ? { duration: 0, opacity: { duration: 0.1 } } : { ...GLIDE, opacity: { duration: 0.15 } };
  const radius = 'calc(var(--lt-radius) * 0.25)';

  return (
    <div
      data-slot="activity-heatmap"
      {...rest}
      ref={(el) => { root.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      className={cx('w-full min-w-0 font-[inherit] text-(--lt-ink)', className)}
    >
      <div className="flex w-fit max-w-full flex-col">
        <div aria-hidden data-slot="heatmap-months" className="relative h-5 text-[12px] leading-4 text-(--lt-ink-3)" style={{ marginLeft: AXIS, width: gridW }}>
          {monthLabels.map((m) => <span key={m.col} className="absolute top-0 whitespace-nowrap" style={{ left: m.col * step }}>{m.name}</span>)}
        </div>
        <div className="flex">
          <div aria-hidden data-slot="heatmap-weekdays" className="relative shrink-0 text-[12px] leading-4 text-(--lt-ink-3)" style={{ width: AXIS, height: gridH }}>
            {labelled.map((r) => <span key={r} className="absolute left-0 whitespace-nowrap" style={{ top: r * step + cell / 2 - 8 }}>{weekdays[r]}</span>)}
          </div>
          <div
            ref={grid}
            role="group"
            aria-roledescription="chart"
            aria-label={`${label}. Use the arrow keys to move between days.`}
            tabIndex={0}
            data-slot="chart-plot"
            className={cx('relative shrink-0 touch-pan-y rounded-[2px] select-none', PLOT_FOCUS)}
            style={{ width: gridW, height: gridH }}
            onPointerMove={pick}
            onPointerDown={pick}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}
            onKeyDown={keyDown}
            onFocus={(e) => { if (!at && visible.length && e.currentTarget.matches(':focus-visible')) setActive(visible[visible.length - 1].key); }}
            onBlur={() => setActive(null)}
          >
            {visible.map((d) => (
              <span
                key={d.key}
                aria-hidden
                data-day={d.key}
                data-level={level(d.count)}
                className="absolute"
                style={{
                  left: (d.col - first) * step, top: d.row * step, width: cell, height: cell, borderRadius: radius, background: STEPS[level(d.count)],
                  opacity: seen || reduced ? 1 : 0, transition: reduced ? undefined : `opacity 300ms cubic-bezier(0.22, 1, 0.36, 1) ${(d.col - first) * 10}ms`,
                }}
              />
            ))}
            <AnimatePresence>
              {at && (
                <motion.span
                  key="ring"
                  aria-hidden
                  data-slot="heatmap-ring"
                  className="pointer-events-none absolute top-0 left-0 shadow-[0_0_0_1.5px_var(--lt-bg),0_0_0_3px_var(--lt-ink)]"
                  style={{ width: cell, height: cell, borderRadius: radius }}
                  initial={{ opacity: 0, x: (at.col - first) * step, y: at.row * step }}
                  animate={{ opacity: 1, x: (at.col - first) * step, y: at.row * step }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={glide}
                />
              )}
              {at && (
                <ChartTip key="tip" x={(at.col - first) * step + cell / 2} y={at.row * step} width={gridW} height={gridH} gap={8} rise={80} reduced={reduced}>
                  <span className="flex items-center gap-2"><span>{formatCount(at.count)}</span><span className="opacity-60">{dateText(at.date)}</span></span>
                </ChartTip>
              )}
            </AnimatePresence>
          </div>
        </div>
        {(legend || summary != null) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5" style={{ paddingLeft: AXIS }}>
            <span data-slot="heatmap-summary" className="min-w-0 text-[13px] leading-5 text-(--lt-ink-3)">{summary}</span>
            {legend && (
              <span aria-hidden data-slot="heatmap-legend" className="ml-auto flex items-center gap-1.5 text-[12px] leading-4 text-(--lt-ink-3)">
                {lessLabel}
                <span className="flex" style={{ gap: GAP }}>
                  {STEPS.map((s, i) => <span key={i} style={{ width: cell, height: cell, borderRadius: radius, background: s }} />)}
                </span>
                {moreLabel}
              </span>
            )}
          </div>
        )}
      </div>
      <span className="sr-only" aria-live="polite">{at ? `${dateText(at.date)}: ${formatCount(at.count)}` : ''}</span>
      <p className="sr-only">
        {visible.length ? `${formatCount(total)} from ${dateText(visible[0].date)} to ${dateText(visible[visible.length - 1].date)}.` : 'No data.'}
        {busiest && busiest.count > 0 ? ` Busiest day: ${dateText(busiest.date)}, ${formatCount(busiest.count)}.` : ''}
      </p>
    </div>
  );
}

export default ActivityHeatmap;
```


### life/components/ui/backgrounds-glyph.tsx

```tsx
"use client";

import * as React from "react";
import {
  animate,
  cancelFrame,
  frame,
  motionValue,
  useInView,
  type MotionValue,
} from "motion/react";

import {
  ReducedMotionConfig,
  useShouldReduceMotion,
} from "@animate-ui/react/utils/motion";
import { usePageVisible } from "@animate-ui/react/utils/use-page-visible";
// В оригинале здесь был пакет "cn"; в проекте shadcn та же функция лежит в lib/utils.
import { cn } from "@/lib/utils";

const CHARACTERS =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const MAX_WAVES = 12;
const TRAIL = 12;
const TRAIL_LIFE = 700;
const WAVE_LIFE = 4;
const WAVE_GAP = 0.3;
const WAVE_SPEED = 560;
const WAVE_SLOWDOWN = 0.66;
const WAVE_EDGE = 10;
const WAVE_TAIL = 30;
const DRIFT = [-30, 12] as const;
const ACTIVITY_DECAY = 900;

const VERTEX = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT = `
precision highp float;
uniform sampler2D atlas;
uniform vec2 size;
uniform vec2 cell;
uniform float dpr;
uniform float count;
uniform float time;
uniform float rest;
uniform float haze;
uniform float hoverInk;
uniform float activity;
uniform vec2 drift;
uniform vec3 color;
uniform vec3 accent;
uniform vec4 waves[${MAX_WAVES * 2}];
uniform vec4 trail[${TRAIL}];

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float smoothNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float clouds(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 4; i++) {
    v += a * smoothNoise(p);
    p = p * 2.02 + vec2(17.1, 9.4);
    a *= 0.5;
  }
  return v;
}

float outline(float kind, float angle, float phase) {
  if (kind < 0.5) return 1.0;
  if (kind < 1.5) {
    float s = sin(angle);
    float c = cos(angle);
    return (2.0 - 2.0 * s + s * sqrt(abs(c)) / (s + 1.4)) * 0.42;
  }
  return 1.0 + 0.14 * sin(3.0 * angle + phase) + 0.08 * sin(5.0 * angle - phase * 1.3);
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 index = floor(pixel / cell);
  vec2 point = (index + 0.5) * cell / dpr;

  float ring = 0.0;
  for (int i = 0; i < ${MAX_WAVES}; i++) {
    vec4 a = waves[i * 2];
    vec4 b = waves[i * 2 + 1];
    if (a.w <= 0.0) continue;
    vec2 v = point - a.xy;
    float angle = atan(-v.y, v.x);
    float shape = mix(1.0, outline(b.x, angle, b.z), b.y);
    shape *= 1.0 + 0.07 * sin(3.0 * angle + b.z + b.w) + 0.05 * sin(5.0 * angle - b.z * 1.7 - b.w * 1.3) + 0.03 * sin(9.0 * angle + b.w * 2.1);
    float d = length(v) - a.z * shape;
    float k = d > 0.0 ? d / ${WAVE_EDGE.toFixed(1)} : d / ${WAVE_TAIL.toFixed(1)};
    ring = max(ring, exp(-k * k) * a.w);
  }

  float hover = 0.0;
  for (int i = 0; i < ${TRAIL}; i++) {
    vec4 t = trail[i];
    if (t.w <= 0.0) continue;
    vec2 v = point - t.xy;
    hover += t.w * exp(-dot(v, v) / (2.0 * t.z * t.z));
  }
  hover = min(hover, 1.0);

  mat2 turn = mat2(0.82, 0.57, -0.57, 0.82);
  vec2 q = turn * (point - drift);
  float blob = smoothNoise(vec2(q.x / 140.0, q.y / 80.0) + vec2(time * 0.04, 0.0)) * 0.62
    + smoothNoise(vec2(q.x / 62.0, q.y / 36.0) + vec2(3.7, time * 0.06)) * 0.38;
  float grain = smoothNoise(vec2(q.x / 30.0, q.y / 14.0) + vec2(time * 0.2, 7.3));
  float cloud = blob * (0.82 + 0.24 * grain);
  float mask = pow(smoothstep(0.47 - 0.2 * activity, 0.84, cloud), 2.6);

  float seed = hash(index);
  float epoch = floor(time * 0.08 * (0.4 + seed) + seed * 97.0);
  float character = floor(hash(index + epoch * 0.137) * count);
  vec2 local = fract(pixel / cell);
  float ink = pow(texture2D(atlas, vec2((character + local.x) / count, local.y)).a, 1.7);

  float grey = ink * clamp(rest + haze * mask * (1.0 + 0.3 * activity) + hoverInk * hover * (0.6 + 0.4 * mask), 0.0, 1.0);
  float blue = ink * ring * 0.72;
  float alpha = grey + blue - grey * blue;
  vec3 tint = color * grey * (1.0 - blue) + accent * blue;
  gl_FragColor = vec4(tint, alpha);
}
`;

type Wave = {
  x: number;
  y: number;
  kind: number;
  phase: number;
  strength: number;
  age: MotionValue<number>;
};

type GlyphBackgroundProps = React.ComponentProps<"div"> & {
  glowColor?: string;
  shapeColor?: string;
  fontSize?: number;
  interactive?: boolean;
};

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

function toRgb(color: string): [number, number, number] {
  const probe = document.createElement("canvas").getContext("2d");
  if (!probe) return [0.9, 0.9, 0.9];
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r! / 255, g! / 255, b! / 255];
}

function drawAtlas(cellWidth: number, cellHeight: number, font: string) {
  const atlas = document.createElement("canvas");
  atlas.width = Math.ceil(cellWidth * CHARACTERS.length);
  atlas.height = Math.ceil(cellHeight);
  const context = atlas.getContext("2d")!;
  context.font = font;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#fff";
  for (let i = 0; i < CHARACTERS.length; i++)
    context.fillText(CHARACTERS[i]!, (i + 0.5) * cellWidth, cellHeight / 2);
  return atlas;
}

type Frame = {
  width: number;
  height: number;
  dpr: number;
  cell: [number, number];
  time: number;
  activity: number;
  drift: [number, number];
  color: [number, number, number];
  accent: [number, number, number];
  waves: Float32Array;
  trail: Float32Array;
};

function createRenderer(gl: WebGLRenderingContext) {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = {
    atlas: at("atlas"),
    size: at("size"),
    cell: at("cell"),
    dpr: at("dpr"),
    count: at("count"),
    time: at("time"),
    rest: at("rest"),
    haze: at("haze"),
    hoverInk: at("hoverInk"),
    activity: at("activity"),
    drift: at("drift"),
    color: at("color"),
    accent: at("accent"),
    waves: at("waves"),
    trail: at("trail"),
  };
  gl.uniform1i(uniforms.atlas, 0);
  gl.uniform1f(uniforms.count, CHARACTERS.length);
  gl.uniform1f(uniforms.rest, 0);
  gl.uniform1f(uniforms.haze, 0.1);
  gl.uniform1f(uniforms.hoverInk, 0.3);

  return {
    atlas(image: HTMLCanvasElement) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
    },
    draw(frame: Frame) {
      gl.viewport(0, 0, frame.width, frame.height);
      gl.uniform2f(uniforms.size, frame.width, frame.height);
      gl.uniform2f(uniforms.cell, ...frame.cell);
      gl.uniform1f(uniforms.dpr, frame.dpr);
      gl.uniform1f(uniforms.time, frame.time);
      gl.uniform1f(uniforms.activity, frame.activity);
      gl.uniform2f(uniforms.drift, ...frame.drift);
      gl.uniform3f(uniforms.color, ...frame.color);
      gl.uniform3f(uniforms.accent, ...frame.accent);
      gl.uniform4fv(uniforms.waves, frame.waves);
      gl.uniform4fv(uniforms.trail, frame.trail);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

function GlyphBackgroundContent({
  ref,
  glowColor,
  shapeColor,
  fontSize = 10,
  interactive = true,
  className,
  children,
  onPointerMove,
  onPointerDown,
  ...props
}: GlyphBackgroundProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  React.useImperativeHandle(ref, () => containerRef.current as HTMLDivElement);

  const inView = useInView(containerRef);
  const pageVisible = usePageVisible();
  const reduce = useShouldReduceMotion();
  const playing = inView && pageVisible && !reduce;

  const wavesRef = React.useRef<Wave[]>([]);
  const trailRef = React.useRef<{ x: number; y: number; t: number }[]>([]);
  const drawRef = React.useRef<(time: number, looping?: boolean) => void>(
    () => {},
  );
  const timeRef = React.useRef(0);
  const resizeRef = React.useRef(() => {});
  const activityRef = React.useRef({ value: 0, at: 0 });

  const options = { glowColor, shapeColor, fontSize };
  const optionsRef = React.useRef(options);
  React.useLayoutEffect(() => {
    optionsRef.current = options;
  });

  const spawn = (x: number, y: number) => {
    const kind = 1 + Math.floor(Math.random() * 2);
    const phase = Math.random() * Math.PI * 2;
    for (const [delay, strength] of [
      [0, 1],
      [WAVE_GAP, 0.55],
    ] as const) {
      const wave: Wave = {
        x,
        y,
        kind,
        phase,
        strength,
        age: motionValue(0),
      };
      wavesRef.current = [...wavesRef.current.slice(1 - MAX_WAVES), wave];
      animate(wave.age, WAVE_LIFE, {
        duration: WAVE_LIFE,
        delay,
        ease: "linear",
      }).then(() => {
        wavesRef.current = wavesRef.current.filter((w) => w !== wave);
      });
    }
  };

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const gl = canvas.getContext("webgl", {
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      antialias: false,
    });
    const renderer = gl ? createRenderer(gl) : null;
    if (!renderer) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let cell: [number, number] = [7, 13];
    let frames = 0;
    let colorKey = "";
    let color: [number, number, number] = [0.9, 0.9, 0.9];
    let accent: [number, number, number] = [0.9, 0.9, 0.9];
    const waves = new Float32Array(MAX_WAVES * 8);
    const trail = new Float32Array(TRAIL * 4);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const { fontSize } = optionsRef.current;
      const font = `${fontSize * dpr}px Menlo, ui-monospace, SFMono-Regular, Consolas, monospace`;
      const measure = document.createElement("canvas").getContext("2d")!;
      measure.font = font;
      cell = [
        Math.round(measure.measureText("0").width),
        Math.round(fontSize * 1.25 * dpr),
      ];
      renderer.atlas(drawAtlas(cell[0], cell[1], font));
    };

    const draw = (time: number, looping = false) => {
      if (width === 0 || height === 0) return;
      const { glowColor, shapeColor } = optionsRef.current;
      if (!looping || frames++ % 30 === 0) {
        const text = getComputedStyle(container).color || "#e5e5e5";
        const key = `${glowColor ?? text}|${shapeColor ?? text}`;
        if (key !== colorKey) {
          colorKey = key;
          color = toRgb(glowColor ?? text);
          accent = toRgb(shapeColor ?? text);
        }
      }
      waves.fill(0);
      wavesRef.current.forEach((wave, i) => {
        const age = wave.age.get();
        if (age <= 0) return;
        const radius = (WAVE_SPEED * age) / (1 + WAVE_SLOWDOWN * age);
        const fade =
          Math.min(1, age / 0.05) *
          Math.exp(-Math.max(0, age - 0.4) / 1.3) *
          Math.min(1, (WAVE_LIFE - age) / 0.5);
        waves[i * 8] = wave.x;
        waves[i * 8 + 1] = wave.y;
        waves[i * 8 + 2] = radius;
        waves[i * 8 + 3] = fade * wave.strength;
        waves[i * 8 + 4] = wave.kind;
        waves[i * 8 + 5] = 0.12 + 0.5 * Math.min(1, age / 2.2);
        waves[i * 8 + 6] = wave.phase;
        waves[i * 8 + 7] = age * 3;
      });
      trail.fill(0);
      trailRef.current.forEach((point, i) => {
        const age = (time - point.t) / TRAIL_LIFE;
        if (age < 0 || age >= 1) return;
        trail[i * 4] = point.x;
        trail[i * 4 + 1] = point.y;
        trail[i * 4 + 2] = 40 + 25 * age;
        trail[i * 4 + 3] = 0.3 * (1 - age) * (1 - age);
      });
      const seconds = time / 1000;
      const energy = activityRef.current;
      const activity =
        energy.value *
        Math.exp(-Math.max(0, time - energy.at) / ACTIVITY_DECAY);
      renderer.draw({
        activity,
        width: canvas.width,
        height: canvas.height,
        dpr,
        cell,
        time: seconds,
        drift: [DRIFT[0] * seconds, DRIFT[1] * seconds],
        color,
        accent,
        waves,
        trail,
      });
    };

    drawRef.current = draw;
    resizeRef.current = resize;
    resize();
    draw(timeRef.current);
    const observer = new ResizeObserver(() => {
      resize();
      draw(timeRef.current);
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      drawRef.current = () => {};
      resizeRef.current = () => {};
    };
  }, []);

  React.useEffect(() => {
    resizeRef.current();
    drawRef.current(timeRef.current);
  }, [fontSize]);

  React.useEffect(() => {
    drawRef.current(timeRef.current);
  }, [glowColor, shapeColor]);

  React.useEffect(() => {
    if (!playing) return;
    const tick = ({ delta }: { delta: number }) => {
      timeRef.current += Math.min(delta, 64);
      drawRef.current(timeRef.current, true);
    };
    frame.render(tick, true);
    return () => cancelFrame(tick);
  }, [playing]);

  const point = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  return (
    <div
      ref={containerRef}
      data-slot="glyph-background"
      className={cn("relative size-full overflow-hidden", className)}
      {...props}
      onPointerMove={(event) => {
        onPointerMove?.(event);
        if (!interactive || reduce) return;
        const { x, y } = point(event);
        const now = timeRef.current;
        const trail = trailRef.current;
        const last = trail[trail.length - 1];
        const energy = activityRef.current;
        const current =
          energy.value *
          Math.exp(-Math.max(0, now - energy.at) / ACTIVITY_DECAY);
        activityRef.current = {
          value: Math.min(
            1,
            current + (last ? Math.hypot(x - last.x, y - last.y) : 0) / 600,
          ),
          at: now,
        };
        if (last && Math.hypot(x - last.x, y - last.y) < 18) return;
        trailRef.current = [
          ...trail.filter((p) => now - p.t < TRAIL_LIFE).slice(1 - TRAIL),
          { x, y, t: now },
        ];
      }}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!interactive || reduce) return;
        const { x, y } = point(event);
        spawn(x, y);
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      />
      {children}
    </div>
  );
}

function GlyphBackground(props: GlyphBackgroundProps) {
  return (
    <ReducedMotionConfig>
      <GlyphBackgroundContent {...props} />
    </ReducedMotionConfig>
  );
}

export { GlyphBackground, type GlyphBackgroundProps };

export default GlyphBackground;
```


### life/components/ui/button.tsx

```tsx
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Кнопки AYRA. Радиус 16 (маленькая — 12), высота 48 / 40, нажатие — лёгкое сжатие.
 * primary — белая (главное действие на экране, одна); secondary — поверхность; ghost — без фона.
 */
const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-btn text-body font-semibold outline-none transition-[transform,background-color,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-ink text-bg active:bg-ink-2",
        secondary: "bg-surface text-ink active:bg-surface-2",
        outline: "border border-line bg-transparent text-ink active:bg-surface",
        ghost: "text-ink active:bg-surface",
        destructive: "bg-surface text-ink active:bg-surface-2",
      },
      size: {
        default: "h-12 px-5",
        sm: "h-10 rounded-[12px] px-3.5 text-sub [&_svg]:size-4",
        lg: "h-14 px-6 text-headline",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button data-slot="button" type={type} className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
```


### life/components/ui/card.tsx

```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

/** Карточка AYRA: сплошная поверхность #151515, радиус 22, тонкий контур, без стекла. */
function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn("rounded-card border border-line-soft bg-card p-5 text-ink", className)}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mb-4 flex items-start justify-between gap-3", className)} {...props} />;
}

function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 className={cn("text-headline font-semibold", className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("mt-0.5 text-sub text-ink-3", className)} {...props} />;
}

export { Card, CardHeader, CardTitle, CardDescription };
```


### life/components/ui/donut-chart.tsx

```tsx
'use client';
/*
 * Donut chart. unstill core library, authored by unstill (Craftwork).
 * Deps: react, motion. No chart library: each segment is one stroked SVG circle.
 * Parts of a whole around a centre total. The ring sweeps in the first time it is seen. Hovering a segment or its
 * legend row lifts the segment 5 px out of the ring, and the centre rolls to that segment's value and shows its
 * share. Arrow keys step through the segments; the legend carries the data as text.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

// ── Chart family (identical in every core chart: line-chart, bar-chart, donut-chart, sparkline, metric-card, activity-heatmap) ──
const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(' ');

/** Series colours when the caller passes none: the accent first, then ink steps. Never a rainbow. */
const SERIES = ['var(--lt-accent)', 'var(--lt-ink-2)', 'var(--lt-ink-4)', 'var(--lt-surface-3)'] as const;
const seriesColor = (i: number, own?: string) => own ?? SERIES[i % SERIES.length];

/** Draw-in on first view (900 ms ease-out); the glide of a crosshair, highlight or tooltip (600 / 40); data changes (500 / 36); digits (520 / 40). */
const DRAW = { duration: 0.9, ease: [0.22, 1, 0.36, 1] } as const;
const GLIDE = { type: 'spring', stiffness: 600, damping: 40 } as const;
const SPRING = { type: 'spring', stiffness: 500, damping: 36 } as const;
const ROLL = { type: 'spring', stiffness: 520, damping: 40 } as const;
const NOW = { duration: 0 } as const;

/** The element's inner size, kept current by a ResizeObserver; 0 until it is measured. Charts lay out in real pixels. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((was) => (was.w === el.clientWidth && was.h === el.clientHeight ? was : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return [ref, size] as const;
}

/** True once the element has been on screen: a chart draws in the first time it is seen and never again. */
function useSeen(ref: RefObject<Element | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (seen || !el) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}

/** True in a render where the size changed: geometry then jumps to the new layout instead of springing after it. */
function useResized(w: number, h: number) {
  const was = useRef({ w, h });
  const changed = was.current.w !== w || was.current.h !== h;
  useEffect(() => { was.current = { w, h }; });
  return changed;
}
// ── end of the chart family ──

// ── Chart highlight (identical in line-chart, bar-chart, donut-chart and activity-heatmap) ──
function useControlled<T>(value: T | undefined, fallback: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(fallback);
  const current = value === undefined ? inner : value;
  const set = useCallback((v: T) => { if (value === undefined) setInner(v); onChange?.(v); }, [value, onChange]);
  return [current, set] as const;
}

/** A highlight set by touch stays after the finger lifts; a press outside the plot clears it. */
function useOutsidePress(ref: RefObject<Element | null>, on: boolean, clear: () => void) {
  const live = useRef(clear);
  live.current = clear;
  useEffect(() => {
    if (!on) return;
    const down = (e: PointerEvent) => { if (e.isTrusted && !ref.current?.contains(e.target as Node)) live.current(); };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [ref, on]);
}

/** The plot is one tab stop: 2 px `--lt-focus` ring at 4 px offset, the family focus ring. */
const PLOT_FOCUS = 'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--lt-focus)';
// ── end of the chart highlight ──

// ── Rolling number (identical in number-field, badge, donut-chart and metric-card) ──
/**
 * Each digit is a 0-9 column that springs to its value (520 / 40). Digits are keyed by place from the right, so
 * 9 -> 10 grows on the left while the ones column rolls. Screen readers get the plain text.
 */
export function RollingNumber({ text, reduced = false, className }: { text: string; reduced?: boolean; className?: string }) {
  const chars = Array.from(text);
  let left = chars.filter((c) => /\d/.test(c)).length;
  const seen: Record<string, number> = {};
  const toks = chars.map((c) => (/\d/.test(c) ? { key: `#${--left}`, d: +c, c } : { key: `${c}${(seen[c] = (seen[c] ?? 0) + 1)}`, d: -1, c }));
  return (
    <span className={cx('inline-flex items-center tabular-nums', className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex items-center" style={{ height: '1.3em', lineHeight: '1.3em' }}>
        <AnimatePresence initial={false}>
          {toks.map((t) =>
            t.d < 0 ? (
              <motion.span key={t.key} className="block whitespace-pre" initial={{ width: 0, opacity: 0 }} animate={{ width: 'auto', opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}>
                {t.c}
              </motion.span>
            ) : (
              <motion.span key={t.key} className="relative block overflow-hidden" initial={{ width: 0, opacity: 0 }} animate={{ width: 'auto', opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }} style={{ height: '1.3em' }}>
                <motion.span className="flex flex-col" animate={{ y: `${-t.d * 10}%` }} initial={false} transition={reduced ? { duration: 0 } : ROLL}>
                  {Array.from({ length: 10 }, (_, k) => (
                    <span key={k} className="block text-center" style={{ height: '1.3em', lineHeight: '1.3em' }}>{k}</span>
                  ))}
                </motion.span>
              </motion.span>
            ),
          )}
        </AnimatePresence>
      </span>
    </span>
  );
}
// ── end of the rolling number ──

export interface DonutDatum {
  name: string;
  /** Zero or more. */
  value: number;
  /** Any CSS colour. Default: the accent for the first segment, then ink steps. */
  color?: string;
}

export interface DonutChartProps extends Omit<ComponentProps<'div'>, 'children'> {
  data: DonutDatum[];
  /** Diameter in px; the ring shrinks to the container when that is narrower. Default 200. */
  size?: number;
  /** Width of the ring in px. Default 22. */
  thickness?: number;
  /** Under the centre total: "Invoices". Hidden on rings under 120 px. */
  caption?: ReactNode;
  /** Formats the centre value and the legend values. Default: grouped digits. */
  formatValue?: (value: number) => string;
  /** Show the legend beside the ring (under it in a narrow container). Default true. Without it the list is still read by screen readers. */
  legend?: boolean;
  /** The lifted segment (index into `data`), or null. */
  activeIndex?: number | null;
  defaultActiveIndex?: number | null;
  onActiveIndexChange?: (index: number | null) => void;
  /** Accessible name of the chart. Default "Donut chart". */
  label?: string;
}

const LIFT = 5; // px a highlighted segment moves out of the ring

const share = (v: number, total: number) => { const p = total ? (v / total) * 100 : 0; return `${p >= 10 || p === 0 ? Math.round(p) : p.toFixed(1)}%`; };

export function DonutChart({
  data, size = 200, thickness = 22, caption, formatValue = (v) => v.toLocaleString('en-US', { maximumFractionDigits: 2 }), legend = true,
  activeIndex, defaultActiveIndex = null, onActiveIndexChange, label = 'Donut chart', className, ref, ...rest
}: DonutChartProps) {
  const reduced = !!useReducedMotion();
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [root, box] = useSize<HTMLDivElement>();
  const seen = useSeen(root);
  const [active, setActiveRaw] = useControlled<number | null>(activeIndex, defaultActiveIndex, onActiveIndexChange);
  const setActive = (i: number | null) => { if (i !== active) setActiveRaw(i); };
  useOutsidePress(root, active != null, () => setActive(null));

  const n = data.length;
  const values = data.map((d) => Math.max(0, +d.value || 0));
  const total = values.reduce((a, b) => a + b, 0);
  const D = box.w > 0 ? Math.min(size, box.w) : size;
  const resized = useResized(D, thickness);
  const c = D / 2, r = Math.max(1, (D - thickness) / 2 - LIFT), C = 2 * Math.PI * r;
  const gap = values.filter((v) => v > 0).length > 1 ? 2 : 0;
  const at = active != null && active >= 0 && active < n ? active : null;
  let run = 0;
  const segs = values.map((v, i) => {
    const from = total ? run / total : 0, f = total ? v / total : 0;
    run += v;
    const mid = (from + f / 2) * 2 * Math.PI - Math.PI / 2;
    return { i, from, f, len: Math.max(0, f * C - gap), dx: Math.cos(mid) * LIFT, dy: Math.sin(mid) * LIFT, color: seriesColor(i, data[i].color) };
  });

  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - b.left - c, y = e.clientY - b.top - c;
    if (!total || Math.abs(Math.hypot(x, y) - r) > thickness / 2 + LIFT + 2) { if (e.pointerType === 'mouse' || e.type === 'pointerdown') setActive(null); return; }
    const turn = ((Math.atan2(y, x) + Math.PI / 2) / (2 * Math.PI) + 1) % 1;
    const hit = segs.find((s) => s.f > 0 && turn >= s.from && turn < s.from + s.f);
    setActive(hit ? hit.i : null);
  };
  const keyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!n) return;
    const to = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (at == null ? 0 : (at + 1) % n)
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (at == null ? n - 1 : (at - 1 + n) % n)
      : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'Escape' ? null : undefined;
    if (to === undefined) return;
    e.preventDefault();
    setActive(to);
  };

  const move = reduced || resized ? NOW : SPRING;
  const big = D >= 180, small = D < 120;
  const hole = D - 2 * thickness - 2 * LIFT - 12;
  return (
    <div
      data-slot="donut-chart"
      {...rest}
      ref={(el) => { root.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      className={cx('@container w-full min-w-0 font-[inherit] text-(--lt-ink)', className)}
    >
      <div className="flex flex-col items-center gap-5 @[440px]:flex-row @[440px]:gap-8">
        <div
          role="group"
          aria-roledescription="chart"
          aria-label={`${label}. Use the arrow keys to move between segments.`}
          tabIndex={0}
          data-slot="chart-plot"
          className={cx('relative shrink-0 touch-pan-y rounded-full select-none', PLOT_FOCUS)}
          style={{ width: D, height: D }}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}
          onKeyDown={keyDown}
          onFocus={(e) => { if (at == null && n && e.currentTarget.matches(':focus-visible')) setActive(0); }}
          onBlur={() => setActive(null)}
        >
          <svg width={D} height={D} viewBox={`0 0 ${D} ${D}`} aria-hidden className="block overflow-visible">
            <defs>
              <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={-LIFT} y={-LIFT} width={D + 2 * LIFT} height={D + 2 * LIFT}>
                <motion.circle cx={c} cy={c} r={r} fill="none" stroke="white" strokeWidth={thickness + 2 * LIFT + 2} transform={`rotate(-90 ${c} ${c})`} initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: seen || reduced ? 1 : 0 }} transition={reduced ? NOW : DRAW} />
              </mask>
            </defs>
            <g mask={`url(#${id}m)`}>
              {total === 0 && <circle cx={c} cy={c} r={r} fill="none" strokeWidth={thickness} style={{ stroke: 'var(--lt-surface-2)' }} />}
              {segs.map((s) => s.f > 0 && (
                <motion.g key={s.i} initial={false} animate={{ x: at === s.i ? s.dx : 0, y: at === s.i ? s.dy : 0, opacity: at != null && at !== s.i ? 0.4 : 1 }} transition={reduced ? NOW : { ...SPRING, opacity: { duration: 0.15 } }}>
                  <motion.circle
                    cx={c} cy={c} r={r} fill="none" strokeWidth={thickness} transform={`rotate(-90 ${c} ${c})`}
                    initial={false}
                    animate={{ strokeDasharray: `${s.len.toFixed(2)} ${(C - s.len).toFixed(2)}`, strokeDashoffset: -(s.from * C + gap / 2) }}
                    transition={move}
                    style={{ stroke: s.color }}
                  />
                </motion.g>
              ))}
            </g>
          </svg>
          <div data-slot="donut-centre" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <RollingNumber text={formatValue(at != null ? values[at] : total)} reduced={reduced} className={cx('font-semibold tracking-[-0.04em]', big ? 'text-[28px]' : small ? 'text-[15px] tracking-[-0.02em]' : 'text-[20px]')} />
            {!small && (at != null || caption != null) && (
              <motion.span key={at ?? 'total'} aria-hidden={at != null} className="truncate text-[13px] leading-5 text-(--lt-ink-3)" style={{ maxWidth: hole }} initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, ease: DRAW.ease }}>
                {at != null ? `${data[at].name} · ${share(values[at], total)}` : caption}
              </motion.span>
            )}
          </div>
        </div>
        <ul data-slot="chart-legend" aria-label={label} className={legend ? 'm-0 w-full min-w-0 flex-1 list-none p-0 @[440px]:max-w-[300px]' : 'sr-only'}>
          {data.map((d, i) => (
            <li
              key={i}
              data-active={at === i ? '' : undefined}
              className={cx('-mx-2 flex h-9 items-center gap-2.5 rounded-[calc(var(--lt-radius)*0.6)] px-2 text-[14px] leading-5 transition-[background-color,opacity] duration-150 ease-(--lt-ease-out)', at === i && 'bg-(--lt-surface-2)', at != null && at !== i && 'opacity-60')}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setActive(i); }}
              onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}
              onPointerDown={() => setActive(i)}
            >
              <span aria-hidden className="size-2 shrink-0 rounded-[2px] shadow-[inset_0_0_0_1px_var(--lt-line)]" style={{ background: segs[i].color }} />
              <span className="min-w-0 flex-1 truncate text-(--lt-ink-2)">{d.name}</span>
              <span className="font-medium tabular-nums">{formatValue(values[i])}</span>
              <span className="w-11 text-right text-[13px] text-(--lt-ink-3) tabular-nums">{share(values[i], total)}</span>
            </li>
          ))}
        </ul>
      </div>
      <span className="sr-only" aria-live="polite">{at != null ? `${data[at].name}: ${formatValue(values[at])}, ${share(values[at], total)}` : ''}</span>
    </div>
  );
}

export default DonutChart;
```


### life/components/ui/fluid-type.tsx

```tsx
"use client";

import { useEffect, useRef } from "react";

type Props = {
  /** The words, one line each. */
  lines: string[];
  /** The chrome behind the glass: deep and light cool colours, then deep and light warm ones. */
  colors?: string[];
  /** How much of the glass shows outside the letters, 0 to 1. */
  spill?: number;
  /** How long the trail lingers, roughly in seconds. */
  linger?: number;
  /** How much the trail drifts along its own flow after you pass. */
  swirl?: number;
  /** How far the glass splits light into its colours, 0 to 100. */
  aberration?: number;
  /** An optional mark drawn before the first line, as SVG path data in a 100 by 100 box centred on 0. `cut` is a path
   *  stroked out of it and filled back in, for marks with a hairline gap. */
  mark?: { paths: string[]; cut?: string; cutWidth?: number };
  /** The colour of the letter outlines. */
  outline?: string;
  className?: string;
};

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const head = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
`;

const COPY = `${head}
uniform sampler2D uTexture;
void main() { o = texture(uTexture, vUv); }`;

// A 9-tap gaussian, one direction per pass.
const BLUR = `${head}
uniform sampler2D uTexture;
uniform vec2 uDelta;
void main() {
  vec4 c = texture(uTexture, vUv) * 0.1633;
  vec2 d = uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.1531; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.12245; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.0918; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.051;
  o = c;
}`;

// The paint: a quarter-size texture that remembers the trail. xy is its velocity (0.5 is still), z and w two weights
// that fade at different rates. Each frame the pointer is drawn as a capsule from its last position to this one, so a
// fast flick stays one stroke, and a blurred copy pushes the paint along its own flow, so it drifts like liquid.
const PAINT = `${head}
uniform sampler2D uLow, uPrev;
uniform vec2 uTexel;
uniform vec4 uFrom, uTo; // xy: pixels, z: radius, w: weight
uniform float uPush;
uniform vec3 uFade; // velocity, weight 1, weight 2
uniform vec2 uVel;
vec2 segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}
void main() {
  vec2 s = segment(gl_FragCoord.xy, uFrom.xy, uTo.xy);
  vec2 rw = mix(uFrom.zw, uTo.zw, s.y);
  float d = (1.0 - smoothstep(-0.01, max(rw.x, 1e-4), s.x)) * step(1e-4, rw.x);
  vec2 push = (0.5 - texture(uLow, vUv).xy) * uPush;
  vec4 data = texture(uPrev, vUv + push * uTexel);
  data.xy -= 0.5;
  vec4 delta = (uFade.xxyz - 1.0) * data;
  delta += vec4(uVel * d, rw.yy * d);
  delta.zw = sign(delta.zw) * max(vec2(0.004), abs(delta.zw));
  data += delta;
  data.xy += 0.5;
  o = clamp(data, 0.0, 1.0);
}`;

// The lens: the trail is glass over a dark, streaky field of colour. The light is smeared along the motion in nine
// taps, each colour channel bent a different amount (the aberration), with a rainbow shift on the thin, fast parts of
// the trail and a highlight from the trail's slope. It shows in full inside the letters and faintly outside. The
// outline is traced from the edge of the filled letters, so overlapping contours inside the font never show.
const DISPLAY = `${head}
uniform sampler2D uPaint, uMask, uLow;
uniform vec2 uPaintTexel, uMaskTexel;
uniform float uDisp, uSeed, uTime, spill, still;
uniform vec3 outline, c0, c1, c2, c3;
// A chrome ramp: black, into the deep colour, up to the light one, and a white highlight at the top.
vec3 ramp(vec3 deep, vec3 light, float x) {
  vec3 c = mix(vec3(0.0), deep, smoothstep(0.08, 0.42, x));
  c = mix(c, light, smoothstep(0.42, 0.78, x));
  return mix(c, vec3(1.0), smoothstep(0.93, 1.0, x));
}
// Under reduced motion there's no paint, only the resting sweep, held still.
vec4 paint(vec2 uv) {
  if (still > 0.5) return vec4(0.5, 0.5, 0.0, 0.0);
  return texture(uPaint, uv);
}
float weightAt(vec2 p) { vec4 d = paint(p); return (d.z + d.w) * 0.5; }
// What sits behind the glass: a dark chrome, like a lit scene seen through liquid. Curved streaks of light, each one
// either cool (c0 to c1) or warm (c2 to c3) and changing only in the dark between them, so it never runs through a
// rainbow. The streaks drift slowly.
vec3 scene(vec2 p) {
  vec2 q = p * vec2(4.2, 2.6);
  q += 0.5 * sin(q.yx * 1.1 + vec2(uTime * 0.16, -uTime * 0.12));
  q += 0.22 * sin(q.yx * 2.7 - uTime * 0.1);
  // Streaks alternate warm and cool, so colours only change in the dark between them and any stroke crosses both.
  float phase = q.x * 2.6 + 1.7 * sin(q.y * 1.3 + q.x * 0.4);
  float v = 0.5 + 0.5 * sin(phase);
  float k = floor((phase - 1.5708) / 6.2832 + 0.5);
  float warm = mod(k, 2.0);
  float light = pow(v, 2.4);
  return mix(ramp(c0, c1, light), ramp(c2, c3, light), warm);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// How much of a letter edge there is at a point: where the filled letters change from in to out.
float edgeAt(vec2 p) {
  vec2 t = uMaskTexel * 1.5;
  float ex = texture(uMask, p + vec2(t.x, 0.0)).r - texture(uMask, p - vec2(t.x, 0.0)).r;
  float ey = texture(uMask, p + vec2(0.0, t.y)).r - texture(uMask, p - vec2(0.0, t.y)).r;
  return smoothstep(0.15, 0.8, length(vec2(ex, ey)));
}
void main() {
  float inside = texture(uMask, vUv).r;
  float ex = texture(uMask, vUv + vec2(uMaskTexel.x, 0.0)).r - texture(uMask, vUv - vec2(uMaskTexel.x, 0.0)).r;
  float ey = texture(uMask, vUv + vec2(0.0, uMaskTexel.y)).r - texture(uMask, vUv - vec2(0.0, uMaskTexel.y)).r;
  float edge = smoothstep(0.2, 0.8, length(vec2(ex, ey)));
  vec4 data = paint(vUv);
  float weight = (data.z + data.w) * 0.5;
  vec3 rgb = vec3(0.0);
  vec3 rim = vec3(0.0);
  float a = 0.0;
  float cover = smoothstep(0.004, 0.12, weight);
  if (weight > 0.004) {
    vec2 vel = (0.5 - data.xy - 0.001) * 2.0 * weight;
    float bn = hash(gl_FragCoord.xy + uSeed);
    // The glass body: a normal from the trail's thickness.
    vec2 e = uPaintTexel * 2.5;
    vec2 g = vec2(weightAt(vUv + vec2(e.x, 0.0)) - weightAt(vUv - vec2(e.x, 0.0)), weightAt(vUv + vec2(0.0, e.y)) - weightAt(vUv - vec2(0.0, e.y)));
    vec3 n = normalize(vec3(-g * 10.0, 1.0));
    float body = smoothstep(0.0, 0.5, weight);
    vec2 refr = n.xy * 0.09 * body;
    // Where the glass looks into the colour depends mostly on the trail itself and only a little on where it is on
    // screen: its slope, the way it's flowing, how thick it is, and how old each part of it is (the two weights fade
    // at different rates, so their difference grows from the head of a stroke to its tail). So the colours aren't
    // pinned in place: every stroke, anywhere and in any direction, runs through warm and cool along its length.
    // These are read from the paint's blurred copy, not the sharp one, so near the cursor (where the sharp paint
    // changes within a few pixels) the colour turns in soft bands instead of a knot of contour lines.
    vec4 soft = still > 0.5 ? vec4(0.5, 0.5, 0.0, 0.0) : texture(uLow, vUv);
    float softWeight = (soft.z + soft.w) * 0.5;
    float age = clamp(soft.z - soft.w, 0.0, 1.0);
    vec2 look = vUv * 0.3 + n.xy * 0.6 * body + (0.5 - soft.xy) * 2.2 + vec2(0.9, -0.5) * softWeight + vec2(age * 1.8, age * 0.45);
    // Nine taps along the motion, jittered so they never band, long enough that the colour smears in the direction
    // you moved; the channels split apart by the aberration.
    vec2 velocity = vel * 6.0 * uPaintTexel;
    vec2 p = look + bn * velocity;
    // The split grows with the trail's thickness, so a thin, slow trail never tears into separate red, green and blue.
    vec2 disp = (refr * uDisp * 4.0 + velocity * uDisp * 2.0 + n.xy * uDisp * 0.04) * mix(0.2, 1.0, body);
    vec3 col = vec3(0.0);
    for (int i = 0; i < 9; i++) {
      vec2 q = p + velocity * 2.0 * float(i);
      col.r += scene(q + disp).r;
      col.g += scene(q).g;
      col.b += scene(q - disp).b;
    }
    col /= 9.0;
    // Dark where you look straight through the glass, brighter towards its edges.
    float fres = pow(1.0 - n.z, 1.2);
    col *= 0.42 + fres * 2.2;
    // The glass itself: a dark gunmetal body wherever the trail is thick, so the letter reads as solid glass even
    // between the streaks of light.
    col += vec3(0.13, 0.15, 0.18) * body * (0.7 + fres) * (1.0 - min(1.0, max(col.r, max(col.g, col.b))));
    // A thin colour fringe where the trail is thin and fast, kept faint so it never turns into a rainbow.
    col += sin(vec3(vel.x + vel.y) * 40.0 + vec3(0.0, 2.0, 4.0) * 0.5 + bn * 0.6) * (1.0 - smoothstep(-0.9, 0.4, weight)) * max(abs(vel.x), abs(vel.y)) * 0.6;
    float spec = pow(max(dot(n, normalize(vec3(-0.45, 0.6, 0.9))), 0.0), 28.0);
    col += vec3(1.0, 0.98, 0.95) * spec * 1.0 * body;
    col = max(col, 0.0);
    // The bevel: the letter outlines seen through the same lens, each channel bent a different amount, so the edges
    // under the glass catch a bright rim with red and blue fringes.
    // Kept to a few pixels, so the rim stays on the real edge, and fading with the trail.
    vec2 rq = vUv - n.xy * uMaskTexel * 3.0;
    vec2 rd = (n.xy * 2.0 + normalize(vel + 1e-5) * 1.5) * uMaskTexel * (0.5 + uDisp * 10.0) * mix(0.3, 1.0, body);
    vec3 rgbRim = vec3(edgeAt(rq + rd), edgeAt(rq), edgeAt(rq - rd));
    rim = mix(vec3(dot(rgbRim, vec3(0.333))), rgbRim, 0.6) * smoothstep(0.03, 0.3, weight) * (0.5 + fres);
    // Inside the letters the glass shows in full; outside it's a dark, tinted smoke (the same light, mostly drained of
    // colour) that thins out towards its edges.
    float show = mix(spill * smoothstep(0.02, 0.45, weight), 1.0, inside);
    col = mix(mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.45) * 0.7, col, inside);
    rgb = col * cover * show;
    // A little darkening under the glass, so it has a body even where it catches no light.
    a = clamp(max(max(rgb.r, rgb.g), rgb.b) + cover * 0.3 * show, 0.0, 1.0);
  }
  // At rest a band of light travels right to left across the words, measured from the original: half the width
  // wide, a quarter of the width a second, a new band every six seconds. Inside it the outline is lit, with a warm
  // tint on its soft edges; outside it the outline all but disappears.
  float w = fract((vUv.x + uTime * 0.25) / 1.5);
  float sweep = smoothstep(0.0, 0.14, w) * (1.0 - smoothstep(0.44, 0.6, w));
  vec3 tint = mix(vec3(1.0, 0.8, 0.74), vec3(1.0), sweep);
  float lineK = mix(0.1, 1.0, sweep);
  vec3 line = outline * tint * lineK;
  rgb += line * edge * (1.0 - cover);
  // Under the glass the outline becomes a lit bevel.
  rgb += rim * 0.85;
  float fill = (1.0 - sweep) * 0.004 * inside * (1.0 - cover);
  rgb += vec3(fill);
  a = max(a, max(max(line.r, line.g), line.b) * edge);
  a = max(a, fill);
  a = max(a, max(rim.r, max(rim.g, rim.b)) * 0.85);
  o = vec4(rgb, a);
}`;

const hex = (h: string) => {
  const v = parseInt(h.replace("#", ""), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
};

/**
 * Giant outlined words revealed by a liquid glass cursor. The pointer paints a trail that drifts along its own flow,
 * and the trail is drawn as glass: it smears the light along the motion, splits it into colour at the edges and
 * catches a highlight. It shows in full only inside the letters, so it reveals the word where it passes, then thins
 * out and leaves the outline again.
 */
export function FluidType({ lines, colors = ["#0a45ff", "#22d3ee", "#e8321f", "#ff8a1f"], spill = 0.16, linger = 1, swirl = 1, aberration = 50, mark, outline = "rgba(255,255,255,0.2)", className = "" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const settings = useRef({ colors, spill, linger, swirl, aberration, outline });
  useEffect(() => {
    settings.current = { colors, spill, linger, swirl, aberration, outline };
  });
  const text = lines.join("\n");
  const markKey = mark ? JSON.stringify(mark) : "";

  useEffect(() => {
    const box = host.current!;
    const el = canvas.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = el.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;
    const float = gl.getExtension("EXT_color_buffer_float");
    const still = reduced || !float;
    const words = text.split("\n");
    const logo = markKey ? (JSON.parse(markKey) as NonNullable<Props["mark"]>) : null;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("FluidType shader:", gl.getShaderInfoLog(s));
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const shaders: WebGLShader[] = [vs];
    const program = (src: string) => {
      const fs = compile(gl.FRAGMENT_SHADER, src);
      shaders.push(fs);
      const p = gl.createProgram()!;
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.bindAttribLocation(p, 0, "aPos");
      gl.linkProgram(p);
      const uniforms: Record<string, WebGLUniformLocation | null> = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i)!.name;
        uniforms[name] = gl.getUniformLocation(p, name);
      }
      return { p, u: uniforms };
    };
    const P = { copy: program(COPY), blur: program(BLUR), paint: program(PAINT), display: program(DISPLAY) };

    // One triangle that covers the screen.
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };
    const made: Target[] = [];
    // Paint targets start still: velocity 0.5, no weight.
    const target = (w: number, h: number): Target => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.5, 0.5, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const t = { tex, fbo, w, h };
      made.push(t);
      return t;
    };
    const freeTargets = () => {
      made.forEach((t) => {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fbo);
      });
      made.length = 0;
    };

    let W = 0;
    let H = 0;
    let dpr = 1;
    let curr: Target | null = null;
    let prevT: Target | null = null;
    let low: Target | null = null;
    let lowTmp: Target | null = null;
    const mask = gl.createTexture()!;

    const draw = (dest: Target | null) => {
      if (dest) {
        gl.viewport(0, 0, dest.w, dest.h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, dest.fbo);
      } else {
        gl.viewport(0, 0, el.width, el.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const bind = (unit: number, t: Target) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      return unit;
    };

    // The words as a texture, filled, at the screen's own size. The shader traces the outline from its edge.
    const paintMask = () => {
      const c = document.createElement("canvas");
      c.width = el.width;
      c.height = el.height;
      const g = c.getContext("2d")!;
      const cs = getComputedStyle(box);
      const family = cs.fontFamily;
      const weight = cs.fontWeight;
      // The host's tracking, as a share of its font size, so classes like tracking-tight carry over.
      const track = parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize) || 0;
      const font = (px: number) => {
        g.font = `${weight} ${px}px ${family}`;
        if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${track * px}px`;
      };
      // The mark sits before the first line at cap height, a little larger, with a gap.
      const MARK = 1.08;
      const GAP = 0.2;
      const widthAt = (px: number, i: number) => {
        font(px);
        const cap = g.measureText("H").actualBoundingBoxAscent;
        return g.measureText(words[i]).width + (logo && i === 0 ? cap * MARK + px * GAP : 0);
      };
      // Size the type so the longest line fills about nine tenths of the width, and all lines fit the height.
      const widest = Math.max(...words.map((_, i) => widthAt(100, i)));
      const size = Math.min((c.width * 0.92 * 100) / Math.max(1, widest), (c.height * 0.86) / (words.length * 0.86));
      font(size);
      const cap = g.measureText("H").actualBoundingBoxAscent;
      const lead = size * 0.86;
      const top = c.height / 2 - (lead * (words.length - 1)) / 2;
      g.textAlign = "left";
      g.textBaseline = "alphabetic";
      g.fillStyle = "rgb(255,0,0)";
      g.strokeStyle = "rgb(255,0,0)";
      words.forEach((w, i) => {
        const mid = top + i * lead;
        let x = c.width / 2 - widthAt(size, i) / 2;
        font(size);
        if (logo && i === 0) {
          const m = cap * MARK;
          g.save();
          g.translate(x + m / 2, mid);
          g.scale(m / 100, m / 100);
          logo.paths.forEach((d) => g.fill(new Path2D(d)));
          if (logo.cut) {
            g.globalCompositeOperation = "destination-out";
            g.lineWidth = logo.cutWidth ?? 2.6;
            g.stroke(new Path2D(logo.cut));
            g.globalCompositeOperation = "source-over";
            g.fill(new Path2D(logo.cut));
          }
          g.restore();
          x += m + size * GAP;
        }
        g.fillText(w, x, mid + cap / 2);
      });
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };

    // The pointer, in CSS pixels from the host's corner.
    const mouse = { x: 0, y: 0 };
    const prevMouse = { x: 0, y: 0 };
    let seen = false;
    let fresh = true;
    let idle = 0;
    const from = [0, 0, 0, 0];
    const to = [0, 0, 0, 0];
    const vel = [0, 0];

    const layout = () => {
      W = box.clientWidth;
      H = box.clientHeight;
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      el.width = Math.max(1, Math.round(W * dpr));
      el.height = Math.max(1, Math.round(H * dpr));
      if (!still) {
        freeTargets();
        const pw = Math.max(16, Math.round(W / 4));
        const ph = Math.max(16, Math.round(H / 4));
        const lw = Math.max(8, Math.round(W / 8));
        const lh = Math.max(8, Math.round(H / 8));
        curr = target(pw, ph);
        prevT = target(pw, ph);
        low = target(lw, lh);
        lowTmp = target(lw, lh);
        vel[0] = vel[1] = 0;
        fresh = true;
      }
      document.fonts.ready.then(() => {
        if (disposed) return;
        paintMask();
        wake(true);
      });
      paintMask();
    };

    // One step of the paint, ported from the ScreenPaint pass: the brush grows with speed, the trail fades faster once
    // the pointer rests, and a blurred copy steers the next step.
    const step = (dt: number) => {
      if (!curr || !prevT || !low || !lowTmp) return;
      const { linger, swirl } = settings.current;
      const f = dt * 60;
      const moved = Math.hypot(mouse.x - prevMouse.x, mouse.y - prevMouse.y);
      idle = moved > 0.5 ? 0 : idle + dt;
      // The original's brush: 0 to 70 CSS pixels, full size at 90 pixels a frame.
      let radius = 70 * Math.min(moved / 90, 1);
      if (!seen) radius = 0;
      radius = (radius / Math.max(1, H)) * curr.h;
      const fade = Math.min(Math.max((idle - 0.25) * 2, 0), 1);
      const keep = 1 / Math.max(0.2, linger);
      from[0] = to[0];
      from[1] = to[1];
      from[2] = to[2];
      from[3] = to[3];
      to[0] = (mouse.x / Math.max(1, W)) * curr.w;
      to[1] = (1 - mouse.y / Math.max(1, H)) * curr.h;
      to[2] = radius;
      to[3] = 1;
      if (fresh && seen) {
        // The first stroke starts where the pointer is, not at the corner.
        from[0] = to[0];
        from[1] = to[1];
        from[2] = to[2];
        from[3] = to[3];
        fresh = false;
      }
      const damp = Math.pow(0.8, f);
      vel[0] = vel[0] * damp + (to[0] - from[0]) * dt * 0.8;
      vel[1] = vel[1] * damp + (to[1] - from[1]) * dt * 0.8;
      prevMouse.x = mouse.x;
      prevMouse.y = mouse.y;

      [curr, prevT] = [prevT, curr];
      gl.useProgram(P.paint.p);
      const u = P.paint.u;
      gl.uniform1i(u.uPrev, bind(0, prevT));
      gl.uniform1i(u.uLow, bind(1, low));
      gl.uniform2f(u.uTexel, 1 / curr.w, 1 / curr.h);
      gl.uniform4f(u.uFrom, from[0], from[1], from[2], from[3]);
      gl.uniform4f(u.uTo, to[0], to[1], to[2], to[3]);
      gl.uniform1f(u.uPush, 22 * swirl);
      gl.uniform3f(u.uFade, Math.pow(0.96 - fade * 0.06, f), Math.pow(0.92 - fade * 0.1, f * keep), Math.pow(0.75 - fade * 0.1, f * keep));
      gl.uniform2f(u.uVel, vel[0], vel[1]);
      draw(curr);

      gl.useProgram(P.copy.p);
      gl.uniform1i(P.copy.u.uTexture, bind(0, curr));
      draw(low);
      gl.useProgram(P.blur.p);
      for (let i = 0; i < 2; i++) {
        gl.uniform1i(P.blur.u.uTexture, bind(0, low));
        gl.uniform2f(P.blur.u.uDelta, 1 / low.w, 0);
        draw(lowTmp);
        gl.uniform1i(P.blur.u.uTexture, bind(0, lowTmp));
        gl.uniform2f(P.blur.u.uDelta, 0, 1 / low.h);
        draw(low);
      }
    };

    const probe = document.createElement("canvas").getContext("2d")!;
    const parsed = new Map<string, number[]>();
    const parseColor = (c: string) => {
      if (parsed.has(c)) return parsed.get(c)!;
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = c;
      probe.fillRect(0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      const v = [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
      parsed.set(c, v);
      return v;
    };

    const show = () => {
      const { spill, outline, colors, aberration } = settings.current;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const u = P.display.u;
      gl.useProgram(P.display.p);
      if (curr) {
        gl.uniform1i(u.uPaint, bind(0, curr));
        gl.uniform2f(u.uPaintTexel, 1 / curr.w, 1 / curr.h);
        if (low) gl.uniform1i(u.uLow, bind(3, low));
      } else gl.uniform2f(u.uPaintTexel, 4 / Math.max(1, W), 4 / Math.max(1, H));
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.uniform1i(u.uMask, 1);
      gl.uniform2f(u.uMaskTexel, 1 / el.width, 1 / el.height);
      gl.uniform1f(u.spill, spill);
      // Aberration 50 is the original's dispersion of 0.1.
      gl.uniform1f(u.uDisp, (aberration / 100) * 0.2);
      gl.uniform1f(u.uSeed, still ? 0 : Math.random() * 100);
      gl.uniform1f(u.still, still ? 1 : 0);
      gl.uniform1f(u.uTime, still ? 2 : (performance.now() - born) / 1000);
      const o = parseColor(outline);
      gl.uniform3f(u.outline, o[0] * o[3], o[1] * o[3], o[2] * o[3]);
      const cs = colors.map(hex);
      gl.uniform3fv(u.c0, cs[0]);
      gl.uniform3fv(u.c1, cs[1 % cs.length]);
      gl.uniform3fv(u.c2, cs[2 % cs.length]);
      gl.uniform3fv(u.c3, cs[3 % cs.length]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    };

    // The loop: runs only while on screen. The paint steps only while the trail is still fading (a few seconds after the
    // last input or the intro); otherwise just the slow gradient is drawn.
    let raf = 0;
    let then = performance.now();
    let running = false;
    let visible = false;
    let busyUntil = 0;
    let disposed = false;
    let intro = -1; // when the opening sweep started
    let pointing = false;
    const born = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(1 / 20, Math.max(1 / 240, (now - then) / 1000));
      then = now;
      if (!still) {
        // The opening sweep: a loose figure across the words, so the effect shows before anyone touches it.
        if (intro >= 0 && !pointing) {
          const t = (now - intro) / 2600;
          if (t <= 1) {
            mouse.x = W * (0.14 + 0.72 * t);
            mouse.y = H * (0.5 + Math.sin(t * Math.PI * 2.5) * 0.12);
            if (!seen) {
              prevMouse.x = mouse.x;
              prevMouse.y = mouse.y;
              seen = true;
              fresh = true;
            }
            busyUntil = now + 3000;
          } else {
            intro = -2;
            seen = false;
          }
        }
        if (now < busyUntil) step(dt);
      }
      show();
      // The gradient keeps sweeping while the words are on screen; the trail only steps while it's still fading.
      if (visible && !still) raf = requestAnimationFrame(frame);
      else running = false;
    };
    const wake = (redraw = false) => {
      if (running) return;
      if (!visible && !redraw) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && intro === -1 && !still) intro = performance.now();
        wake();
      },
      { threshold: 0.25 },
    );
    io.observe(box);

    const onMove = (e: PointerEvent) => {
      const b = box.getBoundingClientRect();
      mouse.x = e.clientX - b.left;
      mouse.y = e.clientY - b.top;
      if (!seen || !pointing) {
        prevMouse.x = mouse.x;
        prevMouse.y = mouse.y;
        seen = true;
        fresh = true;
      }
      pointing = true;
      busyUntil = performance.now() + 3000;
      wake();
    };
    // Leaving lifts the brush, so coming back in elsewhere doesn't draw a line across.
    const onLeave = () => {
      pointing = false;
      seen = false;
    };
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);

    let timer = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        layout();
        wake(true);
      }, 100);
    });
    ro.observe(box);
    layout();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      io.disconnect();
      ro.disconnect();
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerleave", onLeave);
      // Free what we made, but keep the context: React's dev double mount hands the same canvas back.
      freeTargets();
      gl.deleteTexture(mask);
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
      Object.values(P).forEach((p) => gl.deleteProgram(p.p));
      shaders.forEach((s) => gl.deleteShader(s));
    };
  }, [text, markKey]);

  return (
    <div ref={host} className={`relative h-full w-full touch-pan-y ${className}`}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <h2 className="sr-only">{lines.join(" ")}</h2>
    </div>
  );
}

export default FluidType;
```


### life/components/ui/glass-folder-cards.tsx

```tsx
"use client"

import * as React from "react"

/**
 * Glass Folder Cards — a folder you can actually use, drawn as an object.
 *
 * Three layers, back to front: a back panel holding a piece of artwork, the
 * files the folder contains, and a frosted-glass front panel that blurs
 * whatever sits behind it. Nothing is a picture of a folder; the files are
 * real elements between real panels, so the glass frosts them as they move.
 *
 * - **Rest**: flat and closed. The tops of the files only just show.
 * - **Hover / focus**: the front panel leans toward you on its bottom hinge
 *   and the files lift a little out of the pocket.
 * - **Open** (click, Enter, Space): the panel falls further forward and the
 *   files rise out and fan, each one a button with its name on it.
 * - **Add** (`+`): a new file drops into the folder, the pocket gives a little
 *   under it, and the count rolls over.
 * - **More** (`···`): a frosted menu you can drive from the keyboard.
 *
 * The artwork is generated, not fetched: a domain-warped noise field shaded
 * as a liquid surface, painted once per recipe into a canvas over a few
 * frames and shared between every folder that uses it. Supply `image` to use
 * a picture of your own instead.
 *
 * Self-contained: React is the only import. No CSS file, no images, no fonts.
 */

export type ArtPreset = "aurora" | "ember" | "dusk" | "glacier" | "verdant"

export type ArtRecipe = {
  /** `marble` folds the colours through each other; `streak` pulls them into a long exposure. */
  style: "marble" | "streak"
  /** Two or more colours, in the order they appear through the field. */
  colors: string[]
  /** Size of the forms. Lower is larger and calmer. */
  scale?: number
  /** How hard the field folds into itself. */
  warp?: number
  /** Direction of the flow, in radians. */
  angle?: number
  /** Specular highlight on the liquid surface, 0–1. */
  gloss?: number
  /** Dark veins along the folds, 0–1. */
  veins?: number
}

export type FolderArt = ArtPreset | ArtRecipe | "none"

export type FolderFile = {
  name: string
  /** A short second line: a size, a date, a kind. */
  meta?: string
  /** Makes the file a picture: a generated artwork… */
  art?: ArtPreset | ArtRecipe
  /** …or an image of your own. Without either, the file is a sheet of paper. */
  image?: string
  /** Rendered as a link when the folder is open. */
  href?: string
}

export type FolderMenuItem = {
  label: string
  onSelect?: () => void
  /** Drawn in red, for the one you would want to think twice about. */
  danger?: boolean
}

export type GlassFolderProps = {
  label?: string
  /** The second line. Defaults to the number of files, which rolls as you add. */
  meta?: string
  /** `light` is milk glass, `dark` is smoked glass. */
  tone?: "light" | "dark"
  /** What the back panel holds. A preset, your own recipe, or `none` for a plain frosted back. */
  art?: FolderArt
  /** A different arrangement of the same recipe. */
  seed?: number
  /** Your own picture for the back panel, instead of generated art. */
  image?: string
  /** The folder's contents. Read once; after that the folder owns the list. */
  files?: FolderFile[]
  /** `add` drops new files in, `more` opens a menu, `none` hides the key. */
  action?: "add" | "more" | "none"
  /** What `add` puts in the folder. Return nothing for an "Untitled" sheet. */
  onAdd?: (files: FolderFile[]) => FolderFile | void
  onFilesChange?: (files: FolderFile[]) => void
  /** Items for the `more` menu. An Open / Close item is always first. */
  menu?: FolderMenuItem[]
  /** Where the label sits on the front panel. */
  labelPlacement?: "bottom-left" | "top-left" | "top-right"
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Called when a file is chosen while the folder is open. */
  onFileSelect?: (file: FolderFile, index: number) => void
  /** Width in px. Everything else scales with it; the height is 0.96 × width. */
  width?: number
  /** Assemble itself the first time it scrolls into view. */
  appear?: boolean
  /** Delay before that entrance, in ms — for staggering a row of folders. */
  appearDelay?: number
  className?: string
  style?: React.CSSProperties
}

// #region art
export const ART_PRESETS: Record<ArtPreset, ArtRecipe> = {
  // a long exposure: blush, oxblood and steel pulled across the frame
  aurora: {
    style: "streak",
    colors: ["#f4efe9", "#e9c2b8", "#c2433f", "#2a1e2a", "#22395e", "#6f97c2", "#e5edf4"],
    scale: 0.7,
    warp: 1.4,
    angle: -0.62,
    gloss: 0.18,
    veins: 0,
  },
  // red ink folding through teal-black water
  ember: {
    style: "marble",
    colors: ["#07090c", "#16252c", "#3d5f68", "#1a1416", "#a3201a", "#ef4a2b", "#ff8a5c"],
    scale: 0.62,
    warp: 3.2,
    angle: -0.5,
    gloss: 0.55,
    veins: 0.6,
  },
  // plum and rust, swirled
  dusk: {
    style: "marble",
    colors: ["#120c18", "#3e2850", "#8f6c9c", "#2b1a24", "#b3502f", "#eab08a", "#fbe7d2"],
    scale: 0.75,
    warp: 3.6,
    angle: 0.8,
    gloss: 0.5,
    veins: 0.5,
  },
  // cold, pale, nearly white
  glacier: {
    style: "streak",
    colors: ["#f7f8fa", "#d9e2ea", "#9fb4c7", "#e8edf2", "#bccbd8", "#ffffff"],
    scale: 0.7,
    warp: 1.6,
    angle: 0.35,
    gloss: 0.25,
    veins: 0,
  },
  // moss and brass
  verdant: {
    style: "marble",
    colors: ["#070b08", "#173024", "#4f7a5a", "#141812", "#a7843a", "#e9cf87", "#fbf3d6"],
    scale: 0.7,
    warp: 3.4,
    angle: 2.1,
    gloss: 0.5,
    veins: 0.5,
  },
}

/** `#rgb` or `#rrggbb` to a triple. Anything unreadable comes back mid-grey. */
export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, "")
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
  const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0x808080
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** A small, fast, seedable PRNG (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A stable small integer for a string, so a file's art follows its name. */
export function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Seeded gradient noise, summed into fractal octaves with a rotation between each. */
function makeFbm(seed: number): (x: number, y: number, octaves: number) => number {
  const r = rng(seed)
  const perm = new Uint8Array(512)
  const grad = new Float32Array(512)
  const p: number[] = []
  for (let i = 0; i < 256; i++) p.push(i)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    const t = p[i]
    p[i] = p[j]
    p[j] = t
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]
  for (let i = 0; i < 256; i++) {
    const a = r() * Math.PI * 2
    grad[i * 2] = Math.cos(a)
    grad[i * 2 + 1] = Math.sin(a)
  }
  const noise = (x: number, y: number): number => {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const xf = x - xi
    const yf = y - yi
    const X = xi & 255
    const Y = yi & 255
    const h00 = perm[X + perm[Y]] * 2
    const h10 = perm[X + 1 + perm[Y]] * 2
    const h01 = perm[X + perm[Y + 1]] * 2
    const h11 = perm[X + 1 + perm[Y + 1]] * 2
    const d00 = grad[h00] * xf + grad[h00 + 1] * yf
    const d10 = grad[h10] * (xf - 1) + grad[h10 + 1] * yf
    const d01 = grad[h01] * xf + grad[h01 + 1] * (yf - 1)
    const d11 = grad[h11] * (xf - 1) + grad[h11 + 1] * (yf - 1)
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10)
    const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10)
    return d00 + u * (d10 - d00) + v * (d01 - d00 + u * (d11 - d01 - d10 + d00))
  }
  return (x, y, octaves) => {
    let sum = 0
    let amp = 0.5
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise(x, y)
      const nx = 1.6 * x + 1.2 * y + 7.1
      y = -1.2 * x + 1.6 * y + 3.3
      x = nx
      amp *= 0.5
    }
    return sum
  }
}

export type ArtJob = {
  width: number
  height: number
  /** RGBA, ready for `new ImageData(pixels, width, height)`. */
  pixels: Uint8ClampedArray
  /** Paint up to `rows` more rows. Returns true once the picture is finished. */
  step: (rows: number) => boolean
}

/**
 * The artwork, as a job that can be spread over several frames.
 *
 * A field is domain-warped twice (each fold feeding the next), then
 * normalised by its own percentiles so every seed spans the whole palette.
 * The field is then treated as the height of a liquid surface: its slope
 * gives a normal, the normal gives diffuse light and a tight specular, and
 * fine striations run along the contours like combed ink. `streak` squeezes
 * the coordinates along one axis first, which turns the same folds into a
 * long-exposure smear.
 */
export function createArtJob(width: number, height: number, recipe: ArtRecipe, seed: number): ArtJob {
  const w = Math.max(1, Math.round(width))
  const h = Math.max(1, Math.round(height))
  const colors = recipe.colors.length >= 2 ? recipe.colors : ["#111111", "#eeeeee"]
  const stops = colors.map((c, i) => ({ t: i / (colors.length - 1), c: hexToRgb(c) }))
  const scale = recipe.scale ?? 0.7
  const warp = recipe.warp ?? 3
  const gloss = recipe.gloss ?? 0.4
  const veins = recipe.veins ?? 0
  const streak = recipe.style === "streak"
  const fbm = makeFbm(seed * 977 + 13)
  const r = rng(seed + 1)
  const ox = r() * 50
  const oy = r() * 50
  const angle = (recipe.angle ?? 0) + (r() - 0.5) * 0.5
  const ca = Math.cos(angle)
  const sa = Math.sin(angle)
  const m = Math.min(w, h)
  // The field is sampled on a half-resolution grid (with a one-cell apron) and
  // brought up with Catmull-Rom, which keeps the slope continuous for the
  // lighting: a quarter of the noise for no visible loss.
  const gw = Math.ceil(w / 2) + 3
  const gh = Math.ceil(h / 2) + 3
  const G = new Float32Array(gw * gh)
  const GQ = new Float32Array(gw * gh)
  const F = new Float32Array(w * h)
  const Q = new Float32Array(w * h)
  const pixels = new Uint8ClampedArray(w * h * 4)
  let row = 0

  const field = (gy: number) => {
    for (let gx = 0; gx < gw; gx++) {
      const u = ((gx - 1) * 2 - w / 2) / m
      const v = ((gy - 1) * 2 - h / 2) / m
      let px = (u * ca - v * sa) * scale
      let py = (u * sa + v * ca) * scale
      if (streak) {
        px *= 0.14
        py *= 2.2
      }
      px += ox
      py += oy
      const qx = fbm(px, py, 3)
      const qy = fbm(px + 5.2, py + 1.3, 3)
      const rx = fbm(px + warp * qx + 1.7, py + warp * qy + 9.2, 3)
      const ry = fbm(px + warp * qx + 8.3, py + warp * qy + 2.8, 3)
      G[gy * gw + gx] = fbm(px + warp * rx, py + warp * ry, 4)
      GQ[gy * gw + gx] = Math.sqrt(qx * qx + qy * qy)
    }
  }

  const upsample = () => {
    // pixel x sits on grid column x/2 + 1: either exactly on a sample, or halfway
    const cr = (a: number, b: number, c: number, d: number) => (-a + 9 * b + 9 * c - d) / 16
    const T = new Float32Array(w * gh)
    for (let gy = 0; gy < gh; gy++) {
      const r = gy * gw
      for (let x = 0; x < w; x++) {
        const c = (x >> 1) + 1
        T[gy * w + x] = x & 1 ? cr(G[r + c - 1], G[r + c], G[r + c + 1], G[r + c + 2]) : G[r + c]
      }
    }
    for (let y = 0; y < h; y++) {
      const c = (y >> 1) + 1
      for (let x = 0; x < w; x++) {
        F[y * w + x] =
          y & 1 ? cr(T[(c - 1) * w + x], T[c * w + x], T[(c + 1) * w + x], T[(c + 2) * w + x]) : T[c * w + x]
        const gx = (x >> 1) + 1
        const q0 = GQ[c * gw + gx]
        const qx = x & 1 ? (q0 + GQ[c * gw + gx + 1]) / 2 : q0
        const q1 = y & 1 ? (x & 1 ? (GQ[(c + 1) * gw + gx] + GQ[(c + 1) * gw + gx + 1]) / 2 : GQ[(c + 1) * gw + gx]) : qx
        Q[y * w + x] = (qx + q1) / 2
      }
    }
  }

  const colorize = () => {
    // percentiles from a sample, not a full sort: cheap and just as stable
    const sample: number[] = []
    const stride = Math.max(1, Math.floor(F.length / 4096))
    for (let i = 0; i < F.length; i += stride) sample.push(F[i])
    sample.sort((a, b) => a - b)
    const lo = sample[Math.floor(sample.length * 0.02)]
    const hi = sample[Math.floor(sample.length * 0.98)]
    const k = 1 / (hi - lo || 1)
    const lx = -0.55
    const ly = -0.65
    const lz = 0.52
    const slope = k * m * 0.012
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        let t = (F[i] - lo) * k
        t = t < 0 ? 0 : t > 1 ? 1 : t
        let j = 1
        while (j < stops.length - 1 && stops[j].t < t) j++
        const a = stops[j - 1]
        const b = stops[j]
        let f = (t - a.t) / (b.t - a.t || 1)
        f = f < 0 ? 0 : f > 1 ? 1 : f
        f = f * f * (3 - 2 * f)
        const gx = (F[x < w - 1 ? i + 1 : i] - F[x > 0 ? i - 1 : i]) * slope
        const gy = (F[y < h - 1 ? i + w : i] - F[y > 0 ? i - w : i]) * slope
        const nd = (-gx * lx - gy * ly + lz) / Math.sqrt(gx * gx + gy * gy + 1)
        const spec = Math.pow(nd > 0 ? nd : 0, 24) * gloss * 255
        const silk = 1 + 0.035 * Math.sin(t * 150 + Q[i] * 24)
        const vein = veins * Math.max(0, 1 - Math.abs(Q[i] - 0.42) * 14) * 0.6
        const lit = (0.82 + 0.28 * nd) * silk * (1 - vein)
        pixels[i * 4] = (a.c[0] + (b.c[0] - a.c[0]) * f) * lit + spec
        pixels[i * 4 + 1] = (a.c[1] + (b.c[1] - a.c[1]) * f) * lit + spec
        pixels[i * 4 + 2] = (a.c[2] + (b.c[2] - a.c[2]) * f) * lit + spec
        pixels[i * 4 + 3] = 255
      }
    }
  }

  const step = (rows: number): boolean => {
    if (row >= gh) return true
    const end = Math.min(gh, row + Math.max(1, rows))
    while (row < end) field(row++)
    if (row < gh) return false
    upsample()
    colorize()
    return true
  }

  return { width: w, height: h, pixels, step }
}

/** Where a file sits in the fan: -1 … 1 across the visible stack, 0 for one file. */
export function fanSlot(index: number, count: number): number {
  return count <= 1 ? 0 : (index / (count - 1)) * 2 - 1
}
// #endregion

const recipeOf = (art: ArtPreset | ArtRecipe): ArtRecipe => (typeof art === "string" ? ART_PRESETS[art] : art)

// ---------------------------------------------------------------------------
// One shared painter: every folder on the page queues its art here and the
// queue spends a few milliseconds a frame, so a row of folders never janks.

type Painted = HTMLCanvasElement
const artCache = new Map<string, Promise<Painted>>()
const queue: { job: ArtJob; priority: number; done: (c: Painted) => void }[] = []
let pumping = false

function pump() {
  if (pumping) return
  pumping = true
  const tick = () => {
    const until = performance.now() + 7
    while (queue.length && performance.now() < until) {
      const head = queue[0]
      if (head.job.step(4)) {
        queue.shift()
        const c = document.createElement("canvas")
        c.width = head.job.width
        c.height = head.job.height
        c.getContext("2d")?.putImageData(new ImageData(head.job.pixels as Uint8ClampedArray<ArrayBuffer>, c.width, c.height), 0, 0)
        head.done(c)
      }
    }
    if (queue.length) requestAnimationFrame(tick)
    else pumping = false
  }
  requestAnimationFrame(tick)
}

/** Lower priority paints first: back panels (0) before the files tucked behind glass (1). */
function paint(recipe: ArtRecipe, seed: number, w: number, h: number, priority: number): Promise<Painted> {
  const key = JSON.stringify([recipe, seed, w, h])
  let p = artCache.get(key)
  if (!p) {
    p = new Promise<Painted>((done) => {
      // never jump the job already in progress
      let at = queue.length
      while (at > 1 && queue[at - 1].priority > priority) at--
      queue.splice(at, 0, { job: createArtJob(w, h, recipe, seed), priority, done })
      pump()
    })
    artCache.set(key, p)
  }
  return p
}

function ArtCanvas({
  art,
  seed,
  w,
  h,
  density,
  priority,
  className,
}: {
  art: ArtPreset | ArtRecipe
  seed: number
  w: number
  h: number
  density: number
  priority: number
  className?: string
}) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = React.useState(false)
  const recipe = recipeOf(art)
  const key = JSON.stringify(recipe)
  const pw = Math.round(w * density)
  const ph = Math.round(h * density)

  React.useEffect(() => {
    let live = true
    setReady(false)
    paint(JSON.parse(key) as ArtRecipe, seed, pw, ph, priority).then((src) => {
      const c = ref.current
      if (!live || !c) return
      c.width = src.width
      c.height = src.height
      c.getContext("2d")?.drawImage(src, 0, 0)
      setReady(true)
    })
    return () => {
      live = false
    }
  }, [key, seed, pw, ph, priority])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={className}
      data-ready={ready || undefined}
      style={{ width: w, height: h, maxWidth: "none" }}
    />
  )
}

// ---------------------------------------------------------------------------
// Geometry, in the folder's own units. The stage is drawn at 340 × 272 and
// scaled to `width`, so the shapes can be fixed paths.

const W = 340
const H = 272
const HEADROOM = 54 // room above the back panel for the files to rise into
const FRONT_TOP = 74
const FRONT_H = H - FRONT_TOP
const SHEET_W = 272
const SHEET_H = 184

const BACK_PATH =
  "M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z"
const FRONT_PATH =
  "M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 " +
  (FRONT_H - 22) +
  "A22 22 0 0 1 318 " +
  FRONT_H +
  "L22 " +
  FRONT_H +
  "A22 22 0 0 1 0 " +
  (FRONT_H - 22) +
  "Z"

const MAX_VISIBLE = 4

const SAMPLE_FILES: FolderFile[] = [
  { name: "Cover — final", meta: "PNG · 4.8 MB", art: "ember" },
  { name: "Moodboard", meta: "24 images", art: "dusk" },
  { name: "Brief.pdf", meta: "PDF · 1.2 MB" },
]

export default function GlassFolder({
  label = "My Files",
  meta,
  tone = "light",
  art = "aurora",
  seed = 3,
  image,
  files: initialFiles = SAMPLE_FILES,
  action = "add",
  onAdd,
  onFilesChange,
  menu = [],
  labelPlacement = "bottom-left",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onFileSelect,
  width = 340,
  appear = true,
  appearDelay = 0,
  className,
  style,
}: GlassFolderProps) {
  const uid = React.useId().replace(/:/g, "")
  const rootRef = React.useRef<HTMLDivElement>(null)
  const filesRef = React.useRef<HTMLDivElement>(null)
  const hitRef = React.useRef<HTMLButtonElement>(null)
  const keyRef = React.useRef<HTMLButtonElement>(null)
  const menuRef = React.useRef<HTMLDivElement>(null)

  const [files, setFiles] = React.useState<FolderFile[]>(initialFiles)
  // ids survive re-renders so a newly added file is the only one that animates in
  const ids = React.useRef<number[]>(initialFiles.map((_, i) => i))
  const nextId = React.useRef(initialFiles.length)
  const [dropped, setDropped] = React.useState<number | null>(null)
  const [bump, setBump] = React.useState(0)

  const [openState, setOpenState] = React.useState(defaultOpen)
  const open = openProp ?? openState
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setOpenState(next)
      onOpenChange?.(next)
    },
    [openProp, onOpenChange],
  )
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [entered, setEntered] = React.useState(!appear)

  const k = width / W
  const density = Math.min(1.5, Math.max(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1)) * k

  // ---- entrance: assemble the first time the folder is on screen ----------
  React.useEffect(() => {
    if (!appear) return
    const el = rootRef.current
    if (!el || typeof IntersectionObserver === "undefined") {
      setEntered(true)
      return
    }
    let t = 0
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        t = window.setTimeout(() => setEntered(true), appearDelay)
      },
      { threshold: 0.25 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearTimeout(t)
    }
  }, [appear, appearDelay])

  // ---- pointer: light and parallax follow the cursor, no re-renders -------
  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    let raf = 0
    let px = 0
    let py = 0
    const write = () => {
      raf = 0
      el.style.setProperty("--gf-px", px.toFixed(3))
      el.style.setProperty("--gf-py", py.toFixed(3))
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      const r = el.getBoundingClientRect()
      px = ((e.clientX - r.left) / r.width) * 2 - 1
      py = ((e.clientY - r.top) / r.height) * 2 - 1
      if (!raf) raf = requestAnimationFrame(write)
    }
    const leave = () => {
      px = 0
      py = 0
      if (!raf) raf = requestAnimationFrame(write)
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    return () => {
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
      cancelAnimationFrame(raf)
    }
  }, [])

  // ---- closed files are out of the tab order ------------------------------
  React.useEffect(() => {
    filesRef.current?.toggleAttribute("inert", !open)
  }, [open])

  // ---- Escape and a press outside close whatever is open ------------------
  React.useEffect(() => {
    if (!open && !menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (menuOpen) {
        setMenuOpen(false)
        keyRef.current?.focus()
      } else {
        setOpen(false)
        hitRef.current?.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (menuOpen && !menuRef.current?.contains(t) && !keyRef.current?.contains(t)) setMenuOpen(false)
      if (open && !menuOpen && !rootRef.current?.contains(t)) setOpen(false)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onDown)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onDown)
    }
  }, [open, menuOpen, setOpen])

  // focus the first menu item when the menu opens
  React.useEffect(() => {
    if (menuOpen) menuRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus()
  }, [menuOpen])

  const addFile = () => {
    const made = onAdd?.(files)
    const file: FolderFile = made || { name: "Untitled " + (files.length + 1), meta: "Just now" }
    const next = [...files, file]
    const id = nextId.current++
    ids.current = [...ids.current, id]
    setFiles(next)
    setDropped(id)
    setBump((b) => b + 1)
    onFilesChange?.(next)
  }

  const menuItems: FolderMenuItem[] = [
    { label: open ? "Закрыть папку" : "Открыть папку", onSelect: () => setOpen(!open) },
    ...menu,
  ]

  const onMenuKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])
    const at = items.indexOf(document.activeElement as HTMLElement)
    const go = (i: number) => {
      e.preventDefault()
      items[(i + items.length) % items.length]?.focus()
    }
    if (e.key === "ArrowDown") go(at + 1)
    else if (e.key === "ArrowUp") go(at - 1)
    else if (e.key === "Home") go(0)
    else if (e.key === "End") go(items.length - 1)
    else if (e.key === "Tab") setMenuOpen(false)
  }

  // the newest files sit at the front of the stack, nearest the glass
  const start = Math.max(0, files.length - MAX_VISIBLE)
  const visible = files.slice(start)
  const count = files.length
  const metaLine = meta ?? count + (count === 1 ? " item" : " items")

  return (
    <div
      ref={rootRef}
      className={"gf-root" + (className ? " " + className : "")}
      data-tone={tone}
      data-open={open || undefined}
      data-entered={entered || undefined}
      data-place={labelPlacement}
      style={{ width, height: (H + HEADROOM) * k, ...style }}
    >
      <style>{GF_CSS}</style>
      <div className="gf-stage" style={{ transform: "translateY(" + HEADROOM * k + "px) scale(" + k + ")" }}>
        <div className="gf-tilt">
          <div className="gf-shadow" aria-hidden="true" />

          {/* back panel and its artwork */}
          <div className="gf-back" style={{ clipPath: "path('" + BACK_PATH + "')" }} aria-hidden="true">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="gf-art" src={image} alt="" width={W + 24} height={H + 24} draggable={false} />
            ) : art !== "none" ? (
              <ArtCanvas className="gf-art" art={art} seed={seed} w={W + 24} h={H + 24} density={density} priority={0} />
            ) : null}
            <div className="gf-back-sheen" />
          </div>
          <svg className="gf-rim gf-back-rim" viewBox={"0 0 " + W + " " + H} aria-hidden="true">
            <path d={BACK_PATH} />
          </svg>

          {/* the frosted front panel, hinged on its bottom edge */}
          <div
            key={bump}
            className={"gf-front" + (bump ? " gf-front--bump" : "")}
            style={{ clipPath: "path('" + FRONT_PATH + "')" }}
          >
            <div className="gf-tint" aria-hidden="true" />
            <div className="gf-spec" aria-hidden="true" />
            <svg className="gf-rim gf-front-rim" viewBox={"0 0 " + W + " " + FRONT_H} aria-hidden="true">
              <defs>
                <linearGradient id={"gf-rim-" + uid} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
                  <stop offset="0.35" stopColor="#fff" stopOpacity="0.35" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0.12" />
                </linearGradient>
              </defs>
              <path d={FRONT_PATH} stroke={"url(#gf-rim-" + uid + ")"} />
            </svg>
            <button
              ref={hitRef}
              type="button"
              className="gf-hit"
              aria-expanded={open}
              aria-label={(open ? "Закрыть " : "Открыть ") + label + ", " + count}
              onClick={() => {
                setMenuOpen(false)
                setOpen(!open)
              }}
            />
            <div className="gf-label">
              <span className="gf-title">{label}</span>
              <span className="gf-meta" key={metaLine}>
                {metaLine}
              </span>
            </div>
          </div>

          {/* the contents: after the glass in tab order, beneath it on screen */}
          <div ref={filesRef} className="gf-files" role="list" aria-label={label}>
            {visible.map((file, v) => {
              const id = ids.current[start + v]
              const slot = fanSlot(v, visible.length)
              const jitter = rng(hashString(file.name) + id)
              const picture = !!(file.art || file.image)
              const inner = (
                <>
                  {picture ? (
                    file.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="gf-sheet-art" src={file.image} alt="" width={SHEET_W} height={SHEET_H} draggable={false} />
                    ) : (
                      <ArtCanvas
                        className="gf-sheet-art"
                        art={file.art as ArtPreset | ArtRecipe}
                        seed={hashString(file.name) % 997}
                        w={SHEET_W}
                        h={SHEET_H}
                        density={Math.min(density, 1.25)}
                        priority={1}
                      />
                    )
                  ) : (
                    <span className="gf-lines" aria-hidden="true">
                      <i style={{ width: "86%" }} />
                      <i style={{ width: "92%" }} />
                      <i style={{ width: "64%" }} />
                      <i style={{ width: "88%" }} />
                      <i style={{ width: "42%" }} />
                    </span>
                  )}
                  <span className="gf-sheet-head">
                    <span className="gf-sheet-name">{file.name}</span>
                    {file.meta ? <span className="gf-sheet-meta">{file.meta}</span> : null}
                  </span>
                </>
              )
              const common = {
                className: "gf-sheet" + (picture ? " gf-sheet--art" : "") + (id === dropped ? " gf-sheet--drop" : ""),
                style: {
                  "--gf-slot": slot,
                  "--gf-depth": visible.length - 1 - v,
                  "--gf-jx": ((jitter() - 0.5) * 10).toFixed(2) + "px",
                  "--gf-jr": ((jitter() - 0.5) * 3.2).toFixed(2) + "deg",
                  zIndex: v + 1,
                } as React.CSSProperties,
                onAnimationEnd: id === dropped ? () => setDropped(null) : undefined,
              }
              return (
                <div key={id} role="listitem" className="gf-sheet-slot">
                  {file.href ? (
                    <a {...common} href={file.href} onClick={() => onFileSelect?.(file, start + v)}>
                      {inner}
                    </a>
                  ) : (
                    <button {...common} type="button" onClick={() => onFileSelect?.(file, start + v)}>
                      {inner}
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          {action !== "none" ? (
            <button
              ref={keyRef}
              type="button"
              className={"gf-key gf-key--" + action}
              aria-label={action === "add" ? "Добавить в " + label : "Меню " + label}
              aria-haspopup={action === "more" ? "menu" : undefined}
              aria-expanded={action === "more" ? menuOpen : undefined}
              aria-controls={action === "more" ? "gf-menu-" + uid : undefined}
              onClick={() => (action === "add" ? addFile() : setMenuOpen((m) => !m))}
            >
              {action === "add" ? (
                <svg key={bump} className="gf-glyph gf-glyph--plus" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 4.5v15M4.5 12h15" />
                </svg>
              ) : (
                <svg className="gf-glyph gf-glyph--more" viewBox="0 0 30 12" aria-hidden="true">
                  <rect x="1" y="1.5" width="8" height="9" rx="3.4" />
                  <rect x="11" y="1.5" width="8" height="9" rx="3.4" />
                  <rect x="21" y="1.5" width="8" height="9" rx="3.4" />
                </svg>
              )}
            </button>
          ) : null}

          {action === "more" ? (
            <div
              ref={menuRef}
              id={"gf-menu-" + uid}
              role="menu"
              aria-label={label}
              className="gf-menu"
              data-open={menuOpen || undefined}
              onKeyDown={onMenuKey}
            >
              {menuItems.map((item, i) => (
                <button
                  key={item.label + i}
                  type="button"
                  role="menuitem"
                  tabIndex={menuOpen ? -1 : undefined}
                  disabled={!menuOpen}
                  className={"gf-menu-item" + (item.danger ? " gf-menu-item--danger" : "")}
                  onClick={() => {
                    setMenuOpen(false)
                    keyRef.current?.focus()
                    item.onSelect?.()
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

const GF_CSS = `
.gf-root {
  --gf-px: 0;
  --gf-py: 0;
  --gf-ease: cubic-bezier(.2, .8, .2, 1);
  --gf-spring: cubic-bezier(.34, 1.36, .5, 1);
  --gf-hinge: 0deg;
  --gf-lift: 42px;
  --gf-spread: 0px;
  --gf-fan: 0deg;
  --gf-stack: 15px;
  --gf-ink: #141416;
  --gf-ink-soft: rgba(20, 20, 22, .55);
  position: relative;
  display: inline-block;
  flex: none;
  vertical-align: top;
  font-family: ui-sans-serif, system-ui, -apple-system, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
  isolation: isolate;
}
.gf-root[data-tone="dark"] { --gf-ink: #f5f5f7; --gf-ink-soft: rgba(245, 245, 247, .58); }
.gf-root:hover, .gf-root:focus-within { --gf-hinge: -11deg; --gf-lift: -34px; --gf-spread: 8px; --gf-fan: 1.4deg; --gf-stack: 10px; }
.gf-root[data-open] { --gf-hinge: -24deg; --gf-lift: -96px; --gf-spread: 40px; --gf-fan: 5deg; --gf-stack: 30px; }

.gf-stage {
  position: absolute;
  left: 0;
  top: 0;
  width: 340px;
  height: 272px;
  transform-origin: 0 0;
}
.gf-tilt {
  position: absolute;
  inset: 0;
  transform: perspective(1400px) rotateX(calc(var(--gf-py) * -3deg)) rotateY(calc(var(--gf-px) * 4deg));
  transition: transform .9s var(--gf-ease);
}

.gf-shadow {
  position: absolute;
  left: 18px;
  right: 18px;
  bottom: -6px;
  height: 60px;
  border-radius: 40px;
  background: rgba(16, 18, 24, .34);
  filter: blur(22px);
  transform: translateX(calc(var(--gf-px) * -8px));
  transition: transform .9s var(--gf-ease), opacity .9s var(--gf-ease);
}
.gf-root[data-tone="dark"] .gf-shadow { background: rgba(0, 0, 0, .62); }

.gf-back {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: linear-gradient(180deg, #f3f3f4 0%, #e3e3e6 100%);
}
.gf-root[data-tone="dark"] .gf-back { background: linear-gradient(180deg, #2a2a2e 0%, #121214 100%); }
.gf-art {
  position: absolute;
  left: -12px;
  top: -12px;
  max-width: none;
  object-fit: cover;
  transform: translate(calc(var(--gf-px) * -7px), calc(var(--gf-py) * -6px)) scale(1.02);
  transition: transform 1.1s var(--gf-ease), opacity 1.2s var(--gf-ease), filter 1.2s var(--gf-ease);
}
canvas.gf-art { opacity: 0; filter: blur(14px) saturate(.6); }
canvas.gf-art[data-ready] { opacity: 1; filter: none; }
.gf-back-sheen {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, .22) 0%, rgba(255, 255, 255, 0) 22%),
    radial-gradient(120% 80% at 80% 0%, rgba(255, 255, 255, .16), rgba(255, 255, 255, 0) 60%);
  pointer-events: none;
}

.gf-rim {
  position: absolute;
  left: 0;
  top: 0;
  max-width: none;
  overflow: visible;
  pointer-events: none;
  fill: none;
}
.gf-back-rim { width: 340px; height: 272px; }
.gf-back-rim path { stroke: rgba(255, 255, 255, .45); stroke-width: 1; }
.gf-root[data-tone="dark"] .gf-back-rim path { stroke: rgba(255, 255, 255, .16); }

/* ---- files ---------------------------------------------------------------- */
.gf-files {
  position: absolute;
  inset: 0;
  z-index: 5;
  pointer-events: none;
  /* nothing hangs out of the bottom of the pocket, however tall the stack */
  clip-path: inset(-400px -400px 10px -400px);
}
.gf-sheet-slot { display: contents; }
.gf-sheet {
  all: unset;
  box-sizing: border-box;
  position: absolute;
  left: 34px;
  top: 96px;
  width: 272px;
  height: 184px;
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  pointer-events: auto;
  background: linear-gradient(180deg, #ffffff 0%, #f2f2f0 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .9),
    0 0 0 .5px rgba(0, 0, 0, .1),
    0 10px 26px -8px rgba(10, 12, 20, .28);
  transform-origin: 50% 100%;
  transform:
    translate(calc(var(--gf-jx) + var(--gf-slot) * var(--gf-spread)), calc(var(--gf-lift) + var(--gf-depth) * var(--gf-stack) * -1))
    rotate(calc(var(--gf-jr) + var(--gf-slot) * var(--gf-fan)));
  transition:
    transform .75s var(--gf-spring) calc(var(--gf-depth) * 40ms),
    box-shadow .4s var(--gf-ease),
    translate .9s var(--gf-ease),
    opacity .9s var(--gf-ease);
}
.gf-root[data-tone="dark"] .gf-sheet { background: linear-gradient(180deg, #2c2c30 0%, #1c1c1f 100%); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .14), 0 0 0 .5px rgba(255, 255, 255, .08), 0 12px 28px -8px rgba(0, 0, 0, .7); }
.gf-sheet--art { background: #1a1a1d; }
.gf-root[data-open] .gf-sheet:hover,
.gf-root[data-open] .gf-sheet:focus-visible {
  transform:
    translate(calc(var(--gf-jx) + var(--gf-slot) * var(--gf-spread)), calc(var(--gf-lift) + var(--gf-depth) * var(--gf-stack) * -1 - 18px))
    rotate(calc(var(--gf-slot) * var(--gf-fan) * .6));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 0 0 .5px rgba(0, 0, 0, .1), 0 22px 40px -12px rgba(10, 12, 20, .42);
  transition-delay: 0s;
}
.gf-sheet:focus-visible { outline: 2px solid #4c8dff; outline-offset: 2px; }
.gf-sheet-art {
  position: absolute;
  left: 0;
  top: 0;
  width: 272px;
  height: 184px;
  max-width: none;
  object-fit: cover;
  transition: opacity .9s var(--gf-ease), filter .9s var(--gf-ease);
}
canvas.gf-sheet-art { opacity: 0; filter: blur(10px); }
canvas.gf-sheet-art[data-ready] { opacity: 1; filter: none; }
.gf-sheet--art::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(180deg, rgba(0, 0, 0, .42) 0%, rgba(0, 0, 0, 0) 34%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .2);
  pointer-events: none;
}
.gf-sheet-head {
  position: absolute;
  left: 14px;
  right: 14px;
  top: 11px;
  z-index: 1;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  white-space: nowrap;
}
.gf-sheet-name {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12.5px;
  font-weight: 560;
  letter-spacing: -.005em;
  color: #18181b;
}
.gf-sheet-meta {
  flex: none;
  font-family: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px;
  letter-spacing: .02em;
  color: rgba(24, 24, 27, .5);
}
.gf-root[data-tone="dark"] .gf-sheet-name, .gf-sheet--art .gf-sheet-name { color: #fafafa; }
.gf-root[data-tone="dark"] .gf-sheet-meta, .gf-sheet--art .gf-sheet-meta { color: rgba(250, 250, 250, .66); }
.gf-lines {
  position: absolute;
  left: 14px;
  right: 14px;
  top: 40px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.gf-lines i {
  display: block;
  height: 5px;
  border-radius: 3px;
  background: rgba(24, 24, 27, .08);
}
.gf-lines i:first-child { height: 9px; margin-bottom: 4px; background: rgba(24, 24, 27, .14); }
.gf-root[data-tone="dark"] .gf-lines i { background: rgba(255, 255, 255, .08); }
.gf-root[data-tone="dark"] .gf-lines i:first-child { background: rgba(255, 255, 255, .16); }

.gf-sheet--drop { animation: gf-drop .85s var(--gf-ease) both; }
@keyframes gf-drop {
  0% { translate: 0 -190px; rotate: -9deg; opacity: 0; }
  35% { opacity: 1; }
  72% { translate: 0 10px; rotate: 1deg; }
  100% { translate: 0 0; rotate: 0deg; opacity: 1; }
}

/* ---- front glass ----------------------------------------------------------- */
.gf-front {
  position: absolute;
  left: 0;
  top: 74px;
  width: 340px;
  height: 198px;
  z-index: 10;
  -webkit-backdrop-filter: blur(22px) saturate(1.5);
  backdrop-filter: blur(22px) saturate(1.5);
  transform-origin: 50% 100%;
  transform: perspective(760px) rotateX(var(--gf-hinge));
  transition: transform .8s var(--gf-spring), translate 1s var(--gf-ease), opacity 1s var(--gf-ease);
}
.gf-front--bump { animation: gf-bump .7s var(--gf-ease) .38s both; }
@keyframes gf-bump {
  0% { scale: 1; }
  35% { scale: 1.018 .975; }
  70% { scale: .996 1.006; }
  100% { scale: 1; }
}
.gf-tint {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, .16) 0%, rgba(255, 255, 255, .5) 42%, rgba(252, 252, 252, .93) 100%);
}
.gf-root[data-tone="dark"] .gf-tint {
  background: linear-gradient(180deg, rgba(18, 18, 20, .18) 0%, rgba(14, 14, 16, .62) 46%, rgba(8, 8, 10, .94) 100%);
}
.gf-spec {
  position: absolute;
  inset: 0;
  background: radial-gradient(260px 200px at calc(50% + var(--gf-px) * 46%) calc(30% + var(--gf-py) * 40%), rgba(255, 255, 255, .5), rgba(255, 255, 255, 0) 70%);
  mix-blend-mode: soft-light;
  opacity: .9;
  transition: background-position .6s var(--gf-ease);
  pointer-events: none;
}
.gf-root[data-tone="dark"] .gf-spec { mix-blend-mode: screen; opacity: .16; }
.gf-front-rim { width: 340px; height: 198px; }
.gf-front-rim path { stroke-width: 2.4; transition: stroke-width .3s var(--gf-ease); }
.gf-root[data-tone="dark"] .gf-front-rim { opacity: .55; }

.gf-hit {
  all: unset;
  position: absolute;
  inset: 0;
  z-index: 1;
  cursor: pointer;
}
.gf-hit:focus-visible ~ .gf-label .gf-title { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; }
.gf-front:has(.gf-hit:focus-visible) .gf-front-rim path { stroke-width: 5; }

.gf-label {
  position: absolute;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 200px;
  pointer-events: none;
  color: var(--gf-ink);
}
.gf-root[data-place="bottom-left"] .gf-label { left: 28px; bottom: 32px; }
.gf-root[data-place="top-left"] .gf-label { left: 28px; top: 34px; }
.gf-root[data-place="top-right"] .gf-label { right: 32px; top: 52px; align-items: flex-start; }
.gf-title {
  font-size: 18px;
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: -.012em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.gf-meta {
  font-family: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  letter-spacing: .03em;
  color: var(--gf-ink-soft);
  white-space: nowrap;
  animation: gf-roll .5s var(--gf-ease) both;
}
@keyframes gf-roll {
  from { opacity: 0; translate: 0 7px; filter: blur(3px); }
  to { opacity: 1; translate: 0 0; filter: blur(0); }
}

/* ---- the key: + or ··· ------------------------------------------------------ */
.gf-key {
  all: unset;
  box-sizing: border-box;
  position: absolute;
  right: 22px;
  bottom: 22px;
  z-index: 12;
  width: 58px;
  height: 58px;
  border-radius: 18px;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: transform .35s var(--gf-spring), box-shadow .35s var(--gf-ease), background .35s var(--gf-ease);
}
.gf-key:hover { transform: translateY(-2px); }
.gf-key:active { transform: translateY(0) scale(.93); transition-duration: .12s; }
.gf-key:focus-visible { outline: 2px solid #4c8dff; outline-offset: 3px; }
.gf-key--add {
  color: #fff;
  background: radial-gradient(120% 90% at 50% 0%, #3a3a3f 0%, #121214 55%, #050506 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .22),
    inset 0 -3px 8px rgba(0, 0, 0, .7),
    0 0 0 1px rgba(0, 0, 0, .75),
    0 14px 22px -8px rgba(0, 0, 0, .55),
    0 3px 6px -2px rgba(0, 0, 0, .35);
}
.gf-root[data-tone="dark"] .gf-key--add {
  color: #111113;
  background: radial-gradient(120% 90% at 50% 0%, #ffffff 0%, #ececee 55%, #d2d2d6 100%);
  box-shadow: inset 0 1px 0 #fff, inset 0 -3px 8px rgba(0, 0, 0, .14), 0 0 0 1px rgba(0, 0, 0, .4), 0 14px 22px -8px rgba(0, 0, 0, .7);
}
.gf-key--more {
  color: #111113;
  background: linear-gradient(180deg, rgba(255, 255, 255, .92) 0%, rgba(226, 226, 230, .82) 100%);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow:
    inset 0 1px 0 #fff,
    inset 0 -2px 4px rgba(0, 0, 0, .06),
    0 0 0 1px rgba(0, 0, 0, .16),
    0 10px 18px -8px rgba(0, 0, 0, .3);
}
.gf-root[data-tone="dark"] .gf-key--more {
  color: #f5f5f7;
  background: linear-gradient(180deg, rgba(255, 255, 255, .16) 0%, rgba(255, 255, 255, .06) 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .22), 0 0 0 1px rgba(255, 255, 255, .1), 0 10px 18px -8px rgba(0, 0, 0, .6);
}
.gf-key--more[aria-expanded="true"] { transform: scale(.96); }
.gf-glyph { display: block; max-width: none; fill: none; stroke: currentColor; stroke-linecap: round; }
.gf-glyph--plus { width: 26px; height: 26px; stroke-width: 1.6; animation: gf-turn .6s var(--gf-spring); }
.gf-glyph--more { width: 30px; height: 12px; stroke-width: 1.7; }
@keyframes gf-turn { from { rotate: -90deg; } to { rotate: 0deg; } }

/* ---- menu ------------------------------------------------------------------- */
.gf-menu {
  position: absolute;
  right: 22px;
  bottom: 90px;
  z-index: 20;
  min-width: 176px;
  padding: 6px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  background: rgba(252, 252, 253, .72);
  -webkit-backdrop-filter: blur(24px) saturate(1.6);
  backdrop-filter: blur(24px) saturate(1.6);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 0 0 .5px rgba(0, 0, 0, .14), 0 24px 48px -16px rgba(10, 12, 20, .4);
  transform-origin: 100% 100%;
  opacity: 0;
  visibility: hidden;
  transform: translateY(6px) scale(.94);
  transition: opacity .2s var(--gf-ease), transform .32s var(--gf-spring), visibility 0s .32s;
}
.gf-menu[data-open] { opacity: 1; visibility: visible; transform: none; transition-delay: 0s; }
.gf-root[data-tone="dark"] .gf-menu { background: rgba(30, 30, 34, .72); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .1), 0 0 0 .5px rgba(255, 255, 255, .1), 0 24px 48px -16px rgba(0, 0, 0, .8); }
.gf-menu-item {
  all: unset;
  box-sizing: border-box;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 13.5px;
  font-weight: 450;
  color: #18181b;
  cursor: pointer;
}
.gf-root[data-tone="dark"] .gf-menu-item { color: #f4f4f5; }
.gf-menu-item:hover, .gf-menu-item:focus-visible { background: rgba(24, 24, 27, .07); }
.gf-root[data-tone="dark"] .gf-menu-item:hover, .gf-root[data-tone="dark"] .gf-menu-item:focus-visible { background: rgba(255, 255, 255, .09); }
.gf-menu-item--danger { color: #d92d20; }
.gf-root[data-tone="dark"] .gf-menu-item--danger { color: #ff6b5e; }

/* ---- entrance: the folder assembles itself ---------------------------------- */
.gf-root:not([data-entered]) .gf-back,
.gf-root:not([data-entered]) .gf-back-rim { translate: 0 22px; opacity: 0; }
.gf-root:not([data-entered]) .gf-sheet { translate: 0 -120px; opacity: 0; }
.gf-root:not([data-entered]) .gf-front { translate: 0 46px; opacity: 0; }
.gf-root:not([data-entered]) .gf-key { opacity: 0; scale: .6; }
.gf-root:not([data-entered]) .gf-shadow { opacity: 0; }
.gf-back, .gf-back-rim { transition: translate 1s var(--gf-ease), opacity .9s var(--gf-ease); }
.gf-root[data-entered] .gf-sheet { transition-delay: calc(var(--gf-depth) * 40ms), 0s, calc(.18s + var(--gf-depth) * 90ms), calc(.18s + var(--gf-depth) * 90ms); }
.gf-root[data-entered] .gf-front { transition-delay: 0s, .42s, .42s; }
.gf-key { transition: transform .35s var(--gf-spring), box-shadow .35s var(--gf-ease), opacity .6s var(--gf-ease) .7s, scale .7s var(--gf-spring) .7s; }

@media (prefers-reduced-motion: reduce) {
  .gf-root *, .gf-root *::before, .gf-root *::after {
    transition-duration: 0s !important;
    transition-delay: 0s !important;
    animation: none !important;
  }
  .gf-tilt { transform: none; }
}
`
```


### life/components/ui/input.tsx

```tsx
import * as React from "react";
import { cn } from "@/lib/utils";

// Размер шрифта 16px — иначе Safari на iPhone приближает страницу при вводе.
const field =
  "h-12 w-full min-w-0 rounded-field border border-transparent bg-surface px-4 text-[16px] text-ink outline-none transition-colors placeholder:text-ink-4 focus-visible:border-line focus-visible:bg-surface-2";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input data-slot="input" className={cn(field, className)} {...props} />;
}

function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        field,
        "select-chevron appearance-none pr-9",
        className,
      )}
      {...props}
    />
  );
}

/** Подпись над полем. */
function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="block px-1 text-caption font-medium text-ink-3">{label}</span>
      {children}
    </label>
  );
}

export { Input, Select, Field };
```


### life/components/ui/line-chart.tsx

```tsx
'use client';
/*
 * Line chart. unstill core library, authored by unstill (Craftwork).
 * Deps: react, motion. No chart library: SVG paths laid out in real pixels from the container's width.
 * One or more series over a shared x axis, with round-step gridlines, a crosshair that glides from point to point and
 * a tooltip that follows it. The lines wipe in the first time the chart is seen. Arrow keys move the crosshair; a
 * hidden table carries the data for screen readers.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

// ── Chart family (identical in every core chart: line-chart, bar-chart, donut-chart, sparkline, metric-card, activity-heatmap) ──
const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(' ');

/** Series colours when the caller passes none: the accent first, then ink steps. Never a rainbow. */
const SERIES = ['var(--lt-accent)', 'var(--lt-ink-2)', 'var(--lt-ink-4)', 'var(--lt-surface-3)'] as const;
const seriesColor = (i: number, own?: string) => own ?? SERIES[i % SERIES.length];

/** Draw-in on first view (900 ms ease-out); the glide of a crosshair, highlight or tooltip (600 / 40); data changes (500 / 36); digits (520 / 40). */
const DRAW = { duration: 0.9, ease: [0.22, 1, 0.36, 1] } as const;
const GLIDE = { type: 'spring', stiffness: 600, damping: 40 } as const;
const SPRING = { type: 'spring', stiffness: 500, damping: 36 } as const;
const ROLL = { type: 'spring', stiffness: 520, damping: 40 } as const;
const NOW = { duration: 0 } as const;

/** The element's inner size, kept current by a ResizeObserver; 0 until it is measured. Charts lay out in real pixels. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((was) => (was.w === el.clientWidth && was.h === el.clientHeight ? was : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return [ref, size] as const;
}

/** True once the element has been on screen: a chart draws in the first time it is seen and never again. */
function useSeen(ref: RefObject<Element | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (seen || !el) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}

/** True in a render where the size changed: geometry then jumps to the new layout instead of springing after it. */
function useResized(w: number, h: number) {
  const was = useRef({ w, h });
  const changed = was.current.w !== w || was.current.h !== h;
  useEffect(() => { was.current = { w, h }; });
  return changed;
}
// ── end of the chart family ──

// ── Chart highlight (identical in line-chart, bar-chart, donut-chart and activity-heatmap) ──
function useControlled<T>(value: T | undefined, fallback: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(fallback);
  const current = value === undefined ? inner : value;
  const set = useCallback((v: T) => { if (value === undefined) setInner(v); onChange?.(v); }, [value, onChange]);
  return [current, set] as const;
}

/** A highlight set by touch stays after the finger lifts; a press outside the plot clears it. */
function useOutsidePress(ref: RefObject<Element | null>, on: boolean, clear: () => void) {
  const live = useRef(clear);
  live.current = clear;
  useEffect(() => {
    if (!on) return;
    const down = (e: PointerEvent) => { if (e.isTrusted && !ref.current?.contains(e.target as Node)) live.current(); };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [ref, on]);
}

/** The plot is one tab stop: 2 px `--lt-focus` ring at 4 px offset, the family focus ring. */
const PLOT_FOCUS = 'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--lt-focus)';
// ── end of the chart highlight ──

// ── Chart tooltip (identical in line-chart, bar-chart and activity-heatmap) ──
interface ChartTipProps {
  /** The anchor point inside the plot, in px. */
  x: number;
  y: number;
  /** The plot's size: the tooltip stays inside its width. */
  width: number;
  height: number;
  /** `top`: centred above the anchor, beside it when there is no room. `side`: beside the anchor, flipped at the edge. */
  side?: 'top' | 'side';
  /** Gap to the anchor. Default 10. */
  gap?: number;
  /** How far the tooltip may rise above the plot before it moves beside the anchor. Default 0. */
  rise?: number;
  reduced: boolean;
  children: ReactNode;
}

/**
 * The look of the core Tooltip (ink panel, 12 px / 500, padding 4 x 8), drawn inside the plot. It fades in 150 ms where
 * it first shows and then glides to each new anchor on 600 / 40. It is `aria-hidden`: a live region speaks the value.
 */
function ChartTip({ x, y, width, height, side = 'top', gap = 10, rise = 0, reduced, children }: ChartTipProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    setBox((was) => (was && was.w === w && was.h === h ? was : { w, h }));
  });
  useEffect(() => { if (box) placed.current = true; }, [box]);
  const fit = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  let left = 0, top = 0;
  if (box) {
    if (side === 'top' && y - box.h - gap >= -rise) {
      left = fit(x - box.w / 2, 0, width - box.w);
      top = y - box.h - gap;
    } else {
      left = x + gap + box.w > width ? x - gap - box.w : x + gap;
      left = fit(left, 0, width - box.w);
      top = fit(y - box.h / 2, 0, height - box.h);
    }
  }
  const fade = { duration: reduced ? 0.08 : 0.15 };
  return (
    <motion.div
      ref={ref}
      aria-hidden
      data-slot="chart-tooltip"
      className="pointer-events-none absolute top-0 left-0 z-10 flex w-max flex-col gap-0.5 rounded-[calc(var(--lt-radius)*0.8)] bg-(--lt-ink) px-2 py-1 text-[12px] leading-4 font-medium whitespace-nowrap text-(--lt-bg) tabular-nums shadow-[0_2px_8px_-2px_rgb(0_0_0/0.3)]"
      style={{ visibility: box ? 'visible' : 'hidden' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, x: Math.round(left), y: Math.round(top) }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={reduced || !placed.current ? { duration: 0, opacity: fade } : { ...GLIDE, opacity: fade }}
    >
      {children}
    </motion.div>
  );
}

/** A series mark inside the tooltip: the series colour with a faint ring, so an ink-coloured series still shows on the ink panel. */
function TipMark({ color }: { color: string }) {
  return <span className="size-1.5 shrink-0 rounded-full shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--lt-bg)_55%,transparent)]" style={{ background: color }} />;
}
// ── end of the chart tooltip ──

// ── Chart axis (identical in line-chart and bar-chart) ──
/** A value axis with round steps (1, 2, 2.5, 5 x 10^n) that covers lo..hi in about `count` steps. */
function niceScale(lo: number, hi: number, count: number) {
  if (!(hi > lo)) hi = lo + 1;
  const raw = (hi - lo) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw - 1e-9) ?? 10) * mag;
  const min = Math.floor(lo / step + 1e-9) * step, max = Math.ceil(hi / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let v = min; v <= max + step / 2; v += step) ticks.push(+v.toFixed(10));
  return { min, max, ticks };
}

const defaultFormat = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** The table a screen reader gets in place of the drawing. It sits in an `sr-only` box: a table itself ignores a 1 px width. */
function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** Legend above a chart with more than one series: a 8 px mark and the name, 13 px `--lt-ink-2`. */
function Legend({ items }: { items: Array<{ name: string; color: string }> }) {
  return (
    <ul data-slot="chart-legend" className="m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0 text-[13px] leading-5 text-(--lt-ink-2)">
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 shrink-0 rounded-[2px] shadow-[inset_0_0_0_1px_var(--lt-line)]" style={{ background: it.color }} />
          {it.name}
        </li>
      ))}
    </ul>
  );
}
// ── end of the chart axis ──

// ── Chart line (identical in line-chart, sparkline and metric-card) ──
/** An SVG path through the points: straight segments, or a monotone cubic that never overshoots a value. */
function linePath(pts: Array<[number, number]>, smooth: boolean) {
  const f = (v: number) => +v.toFixed(2);
  if (!pts.length) return '';
  if (!smooth || pts.length < 3) return `M${pts.map(([x, y]) => `${f(x)},${f(y)}`).join('L')}`;
  const n = pts.length, dx: number[] = [], m: number[] = [], t: number[] = new Array(n);
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i]);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const k = dx[i] / 3;
    d += `C${f(pts[i][0] + k)},${f(pts[i][1] + t[i] * k)},${f(pts[i + 1][0] - k)},${f(pts[i + 1][1] - t[i + 1] * k)},${f(pts[i + 1][0])},${f(pts[i + 1][1])}`;
  }
  return d;
}
// ── end of the chart line ──

export interface LineSeries {
  name: string;
  /** One value per label, oldest first. */
  data: number[];
  /** Any CSS colour. Default: the accent for the first series, then ink steps. */
  color?: string;
  /** A dashed line: a target, a forecast, last year. */
  dashed?: boolean;
}

export interface LineChartProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The x axis: one label per point. Labels that do not fit are thinned out. */
  labels: string[];
  series: LineSeries[];
  /** Height of the plot in px (the axis labels and the legend come on top). Default 240. */
  height?: number;
  /** Formats values in the tooltip, the table and, unless `formatTick` is set, the axis. */
  formatValue?: (value: number) => string;
  formatTick?: (value: number) => string;
  /** About how many steps the value axis has. Default 4. */
  ticks?: number;
  /** Fix the value range; by default it is rounded out from the data. */
  min?: number;
  max?: number;
  /** A soft fill under the first series. Default true. */
  area?: boolean;
  /** `smooth` (default): a monotone curve that never overshoots a value. `linear`: straight segments. */
  curve?: 'smooth' | 'linear';
  /** Show the legend. Default: only with more than one series. */
  legend?: boolean;
  /** The highlighted point (index into `labels`), or null. */
  activeIndex?: number | null;
  defaultActiveIndex?: number | null;
  onActiveIndexChange?: (index: number | null) => void;
  /** Accessible name of the chart, also the caption of the hidden table. Default "Line chart". */
  label?: string;
}

export function LineChart({
  labels, series, height = 240, formatValue = defaultFormat, formatTick, ticks = 4, min, max, area = true, curve = 'smooth', legend,
  activeIndex, defaultActiveIndex = null, onActiveIndexChange, label = 'Line chart', className, ref, ...rest
}: LineChartProps) {
  const reduced = !!useReducedMotion();
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const root = useRef<HTMLDivElement | null>(null);
  const seen = useSeen(root);
  const [plot, size] = useSize<HTMLDivElement>();
  const W = size.w, H = height;
  const resized = useResized(W, H);
  const [active, setActiveRaw] = useControlled<number | null>(activeIndex, defaultActiveIndex, onActiveIndexChange);
  const setActive = (i: number | null) => { if (i !== active) setActiveRaw(i); };
  useOutsidePress(plot, active != null, () => setActive(null));

  const n = labels.length;
  const all = series.flatMap((s) => s.data).filter((v) => Number.isFinite(v));
  const scale = niceScale(min ?? (all.length ? Math.min(...all) : 0), max ?? (all.length ? Math.max(...all) : 1), ticks);
  const X = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const Y = (v: number) => (1 - (v - scale.min) / (scale.max - scale.min)) * H;
  const tick = formatTick ?? formatValue;
  const colors = series.map((s, i) => seriesColor(i, s.color));
  const at = active != null && active >= 0 && active < n ? active : null;

  // x labels: as many as fit, evenly spaced from the first
  const labelW = Math.max(...labels.map((l) => l.length), 1) * 7 + 20;
  const every = W > 0 ? Math.max(1, Math.ceil((n - 1) / Math.max(1, Math.floor(W / labelW) - 1))) : n;

  const pick = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!n) return;
    const r = e.currentTarget.getBoundingClientRect();
    setActive(Math.min(n - 1, Math.max(0, n <= 1 ? 0 : Math.round(((e.clientX - r.left) / r.width) * (n - 1)))));
  };
  const keyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!n) return;
    const to = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? (at == null ? n - 1 : Math.min(n - 1, at + 1))
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? (at == null ? n - 1 : Math.max(0, at - 1))
      : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : e.key === 'Escape' ? null : undefined;
    if (to === undefined) return;
    e.preventDefault();
    setActive(to);
  };

  const move = reduced || resized ? NOW : SPRING;
  const glide = reduced || resized ? { duration: 0, opacity: { duration: 0.1 } } : { ...GLIDE, opacity: { duration: 0.15 } };
  const showLegend = legend ?? series.length > 1;

  return (
    <div
      data-slot="line-chart"
      {...rest}
      ref={(el) => { root.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      className={cx('flex w-full min-w-0 flex-col gap-3 font-[inherit] text-(--lt-ink)', className)}
    >
      {showLegend && <Legend items={series.map((s, i) => ({ name: s.name, color: colors[i] }))} />}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5">
        <div aria-hidden data-slot="chart-y-axis" className="grid text-[12px] leading-4 text-(--lt-ink-3) tabular-nums" style={{ height: H }}>
          {scale.ticks.map((t) => (
            <span key={t} className="[grid-area:1/1] self-start justify-self-end whitespace-nowrap" style={{ transform: `translateY(${Math.round(Y(t)) - 8}px)` }}>{tick(t)}</span>
          ))}
        </div>
        <div
          ref={plot}
          role="group"
          aria-roledescription="chart"
          aria-label={`${label}. Use the arrow keys to move between points.`}
          tabIndex={0}
          data-slot="chart-plot"
          className={cx('relative min-w-0 touch-pan-y rounded-[2px] select-none', PLOT_FOCUS)}
          style={{ height: H }}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(null); }}
          onKeyDown={keyDown}
          onFocus={(e) => { if (at == null && n && e.currentTarget.matches(':focus-visible')) setActive(n - 1); }}
          onBlur={() => setActive(null)}
        >
          {scale.ticks.map((t) => (
            <span key={t} aria-hidden className={cx('pointer-events-none absolute inset-x-0 h-px', t === scale.min ? 'bg-(--lt-line-2)' : 'bg-(--lt-line)')} style={{ top: Math.round(Y(t)) }} />
          ))}
          {W > 0 && (
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden className="pointer-events-none absolute inset-0 block overflow-visible">
              <defs>
                <clipPath id={`${id}c`}>
                  <motion.rect x={-6} y={-6} height={H + 12} initial={reduced ? false : { width: 0 }} animate={{ width: seen || reduced ? W + 12 : 0 }} transition={reduced || resized ? NOW : DRAW} />
                </clipPath>
                <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" style={{ stopColor: colors[0], stopOpacity: 0.1 }} />
                  <stop offset="1" style={{ stopColor: colors[0], stopOpacity: 0 }} />
                </linearGradient>
              </defs>
              <g clipPath={`url(#${id}c)`}>
                {/* later series first, so the first series is drawn on top */}
                {series.map((s, si) => ({ s, si })).reverse().map(({ s, si }) => {
                  const pts = s.data.slice(0, n).map((v, i) => [X(i), Y(v)] as [number, number]);
                  if (!pts.length) return null;
                  const d = linePath(pts, curve === 'smooth');
                  return (
                    // keyed by length: a line morphs only into a line with the same number of points
                    <g key={`${si}-${pts.length}`}>
                      {area && si === 0 && <motion.path initial={false} animate={{ d: `${d}L${+pts[pts.length - 1][0].toFixed(2)},${H}L${+pts[0][0].toFixed(2)},${H}Z` }} transition={move} fill={`url(#${id}g)`} />}
                      <motion.path initial={false} animate={{ d }} transition={move} fill="none" strokeWidth={si === 0 ? 2 : 1.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s.dashed ? '3 5' : undefined} style={{ stroke: colors[si] }} />
                    </g>
                  );
                })}
              </g>
            </svg>
          )}
          <AnimatePresence>
            {at != null && W > 0 && (
              <motion.span key="crosshair" aria-hidden data-slot="chart-crosshair" className="pointer-events-none absolute top-0 left-0 w-px bg-(--lt-ink-4)" style={{ height: H }} initial={{ opacity: 0, x: Math.round(X(at)) }} animate={{ opacity: 1, x: Math.round(X(at)) }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={glide} />
            )}
            {at != null && W > 0 && series.map((s, si) => Number.isFinite(s.data[at]) && (
              <motion.span key={`dot${si}`} aria-hidden className="pointer-events-none absolute top-0 left-0 -mt-[4.5px] -ml-[4px] size-[9px] rounded-full shadow-[0_0_0_2px_var(--lt-bg)]" style={{ background: colors[si] }} initial={{ opacity: 0, x: X(at), y: Y(s.data[at]) }} animate={{ opacity: 1, x: X(at), y: Y(s.data[at]) }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={glide} />
            ))}
            {at != null && W > 0 && (
              <ChartTip key="tip" x={X(at)} y={Y(series[0]?.data[at] ?? scale.min)} width={W} height={H} side="side" gap={14} reduced={reduced}>
                <span className="opacity-60">{labels[at]}</span>
                {series.map((s, si) => Number.isFinite(s.data[at]) && (
                  <span key={si} className="flex items-center gap-1.5">
                    {series.length > 1 && <TipMark color={colors[si]} />}
                    {series.length > 1 && <span className="mr-2 opacity-80">{s.name}</span>}
                    <span className="ml-auto">{formatValue(s.data[at])}</span>
                  </span>
                ))}
              </ChartTip>
            )}
          </AnimatePresence>
        </div>
        <span />
        <div aria-hidden data-slot="chart-x-axis" className="relative h-6 text-[12px] leading-4 text-(--lt-ink-3) tabular-nums">
          {W > 0 && labels.map((l, i) => {
            if (i % every !== 0) return null;
            const edge = i === 0 ? 'start' : X(i) + labelW / 2 > W ? 'end' : 'mid';
            if (edge === 'end' && i !== n - 1) return null;
            return (
              <span key={i} className="absolute top-2 whitespace-nowrap" style={edge === 'end' ? { right: 0 } : { left: X(i), transform: edge === 'mid' ? 'translateX(-50%)' : undefined }}>{l}</span>
            );
          })}
        </div>
      </div>
      <span className="sr-only" aria-live="polite">
        {at != null ? `${labels[at]}: ${series.map((s) => `${series.length > 1 ? `${s.name} ` : ''}${Number.isFinite(s.data[at]) ? formatValue(s.data[at]) : 'no value'}`).join(', ')}` : ''}
      </span>
      <DataTable caption={label} head={['', ...series.map((s) => s.name)]} rows={labels.map((l, i) => [l, ...series.map((s) => (Number.isFinite(s.data[i]) ? formatValue(s.data[i]) : ''))])} />
    </div>
  );
}

export default LineChart;
```


### life/components/ui/money.tsx

```tsx
import { cn } from "@/lib/utils";
import { moneyParts, type CentsMode } from "@/lib/money";

/**
 * Сумма в стиле AYRA: рубли крупно и плотно, копейки и знак валюты — мельче и тише.
 * size: xl — главный баланс; l — крупные показатели; m — плитки; body — списки.
 * sign: показать «+» у положительных (для доходов и разницы).
 */
export function Money({
  value,
  currency = "₽",
  size = "body",
  sign = false,
  cents = "auto",
  className,
}: {
  value: number;
  currency?: string;
  size?: "xl" | "l" | "m" | "body" | "sub";
  sign?: boolean;
  cents?: CentsMode;
  className?: string;
}) {
  const p = moneyParts(value, cents);
  const cls = {
    xl: "text-money-xl font-bold",
    l: "text-money-l font-bold",
    m: "text-money-m font-bold",
    body: "text-body font-semibold",
    sub: "text-sub font-semibold",
  }[size];
  const small = size === "xl" || size === "l" ? "text-[0.5em] font-semibold" : size === "m" ? "text-[0.66em] font-semibold" : "";
  return (
    <span className={cn("num inline-flex items-baseline whitespace-nowrap", cls, className)}>
      {p.sign || (sign && !p.zero ? "+" : "")}
      {p.int}
      {p.frac ? <span className={cn(small, "text-ink-3")}>,{p.frac}</span> : null}
      <span className={cn(small || "font-medium", "ml-[0.18em] text-ink-3")}>{currency}</span>
    </span>
  );
}
```


### life/components/ui/progress.tsx

```tsx
import { cn } from "@/lib/utils";

/** Полоса прогресса: тонкая, белая на поверхности. over — перерасход (полоса светло-серая со штриховкой). */
function Progress({ value, className, over, color }: { value: number; className?: string; over?: boolean; color?: string; tone?: string }) {
  const v = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(v)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-2", className)}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out)]",
          over ? "bg-[repeating-linear-gradient(135deg,#f5f5f5_0_4px,#9a9a9a_4px_8px)]" : "bg-ink",
        )}
        style={{ width: `${v}%`, ...(color && !over ? { background: color } : null) }}
      />
    </div>
  );
}

export { Progress };
```


### life/components/ui/segmented.tsx

```tsx
"use client";

import { cn } from "@/lib/utils";

/**
 * Переключатель AYRA.
 * box — основной (вкладки внутри экрана): дорожка и плавно переезжающий «бегунок».
 * pills — фильтры-чипсы: активный белый, остальные на поверхности. Листаются вбок, если не влезают.
 */
function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  variant = "box",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  className?: string;
  variant?: "box" | "pills";
}) {
  const i = Math.max(0, options.findIndex((o) => o.value === value));
  if (variant === "pills")
    return (
      <div role="tablist" className={cn("no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1", className)} data-no-swipe>
        {options.map((o) => (
          <button
            key={o.value}
            role="tab"
            type="button"
            aria-selected={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-9 shrink-0 rounded-full px-4 text-sub font-semibold transition-colors duration-150",
              value === o.value ? "bg-ink text-bg" : "bg-surface text-ink-3 active:bg-surface-2",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    );
  return (
    <div role="tablist" className={cn("relative grid h-11 rounded-[14px] bg-bg-2 p-1", className)} style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-[10px] bg-surface-2 shadow-[0_1px_2px_rgba(0,0,0,.4)] transition-transform duration-300 ease-[var(--ease-out)] motion-reduce:transition-none"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${i * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("relative z-10 rounded-[10px] text-sub font-semibold transition-colors duration-200", value === o.value ? "text-ink" : "text-ink-3")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export { Segmented };
```


### life/components/ui/sheet.tsx

```tsx
"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Нижняя шторка AYRA: выезжает снизу, радиус 28, ручка сверху. Закрывается крестиком, тапом по фону, Esc. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  // Портал в <body>: шторка всегда поверх всего, даже нижнего меню.
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Закрыть" className="sheet-backdrop absolute inset-0 bg-black/70" onClick={onClose} />
      <div
        className={cn(
          "sheet-panel relative max-h-[90svh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-sheet border-t border-line-soft bg-bg-2 px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-2",
          className,
        )}
      >
        <div aria-hidden className="mx-auto mb-3 h-1 w-9 rounded-full bg-surface-2" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="truncate text-title font-bold">{title}</h2>
          <button aria-label="Закрыть" onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-full bg-surface active:bg-surface-2">
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
```


### life/components/ui/sparkline.tsx

```tsx
'use client';
/*
 * Sparkline. unstill core library, authored by unstill (Craftwork).
 * Deps: react, motion.
 * A tiny trend, as a line or as bars, with the last point marked. It is sized in real pixels (96 x 28 by default, or
 * the width of its cell), wipes in the first time it is seen, and springs to new data when the numbers change.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type RefObject } from 'react';
import { motion, useReducedMotion } from 'motion/react';

// ── Chart family (identical in every core chart: line-chart, bar-chart, donut-chart, sparkline, metric-card, activity-heatmap) ──
const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(' ');

/** Series colours when the caller passes none: the accent first, then ink steps. Never a rainbow. */
const SERIES = ['var(--lt-accent)', 'var(--lt-ink-2)', 'var(--lt-ink-4)', 'var(--lt-surface-3)'] as const;
const seriesColor = (i: number, own?: string) => own ?? SERIES[i % SERIES.length];

/** Draw-in on first view (900 ms ease-out); the glide of a crosshair, highlight or tooltip (600 / 40); data changes (500 / 36); digits (520 / 40). */
const DRAW = { duration: 0.9, ease: [0.22, 1, 0.36, 1] } as const;
const GLIDE = { type: 'spring', stiffness: 600, damping: 40 } as const;
const SPRING = { type: 'spring', stiffness: 500, damping: 36 } as const;
const ROLL = { type: 'spring', stiffness: 520, damping: 40 } as const;
const NOW = { duration: 0 } as const;

/** The element's inner size, kept current by a ResizeObserver; 0 until it is measured. Charts lay out in real pixels. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((was) => (was.w === el.clientWidth && was.h === el.clientHeight ? was : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  return [ref, size] as const;
}

/** True once the element has been on screen: a chart draws in the first time it is seen and never again. */
function useSeen(ref: RefObject<Element | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (seen || !el) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, seen]);
  return seen;
}

/** True in a render where the size changed: geometry then jumps to the new layout instead of springing after it. */
function useResized(w: number, h: number) {
  const was = useRef({ w, h });
  const changed = was.current.w !== w || was.current.h !== h;
  useEffect(() => { was.current = { w, h }; });
  return changed;
}
// ── end of the chart family ──

// ── Chart line (identical in line-chart, sparkline and metric-card) ──
/** An SVG path through the points: straight segments, or a monotone cubic that never overshoots a value. */
function linePath(pts: Array<[number, number]>, smooth: boolean) {
  const f = (v: number) => +v.toFixed(2);
  if (!pts.length) return '';
  if (!smooth || pts.length < 3) return `M${pts.map(([x, y]) => `${f(x)},${f(y)}`).join('L')}`;
  const n = pts.length, dx: number[] = [], m: number[] = [], t: number[] = new Array(n);
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i]);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const k = dx[i] / 3;
    d += `C${f(pts[i][0] + k)},${f(pts[i][1] + t[i] * k)},${f(pts[i + 1][0] - k)},${f(pts[i + 1][1] - t[i + 1] * k)},${f(pts[i + 1][0])},${f(pts[i + 1][1])}`;
  }
  return d;
}
// ── end of the chart line ──

// ── Sparkline core (identical in sparkline and metric-card) ──
interface SparkProps {
  data: number[];
  type: 'line' | 'bar';
  w: number;
  h: number;
  color: string;
  area: boolean;
  lastPoint: boolean;
  min?: number;
  max?: number;
  /** Seen on screen: the drawing wipes in from the left once. */
  seen: boolean;
  reduced: boolean;
}

/** The drawing itself, in real pixels. A change of data springs the line and the last point to their new place (500 / 36). */
function Spark({ data, type, w, h, color, area, lastPoint, min, max, seen, reduced }: SparkProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const resized = useResized(w, h);
  const n = data.length;
  if (!n || w <= 0 || h <= 0) return null;
  const bar = type === 'bar';
  const P = bar ? 0 : 3; // room for the last point and its ring
  const lo = min ?? (bar ? Math.min(0, ...data) : Math.min(...data));
  const hi = max ?? (bar ? Math.max(0, ...data) : Math.max(...data));
  const X = (i: number) => (n === 1 ? w / 2 : P + (i / (n - 1)) * (w - 2 * P));
  const Y = (v: number) => (hi === lo ? h / 2 : P + (1 - (v - lo) / (hi - lo)) * (h - 2 * P));
  const move = reduced || resized ? NOW : SPRING;
  const wipe = (
    <clipPath id={`${id}c`}>
      <motion.rect x={-4} y={-4} height={h + 8} initial={reduced ? false : { width: 0 }} animate={{ width: seen || reduced ? w + 8 : 0 }} transition={reduced || resized ? NOW : DRAW} />
    </clipPath>
  );
  if (bar) {
    const gap = n > 24 ? 1 : w / n > 16 ? 4 : 2, bw = Math.max(1, (w - gap * (n - 1)) / n), zero = Y(Math.min(Math.max(0, lo), hi));
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden className="block overflow-visible">
        <defs>{wipe}</defs>
        <g clipPath={`url(#${id}c)`}>
          {data.map((v, i) => {
            const y = Math.min(Y(v), zero), bh = Math.max(1, Math.abs(Y(v) - zero));
            return <motion.rect key={i} x={+(i * (bw + gap)).toFixed(2)} width={+bw.toFixed(2)} rx={Math.min(1.5, bw / 2)} initial={false} animate={{ y, height: bh }} transition={move} style={{ fill: lastPoint && i === n - 1 ? color : 'var(--lt-ink-4)' }} />;
          })}
        </g>
      </svg>
    );
  }
  const pts = data.map((v, i) => [X(i), Y(v)] as [number, number]);
  const d = linePath(pts, true);
  const last = pts[n - 1];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden className="block overflow-visible">
      <defs>
        {wipe}
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: color, stopOpacity: 0.16 }} />
          <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      {/* keyed by length: a line morphs only into a line with the same number of points */}
      <g key={n} clipPath={`url(#${id}c)`}>
        {area && <motion.path initial={false} animate={{ d: `${d}L${+last[0].toFixed(2)},${h}L${+pts[0][0].toFixed(2)},${h}Z` }} transition={move} fill={`url(#${id}g)`} />}
        <motion.path initial={false} animate={{ d }} transition={move} fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: color }} />
      </g>
      {lastPoint && (
        <motion.circle
          r={2.5}
          strokeWidth={1.5}
          style={{ fill: color, stroke: 'var(--lt-bg)' }}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ cx: last[0], cy: last[1], opacity: seen || reduced ? 1 : 0 }}
          transition={reduced || resized ? NOW : { ...SPRING, opacity: { duration: 0.2, delay: 0.65 } }}
        />
      )}
    </svg>
  );
}
// ── end of the sparkline core ──

export interface SparklineProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The values, oldest first. */
  data: number[];
  /** `line` (default) or `bar`. */
  type?: 'line' | 'bar';
  /** Width in px, or `fill` to take the width of the parent (a table cell, a card). Default 96. */
  width?: number | 'fill';
  /** Height in px. Default 28. */
  height?: number;
  /** A soft fill under the line. */
  area?: boolean;
  /** Mark the last value: a dot on the line, the accent on the last bar. Default true. */
  lastPoint?: boolean;
  /** Any CSS colour. Default `var(--lt-accent)`. */
  color?: string;
  /** Fix the value range (several sparklines in one column then share a scale). */
  min?: number;
  max?: number;
  /** Formats the numbers in the generated accessible name. */
  formatValue?: (value: number) => string;
  /** Accessible name. Default: a sentence with the first, last, lowest and highest value. */
  label?: string;
}

export function Sparkline({ data, type = 'line', width = 96, height = 28, area = false, lastPoint = true, color, min, max, formatValue = (v) => v.toLocaleString('en-US', { maximumFractionDigits: 2 }), label, className, style, ref, ...rest }: SparklineProps) {
  const reduced = !!useReducedMotion();
  const [box, size] = useSize<HTMLSpanElement>();
  const seen = useSeen(box);
  const fill = width === 'fill';
  const w = fill ? size.w : width;
  const name = label ?? (data.length
    ? `Trend over ${data.length} points: from ${formatValue(data[0])} to ${formatValue(data[data.length - 1])}, low ${formatValue(Math.min(...data))}, high ${formatValue(Math.max(...data))}`
    : 'No data');
  return (
    <span
      role="img"
      aria-label={name}
      data-slot="sparkline"
      data-type={type}
      {...rest}
      ref={(el) => { box.current = el; if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      className={cx('align-middle leading-none', fill ? 'block w-full min-w-0' : 'inline-block shrink-0', className)}
      style={{ ...style, width: fill ? undefined : width, height }}
    >
      <Spark data={data} type={type} w={w} h={height} color={color ?? seriesColor(0)} area={area} lastPoint={lastPoint} min={min} max={max} seen={seen} reduced={reduced} />
    </span>
  );
}

export default Sparkline;
```


### life/components/ui/switch.tsx

```tsx
"use client";

import { cn } from "@/lib/utils";

/** Переключатель «вкл/выкл» в стиле iOS, монохромный: включён — белый с чёрной ручкой. */
export function Switch({ on, onChange, label, className }: { on: boolean; onChange: (v: boolean) => void; label: string; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn("relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200", on ? "bg-ink" : "bg-surface-2", className)}
    >
      <span
        className={cn(
          "absolute top-[2px] left-[2px] size-[27px] rounded-full shadow-[0_2px_4px_rgba(0,0,0,.35)] transition-transform duration-200 ease-[var(--ease-out)]",
          on ? "translate-x-[20px] bg-bg" : "bg-ink",
        )}
      />
    </button>
  );
}

/** Строка настройки: заголовок, пояснение и переключатель справа. */
export function SettingRow({ title, text, on, onChange }: { title: string; text?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-headline font-semibold">{title}</p>
        {text ? <p className="mt-0.5 text-sub text-ink-3">{text}</p> : null}
      </div>
      <Switch on={on} onChange={onChange} label={title} />
    </div>
  );
}
```


### life/docs/AI.md

```markdown
# Помощник AYRA и искусственный интеллект

## Как работает сейчас — командный режим (без ИИ)

- Экран «Помощник» (`/assistant/`) понимает вопросы о деньгах по ключевым словам: траты по категориям и периодам, доходы, баланс, платежи, дневной лимит, прогноз, копилки, сравнение месяцев, крупные траты.
- Ответы считаются **детерминированно** функциями `lib/finance.ts`, `lib/analytics.ts`: те же цифры, что на экранах. У каждого ответа есть «Как посчитано».
- Работает офлайн, бесплатно, данные не покидают телефон.
- Если вопрос не понят, помощник прямо говорит об этом. Ответов-заглушек, изображающих ИИ, нет.

Код: `lib/intelligence.ts` (разбор вопроса и ответ), `lib/ai.ts` (адаптер).

## Как подключить настоящий ИИ (позже, по желанию)

1. **Нужен сервер-посредник.** Ключ API языковой модели нельзя хранить в приложении: оно открыто в браузере, и ключ увидит любой. Подойдёт бесплатный тариф Cloudflare Workers.
2. **Оплата.** Запросы к языковым моделям (Claude, GPT и др.) **платные** — оплачиваются по количеству текста. Нужна карта и аккаунт у провайдера.
3. **Что отправлять.** Только вопрос и готовые цифры из командного режима (`facts`). Не весь список операций.
4. **Где включается.** `remoteProvider(endpoint)` в `lib/ai.ts` уже умеет: отправить `{ question, facts }`, получить `{ text }`. При ошибке он возвращается к командному режиму. Останется добавить поле «Адрес сервера» в настройках и выбрать провайдера в `currentProvider()`.
5. **Правило.** Цифры в ответе берутся из расчётов приложения; модель только формулирует ответ человеческим языком.
```


### life/docs/AUDIT-2.0.md

```markdown
# AYRA Life 2.0 — Этап 1. Аудит

Дата: 11.12.2026 · Версия: `main` после PR #17 · Проверено на iPhone SE (320 px), iPhone 13 (375/390 px), iPhone Pro Max (430 px) в эмуляции Safari/Chromium.

Код на этом этапе **не менялся**. Ниже — что есть, что плохо и в каком порядке исправлять.

---

## 1. Архитектура

| Слой | Сейчас |
|---|---|
| Стек | Next.js 16 (App Router, статический экспорт `output: export`), React 19, TypeScript, Tailwind CSS v4, motion, recharts, lucide-react |
| Публикация | GitHub Pages: `npm run build:pages` → папка `/life-app` в репозитории |
| Данные | `localStorage` (ключ `ayra-life-v1`), один объект `State`, подписка через `useSyncExternalStore` (`lib/store.ts`). Файлы из папок — в IndexedDB (`lib/files.ts`) |
| Расчёты | `lib/finance.ts` — балансы, копилки, итоги месяца, регулярные платежи |
| Помощник | `lib/assistant.ts` — разбор фраз и советы (без ИИ) |
| Маршруты | `/`, `/operations/`, `/analytics/`, `/plans/` |
| Каркас | `AppShell` — фон из символов, живой свайп между вкладками; `BottomNav` — «жидкое стекло» |

**Сильные стороны:** данные только на устройстве, расчёты собраны в одном модуле, нет сервера (бесплатно), есть резервная копия (JSON), переводы уже не считаются доходом или расходом.

### Компоненты

- **Базовые (ui):** `Card`, `Button`, `Input/Select`, `Sheet`, `Segmented`, `Progress`.
- **Графики:**
  - свои: `DonutChart`, `LineChart`, `Sparkline`, `ActivityHeatmap`;
  - на recharts: `PairBars` (`components/charts.tsx`).
- **Шаблоны-эффекты:** `FluidType` (WebGL-надпись), `GlyphBackground` (анимированный фон), `3d-card-carousel` (карты с видео), `glass-folder-cards` (папки), `liquid-glass-tab-bar`.
- **Финансы:** `TxForm`, `TxRow`, `TxDays`, `MonthNav`, `CategoryIcon` (`components/finance.tsx`); `Accounts`; `Assistant`, `Toast`.

---

## 2. Существующие функции (всё сохраняем)

- **Счета:**
  - карусель карт, создание, переименование, удаление (вместе с операциями);
  - начальный остаток.
- **Операции:**
  - расход, доход, перевод (счёт↔счёт, счёт↔копилка);
  - правка и удаление;
  - поиск, фильтр по типу, группировка по дням.
- **Главная:**
  - капитал;
  - доходы, расходы и разница за месяц;
  - «можно тратить в день»;
  - быстрые действия;
  - «Скоро платить»;
  - последние операции;
  - папки для чеков.
- **Аналитика:**
  - средний расход, прогноз, доля отложенного;
  - кольцо по категориям;
  - сравнение с прошлым месяцем;
  - капитал за год;
  - тепловая карта трат;
  - доходы и расходы за 6 месяцев.
- **Планы:** копилки (цель, срок, пополнить или снять, удалить с возвратом денег), регулярные платежи («Оплатил»), лимиты.
- **Помощник:**
  - запись одной строкой с отменой;
  - 9 типов советов (скрываются на 7 дней);
  - ссылка `?add=` для Siri.
- **Настройки:** валюта, экономия энергии, резервная копия.
- **Прочее:** заставка, иконка, PWA-манифест, режим экономии энергии.

---

## 3. Ошибки (технические и в расчётах)

Проверено скриптами на реальном коде (`lib/finance.ts`, `lib/assistant.ts`, `lib/format.ts`).

| # | Важность | Ошибка | Пример |
|---|---|---|---|
| E1 | 🔴 | **Деньги хранятся дробными числами** — накапливается ошибка | `0,1 + 0,2` → итог месяца `0.30000000000000004` |
| E2 | 🔴 | **Будущие операции попадают в итоги месяца** и в «можно тратить» | доход с датой через 20 дней уже в «Доходах» |
| E3 | 🔴 | **Новый регулярный платёж сразу «просрочен»**, если его день в этом месяце уже прошёл | создали 11-го платёж на 8-е → «просрочено», хотя за декабрь, возможно, уже заплачено |
| E4 | 🔴 | **Помощник берёт первое число, а не сумму** | «iphone 15 за 90000» → 15 ₽; «2 кофе по 150» → 2 ₽; «купил 3 книги 900» → 3 ₽ |
| E5 | 🟠 | Ссылка из Siri записывает операцию **без подтверждения** | ошибка распознавания сразу попадает в данные |
| E6 | 🟠 | **Старые адреса не открываются** (404): `/tasks/`, `/health/`, `/budget/` | закладки и ярлык на экране «Домой» со старым адресом ведут в никуда |
| E7 | 🟠 | Округление при показе: копейки теряются, бывает «−0 ₽» | `fmtMoney(-0.4)` → «−0 ₽»; `1 234,50` → «1 235 ₽» |
| E8 | 🟠 | Знак «+» теряется в ссылке Siri (`?add=+5000`) | становится пробелом → расход вместо дохода |
| E9 | 🟠 | Видео для карт грузятся **со сторонних серверов** (cdn.21st.dev, cloudfront) | без интернета карты пустые, расход трафика, сторонние запросы |
| E10 | 🟡 | `parseNum("1.200,50")` → 1,2 | европейский формат с точкой-разделителем тысяч |
| E11 | 🟡 | «обед -300» → заметка «Обед -» | мусор в названии |
| E12 | 🟡 | Удаление счёта удаляет и переводы в копилки — **копилка «худеет»** | деньги в копилке исчезают вместе со счётом |
| E13 | 🟡 | Импорт копии проверяет только `version`, без проверки содержимого | битый файл может сломать экраны |
| E14 | 🟡 | Мёртвый код: `BarTrend`, `LineTrend`, `Donut` в `charts.tsx`; поля задач и здоровья в `State` без интерфейса (данные храним, но код к ним не нужен) | — |

Консоль: на всех 4 экранах ошибок JavaScript нет (кроме 404 старых адресов и недоступных видео).

### Статус исправлений (обновлено на этапе 5)

| # | Статус | Где исправлено |
|---|---|---|
| E1 | ✅ | Этап 2 — расчёты в копейках (`lib/money.ts`) |
| E2 | ✅ | Этап 3 — балансы и итоги по сегодняшний день |
| E3 | ✅ | Этап 3 — `createdAt` у регулярного платежа |
| E4 | ✅ | Этап 4a — `pickAmount` |
| E5 | ✅ | Этап 4a — шторка «Проверьте запись» |
| E6 | ✅ | Этап 2 — перенаправления |
| E7 | ✅ | Этап 2 — `fmtMoney` / `Money` |
| E8 | ✅ | Этап 4a — `readAddParam` |
| E9 | ✅ | Этап 2 — свои узоры вместо видео |
| E10 | ✅ | Этапы 2 и 4a |
| E11 | ✅ | Этап 4a |
| E12 | ✅ | Этап 4d — `lib/accounts.ts` |
| E13 | ✅ | Этап 5 — `lib/sanitize.ts`, отмена загрузки |
| E14 | ✅ | Этапы 4b и 5 — удалены `BarTrend/LineTrend/Donut`, recharts, неиспользуемые `label.tsx` и копия `liquid-glass-tab-bar.tsx` (оригинал в `templates/`). Поля задач и здоровья **сохранены** в данных — по правилу «не терять пользовательские данные». |

Автотесты: `npm test` (папка `tests/`), 111 проверок.

---

## 4. Проблемы UX

| # | Проблема | Где |
|---|---|---|
| U1 | Главная перегружена: 7 блоков подряд (капитал, помощник, карты, платежи, операции, папки) — ответ «сколько могу потратить» теряется | Главная |
| U2 | «Можно тратить в день» — одна строка; нет «потрачено сегодня», остатка на сегодня, прогноза на конец месяца | Главная |
| U3 | Карусель карт занимает ~40% экрана, а баланс счёта мелкий; листать «вверх-вниз» неочевидно | Главная |
| U4 | Нет фильтров по счёту, категории и диапазону дат | Операции |
| U5 | Быстрый ввод сразу сохраняет; нет шага проверки (требование ТЗ) | Помощник |
| U6 | Помощник — только поле и советы; на вопросы («сколько на еду?») не отвечает | Помощник |
| U7 | У счёта нет типа (карта, наличные, накопительный), своей валюты, истории операций | Счета |
| U8 | Цель копилки нельзя отредактировать (только удалить) | Планы |
| U9 | Регулярный платёж нельзя изменить; нет «будущих разовых расходов» (крупная покупка) | Планы |
| U10 | Период везде только «месяц»; нет недели или произвольных дат | Аналитика |
| U11 | Методика прогноза не объяснена: прогноз линейный и раздувается разовыми тратами (аренда) | Аналитика |
| U12 | На iPhone SE (320 px) кнопки «Расход / Доход / Перевод» и названия категорий обрезаются | Главная, форма |
| U13 | Мелкие цели касания (< 32 px): «Скрыть совет», «Все», «Открыть планы», корзины в планах, кнопка месяца | разные |
| U14 | Нет состояний загрузки и ошибок (только пустые) | везде |
| U15 | Нет тактильного отклика и «живых» цифр при изменении баланса | везде |

---

## 5. Проблемы дизайна

| # | Проблема |
|---|---|
| D1 | **Палитра не совпадает с ТЗ AYRA 2.0**: фон `#000`, карточки полупрозрачные с размытием, текст `#f4f4f2`; токены графиков (`--lt-*`) живут отдельно от основных |
| D2 | **Радиусы не системные**: rounded-md / lg / xl / 2xl / full вперемешку; карточки 12 px (по ТЗ 18–26), кнопки 6–8 px (по ТЗ 14–20) |
| D3 | Шрифт — системный SF Pro; по ТЗ нужен геометрический гротеск. Цифры местами не табличные |
| D4 | Фон из бегущих символов и стеклянное меню — визуальный шум и glassmorphism, которых ТЗ просит избегать; плюс расход батареи |
| D5 | Три разных переключателя (Segmented box, pills, «чипсы» счетов) и три вида плиток (Stat, Mini, InsightRow) |
| D6 | Крупные суммы разного размера на разных экранах (40 px, 30 px, 20 px) — нет единой шкалы для денег |
| D7 | Шрифт 9–11 px в шаблоне карт и подписях осей recharts |
| D8 | График «Доходы и расходы» (recharts) визуально чужой рядом с остальными; плюс +136 КБ кода |
| D9 | Иконки категорий в одинаковых серых кругах — хорошо, но размеры иконок плавают (16 / 18 / 20 px) |

---

## 6. Производительность

| Экран | JS (gzip) |
|---|---|
| Главная | ~280 КБ |
| Операции | ~247 КБ |
| Аналитика | ~389 КБ (recharts) |
| Планы | ~249 КБ |

Тяжёлое: WebGL-надпись и фон из символов (постоянная анимация), 3D-карусель с видео, recharts. Узкие места на старых iPhone — анимации фона и видео.

---

## 7. Что переиспользуем

- **Без изменений логики:** `store`, `finance`, `assistant`, `TxForm`, `Sheet`, `DonutChart`, `LineChart`, `Sparkline`, `ActivityHeatmap`, папки, нижнее меню (логику пружины).
- **Переделываем:**
  - дизайн-токены и базовые компоненты (Card, Button, Input, Segmented, Stat) — один раз, и все экраны подтянутся;
  - `PairBars` — на свой BarChart без recharts.
- **Пересматриваем:** фон из символов, видео карт (заменить локальной графикой).

---

## 8. План работ по этапам

| Этап | Что делаем | Результат |
|---|---|---|
| **2. Дизайн-система** | Токены по ТЗ (#050505/#101010/#151515/#1D1D1D/#F5F5F5/#929292/#292929), шкала шрифтов и денег, радиусы 20/16, отступы; единые Card, Button, Input, Segmented, Stat, Sheet, Empty/Loading/Error; страница-витрина компонентов; исправление E1, E7 (денежная арифметика в копейках) и E6 (старые адреса → редирект) | Все экраны сразу выглядят как один продукт |
| **3. Главная 2.0** | Новая композиция; модуль «Дневной бюджет» (лимит, потрачено сегодня, остаток, дни, платежи, прогноз на конец месяца); счета компактнее; последние операции с датой и счётом; исправление E2, E3 | Ответ на 6 вопросов за пару секунд |
| **4a. Операции** | Фильтры (счёт, категория, даты), быстрый ввод с **проверкой перед сохранением**, исправление E4, E5, E8, E10, E11 | — |
| **4b. Аналитика** | Сравнение периодов, динамика доходов, понятные методики (прогноз без разовых трат), свой BarChart вместо recharts, инсайты на реальных данных | — |
| **4c. Планы** | Редактирование целей и платежей, будущие разовые расходы, крупные покупки | — |
| **4d. Счета** | Тип счёта, валюта, история, экран счёта; E12 | — |
| **4e. AYRA Intelligence** | Экран помощника: команды и вопросы («сколько на еду?», «ближайшие платежи») с ответами из детерминированных расчётов; слой-адаптер для будущего ИИ (без имитации) | — |
| **5–7. Проверка** | Все кнопки и формы, расчёты (автотесты), 320–430 px, клавиатура, safe area, Reduce Motion, консоль, скорость | Отчёт о тестировании |

---

## 9. Решения, которые нужны от вас

1. **Шрифт.** Варианты:
   - (а) оставить системный SF Pro (0 КБ, родной для iPhone);
   - (б) бесплатный геометрический гротеск, например Manrope, Inter Tight или Unbounded для цифр (+30–60 КБ, хранится в проекте).
   - Рекомендация: **Manrope для текста и цифр**.
2. **Фон из бегущих символов.** Рекомендация: заменить спокойной статичной геометрией. Анимированный вариант можно оставить в настройках.
3. **Карты с видео.** Рекомендация: заменить своими монохромными «архитектурными» картами без внешних видео. Так быстрее, работает офлайн и выглядит премиальнее.
4. **Настоящий ИИ.** На этапе 4e делаю архитектуру и бесплатный режим «команд и вопросов». Подключение ИИ — **платно** (оплата за запросы) и требует сервера-посредника. Его можно сделать позже отдельным шагом.
```


### life/docs/REPORT-2.0.md

```markdown
# AYRA Life 2.0 — итоговый отчёт (этап 7)

Дата: 11.12.2026 · Приложение: https://sssdddooo.github.io/ayra/life-app/

Работа шла по этапам, каждый — отдельный PR:

| Этап | Содержание | PR |
|---|---|---|
| 1–2 | Аудит, дизайн-система | #18 |
| 3 | Главная | #19 |
| 4a | Операции и быстрый ввод | #20 |
| 4b | Аналитика | #21 |
| 4d | Счета | #22 |
| 4e | Ассистент | #23 |
| 4c + 5 | Планы, проверка, надёжность | #24 |
| 6 | Скорость | #25 |
| 7 | Итоговая проверка и этот отчёт | #26 |

Подробный аудит с исходным списком проблем — в `docs/AUDIT-2.0.md`, устройство ассистента — в `docs/AI.md`.

---

## 1. Что изменено

### Дизайн
- **Новая палитра.** Единая монохромная палитра по ТЗ:
  - фон `#050505`;
  - поверхности `#101010` / `#151515` / `#1D1D1D`;
  - текст `#F5F5F5` / `#929292`.
- **Единая система размеров.** Одна шкала радиусов (20 / 16), отступов и размеров шрифта. Отдельная шкала для денежных сумм.
- **Шрифт Manrope.** Хранится в проекте, скачивается только нужная часть (кириллица ~14 КБ). Цифры табличные, поэтому не прыгают.
- **Общие компоненты.** Все экраны собраны из одних деталей: Card, Button, Input, Segmented, Stat, Sheet, состояния «пусто / загрузка / ошибка». Витрина компонентов: `/design-system/`.
- **Спокойный фон.** Бегущие символы заменены статичной геометрией. Анимированный фон оставлен как опция «Живой фон» в настройках.
- **Карты счетов без чужих видео.** Вместо видео со сторонних серверов — свои монохромные узоры. Работает без интернета.
- **Удобство на маленьких экранах.** Кнопки не обрезаются на iPhone SE (320 px). Все цели касания не меньше 40 px.

### Главная
- **Новый порядок блоков:**
  1. капитал;
  2. дневной бюджет;
  3. ближайшие платежи;
  4. счета;
  5. последние операции;
  6. папки.
- **Модуль «Сегодня можно потратить»:**
  - лимит на сегодня, сколько уже потрачено и сколько осталось;
  - сколько дней до конца месяца;
  - запланированные платежи и доходы;
  - прогноз на конец месяца;
  - темп трат.
- **Компактный список счетов.** Карусель «Картами» осталась на выбор.
- **Последние операции** показывают дату и счёт.

### Операции
- **Фильтры:** по типу, счёту, категории, диапазону дат и поиску. Выбранные фильтры видны «чипсами», а внизу — итоги по отфильтрованному списку.
- **Быстрый ввод одной строкой с проверкой.** Сначала показывается, что распознано, и только после этого запись сохраняется. Можно нажать «Исправить».
- **Ссылка из Siri (`?add=`)** больше не записывает молча. Сначала открывается окно проверки.
- **Ссылка `?account=ID`** открывает историю одного счёта.

### Аналитика
- **Честное сравнение с прошлым месяцем.** Сравниваются одинаковые дни: 1–11 декабря против 1–11 ноября.
- **Средние значения за прошлые месяцы.**
- **Свой график «Доходы и расходы»** вместо библиотеки recharts (минус ~136 КБ).
- **Карточка «Как посчитано».** Прогноз не раздувается разовыми крупными тратами (больше 5 медиан).
- **Тепловая карта трат** не учитывает будущие операции.

### Планы
- **Копилки.** Цель можно изменить. При удалении можно выбрать, на какой счёт вернуть деньги.
- **Регулярные платежи** можно изменить.
- **Новый раздел «Разовые траты»** — будущие крупные покупки.
- **Лимиты.** Нажатие на лимит открывает его редактирование. Траты считаются по категориям.

### Счета
- **Тип счёта:** карта, наличные, накопительный и т.д., у каждого своя иконка.
- **Окно счёта:**
  - тип, название, начальный остаток;
  - история операций;
  - удаление в два шага.
- **Удаление счёта на выбор:**
  - перенести операции на другой счёт — капитал не меняется;
  - удалить операции, сохранив переводы в копилки.

### Ассистент (AYRA Intelligence)
- **Отдельный экран `/assistant/`.** Отвечает на вопросы вида:
  - «сколько потратил на еду за неделю»;
  - «ближайшие платежи»;
  - «сколько можно тратить».
- **Ответы — настоящие расчёты по вашим данным**, а не заготовленные фразы. У каждого ответа есть «Как посчитано».
- **Команды записи** («кофе 250») открывают проверку перед сохранением.
- **Подготовлено место для настоящего ИИ** (`lib/ai.ts`). Сейчас работает бесплатный режим команд и вопросов.

### Надёжность и скорость
- **Проверка данных при открытии.** Повреждённые записи отбрасываются, остальное открывается. Копия исходных данных сохраняется.
- **Загрузка резервной копии:**
  - показывает отчёт о загруженном;
  - позволяет «Вернуть данные до загрузки».
- **Свои страницы ошибки и «не найдено».**
- **Корневой `404.html` для GitHub Pages.** Раньше на неверный адрес показывалась английская страница GitHub.
- **Тяжёлые части грузятся только по необходимости:** живой фон, 3D-карусель.
- **Иконки сжаты почти вдвое.**
- **Анимации останавливаются**, когда их не видно или приложение свёрнуто. Это экономит батарею.

---

## 2. Исправленные ошибки (из аудита)

| # | Было | Стало |
|---|---|---|
| E1 | `0,1 + 0,2 = 0.30000000000000004` в итогах | Все суммы считаются в копейках |
| E2 | Будущие операции попадали в итоги и баланс | Итоги и балансы — по сегодняшний день, будущие помечены «запланировано» |
| E3 | Новый регулярный платёж сразу «просрочен» | Учитывается дата создания платежа |
| E4 | «iphone 15 за 90000» → 15 ₽ | → 90 000 ₽; «2 кофе по 150» → 300 ₽ |
| E5 | Siri записывала без проверки | Сначала окно проверки |
| E6 | Старые адреса `/tasks/`, `/health/`, `/budget/` давали 404 | Перенаправляют на нужные экраны |
| E7 | «−0 ₽», терялись копейки | Копейки показываются, когда они есть, без «−0» |
| E8 | «+» в ссылке Siri терялся → расход вместо дохода | Знак сохраняется |
| E9 | Видео карт со сторонних серверов | Свои узоры, работает офлайн |
| E10 | «1.200,50» → 1,2 | → 1 200,50 |
| E11 | «обед -300» → заметка «Обед -» | → «Обед», 300 ₽ |
| E12 | Удаление счёта уменьшало копилки | Переводы в копилки сохраняются, есть перенос операций |
| E13 | Битый файл копии мог сломать экраны | Проверка содержимого + отмена загрузки |
| E14 | Неиспользуемый код и библиотеки | Удалены. Данные старых разделов (задачи, здоровье) **сохранены** |

Ещё найдены и исправлены по ходу работы:
- при правке старого регулярного платежа менялась его дата создания;
- пропадал фон у выпадающих списков;
- в заметке оставалось «за» («кофе за»);
- ассистент и главная считали прогноз по-разному — теперь одна формула.

---

## 3. Что не сделано и почему

| Что | Почему |
|---|---|
| **Своя валюта у каждого счёта** | Нужны актуальные курсы валют из интернета и пересчёт капитала. Без надёжного бесплатного источника курсов расчёты были бы неточными. Сейчас одна валюта на всё приложение (выбирается в настройках). |
| **Настоящий ИИ в ассистенте** | Платно (оплата за каждый запрос). Нужен сервер-посредник, иначе секретный ключ будет виден всем. Архитектура готова, порядок подключения — в `docs/AI.md`. |
| **Неделя или произвольный период в «Аналитике»** | Экран аналитики работает по месяцам. Произвольный диапазон дат есть в фильтрах «Операций», и ассистент понимает «за неделю». Отдельный выбор периода в аналитике можно добавить следующим шагом. |
| **Вибрация при нажатиях** | Safari на iPhone не даёт сайтам стандартного способа включить вибрацию. |
| **«Живые» цифры при смене баланса** | Не сделано: отложено ради скорости и экономии батареи. |
| **Синхронизация между устройствами** | Данные хранятся только на телефоне (так приватнее и бесплатно). Перенос — через файл резервной копии. |
| **Интерфейс для задач и здоровья** | Вне рамок финансового редизайна. Старые данные этих разделов не удалены. |

---

## 4. Результаты тестирования

**Автотесты** (`npm test`) — 111 проверок, все проходят:

| Набор | Проверок | Что проверяет |
|---|---|---|
| budget | 31 | дневной бюджет, прогноз, балансы на сегодня |
| parser | 25 | разбор фраз |
| intelligence | 20 | ответы ассистента |
| filters | 13 | фильтры операций |
| sanitize | 12 | проверка данных и копий |
| accounts | 10 | удаление и перенос счёта, капитал |

**Проверка кода:** TypeScript — 0 ошибок; ESLint — 0 ошибок (2 предупреждения в файлах-шаблонах).

**Проверка в браузере** (эмуляция iPhone 13, iPhone SE 320 px, Pro Max 430 px):
- **Все экраны:** нажаты все кнопки на 6 экранах и в открывающихся окнах, ошибок JavaScript нет.
- **Неактивные и сохраняющие кнопки:** «Записать» и «Спросить» неактивны, пока поле пустое. Кнопки сохранения и окна, которые открываются другими жестами, проверены вручную: например, новый счёт «Вклад» на 1 000 ₽ создаётся и сохраняется.
- **Ширина экрана:** на 320, 375 и 430 px ничего не выходит за край.
- **Поля ввода:** все не меньше 16 px, поэтому Safari не приближает страницу при вводе.
- **Режим «Уменьшение движения»** — без ошибок.
- **Опции оформления:** «Живой фон» и вид «Картами» загружаются и работают.
- **Старые адреса** `/tasks/`, `/health/`, `/budget/` перенаправляют правильно.
- **Неверный адрес** открывает страницу «Нет такой страницы» (внутри приложения) или «Страница не найдена» (на остальном сайте).
- **Особые случаи:**
  - первый запуск без данных — экран нулевой, без ошибок;
  - повреждённые данные в памяти — приложение открывается.

**Скорость** (сжатый JavaScript страницы):

| Экран | До редизайна | Сейчас |
|---|---|---|
| Главная | ~280 КБ | 203 КБ |
| Операции | ~247 КБ | 175 КБ |
| Аналитика | ~389 КБ | 228 КБ |
| Планы | ~249 КБ | 177 КБ |
| Ассистент | — | 187 КБ |

**Ограничение проверки:** тесты шли в эмуляции iPhone на движке Chromium. Перед тем как давать приложение другим людям, стоит пройтись по нему на своём iPhone в Safari: клавиатура, вырез экрана, «На экран Домой».
```


### life/eslint.config.mjs

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Готовые компоненты-шаблоны из components/ui взяты как есть: строгие правила
  // React Compiler к ним не применяем, чтобы не менять их проверенную логику.
  {
    files: ["components/ui/glass-folder-cards.tsx"],
    rules: { "react-hooks/refs": "off", "react-hooks/set-state-in-effect": "off" },
  },
  // Автотесты расчётов: тестовые данные описаны свободно
  {
    files: ["tests/**/*.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
  {
    files: [
      "components/ui/activity-heatmap.tsx",
      "components/ui/donut-chart.tsx",
      "components/ui/line-chart.tsx",
      "components/ui/sparkline.tsx",
    ],
    rules: {
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/immutability": "off",
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
```


### life/lib/accounts.ts

```ts
import type { AccountKind, State } from "./store";
import { fromMinor, toMinor } from "./money";

// Операции со счетами, которые затрагивают деньги: всё в одном месте и покрыто тестами.

export const ACCOUNT_KINDS: { value: AccountKind; label: string }[] = [
  { value: "card", label: "Карта" },
  { value: "cash", label: "Наличные" },
  { value: "savings", label: "Накопительный" },
  { value: "other", label: "Другое" },
];

/** Тип по умолчанию для старых счетов без типа: по названию. */
export function accountKind(a: { name: string; kind?: AccountKind }): AccountKind {
  if (a.kind) return a.kind;
  const n = a.name.toLowerCase();
  if (/нал/.test(n)) return "cash";
  if (/накоп|вклад|сбер/.test(n)) return "savings";
  return "card";
}

/** Сколько операций связано со счётом (как источник или получатель). */
export const accountUses = (s: State, id: string) =>
  s.transactions.filter((t) => t.accountId === id || t.toAccountId === id).length;

/**
 * Удалить счёт, перенеся всё на другой (E12). Капитал не меняется:
 *  - начальный остаток прибавляется к остатку счёта-получателя;
 *  - операции и регулярные платежи переходят на него;
 *  - переводы между этими двумя счетами теряют смысл и удаляются (на капитал не влияют);
 *  - переводы в копилки и из них сохраняются — копилки не худеют.
 */
export function deleteAccountMove(st: State, id: string, to: string): State {
  const from = st.accounts.find((a) => a.id === id);
  const target = st.accounts.find((a) => a.id === to);
  if (!from || !target || id === to) return st;
  const transactions = st.transactions
    .map((t) => ({
      ...t,
      accountId: t.accountId === id ? to : t.accountId,
      toAccountId: t.toAccountId === id ? to : t.toAccountId,
    }))
    .filter((t) => !(t.type === "transfer" && !t.goalId && t.accountId === t.toAccountId));
  return {
    ...st,
    accounts: st.accounts
      .filter((a) => a.id !== id)
      .map((a) => (a.id === to ? { ...a, start: fromMinor(toMinor(a.start) + toMinor(from.start)) } : a)),
    transactions,
    recurring: st.recurring.map((r) => (r.accountId === id ? { ...r, accountId: to } : r)),
  };
}

/**
 * Удалить счёт вместе с его доходами и расходами (E12).
 * Переводы на другие счета и в копилки остаются — иначе изменились бы чужие балансы
 * (раньше при удалении пропадали деньги из копилок). Капитал уменьшается ровно на баланс счёта.
 */
export function deleteAccountDrop(st: State, id: string): State {
  return {
    ...st,
    accounts: st.accounts.filter((a) => a.id !== id),
    transactions: st.transactions.filter((t) => !(t.type !== "transfer" && t.accountId === id)),
    recurring: st.recurring.filter((r) => r.accountId !== id),
  };
}
```


### life/lib/ai.ts

```ts
import type { State } from "./store";
import { answer, type Answer } from "./intelligence";

// Адаптер для помощника. Сейчас работает только командный режим (lib/intelligence.ts):
// честные ответы из ваших данных без ИИ, офлайн и бесплатно.
//
// Как подключить настоящую языковую модель позже — см. docs/AI.md. Коротко:
//  1. Ключ API нельзя хранить в приложении (его увидит любой) — нужен свой маленький сервер-посредник.
//  2. Сервер принимает вопрос и сводку цифр (не все операции), спрашивает модель и возвращает текст.
//  3. Цифры в ответе всё равно берутся из детерминированных расчётов: модель только формулирует.

export type AssistantProvider = {
  id: string;
  /** Подпись в интерфейсе — чтобы было видно, кто отвечает. */
  label: string;
  /** Нужен ли интернет. */
  online: boolean;
  ask: (question: string, s: State) => Promise<Answer>;
};

/** Командный режим — без ИИ, всё считается на телефоне. */
export const commandProvider: AssistantProvider = {
  id: "command",
  label: "Командный режим · без ИИ",
  online: false,
  ask: async (question, s) => answer(question, s),
};

/**
 * Заготовка для будущего: сервер-посредник с языковой моделью.
 * Не используется, пока в настройках нет адреса сервера. Если сервер недоступен —
 * возвращаемся к командному режиму, а не выдумываем ответ.
 */
export function remoteProvider(endpoint: string): AssistantProvider {
  return {
    id: "remote",
    label: "ИИ через ваш сервер",
    online: true,
    ask: async (question, s) => {
      const facts = answer(question, s); // точные цифры считаем сами
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, facts }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { text?: string };
        return data.text ? { ...facts, text: data.text } : facts;
      } catch {
        return { ...facts, how: `${facts.how ?? ""} Сервер ИИ недоступен — ответ из командного режима.`.trim() };
      }
    },
  };
}

export const currentProvider = (): AssistantProvider => commandProvider;
```


### life/lib/analytics.ts

```ts
import type { State } from "./store";
import { monthKey, todayKey } from "./date";
import { fromMinor, toMinor } from "./money";
import { dailyBudget, daysInMonth, monthTotals, shiftMonth } from "./finance";

// Расчёты экрана «Аналитика». Детерминированные, в копейках; переводы — не доход и не расход.

const pad = (n: number) => String(n).padStart(2, "0");
const lastDay = (m: string) => `${m}-${pad(daysInMonth(m))}`;

/** Доходы, расходы и суммы по категориям за отрезок дат (включительно). */
export function rangeTotals(s: State, from: string, to: string) {
  let income = 0;
  let expense = 0;
  const cats = new Map<string, number>();
  for (const t of s.transactions) {
    if (t.date < from || t.date > to || t.type === "transfer") continue;
    const v = toMinor(t.amount);
    if (t.type === "income") income += v;
    else {
      expense += v;
      cats.set(t.category, (cats.get(t.category) ?? 0) + v);
    }
  }
  return {
    income: fromMinor(income),
    expense: fromMinor(expense),
    byCategory: new Map([...cats].map(([c, v]) => [c, fromMinor(v)])),
  };
}

/**
 * Честное сравнение с прошлым месяцем: для текущего месяца берём одинаковое число дней
 * (1–11 декабря против 1–11 ноября), для прошедших — месяцы целиком.
 */
export function comparePeriods(s: State, month: string, today = todayKey()) {
  const prev = shiftMonth(month, -1);
  const isNow = month === monthKey(today);
  const day = isNow ? Number(today.slice(8, 10)) : daysInMonth(month);
  const prevEnd = isNow ? `${prev}-${pad(Math.min(day, daysInMonth(prev)))}` : lastDay(prev);
  return {
    isNow,
    days: day,
    prev,
    now: rangeTotals(s, `${month}-01`, isNow ? today : lastDay(month)),
    before: rangeTotals(s, `${prev}-01`, prevEnd),
  };
}

/** Средние доходы и расходы за 3 полных месяца перед выбранным (только месяцы с операциями). */
export function averageMonths(s: State, month: string, n = 3) {
  const list: { income: number; expense: number }[] = [];
  for (let i = 1; i <= n; i++) {
    const m = shiftMonth(month, -i);
    const t = monthTotals(s, m, lastDay(m));
    if (t.income || t.expense) list.push(t);
  }
  if (!list.length) return null;
  const avg = (k: "income" | "expense") => fromMinor(Math.round(list.reduce((x, t) => x + toMinor(t[k]), 0) / list.length));
  return { months: list.length, income: avg("income"), expense: avg("expense") };
}

/** Показатели месяца: средний день, прогноз расходов (для текущего), доля сбережений. */
export function monthStats(s: State, month: string, today = todayKey()) {
  const isNow = month === monthKey(today);
  const { income, expense } = monthTotals(s, month, isNow ? today : lastDay(month));
  const days = isNow ? Number(today.slice(8, 10)) : daysInMonth(month);
  const perDay = fromMinor(Math.round(toMinor(expense) / Math.max(1, days)));
  const forecast = isNow ? dailyBudget(s, today).expenseForecast : expense;
  const rate = income > 0 ? Math.round(((income - expense) / income) * 100) : null;
  return { isNow, income, expense, perDay, forecast, rate };
}

/** Относительное изменение в процентах; null — если сравнивать не с чем. */
export const deltaPct = (now: number, before: number) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);
```


### life/lib/assistant.ts

```ts
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, type State, type Transaction } from "./store";
import { roundMoney } from "./money";
import { addDays, monthKey, todayKey } from "./date";
import { fmtMoney, parseNum } from "./format";
import { byCategory, dailyBudget, daysInMonth, goalSaved, monthTotals, shiftMonth, upcoming, accountBalance, plural, daysUntil } from "./finance";

// Помощник без ИИ: понимает короткие фразы и находит в тратах то, на что стоит обратить внимание.
// Всё считается на телефоне, данные никуда не отправляются.

// ---------------------------------------------------------------- словарь категорий
// Начала слов: «такси» найдёт и «такси», и «таксист». Порядок важен — первое совпадение выигрывает.
export const WORDS: [string, string[]][] = [
  ["Зарплата", ["зарплат", "зп", "аванс", "оклад", "преми"]],
  ["Подработка", ["подработ", "фриланс", "заказ", "халтур", "гонорар"]],
  ["Кэшбэк", ["кэшбэк", "кешбэк", "кешбек", "кэшбек", "cashback"]],
  ["Проценты", ["процент", "вклад", "дивиденд", "купон"]],
  ["Красота", ["стрижк", "парикмахер", "барбер", "маникюр", "косметик", "салон", "красот"]],
  ["Кафе", ["кофе", "кафе", "ресторан", "обед", "ужин", "завтрак", "пицц", "суши", "бургер", "шаурм", "фастфуд", "макдон", "вкусно", "kfc", "бар", "пиво", "доставк", "ролл", "чай"]],
  ["Продукты", ["продукт", "магазин", "пятёроч", "пятероч", "магнит", "перекрёст", "перекрест", "лента", "ашан", "вкусвилл", "дикси", "хлеб", "молок", "мясо", "овощ", "фрукт", "супермаркет", "еда"]],
  ["Транспорт", ["такси", "метро", "автобус", "бензин", "заправк", "топливо", "парковк", "проезд", "транспорт", "электричк", "трамва", "самокат", "каршеринг", "поезд", "билет на поезд"]],
  ["Жильё", ["аренд", "квартир", "жкх", "коммунал", "ипотек", "свет", "электричеств", "газ", "вода за", "жильё", "жилье"]],
  ["Связь", ["телефон", "связь", "интернет", "мобильн", "сотов", "мтс", "билайн", "мегафон", "теле2", "tele2"]],
  ["Подписки", ["подписк", "яндекс плюс", "плюс", "netflix", "spotify", "youtube", "кинопоиск", "icloud", "apple", "telegram premium", "vk музык"]],
  ["Здоровье", ["аптек", "лекарств", "врач", "клиник", "стоматолог", "анализ", "здоровье", "витамин", "больниц"]],
  ["Одежда", ["одежд", "обув", "кроссовк", "куртк", "джинс", "футболк", "платье", "wildberries", "вайлдберриз", "ozon", "озон"]],
  ["Развлечения", ["кино", "игр", "концерт", "театр", "клуб", "боулинг", "развлечен", "музей", "steam"]],
  ["Образование", ["курс", "книг", "учёб", "учеб", "репетитор", "школ", "универ", "образован"]],
  ["Подарки", ["подар", "цвет", "букет"]],
];
const INCOME_HINTS = ["доход", "получил", "пришл", "пришёл", "пришел", "вернули", "возврат", "перевели мне", "+"];

export type Parsed = {
  type: "expense" | "income";
  amount: number;
  category: string;
  note?: string;
  accountId?: string;
  date: string;
};

/** «кофе 250», «такси 430 карта», «зарплата 90 000», «вчера продукты 1 200,50». null — если суммы нет. */
export function parseQuick(text: string, s: State): Parsed | null {
  let t = ` ${text.toLowerCase().replace(/ё/g, "е")} `;
  // дата
  let date = todayKey();
  if (/\sпозавчера\s/.test(t)) {
    date = addDays(todayKey(), -2);
    t = t.replace(/\sпозавчера\s/, " ");
  } else if (/\sвчера\s/.test(t)) {
    date = addDays(todayKey(), -1);
    t = t.replace(/\sвчера\s/, " ");
  } else t = t.replace(/\sсегодня\s/, " ");

  // сумма (E4, E10, E11): из всех чисел выбираем то, что похоже на сумму
  const picked = pickAmount(t);
  if (!picked) return null;
  const { amount, sign } = picked;
  let rest = picked.rest.replace(/₽|рублей|рубля|рубль|руб\.?|(^|\s)р(?=\s|$)/g, " ");

  // счёт по названию
  let accountId: string | undefined;
  for (const a of s.accounts) {
    const n = a.name.toLowerCase().replace(/ё/g, "е");
    const stem = n.length >= 4 ? n.slice(0, -1) : n; // «карта» → «карт», найдёт «картой»
    if (rest.includes(stem)) {
      accountId = a.id;
      rest = rest.replace(new RegExp(`\\S*${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\S*`), " ");
      break;
    }
  }
  if (!accountId && /\sнал(ичн\S*|ом|ик)?\s/.test(rest)) accountId = s.accounts.find((a) => /нал/i.test(a.name))?.id;

  // категория
  let category = "";
  const tokens = rest.split(/\s+/).filter(Boolean);
  // слово ищем по началу («такси» → «таксист»), фразу — целиком
  const has = (w: string) => (w.includes(" ") ? rest.includes(w) : tokens.some((tok) => tok.startsWith(w)));
  for (const [cat, words] of WORDS) {
    if (words.some(has)) {
      category = cat;
      break;
    }
  }
  const incomeByWord = sign === "+" || INCOME_HINTS.some((w) => (w === "+" ? rest.includes(w) : has(w))) || text.trim().startsWith("+");
  const type: Parsed["type"] = sign === "-"
    ? "expense"
    : INCOME_CATEGORIES.includes(category) && !EXPENSE_CATEGORIES.includes(category)
    ? "income"
    : incomeByWord && !EXPENSE_CATEGORIES.includes(category)
      ? "income"
      : "expense";
  if (!category) category = type === "income" ? "Другое" : guessFromHistory(rest, s) ?? "Другое";
  if (type === "income" && !INCOME_CATEGORIES.includes(category)) category = "Другое";

  // заметка — то, что осталось, с заглавной буквы
  let note = rest
    .replace(/[+]/g, " ")
    .replace(/(^|\s)[-−–—:=,.;]+(?=\s|$)/g, " ") // висящие знаки: «обед -300» → «обед»
    .replace(/\s+/g, " ")
    .trim();
  if (picked.qty) note = `${picked.qty} × ${note || category.toLowerCase()}`;
  if (note === category.toLowerCase()) note = category;
  return {
    type,
    amount: Math.round(amount * 100) / 100,
    category,
    note: note ? note[0].toUpperCase() + note.slice(1) : undefined,
    accountId,
    date,
  };
}

// ---------------------------------------------------------------- разбор суммы
// Число: «1 200», «1200,50», «1.200,50», «1.5к», «2 тыс», «-300», «+5000».
const NUM_RE =
  /(^|[^\d\p{L}.,])([-−+]?)(\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{3})*(?:[.,]\d{1,2})?)\s*(к|k|тыс\.?|тысяч[иа]?)?(?=[\s₽$€]|руб|р(?!\p{L})|$)/gu;

type Num = { value: number; start: number; end: number; sign: string; money: boolean; before: string };

function readNum(raw: string): number {
  const t = raw.replace(/[\s\u00a0\u202f]/g, "");
  // «1.200» и «1,200» с тремя цифрами после разделителя в сумме — это тысячи
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) return Number(t.replace(/[.,]/g, ""));
  return parseNum(t);
}

/**
 * Выбор суммы, когда чисел несколько:
 *  1) число со знаком валюты или «к/тыс» («90 000 ₽», «2к»);
 *  2) «2 кофе по 150» → 2 × 150 = 300;
 *  3) число после «за» («iphone 15 за 90000»);
 *  4) иначе — самое большое («купил 3 книги 900» → 900).
 * Остальные числа остаются в заметке.
 */
export function pickAmount(text: string): { amount: number; sign: string; rest: string; qty?: number } | null {
  const nums: Num[] = [];
  for (const m of text.matchAll(NUM_RE)) {
    let value = readNum(m[3]);
    if (m[4]) value *= 1000;
    if (!Number.isFinite(value) || value <= 0) continue;
    const start = (m.index ?? 0) + m[1].length;
    const end = (m.index ?? 0) + m[0].length;
    const after = text.slice(end, end + 5);
    nums.push({
      value,
      start,
      end,
      sign: m[2] === "−" ? "-" : m[2],
      money: !!m[4] || /^\s*(₽|руб|р(?![\p{L}]))/u.test(after),
      before: text.slice(0, start).trimEnd().split(/\s+/).pop() ?? "",
    });
  }
  if (!nums.length) return null;
  // Вырезаем числа вместе с предлогом перед ними («за 90000», «по 150»)
  const cut = (list: Num[]) => {
    let r = text;
    for (const n of [...list].sort((a, b) => b.start - a.start))
      r = r.slice(0, n.start).replace(/(^|\s)(за|по)\s*$/, " ") + " " + r.slice(n.end);
    return r;
  };
  const round = (v: number) => Math.round(v * 100) / 100;

  const money = nums.find((n) => n.money);
  if (money) return { amount: round(money.value), sign: money.sign, rest: cut([money]) };

  const po = nums.find((n) => n.before === "по");
  if (po) {
    const qty = nums.find((n) => n !== po && n.start < po.start && Number.isInteger(n.value) && n.value <= 99);
    if (qty) {
      const rest = cut([qty, po]);
      return { amount: round(qty.value * po.value), sign: po.sign, rest, qty: qty.value };
    }
  }
  const za = nums.find((n) => n.before === "за");
  if (za) return { amount: round(za.value), sign: za.sign, rest: cut([za]) };

  const big = nums.reduce((a, b) => (b.value > a.value ? b : a));
  return { amount: round(big.value), sign: big.sign, rest: cut([big]) };
}

/** Текст из ссылки «?add=…» (E8): «+» в начале — это знак дохода, а не пробел. */
export function readAddParam(search: string): string | null {
  const m = search.match(/[?&]add=([^&#]*)/);
  if (!m) return null;
  let raw = m[1];
  // Если пробелы закодированы плюсами («кофе+250») — это пробелы; ведущий «+» оставляем знаком
  if (!/%20/i.test(raw) && /\S\+\S/.test(raw)) raw = raw.replace(/(?!^)\+/g, " ");
  try {
    return decodeURIComponent(raw).trim() || null;
  } catch {
    return raw.trim() || null;
  }
}

/** Если в истории уже была операция с такой заметкой — берём её категорию. */
function guessFromHistory(rest: string, s: State) {
  const words = rest.split(/\s+/).filter((w) => w.length > 2);
  if (!words.length) return null;
  for (let i = s.transactions.length - 1; i >= 0; i--) {
    const t = s.transactions[i];
    if (t.type === "expense" && t.note && words.some((w) => t.note!.toLowerCase().includes(w))) return t.category;
  }
  return null;
}

// ---------------------------------------------------------------- советы
export type Insight = {
  id: string;
  /** warn — требует внимания; good — похвала; info — просто полезно знать. */
  tone: "warn" | "good" | "info";
  title: string;
  text: string;
  action?: { label: string; href?: string; recurring?: { name: string; amount: number; category: string; accountId: string; day: number } };
};

export function insights(s: State): Insight[] {
  const out: Insight[] = [];
  const today = todayKey();
  const m = monthKey(today);
  const day = Number(today.slice(8, 10));
  const dim = daysInMonth(m);
  const left = dim - day;
  const cur = s.currency;
  const money = (n: number) => fmtMoney(n, cur);
  const approx = (n: number) => fmtMoney(n, cur, "never"); // для средних и прогнозов

  // 1. просроченные платежи
  const overdue = upcoming(s, 0).filter((u) => u.overdue);
  if (overdue.length)
    out.push({
      id: "overdue",
      tone: "warn",
      title: overdue.length === 1 ? `Не отмечен платёж «${overdue[0].r.name}»` : `Не отмечено платежей: ${overdue.length}`,
      text: "Срок уже прошёл. Если оплатили — отметьте, чтобы баланс был точным.",
      action: { label: "Открыть планы", href: "/plans/" },
    });

  // 2. счета в минусе
  for (const a of s.accounts) {
    const b = accountBalance(s, a.id);
    if (b < 0)
      out.push({
        id: `neg-${a.id}`,
        tone: "warn",
        title: `«${a.name}» в минусе: ${money(b)}`,
        text: "Скорее всего, не записан доход или перевод. Проверьте начальный остаток счёта.",
      });
  }

  // 3. лимиты
  for (const b of s.budgets) {
    const spent = s.transactions
      .filter((t) => t.type === "expense" && t.category === b.category && monthKey(t.date) === m)
      .reduce((x, t) => roundMoney(x + t.amount), 0);
    const pct = spent / b.limit;
    const pace = day / dim;
    if (pct >= 1)
      out.push({ id: `lim-${b.category}`, tone: "warn", title: `Лимит «${b.category}» превышен`, text: `Потрачено ${money(spent)} из ${money(b.limit)}.` });
    else if (pct >= 0.8 || (pct > pace + 0.25 && pct > 0.4))
      out.push({
        id: `lim-${b.category}`,
        tone: "warn",
        title: `«${b.category}»: потрачено ${Math.round(pct * 100)}% лимита`,
        text: left
          ? `До конца месяца ${left} ${plural(left, "день", "дня", "дней")}: можно тратить ≈ ${approx((b.limit - spent) / left)} в день.`
          : `Осталось ${money(b.limit - spent)}.`,
      });
  }

  // 4. рост трат по категории — сравниваем одинаковое число дней месяца
  const prev = shiftMonth(m, -1);
  const until = (mm: string) => `${mm}-${String(Math.min(day, daysInMonth(mm))).padStart(2, "0")}`;
  const part = (mm: string) => {
    const map = new Map<string, number>();
    for (const t of s.transactions)
      if (t.type === "expense" && monthKey(t.date) === mm && t.date <= until(mm)) map.set(t.category, roundMoney((map.get(t.category) ?? 0) + t.amount));
    return map;
  };
  const nowP = part(m);
  const prevP = part(prev);
  let grow: { c: string; d: number; v: number } | null = null;
  let drop: { c: string; d: number; v: number } | null = null;
  for (const [c, v] of nowP) {
    const b = prevP.get(c) ?? 0;
    if (b < 1000 && v < 1000) continue;
    const d = b ? (v - b) / b : 1;
    if (d >= 0.3 && v - b >= 1000 && (!grow || v - b > grow.v)) grow = { c, d, v: v - b };
  }
  for (const [c, b] of prevP) {
    const v = nowP.get(c) ?? 0;
    if (b - v >= 1000 && (b - v) / b >= 0.3 && (!drop || b - v > drop.v)) drop = { c, d: (b - v) / b, v: b - v };
  }
  if (grow && day >= 5)
    out.push({
      id: "grow",
      tone: "info",
      title: `«${grow.c}» — на ${Math.round(grow.d * 100)}% больше`,
      text: `Чем за те же ${day} ${plural(day, "день", "дня", "дней")} прошлого месяца: +${money(grow.v)}.`,
      action: { label: "Аналитика", href: "/analytics/" },
    });
  if (drop && day >= 5)
    out.push({
      id: "drop",
      tone: "good",
      title: `«${drop.c}»: сэкономили ${money(drop.v)}`,
      text: `На ${Math.round(drop.d * 100)}% меньше, чем за то же время прошлого месяца.`,
    });

  // 5. темп месяца: тот же прогноз, что в карточке «Сегодня» (lib/finance.ts → dailyBudget)
  const { income, expense } = monthTotals(s, m);
  const budget = dailyBudget(s);
  if (budget.hasBase && day >= 7 && day < dim) {
    if (budget.forecast < 0)
      out.push({
        id: "pace",
        tone: "warn",
        title: "При таком темпе денег до конца месяца не хватит",
        text: `Не хватит ≈ ${approx(-budget.forecast)}. Чтобы выйти в ноль, тратьте не больше ${approx(budget.limit)} в день.`,
      });
    else if (income > 0 && expense < income * 0.7)
      out.push({
        id: "pace",
        tone: "good",
        title: "Хороший темп",
        text: `Если так продолжать, к концу месяца останется ≈ ${approx(budget.forecast)}.`,
      });
  }

  // 6. копилки: успеваете ли к сроку
  for (const g of s.savings) {
    const saved = goalSaved(s, g.id);
    const need = g.target - saved;
    if (need <= 0) {
      out.push({ id: `goal-${g.id}`, tone: "good", title: `Копилка «${g.name}» собрана 🎉`, text: `${money(saved)} — цель достигнута.` });
      continue;
    }
    if (!g.deadline) continue;
    const days = daysUntil(g.deadline);
    if (days <= 0) {
      out.push({ id: `goal-${g.id}`, tone: "warn", title: `Срок копилки «${g.name}» прошёл`, text: `Не хватает ${money(need)}. Можно продлить срок.` });
      continue;
    }
    // сколько откладывали в последние 30 дней
    const since = addDays(today, -30);
    const pace30 = s.transactions
      .filter((t) => t.type === "transfer" && t.goalId === g.id && t.date >= since)
      .reduce((x, t) => roundMoney(x + (t.accountId ? t.amount : -t.amount)), 0);
    const perMonth = need / Math.max(1, days / 30.4);
    if (pace30 < perMonth * 0.8)
      out.push({
        id: `goal-${g.id}`,
        tone: "info",
        title: `«${g.name}»: откладывайте ≈ ${approx(perMonth)} в месяц`,
        text: `Это ≈ ${approx(need / days)} в день, чтобы успеть к сроку. За последний месяц отложено ${money(Math.max(0, pace30))}.`,
        action: { label: "К копилкам", href: "/plans/" },
      });
  }

  // 7. похоже на подписку: одинаковая сумма и название 2–3 месяца подряд
  for (const sub of findSubscriptions(s).slice(0, 1))
    out.push({
      id: `sub-${sub.name}`,
      tone: "info",
      title: `«${sub.name}» — похоже на регулярный платёж`,
      text: `${money(sub.amount)} каждый месяц около ${sub.day}-го. Добавить, чтобы приложение напоминало?`,
      action: { label: "Добавить", recurring: sub },
    });

  // 8. итоги недели
  const w0 = addDays(today, -6);
  const w1 = addDays(today, -13);
  const sumRange = (a: string, b: string) =>
    s.transactions.filter((t) => t.type === "expense" && t.date >= a && t.date <= b).reduce((x, t) => roundMoney(x + t.amount), 0);
  const thisW = sumRange(w0, today);
  const lastW = sumRange(w1, addDays(w0, -1));
  if (thisW && lastW) {
    const d = Math.round(((thisW - lastW) / lastW) * 100);
    out.push({
      id: "week",
      tone: d <= -10 ? "good" : "info",
      title: `За 7 дней: ${money(thisW)}`,
      text: d === 0 ? "Как и неделей раньше." : `${d > 0 ? "На" : "На"} ${Math.abs(d)}% ${d > 0 ? "больше" : "меньше"}, чем неделей раньше.`,
    });
  }

  // 9. первые шаги
  if (!s.transactions.length)
    out.push({
      id: "start",
      tone: "info",
      title: "Начните с одной строки",
      text: "Напишите выше «кофе 250» или «зарплата 90000» — помощник сам поймёт сумму и категорию.",
    });
  else if (!s.budgets.length && byCategory(s, m).length >= 3)
    out.push({
      id: "limits",
      tone: "info",
      title: "Задайте лимиты",
      text: `Больше всего уходит на «${byCategory(s, m)[0][0]}». Лимит поможет держать это под контролем.`,
      action: { label: "Задать", href: "/plans/" },
    });

  const order = { warn: 0, info: 1, good: 2 };
  return out.sort((a, b) => order[a.tone] - order[b.tone]);
}

/** Повторяющиеся расходы, которых ещё нет в регулярных. */
export function findSubscriptions(s: State) {
  const m = monthKey(todayKey());
  const months = [shiftMonth(m, -2), shiftMonth(m, -1), m];
  const groups = new Map<string, Transaction[]>();
  for (const t of s.transactions) {
    if (t.type !== "expense" || !t.note || !months.includes(monthKey(t.date))) continue;
    const key = `${t.note.toLowerCase()}|${Math.round(t.amount)}`;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  const known = new Set(s.recurring.map((r) => r.name.toLowerCase()));
  const out: { name: string; amount: number; category: string; accountId: string; day: number }[] = [];
  for (const list of groups.values()) {
    const ms = new Set(list.map((t) => monthKey(t.date)));
    if (ms.size < 2 || list.length > ms.size + 1) continue; // не чаще раза в месяц
    const t = list[list.length - 1];
    if (known.has(t.note!.toLowerCase())) continue;
    out.push({ name: t.note!, amount: t.amount, category: t.category, accountId: t.accountId, day: Number(t.date.slice(8, 10)) });
  }
  return out.sort((a, b) => b.amount - a.amount);
}
```


### life/lib/colors.ts

```ts
/**
 * Цвета по смыслу. Сейчас приложение монохромное: всё белое/серое,
 * разделы различаются подписями и иконками. Чтобы вернуть цвет, достаточно поменять значения здесь
 * и в app/globals.css (переменные --c-*).
 */
const W = "#f4f4f2";
export const C = {
  tasks: W, // дела: задачи, привычки, цели
  water: W, // вода
  steps: W, // шаги
  sleep: W, // сон
  body: W, // вес и замеры
  money: W, // деньги: расходы, лимиты
  good: W, // выполнено, доход, норма
  bad: "#8e8e93", // перерасход (вместе с подписью «перерасход»)
} as const;

/** Свечение для надписи ayra — оттенки белого и серого вместо цветных. */
export const MONO_GLASS = ["#ffffff", "#9a9aa0", "#d8d8dc", "#5c5c61"];
```


### life/lib/date.ts

```ts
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
```


### life/lib/files.ts

```ts
"use client";

// Хранилище самих файлов (фото, PDF) в IndexedDB — это база данных внутри браузера.
// В отличие от localStorage, она вмещает сотни мегабайт.

const DB = "ayra-life-files";
const STORE = "files";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result as T);
    tx.onerror = () => reject(tx.error);
  });
}

export const putFile = (id: string, blob: Blob) => run<IDBValidKey>("readwrite", (s) => s.put(blob, id));
export const getFile = (id: string) => run<Blob | undefined>("readonly", (s) => s.get(id));
export const deleteFile = (id: string) => run<undefined>("readwrite", (s) => s.delete(id));

/** Просим браузер не удалять данные при нехватке места (работает не везде). */
export function askPersist() {
  navigator.storage?.persist?.().catch(() => {});
}

export function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / 1024 / 1024).toLocaleString("ru-RU", { maximumFractionDigits: 1 })} МБ`;
}

export function kindOf(type: string, name: string) {
  if (type.startsWith("image/")) return "Фото";
  if (type === "application/pdf" || name.toLowerCase().endsWith(".pdf")) return "PDF";
  const ext = name.split(".").pop();
  return ext && ext !== name ? ext.toUpperCase() : "Файл";
}
```


### life/lib/filters.ts

```ts
import type { State, Transaction, TxType } from "./store";
import { addDays, monthKey, todayKey } from "./date";
import { fromMinor, toMinor } from "./money";
import { parseNum } from "./format";

// Фильтры экрана «Операции». Отдельно от интерфейса, чтобы их можно было проверить тестами.

export type PeriodMode = "month" | "week" | "custom" | "all";
export type TxFilter = {
  type: "all" | TxType;
  /** id счёта; операция подходит, если счёт — источник или получатель */
  account: string;
  category: string;
  period: PeriodMode;
  month: string;
  from: string;
  to: string;
  query: string;
};

export const emptyFilter = (today = todayKey()): TxFilter => ({
  type: "all",
  account: "",
  category: "",
  period: "month",
  month: monthKey(today),
  from: addDays(today, -29),
  to: today,
  query: "",
});

/** Границы выбранного периода (включительно). null — без ограничения. */
export function periodRange(f: TxFilter, today = todayKey()): [string, string] | null {
  if (f.period === "all") return null;
  if (f.period === "week") return [addDays(today, -6), today];
  if (f.period === "custom") return f.from <= f.to ? [f.from, f.to] : [f.to, f.from];
  return [`${f.month}-01`, `${f.month}-31`];
}

export function matchesQuery(s: State, t: Transaction, q: string, title: string) {
  const query = q.trim().toLowerCase().replace(/ё/g, "е");
  if (!query) return true;
  const hay = `${title} ${t.category} ${t.note ?? ""}`.toLowerCase().replace(/ё/g, "е");
  if (hay.includes(query)) return true;
  // сумма: «1 200», «1200,50», «1.200,50» найдут 1200.5
  const n = parseNum(query);
  if (Number.isFinite(n) && n > 0) return toMinor(t.amount) === toMinor(n) || String(t.amount).includes(String(n));
  return false;
}

/**
 * Отбор операций. Поиск по тексту работает по всем датам (чтобы найти «тот самый платёж»),
 * если период — месяц; выбранные вручную неделя и свой период соблюдаются и при поиске.
 */
export function filterTransactions(s: State, f: TxFilter, titleOf: (t: Transaction) => string, today = todayKey()) {
  const range = f.query.trim() && f.period === "month" ? null : periodRange(f, today);
  return s.transactions.filter(
    (t) =>
      (!range || (t.date >= range[0] && t.date <= range[1])) &&
      (f.type === "all" || t.type === f.type) &&
      (!f.account || t.accountId === f.account || t.toAccountId === f.account) &&
      (!f.category || (t.type !== "transfer" && t.category === f.category)) &&
      matchesQuery(s, t, f.query, titleOf(t)),
  );
}

/**
 * Итоги по отобранным операциям: только наступившие (дата ≤ сегодня).
 * Переводы не доход и не расход; запланированные считаются отдельно.
 */
export function listTotals(list: Transaction[], today = todayKey()) {
  let income = 0;
  let expense = 0;
  let planned = 0;
  for (const t of list) {
    if (t.type === "transfer") continue;
    if (t.date > today) {
      planned++;
      continue;
    }
    if (t.type === "income") income += toMinor(t.amount);
    else expense += toMinor(t.amount);
  }
  return { income: fromMinor(income), expense: fromMinor(expense), net: fromMinor(income - expense), planned };
}

/** Сколько фильтров включено, кроме типа и поиска (для значка на кнопке). */
export function activeCount(f: TxFilter) {
  return (f.account ? 1 : 0) + (f.category ? 1 : 0) + (f.period !== "month" ? 1 : 0);
}
```


### life/lib/finance.ts

```ts
import type { Recurring, State, Transaction } from "./store";
import { fromKey, monthKey, toKey, todayKey } from "./date";
import { fromMinor, toMinor } from "./money";

// Все денежные расчёты в одном месте, чтобы экраны считали одинаково.

// AYRA 2.0: всё, что «на сегодня», считается по операциям с датой не позже сегодняшней.
// Операции с будущей датой — это планы: они не меняют баланс и итоги, пока не наступят.

/** Баланс счёта: стартовый остаток + доходы − расходы ± переводы. */
export function accountBalance(s: State, id: string, until: string = todayKey()) {
  const a = s.accounts.find((x) => x.id === id);
  let sum = toMinor(a?.start ?? 0); // считаем в копейках
  for (const t of s.transactions) {
    if (t.date > until) continue;
    const v = toMinor(t.amount);
    if (t.type === "income" && t.accountId === id) sum += v;
    else if (t.type === "expense" && t.accountId === id) sum -= v;
    else if (t.type === "transfer") {
      if (t.accountId === id) sum -= v;
      if (t.toAccountId === id) sum += v;
    }
  }
  return fromMinor(sum);
}

/** Сколько лежит в копилке. */
export function goalSaved(s: State, goalId: string, until: string = todayKey()) {
  let sum = 0;
  for (const t of s.transactions) {
    if (t.type !== "transfer" || t.goalId !== goalId || t.date > until) continue;
    if (t.accountId) sum += toMinor(t.amount); // со счёта в копилку
    else if (t.toAccountId) sum -= toMinor(t.amount); // из копилки на счёт
  }
  return fromMinor(sum);
}

export const totalOnAccounts = (s: State, until?: string) =>
  fromMinor(s.accounts.reduce((x, a) => x + toMinor(accountBalance(s, a.id, until)), 0));
export const totalInGoals = (s: State, until?: string) =>
  fromMinor(s.savings.reduce((x, g) => x + toMinor(goalSaved(s, g.id, until)), 0));
/** Капитал = деньги на счетах + в копилках. Переводы его не меняют. */
export const capital = (s: State, until?: string) => fromMinor(toMinor(totalOnAccounts(s, until)) + toMinor(totalInGoals(s, until)));

/** Доходы и расходы за месяц по сегодняшний день (переводы не учитываются). */
export function monthTotals(s: State, m: string, until: string = todayKey()) {
  let income = 0;
  let expense = 0;
  for (const t of s.transactions) {
    if (monthKey(t.date) !== m || t.date > until) continue;
    if (t.type === "income") income += toMinor(t.amount);
    else if (t.type === "expense") expense += toMinor(t.amount);
  }
  return { income: fromMinor(income), expense: fromMinor(expense) };
}

export function byCategory(s: State, m: string, type: "expense" | "income" = "expense", until: string = todayKey()) {
  const sums = new Map<string, number>();
  for (const t of s.transactions)
    if (t.type === type && monthKey(t.date) === m && t.date <= until) sums.set(t.category, (sums.get(t.category) ?? 0) + toMinor(t.amount));
  return [...sums.entries()].map(([c, v]) => [c, fromMinor(v)] as [string, number]).sort((a, b) => b[1] - a[1]);
}

export function shiftMonth(m: string, dir: number) {
  const [y, mm] = m.split("-").map(Number);
  const d = new Date(y, mm - 1 + dir, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function daysInMonth(m: string) {
  const [y, mm] = m.split("-").map(Number);
  return new Date(y, mm, 0).getDate();
}

/** Дата платежа в данном месяце. */
export function dueDate(r: Recurring, m: string) {
  const [y, mm] = m.split("-").map(Number);
  return toKey(new Date(y, mm - 1, Math.min(r.day, daysInMonth(m))));
}

/** Неоплаченные регулярные платежи этого и следующего месяца в пределах `days` дней. */
export function upcoming(s: State, days = 31) {
  const today = todayKey();
  const m = monthKey(today);
  const limit = toKey(new Date(fromKey(today).getTime() + days * 864e5));
  const out: { r: Recurring; date: string; overdue: boolean }[] = [];
  for (const r of s.recurring) {
    for (const mo of [m, shiftMonth(m, 1)]) {
      if (r.paid.includes(mo)) continue;
      const d = dueDate(r, mo);
      if (d > limit || notYetActive(r, d)) continue;
      out.push({ r, date: d, overdue: d < today });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Платёж создан позже своей даты в этом месяце — за этот месяц его не ждём (E3). */
const notYetActive = (r: Recurring, date: string) => !!r.createdAt && date < r.createdAt;

/** Какой месяц сейчас актуален для регулярного платежа и в каком он состоянии. */
export function recurringStatus(r: Recurring, today = todayKey()) {
  let m = monthKey(today);
  if (notYetActive(r, dueDate(r, m))) m = shiftMonth(m, 1);
  const date = dueDate(r, m);
  const paid = r.paid.includes(m);
  return { m, date, paid, overdue: !paid && date < today };
}

/** Отметить регулярный платёж за месяц: создаёт операцию и ставит галочку. */
export function payRecurring(st: State, r: Recurring, m: string, id: string): State {
  const date = dueDate(r, m) > todayKey() ? todayKey() : dueDate(r, m);
  const tx: Transaction = {
    id,
    type: r.type,
    amount: r.amount,
    category: r.category,
    accountId: r.accountId,
    date,
    note: r.name,
    recurringId: r.id,
  };
  return {
    ...st,
    transactions: [...st.transactions, tx],
    recurring: st.recurring.map((x) => (x.id === r.id ? { ...x, paid: [...x.paid, m] } : x)),
  };
}

/** Сколько месяцев/дней до даты. */
export function daysUntil(k: string) {
  return Math.round((fromKey(k).getTime() - fromKey(todayKey()).getTime()) / 864e5);
}

export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 10;
  const b = Math.abs(n) % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}

// ---------------------------------------------------------------- дневной бюджет (Главная 2.0)

export type PlannedItem = {
  key: string;
  date: string;
  name: string;
  category: string;
  type: "expense" | "income";
  amount: number;
  overdue: boolean;
  /** Регулярный платёж (можно отметить) или операция с будущей датой. */
  recurring?: Recurring;
  tx?: Transaction;
};

/** Ожидаемые до конца месяца платежи и поступления: неотмеченные регулярные + операции с будущей датой. */
export function plannedThisMonth(s: State, today = todayKey()): PlannedItem[] {
  const m = monthKey(today);
  const out: PlannedItem[] = [];
  for (const r of s.recurring) {
    if (r.paid.includes(m)) continue;
    const date = dueDate(r, m);
    if (notYetActive(r, date)) continue;
    out.push({ key: `r:${r.id}`, date, name: r.name, category: r.category, type: r.type, amount: r.amount, overdue: date < today, recurring: r });
  }
  for (const t of s.transactions) {
    if (t.date <= today || monthKey(t.date) !== m || t.type === "transfer") continue;
    out.push({ key: `t:${t.id}`, date: t.date, name: t.note || t.category, category: t.category, type: t.type, amount: t.amount, overdue: false, tx: t });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Будущие операции с датой позже сегодняшней (любой месяц), ближайшие сверху. */
export function futureTransactions(s: State, today = todayKey()) {
  return s.transactions.filter((t) => t.date > today).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Дневной бюджет. Детерминированная методика (без ИИ):
 *  свободно = доходы месяца до вчера − расходы месяца до вчера
 *             + ожидаемые поступления − ожидаемые платежи (до конца месяца);
 *  лимит на день = свободно ÷ дней до конца месяца (включая сегодня);
 *  осталось сегодня = лимит − потрачено сегодня;
 *  прогноз = свободно − потрачено сегодня − средний темп трат × оставшиеся дни после сегодня,
 *  где темп = обычные расходы месяца до вчера ÷ прошедшие дни (без отметок регулярных платежей,
 *  без запланированных трат — они учтены отдельно — и без крупных разовых трат > 5 медиан).
 * Переводы между счетами и в копилки не считаются ни доходом, ни расходом.
 */
/** Порог «крупной разовой траты»: больше 5 медиан (в копейках). Нужно хотя бы 5 трат, иначе порога нет. */
export function oneOffThreshold(values: number[]) {
  if (values.length < 5) return Infinity;
  const v = [...values].sort((a, b) => a - b);
  const mid = v.length >> 1;
  const median = v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  return median * 5;
}

export function dailyBudget(s: State, today = todayKey()) {
  const m = monthKey(today);
  const dayNum = Number(today.slice(8, 10));
  const daysLeft = daysInMonth(m) - dayNum + 1;
  let incomeBefore = 0;
  let expenseBefore = 0;
  const paceItems: number[] = [];
  let spentToday = 0;
  let incomeToday = 0;
  for (const t of s.transactions) {
    if (monthKey(t.date) !== m || t.date > today) continue;
    const v = toMinor(t.amount);
    if (t.date === today) {
      if (t.type === "expense") spentToday += v;
      else if (t.type === "income") incomeToday += v;
      continue;
    }
    if (t.type === "income") incomeBefore += v;
    else if (t.type === "expense") {
      expenseBefore += v;
      if (!t.recurringId) paceItems.push(v);
    }
  }
  const planned = plannedThisMonth(s, today);
  let plannedExpense = 0;
  let plannedIncome = 0;
  for (const p of planned) {
    if (p.type === "expense") plannedExpense += toMinor(p.amount);
    else plannedIncome += toMinor(p.amount);
  }
  // Доход, пришедший сегодня, увеличивает свободные деньги, но не лимит «на сегодня» задним числом
  const free = incomeBefore + incomeToday - expenseBefore + plannedIncome - plannedExpense;
  const limit = free > 0 ? Math.floor(free / daysLeft) : 0;
  const daysPassed = dayNum - 1;
  // Крупные разовые траты (аренда, техника) не повторяются каждый день — не растягиваем их на весь месяц
  const oneOff = oneOffThreshold(paceItems);
  const paceBase = paceItems.reduce((x, v) => (v > oneOff ? x : x + v), 0);
  const pace = daysPassed > 0 ? Math.round(paceBase / daysPassed) : 0;
  const forecast = free - spentToday - pace * (daysLeft - 1);
  return {
    month: m,
    daysLeft,
    free: fromMinor(free),
    limit: fromMinor(limit),
    spentToday: fromMinor(spentToday),
    leftToday: fromMinor(limit - spentToday),
    plannedExpense: fromMinor(plannedExpense),
    plannedIncome: fromMinor(plannedIncome),
    pace: fromMinor(pace),
    forecast: fromMinor(forecast),
    /** Прогноз расходов за месяц: уже потрачено + темп × оставшиеся дни + ожидаемые платежи. */
    expenseForecast: fromMinor(expenseBefore + spentToday + pace * (daysLeft - 1) + plannedExpense),
    /** Есть ли из чего считать: доходы месяца или ожидаемые поступления. */
    hasBase: incomeBefore + incomeToday + plannedIncome > 0,
    planned,
  };
}
```


### life/lib/format.ts

```ts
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
```


### life/lib/intelligence.ts

```ts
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
```


### life/lib/money.ts

```ts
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
```


### life/lib/sanitize.ts

```ts
import type { Account, Budget, DocFolder, Recurring, SavingGoal, State, Transaction } from "./store";

// E13: проверка данных из файла копии (и из памяти телефона). Битые записи отбрасываются,
// а не ломают экраны; всё, что не относится к финансам (задачи, здоровье), сохраняется как есть.

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown) => typeof v === "string" && v.length > 0 && v.length <= 200;
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e12;
const date = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const optStr = (v: unknown) => v === undefined || typeof v === "string";
const round2 = (n: number) => Math.round(n * 100) / 100;

function accounts(v: unknown): Account[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((a) => isObj(a) && str(a.id) && str(a.name))
    .map((a) => ({
      ...a,
      id: a.id as string,
      name: a.name as string,
      start: num(a.start) ? round2(a.start as number) : 0,
      video: num(a.video) ? (a.video as number) : 0,
      kind: ["card", "cash", "savings", "other"].includes(a.kind as string) ? (a.kind as Account["kind"]) : undefined,
    }));
}

function transactions(v: unknown): Transaction[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(
      (t) =>
        isObj(t) &&
        str(t.id) &&
        ["expense", "income", "transfer"].includes(t.type as string) &&
        num(t.amount) &&
        (t.amount as number) > 0 &&
        date(t.date) &&
        typeof t.accountId === "string" &&
        typeof t.category === "string" &&
        optStr(t.note) &&
        optStr(t.toAccountId) &&
        optStr(t.goalId),
    )
    .map((t) => ({ ...(t as Transaction), amount: round2(t.amount as number) }));
}

function recurring(v: unknown): Recurring[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(
      (r) =>
        isObj(r) &&
        str(r.id) &&
        str(r.name) &&
        ["expense", "income"].includes(r.type as string) &&
        num(r.amount) &&
        (r.amount as number) > 0 &&
        num(r.day) &&
        typeof r.accountId === "string",
    )
    .map((r) => ({
      ...(r as Recurring),
      amount: round2(r.amount as number),
      day: Math.min(31, Math.max(1, Math.round(r.day as number))),
      category: typeof r.category === "string" ? r.category : "Другое",
      paid: Array.isArray(r.paid) ? (r.paid as unknown[]).filter((m): m is string => typeof m === "string") : [],
      createdAt: date(r.createdAt) ? (r.createdAt as string) : undefined,
    }));
}

function savings(v: unknown): SavingGoal[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((g) => isObj(g) && str(g.id) && str(g.name) && num(g.target))
    .map((g) => ({ id: g.id as string, name: g.name as string, target: round2(g.target as number), deadline: date(g.deadline) ? (g.deadline as string) : undefined }));
}

function budgets(v: unknown): Budget[] {
  if (!Array.isArray(v)) return [];
  return v.filter((b) => isObj(b) && str(b.category) && num(b.limit) && (b.limit as number) > 0) as Budget[];
}

function folders(v: unknown, fallback: DocFolder[]): DocFolder[] {
  if (!Array.isArray(v)) return fallback;
  return v
    .filter((f) => isObj(f) && str(f.id) && str(f.name))
    .map((f) => ({ ...(f as DocFolder), files: Array.isArray(f.files) ? (f.files as DocFolder["files"]).filter((x) => isObj(x) && str(x.id)) : [] }));
}

export type CleanReport = { transactions: number; dropped: number };

/** Привести данные к правильному виду. Бросает ошибку, только если это вообще не копия ayra. */
export function sanitizeState(raw: unknown, defaults: State): { state: State; report: CleanReport } {
  if (!isObj(raw) || raw.version !== 1) throw new Error("Это не файл копии ayra");
  const counts = (k: string) => (Array.isArray(raw[k]) ? (raw[k] as unknown[]).length : 0);
  const st: State = {
    ...defaults,
    ...raw, // задачи, здоровье и прочие старые поля сохраняются
    version: 1,
    accounts: accounts(raw.accounts),
    transactions: transactions(raw.transactions),
    recurring: recurring(raw.recurring),
    savings: savings(raw.savings),
    budgets: budgets(raw.budgets),
    folders: folders(raw.folders, defaults.folders),
    currency: typeof raw.currency === "string" && raw.currency.length <= 6 ? raw.currency : defaults.currency,
    dismissed: isObj(raw.dismissed) ? (raw.dismissed as Record<string, string>) : undefined,
  } as State;
  if (!st.accounts.length) st.accounts = defaults.accounts;
  const dropped =
    counts("accounts") - (Array.isArray(raw.accounts) ? st.accounts.length : 0) +
    counts("transactions") - st.transactions.length +
    counts("recurring") - st.recurring.length +
    counts("savings") - st.savings.length +
    counts("budgets") - st.budgets.length;
  return { state: st, report: { transactions: st.transactions.length, dropped: Math.max(0, dropped) } };
}
```


### life/lib/splash.ts

```ts
/** Ключ в sessionStorage: заставку уже показали в этом сеансе. */
export const SPLASH_KEY = "ayra-splash";
```


### life/lib/store.ts

```ts
"use client";

import { useSyncExternalStore } from "react";
import type { Period } from "./date";
import { sanitizeState, type CleanReport } from "./sanitize";

// ---------------------------------------------------------------------------
// Типы данных приложения. Всё хранится в памяти браузера (localStorage) на
// вашем телефоне: без регистрации и без сервера.

export type Goal = {
  id: string;
  title: string;
  period: Period;
  /** Дата, с которой цель действует (начало периода). */
  date: string;
  deadline?: string;
  /** Ручной прогресс 0–100, если к цели не привязаны задачи. */
  progress: number;
  done: boolean;
};

export type Task = {
  id: string;
  title: string;
  period: Period;
  /** Дата, к периоду которой относится задача. */
  date: string;
  goalId?: string;
  done: boolean;
  doneAt?: string;
};

export type Habit = {
  id: string;
  title: string;
  period: Period;
  /** Сколько раз за период нужно выполнить. */
  target: number;
  /** Даты выполнения (одна запись = один раз). */
  log: string[];
  /** Дата создания: до неё привычка не учитывается в статистике. */
  createdAt?: string;
  archived?: boolean;
};

export type Profile = {
  sex: "m" | "f";
  birthYear?: number;
  height?: number; // см
  goalWeight?: number; // кг
  waterGoal: number; // мл
  stepsGoal: number;
  sleepGoal: number; // часы
};

export type WeightEntry = { date: string; kg: number };
export type MeasureEntry = {
  date: string;
  neck?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  arm?: number;
  thigh?: number;
};
export type SleepEntry = { date: string; hours: number; quality?: number };

export type AccountKind = "card" | "cash" | "savings" | "other";
export type Account = {
  id: string;
  name: string;
  /** Начальный остаток — сколько было на счёте, когда его добавили. */
  start: number;
  /** Номер узора карты (исторически — номер видео). */
  video: number;
  /** Тип счёта (необязательный: у старых счетов его нет). */
  kind?: AccountKind;
};
export type TxType = "expense" | "income" | "transfer";
/**
 * Операция. Для перевода (transfer):
 *  счёт → счёт:      accountId → toAccountId
 *  счёт → копилка:   accountId → goalId
 *  копилка → счёт:   goalId → toAccountId (accountId пустой)
 */
export type Transaction = {
  id: string;
  type: TxType;
  amount: number;
  category: string;
  accountId: string;
  date: string;
  note?: string;
  toAccountId?: string;
  goalId?: string;
  /** Операция создана отметкой регулярного платежа (не участвует в «темпе» трат). */
  recurringId?: string;
};
export type Budget = { category: string; limit: number };
/** Регулярный платёж или поступление: подписка, аренда, зарплата. */
export type Recurring = {
  id: string;
  name: string;
  type: "expense" | "income";
  amount: number;
  category: string;
  accountId: string;
  /** День месяца 1–31 (если в месяце меньше дней — последний день). */
  day: number;
  /** Месяцы YYYY-MM, за которые уже отмечено. */
  paid: string[];
  /** Дата создания: платежи с датой раньше неё не считаются просроченными. */
  createdAt?: string;
};
/** Копилка — цель накопления. Сколько в ней лежит, считается по переводам. */
export type SavingGoal = { id: string; name: string; target: number; deadline?: string };

/** Файл в папке на главной. Сам файл (фото, PDF) лежит в IndexedDB, здесь — только описание. */
export type FolderItem = { id: string; name: string; type: string; size: number; date: string };
export type FolderArt = "aurora" | "ember" | "dusk" | "glacier" | "verdant";
export type DocFolder = { id: string; name: string; art: FolderArt; seed: number; files: FolderItem[] };

export type State = {
  version: 1;
  goals: Goal[];
  tasks: Task[];
  habits: Habit[];
  profile: Profile;
  weights: WeightEntry[];
  measures: MeasureEntry[];
  sleep: SleepEntry[];
  water: Record<string, number>;
  steps: Record<string, number>;
  accounts: Account[];
  transactions: Transaction[];
  budgets: Budget[];
  recurring: Recurring[];
  savings: SavingGoal[];
  folders: DocFolder[];
  currency: string;
  /** Экономия энергии: без анимированного фона, надписи и видео на картах. */
  saver?: boolean;
  /** «Живой» анимированный фон из символов (по умолчанию выключен — статичная геометрия). */
  liveBg?: boolean;
  /** Как показывать счета на главной: компактный список (по умолчанию) или 3D-карты. */
  accountsView?: "list" | "cards";
  /** Скрытые советы помощника: id → дата, когда скрыли (через 7 дней покажутся снова). */
  dismissed?: Record<string, string>;
};

export const EXPENSE_CATEGORIES = [
  "Продукты",
  "Кафе",
  "Транспорт",
  "Жильё",
  "Связь",
  "Здоровье",
  "Одежда",
  "Развлечения",
  "Подписки",
  "Образование",
  "Красота",
  "Подарки",
  "Другое",
];
export const INCOME_CATEGORIES = ["Зарплата", "Подработка", "Подарки", "Кэшбэк", "Проценты", "Другое"];

export const DEFAULT_STATE: State = {
  version: 1,
  goals: [],
  tasks: [],
  habits: [],
  profile: { sex: "m", waterGoal: 2000, stepsGoal: 10000, sleepGoal: 8 },
  weights: [],
  measures: [],
  sleep: [],
  water: {},
  steps: {},
  accounts: [
    { id: "cash", name: "Наличные", start: 0, video: 2 },
    { id: "card", name: "Карта", start: 0, video: 0 },
  ],
  transactions: [],
  budgets: [],
  recurring: [],
  savings: [],
  folders: [
    { id: "docs", name: "Документы", art: "aurora", seed: 3, files: [] },
    { id: "receipts", name: "Чеки", art: "ember", seed: 11, files: [] },
    { id: "misc", name: "Договоры", art: "verdant", seed: 7, files: [] },
  ],
  currency: "₽",
};

const KEY = "ayra-life-v1";
let state: State = DEFAULT_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const { state: clean, report } = sanitizeState(JSON.parse(raw), DEFAULT_STATE);
      state = clean;
      // если что-то пришлось отбросить — исходник сохраняем отдельно, ничего не теряем навсегда
      if (report.dropped) localStorage.setItem(`${KEY}-raw-${Date.now()}`, raw);
    }
  } catch {
    // повреждённые данные — начинаем с чистого листа, старые не трогаем (не сохраняем поверх)
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // память переполнена или приватный режим Safari — данные останутся до перезагрузки
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY && e.newValue) {
      try {
        state = sanitizeState(JSON.parse(e.newValue), DEFAULT_STATE).state;
        listeners.forEach((l) => l());
      } catch {
        // данные из другой вкладки повреждены — оставляем текущие
      }
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  load();
  return state;
}

const getServerSnapshot = () => DEFAULT_STATE;

/** Весь state целиком. Компонент перерисуется при любом изменении. */
export function useAppState(): State {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** true после загрузки на устройстве — чтобы не мигали пустые экраны. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/** Изменить данные: передайте функцию, которая возвращает новую версию state. */
export function update(fn: (s: State) => State) {
  load();
  state = fn(state);
  save();
  listeners.forEach((l) => l());
}

export function exportData(): string {
  load();
  return JSON.stringify(state, null, 2);
}

const BACKUP_KEY = "ayra-life-before-import";

/**
 * Загрузить копию (E13): данные проверяются, битые записи отбрасываются.
 * Текущие данные сохраняются отдельно — загрузку можно отменить.
 */
export function importData(json: string): CleanReport {
  const { state: next, report } = sanitizeState(JSON.parse(json), DEFAULT_STATE);
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify(state));
  } catch {
    // нет места — загрузка всё равно возможна, но без отмены
  }
  update(() => next);
  return report;
}

export const hasImportBackup = () => {
  try {
    return !!localStorage.getItem(BACKUP_KEY);
  } catch {
    return false;
  }
};

/** Вернуть данные, которые были до последней загрузки копии. */
export function undoImport() {
  const raw = localStorage.getItem(BACKUP_KEY);
  if (!raw) return false;
  const { state: prev } = sanitizeState(JSON.parse(raw), DEFAULT_STATE);
  update(() => prev);
  localStorage.removeItem(BACKUP_KEY);
  return true;
}

export function resetData() {
  update(() => DEFAULT_STATE);
}
```


### life/lib/utils.ts

```ts
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Сообщаем склейке классов о нашей шкале шрифтов (DESIGN.md): text-display/title/… — это РАЗМЕР,
// а не цвет текста. Иначе, например, "text-sub" и "text-primary-foreground" считались бы
// конфликтующими цветами, и у кнопки пропадал бы цвет текста.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["display", "title", "headline", "body", "sub", "caption"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```


### life/next.config.ts

```ts
import type { NextConfig } from "next";

// Статический экспорт: сайт собирается в обычные HTML/JS файлы (папка out/),
// поэтому его можно бесплатно разместить на Vercel, Netlify или GitHub Pages.
// Для GitHub Pages сайт живёт не в корне домена, а по адресу /ayra/life-app,
// поэтому при сборке для Pages передаётся PAGES_BASE_PATH (см. npm run build:pages).
const basePath = process.env.PAGES_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
```


### life/package.json

```json
{
  "name": "life",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "build:pages": "PAGES_BASE_PATH=/ayra/life-app next build && rm -rf ../life-app && cp -r out ../life-app && touch ../.nojekyll",
    "test": "for f in tests/*.test.ts; do echo \"$f\"; tsx \"$f\" || exit 1; done"
  },
  "dependencies": {
    "@animate-ui/react": "^2.4.6",
    "@fontsource-variable/manrope": "^5.3.2",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "lucide-react": "^1.89.0",
    "motion": "^15.0.2",
    "next": "16.5.1",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "tailwind-merge": "^3.7.3"
  },
  "devDependencies": {
    "@tailwindcss/turbopack": "4.3.3",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^10",
    "eslint-config-next": "16.5.1",
    "tailwindcss": "4.3.3",
    "tsx": "^4.23.15",
    "typescript": "^5"
  }
}
```


### life/tests/accounts.test.ts

```ts
import { deleteAccountMove, deleteAccountDrop, accountKind } from "../lib/accounts";
import { capital, accountBalance, goalSaved } from "../lib/finance";
const T="2026-12-11";
const tx=(id:string,type:string,amount:number,x:any={})=>({id,type,amount,category:"Кафе",accountId:"a",date:"2026-12-05",...x});
const s:any={accounts:[{id:"a",name:"Карта",start:1000.1,video:0},{id:"b",name:"Нал",start:500,video:1}],savings:[{id:"g",name:"Отпуск",target:9}],
 recurring:[{id:"r",accountId:"a"}],budgets:[],
 transactions:[tx("1","expense",200.2),tx("2","income",300),tx("3","transfer",100,{toAccountId:"b"}),tx("4","transfer",250,{goalId:"g"}),tx("5","transfer",50,{accountId:"",goalId:"g",toAccountId:"a"}),tx("6","expense",10,{accountId:"b"}),tx("7","transfer",40,{accountId:"b",toAccountId:"a"})]};
let ok=0,bad=0;const eq=(n:string,a:any,b:any)=>{if(JSON.stringify(a)===JSON.stringify(b))ok++;else{bad++;console.log("FAIL",n,a,b)}};
const cap0=capital(s,T), g0=goalSaved(s,"g",T), b0=accountBalance(s,"b",T), a0=accountBalance(s,"a",T);
const m=deleteAccountMove(s,"a","b");
eq("move capital same", capital(m,T), cap0);
eq("move goal same", goalSaved(m,"g",T), g0);
eq("move b = a+b", accountBalance(m,"b",T), Math.round((a0+b0)*100)/100);
eq("move recurring", m.recurring[0].accountId, "b");
eq("move self transfers dropped", m.transactions.some((t:any)=>t.id==="3"||t.id==="7"), false);
const d=deleteAccountDrop(s,"a");
eq("drop goal same", goalSaved(d,"g",T), g0);
eq("drop b same", accountBalance(d,"b",T), b0);
eq("drop capital minus a", capital(d,T), Math.round((cap0-a0)*100)/100);
eq("drop recurring", d.recurring.length, 0);
eq("kind", [accountKind({name:"Наличные"}),accountKind({name:"Накопительный"}),accountKind({name:"Тинькофф"}),accountKind({name:"x",kind:"other"})],["cash","savings","card","other"]);
console.log({ok,bad});
if (bad) process.exit(1);
```


### life/tests/budget.test.ts

```ts
import { dailyBudget, monthTotals, accountBalance, upcoming, recurringStatus, payRecurring } from "../lib/finance";
const T = "2026-12-11";
const base: any = { accounts:[{id:"a",name:"Карта",start:1000,video:0}], savings:[], recurring:[], transactions:[], budgets:[], currency:"₽" };
const tx = (id:string,type:string,amount:number,date:string,extra:any={}) => ({id,type,amount,category:"Кафе",accountId:"a",date,...extra});
let ok=0, bad=0; const eq=(n:string,a:any,b:any)=>{ if(JSON.stringify(a)===JSON.stringify(b)) ok++; else {bad++; console.log("FAIL",n,a,"≠",b);} };
// E2: future income not in totals/balance
const s1 = {...base, transactions:[tx("1","income",50000,"2026-12-01"), tx("2","income",30000,"2026-12-25"), tx("3","expense",0.1,"2026-12-05"), tx("4","expense",0.2,"2026-12-06")]};
eq("totals", monthTotals(s1,"2026-12",T), {income:50000,expense:0.3});
eq("balance", accountBalance(s1,"a",T), 50999.7);
// daily budget: income 50000 + planned 30000 - expense .3 → free 79999.7, days left 21
const b = dailyBudget(s1, T);
eq("free", b.free, 79999.7); eq("days", b.daysLeft, 21); eq("limit", b.limit, 3809.5); eq("plannedInc", b.plannedIncome, 30000);
// spent today
const s2 = {...s1, transactions:[...s1.transactions, tx("5","expense",500,T), tx("6","transfer",1000,T,{toAccountId:"b"})]};
const b2 = dailyBudget(s2,T); eq("spent", b2.spentToday, 500); eq("left", b2.leftToday, 3309.5); eq("free same", b2.free, 79999.7);
// pace: 0.3 over 10 days → 0.03; forecast = free-500-0.03*20
eq("forecast", b2.forecast, 79499.1);
// recurring paid tx excluded from pace
const s3 = {...base, transactions:[tx("1","income",10000,"2026-12-01"), tx("2","expense",1000,"2026-12-02",{recurringId:"r"}), tx("3","expense",1000,"2026-12-03")]};
eq("pace", dailyBudget(s3,T).pace, 100);
// E3: recurring created today with day 8 → not overdue, next month
const r = {id:"r",name:"Музыка",type:"expense",amount:299,category:"Подписки",accountId:"a",day:8,paid:[],createdAt:T};
const s4 = {...base, recurring:[r]};
eq("e3 upcoming", upcoming(s4,0).filter(u=>u.overdue).length, 0);
eq("e3 status", recurringStatus(r as any,T), {m:"2027-01",date:"2027-01-08",paid:false,overdue:false});
eq("e3 not planned", dailyBudget(s4,T).plannedExpense, 0);
// old recurring without createdAt still overdue
const r2 = {...r, createdAt: undefined};
eq("legacy overdue", upcoming({...base, recurring:[r2]},0).filter(u=>u.overdue).length, 1);
eq("legacy planned", dailyBudget({...base, recurring:[r2], transactions:[tx("1","income",1000,"2026-12-01")]},T).plannedExpense, 299);
// payRecurring sets recurringId
eq("recId", payRecurring(s4 as any, r as any, "2027-01", "x").transactions[0].recurringId, "r");
// no base
eq("nobase", dailyBudget(base,T).hasBase, false);
// overspend
const s5 = {...base, transactions:[tx("1","income",1000,"2026-12-01"), tx("2","expense",2000,"2026-12-02")]};
const b5=dailyBudget(s5,T); eq("neg free", b5.free, -1000); eq("limit0", b5.limit, 0);
// last day of month
eq("lastday days", dailyBudget(s1,"2026-12-31").daysLeft, 1);
console.log({ok,bad});
// one-off excluded: 5 small (100) + rent 30000 over 10 days → pace = 500/10 = 50
const s6 = {...base, transactions:[tx("i","income",90000,"2026-12-01"), ...[1,2,3,4,5].map(d=>tx("e"+d,"expense",100,`2026-12-0${d}`)), tx("rent","expense",30000,"2026-12-06")]};
eq("oneoff pace", dailyBudget(s6,T).pace, 50); eq("oneoff still spent", dailyBudget(s6,T).free, 59500);
console.log({ok,bad});
import { comparePeriods, averageMonths, monthStats, deltaPct } from "../lib/analytics";
{
const st:any={...base, transactions:[
 tx("a1","income",1000,"2026-11-03"), tx("a2","expense",300,"2026-11-05"), tx("a3","expense",700,"2026-11-20"),
 tx("b1","income",2000,"2026-12-02"), tx("b2","expense",100,"2026-12-04"), tx("b3","transfer",999,"2026-12-04",{toAccountId:"x"}), tx("b4","expense",50,"2026-12-25"),
 tx("c1","expense",900,"2026-10-10")]};
const c=comparePeriods(st,"2026-12",T);
eq("cmp now", [c.now.income,c.now.expense], [2000,100]);
eq("cmp before same days", [c.before.income,c.before.expense], [1000,300]);
const c2=comparePeriods(st,"2026-11",T);
eq("cmp past full", [c2.now.expense,c2.before.expense], [1000,900]);
eq("avg", averageMonths(st,"2026-12"), {months:2,income:500,expense:950});
const ms=monthStats(st,"2026-12",T); eq("perDay", ms.perDay, 9.09); eq("rate", ms.rate, 95);
eq("delta", [deltaPct(150,100),deltaPct(5,0)], [50,null]);
eq("31 vs 30", comparePeriods(st,"2026-12","2026-12-31").before.expense, 1000);
console.log({ok,bad});
}
if (bad) process.exit(1);
```


### life/tests/filters.test.ts

```ts
import { filterTransactions, listTotals, emptyFilter, activeCount } from "../lib/filters";
const T="2026-12-11";
const tx=(id:string,type:string,amount:number,date:string,x:any={})=>({id,type,amount,category:"Кафе",accountId:"a",date,...x});
const s:any={accounts:[{id:"a",name:"Карта"},{id:"b",name:"Нал"}],transactions:[
 tx("1","expense",250,"2026-12-10"), tx("2","income",1000,"2026-12-01",{category:"Зарплата"}), tx("3","transfer",500,"2026-12-05",{toAccountId:"b",category:"Перевод"}),
 tx("4","expense",1200.5,"2026-11-20",{accountId:"b",category:"Продукты",note:"Ашан"}), tx("5","expense",99,"2026-12-20",{note:"будущая"})]};
const title=(t:any)=>t.note||t.category;
let ok=0,bad=0; const eq=(n:string,a:any,b:any)=>{if(JSON.stringify(a)===JSON.stringify(b))ok++;else{bad++;console.log("FAIL",n,a,b)}};
const ids=(f:any)=>filterTransactions(s,{...emptyFilter(T),...f},title,T).map((t:any)=>t.id).join(",");
eq("month", ids({}), "1,2,3,5");
eq("acct b", ids({account:"b"}), "3");
eq("acct b all", ids({account:"b",period:"all"}), "3,4");
eq("cat", ids({category:"Продукты",period:"all"}), "4");
eq("cat excludes transfer", ids({category:"Перевод"}), "");
eq("query all dates", ids({query:"ашан"}), "4");
eq("query amount", ids({query:"1 200,50"}), "4");
eq("query week respected", ids({query:"ашан",period:"week"}), "");
eq("week", ids({period:"week"}), "1,3");
eq("custom", ids({period:"custom",from:"2026-11-15",to:"2026-12-02"}), "2,4");
eq("custom swapped", ids({period:"custom",from:"2026-12-02",to:"2026-11-15"}), "2,4");
const tot=listTotals(filterTransactions(s,emptyFilter(T),title,T),T);
eq("totals", tot, {income:1000,expense:250,net:750,planned:1});
eq("count", activeCount({...emptyFilter(T),account:"a",period:"week"}), 2);
console.log({ok,bad});
if (bad) process.exit(1);
```


### life/tests/intelligence.test.ts

```ts
import { answer, parseRange, parseCategories } from "../lib/intelligence";
const T="2026-12-11";
const tx=(id:string,type:string,amount:number,date:string,cat:string,x:any={})=>({id,type,amount,category:cat,accountId:"card",date,...x});
const s:any={currency:"₽",accounts:[{id:"card",name:"Карта",start:1000,video:0},{id:"cash",name:"Наличные",start:0,video:1}],
 savings:[{id:"g",name:"Отпуск",target:100000}],budgets:[],
 recurring:[{id:"r",name:"Интернет",type:"expense",amount:700,category:"Связь",accountId:"card",day:13,paid:[]}],
 transactions:[tx("1","income",90000,"2026-12-01","Зарплата"),tx("2","expense",1200.5,"2026-12-03","Продукты"),tx("3","expense",800,"2026-12-10","Кафе",{note:"Суши"}),
 tx("4","expense",30000,"2026-11-06","Жильё",{note:"Аренда"}),tx("5","expense",500,"2026-11-05","Кафе"),tx("6","transfer",20000,"2026-12-05","Перевод",{goalId:"g"}),
 tx("7","expense",5000,"2026-12-20","Продукты"),tx("8","income",80000,"2026-11-01","Зарплата"),tx("9","expense",300,T,"Транспорт")]};
let ok=0,bad=0;
const has=(q:string,sub:string|RegExp)=>{const a=answer(q,s,T);const t=(a.text+" "+(a.lines??[]).map(l=>l.label+" "+l.value).join(" ")).replace(/[\u00a0\u202f]/g," ");const r=typeof sub==="string"?t.includes(sub):sub.test(t); if(r)ok++;else{bad++;console.log("FAIL",q,"→",t,"expected",sub)}};
has("Сколько я потратил на еду в этом месяце?","2 000,50"); // 1200.5+800, future 5000 excluded
has("сколько потратил на кафе в прошлом месяце","500");
has("Сколько заработал в прошлом месяце?","80 000");
has("Какие платежи скоро?","Интернет");
has("сколько у меня денег","Всего");
has("сколько на карте","На счёте «Карта»");
has("сколько в копилках","20 000");
has("сколько на отпуск","Отпуск");
has("на что больше всего трачу","Продукты");
has("самая большая трата за ноябрь","30 000");
has("сравни с прошлым месяцем",/больше|меньше/);
has("сколько потратил сегодня","300");
has("сколько потратил вчера","800"); has("сколько потратил позавчера","не было");
has("хватит ли денег до конца месяца",/останется|не хватит/);
has("кофе 250","Похоже на запись");
const u=answer("какая погода",s,T); if(u.unknown) ok++; else {bad++;console.log("FAIL unknown",u.text)}
const r=parseRange(" за май ",T); if(r.from==="2026-05-01"&&r.to==="2026-05-31") ok++; else {bad++;console.log("FAIL may",r)}
const r2=parseRange(" на прошлой неделе ",T); if(r2.from==="2026-11-30"&&r2.to==="2026-12-06") ok++; else {bad++;console.log("FAIL week",r2)}
const c=parseCategories(" на такси и метро "); if(c.join()==="Транспорт") ok++; else {bad++;console.log("FAIL cat",c)}
console.log({ok,bad});
if (bad) process.exit(1);
```


### life/tests/parser.test.ts

```ts
import { parseQuick, readAddParam } from "../lib/assistant";
const s: any = { accounts:[{id:"cash",name:"Наличные"},{id:"card",name:"Карта"}], transactions:[], recurring:[], savings:[], budgets:[] };
let ok=0,bad=0;
const c=(q:string, exp:any)=>{ const p:any=parseQuick(q,s); const got:any={}; for(const k in exp) got[k]=p?.[k]; if(JSON.stringify(got)===JSON.stringify(exp)) ok++; else {bad++; console.log("FAIL",q,got,"≠",exp);} };
c("кофе 250",{amount:250,category:"Кафе",type:"expense"});
c("iphone 15 за 90000",{amount:90000,note:"Iphone 15"}); c("iphone 15 за 90000 картой",{amount:90000,note:"Iphone 15",accountId:"card"}); c("за квартиру 30000",{amount:30000,note:"За квартиру"});
c("2 кофе по 150",{amount:300,category:"Кафе",note:"2 × кофе"});
c("купил 3 книги 900",{amount:900,category:"Образование"});
c("обед -300",{amount:300,note:"Обед",type:"expense"});
c("+5000 подработка",{amount:5000,type:"income"});
c("+5000",{amount:5000,type:"income"});
c("продукты 1.200,50",{amount:1200.5});
c("продукты 1 200,50 картой",{amount:1200.5,accountId:"card"});
c("такси 1.5к",{amount:1500,category:"Транспорт"});
c("зарплата 90 000",{amount:90000,type:"income",category:"Зарплата"});
c("аренда 30 тыс",{amount:30000,category:"Жильё"});
c("iphone 15 pro 120000 ₽",{amount:120000});
c("вчера продукты 1200",{amount:1200});
c("кофе",{});
c("ремонт 1.200",{amount:1200});
c("штраф 500р",{amount:500});
const r=(q:string,e:any)=>{const g=readAddParam(q); if(g===e) ok++; else {bad++; console.log("FAIL add",q,g,"≠",e);} };
r("?add=+5000", "+5000"); r("?add=%2B5000%20зарплата","+5000 зарплата"); r("?add=кофе+250","кофе 250"); r("?add=%D0%BA%D0%BE%D1%84%D0%B5%20250","кофе 250"); r("?x=1","" as any===""?null:null); r("?add=+5000+зп","+5000 зп");
console.log({ok,bad});
if (bad) process.exit(1);
```


### life/tests/sanitize.test.ts

```ts
import { sanitizeState } from "../lib/sanitize";
const D:any={version:1,accounts:[{id:"cash",name:"Наличные",start:0,video:2}],transactions:[],recurring:[],savings:[],budgets:[],folders:[{id:"docs",name:"Д",files:[]}],currency:"₽",tasks:[],goals:[]};
let ok=0,bad=0;const eq=(n:string,a:any,b:any)=>{if(JSON.stringify(a)===JSON.stringify(b))ok++;else{bad++;console.log("FAIL",n,a,b)}};
const th=(n:string,f:()=>void)=>{try{f();bad++;console.log("FAIL no throw",n)}catch{ok++}};
th("not obj",()=>sanitizeState(null,D)); th("array",()=>sanitizeState([],D)); th("v2",()=>sanitizeState({version:2},D));
const raw={version:1,tasks:[{id:"t"}],accounts:[{id:"a",name:"Карта",start:"x"},{name:"bad"}],
 transactions:[{id:"1",type:"expense",amount:10.005,date:"2026-12-01",accountId:"a",category:"Кафе"},{id:"2",type:"expense",amount:-5,date:"2026-12-01",accountId:"a",category:"Кафе"},{id:"3",type:"weird",amount:5,date:"2026-12-01",accountId:"a",category:"x"},{id:"4",type:"income",amount:5,date:"12/01/2026",accountId:"a",category:"x"},{id:"5",type:"transfer",amount:7,date:"2026-12-02",accountId:"",goalId:"g",toAccountId:"a",category:"Перевод"}],
 recurring:[{id:"r",name:"Сеть",type:"expense",amount:700,day:40,accountId:"a",paid:["2026-11",5]}],savings:[{id:"g",name:"Отпуск",target:"1"}],budgets:[{category:"Кафе",limit:0}],currency:"<script>alert(1)</script>"};
const {state,report}=sanitizeState(raw,D);
eq("accounts", state.accounts.map((a:any)=>[a.id,a.start]), [["a",0]]);
eq("tx", state.transactions.map((t:any)=>t.id+":"+t.amount), ["1:10.01","5:7"]);
eq("rec", [state.recurring[0].day, state.recurring[0].paid], [31,["2026-11"]]);
eq("savings dropped", state.savings.length, 0);
eq("budget dropped", state.budgets.length, 0);
eq("currency", state.currency, "₽");
eq("tasks kept", (state as any).tasks, [{id:"t"}]);
eq("report", report, {transactions:2,dropped:6});
eq("empty accounts → defaults", sanitizeState({version:1},D).state.accounts[0].id, "cash");
console.log({ok,bad});
if (bad) process.exit(1);
```


### life/tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
```


### 404.html (корень репозитория)

```html
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Страница не найдена — ayra</title>
<script>
  // Неверный адрес внутри приложения — показываем его собственную страницу «не найдено»
  if (location.pathname.indexOf("/ayra/life-app/") === 0) location.replace("/ayra/life-app/404/");
</script>
<style>
  html,body{margin:0;height:100%;background:#050505;color:#f5f5f5;font:16px/1.5 -apple-system,system-ui,sans-serif}
  main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center}
  h1{margin:0;font-size:22px}
  p{margin:0;color:#929292}
  a{margin-top:8px;display:inline-block;padding:12px 20px;border-radius:16px;background:#1d1d1d;color:#f5f5f5;text-decoration:none}
</style>
</head>
<body>
<main>
  <h1>Страница не найдена</h1>
  <p>Возможно, адрес устарел или в нём опечатка.</p>
  <a href="/ayra/">На главную</a>
</main>
</body>
</html>
```


— Конец файла —
