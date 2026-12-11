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
