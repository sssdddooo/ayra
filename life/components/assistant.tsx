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
