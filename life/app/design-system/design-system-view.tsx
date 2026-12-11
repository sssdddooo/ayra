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
