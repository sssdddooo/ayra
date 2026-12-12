
"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";
import { usePrivacy } from "@/components/privacy";
import Link from "next/link";

import {
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  Lightbulb,
  Mic,
  MicOff,
  Sparkles,
  ThumbsUp,
  X,
} from "lucide-react";

import {
  Card,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  CategoryIcon,
  TxForm,
} from "@/components/finance";

import { Sheet } from "@/components/ui/sheet";

import {
  update,
  type State,
  type Transaction,
} from "@/lib/store";

import {
  insights,
  parseQuick,
  type Insight,
  type Parsed,
} from "@/lib/assistant";

import {
  addDays,
  monthKey,
  shortDate,
  todayKey,
} from "@/lib/date";

import {
  fmtMoney,
  uid,
} from "@/lib/format";

import { cn } from "@/lib/utils";

/* ==========================================================
   AYRA LIFE 3.0
   ARCHITECTURAL INTELLIGENCE

   Dashboard / Stage 4.3.1
   Intelligence Composer
   ========================================================== */

/* 01 — EXISTING TRANSACTION LOGIC */

export function parsedDraft(
  s: State,
  p: Parsed
): Transaction {
  return {
    id: uid(),
    type: p.type,
    amount: p.amount,
    category: p.category,
    accountId:
      p.accountId ??
      s.accounts[0]?.id ??
      "",
    date: p.date,
    note:
      p.note && p.note !== p.category
        ? p.note
        : undefined,
  };
}

export function addParsed(
  s: State,
  p: Parsed
): Transaction {
  const tx = parsedDraft(s, p);

  update((st) => ({
    ...st,
    transactions: [
      ...st.transactions,
      tx,
    ],
  }));

  return tx;
}

/* ==========================================================
   02 — TRANSACTION REVIEW
   ========================================================== */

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
    <Sheet
      open={!!draft}
      onClose={onClose}
      title="Проверьте запись"
    >
      {draft ? (
        <>
          <p className="mb-3 ayra-editorial">
            AYRA / Transaction Review
          </p>

          {note ? (
            <p className="mb-3 text-sub text-ink-3">
              {note}
            </p>
          ) : null}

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

/* ==========================================================
   03 — TRANSACTION NOTIFICATION

   Existing five-second undo behavior preserved.
   ========================================================== */

export function Toast({
  tx,
  s,
  onClose,
}: {
  tx: Transaction | null;
  s: State;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!tx) return;

    const timer = setTimeout(
      onClose,
      5000
    );

    return () => clearTimeout(timer);
  }, [tx, onClose]);

  const privacy = usePrivacy();
  if (!tx || privacy) return null;

  return createPortal(
    <div
      className={[
        "pointer-events-none fixed",
        "inset-x-0 z-[60]",
        "bottom-[calc(env(safe-area-inset-bottom)+96px)]",
        "flex justify-center px-4",
      ].join(" ")}
    >
      <div
        role="status"
        className={[
          "pointer-events-auto",
          "flex w-full max-w-md",
          "items-center gap-3",
          "rounded-card border border-line",
          "bg-[#1D1D1D]/95",
          "p-3 shadow-2xl backdrop-blur",
        ].join(" ")}
      >
        <CategoryIcon
          name={tx.category}
          className="size-10 shrink-0"
        />

        <div className="min-w-0 flex-1">
          <p className="ayra-editorial">
            Записано
          </p>

          <p className="num mt-1 break-words text-body font-semibold">
            {tx.type === "income"
              ? "+"
              : tx.type === "expense"
                ? "−"
                : ""}

            {fmtMoney(
              tx.amount,
              s.currency
            )}
          </p>

          <p className="mt-0.5 break-words text-caption text-ink-3">
            {tx.category}
            {" · "}
            {
              s.accounts.find(
                (a) => a.id === tx.accountId
              )?.name
            }

            {tx.date !== todayKey()
              ? ` · ${shortDate(tx.date)}`
              : ""}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          className="min-h-11 shrink-0"
          onClick={() => {
            update((st) => ({
              ...st,
              transactions:
                st.transactions.filter(
                  (x) => x.id !== tx.id
                ),
            }));

            onClose();
          }}
        >
          Отменить
        </Button>
      </div>
    </div>,
    document.body
  );
}

/* ==========================================================
   04 — SPEECH RECOGNITION

   Browser-dependent capability.
   ========================================================== */

export type Rec = {
  lang: string;
  interimResults: boolean;

  start: () => void;
  stop: () => void;

  onresult:
    | ((e: {
        results: {
          0: {
            transcript: string;
          };
        }[];
      }) => void)
    | null;

  onend: (() => void) | null;
  onerror: (() => void) | null;
};

export function getRecognition(): Rec | null {
  if (typeof window === "undefined") {
    return null;
  }

  const W = window as unknown as {
    SpeechRecognition?: new () => Rec;
    webkitSpeechRecognition?: new () => Rec;
  };

  const C =
    W.SpeechRecognition ??
    W.webkitSpeechRecognition;

  return C ? new C() : null;
}

/* ==========================================================
   05 — INTELLIGENCE COMPOSER
   ========================================================== */

export function Assistant({
  s,
  onAdded,
}: {
  s: State;
  onAdded: (tx: Transaction) => void;
}) {
  const [text, setText] = useState("");

  const [listening, setListening] =
    useState(false);

  const [canMic, setCanMic] =
    useState(false);

  const [voiceError, setVoiceError] =
    useState("");

  const [all, setAll] =
    useState(false);

  const [review, setReview] =
    useState<Transaction | null>(null);

  const rec = useRef<Rec | null>(null);

  const parsed = text.trim()
    ? parseQuick(text, s)
    : null;

  /* Browser capability check */

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- проверка возможностей браузера после загрузки
    setCanMic(!!getRecognition());

    return () => {
      const r = rec.current;

      if (r) {
        r.onresult = null;
        r.onend = null;
        r.onerror = null;

        try {
          r.stop();
        } catch {
          // Recognition may already be stopped.
        }
      }

      rec.current = null;
    };
  }, []);

  /* Existing quick submission */

  const submit = (value = text) => {
    const p = parseQuick(value, s);

    if (!p) return;

    onAdded(addParsed(s, p));

    setText("");
    setVoiceError("");
  };

  /* Voice input only fills the field */

  const listen = () => {
    setVoiceError("");

    if (listening) {
      try {
        rec.current?.stop();
      } catch {
        setListening(false);
      }

      return;
    }

    try {
      const r = getRecognition();

      if (!r) return;

      rec.current = r;

      r.lang = "ru-RU";
      r.interimResults = false;

      r.onresult = (e) => {
        setText(
          e.results[0][0].transcript
        );
      };

      r.onend = () => {
        setListening(false);
      };

      r.onerror = () => {
        setListening(false);

        setVoiceError(
          "Не удалось распознать речь. Попробуйте ещё раз или введите текст."
        );
      };

      setListening(true);

      r.start();
    } catch {
      setListening(false);

      setVoiceError(
        "Голосовой ввод недоступен. Проверьте разрешение на микрофон."
      );
    }
  };

  /* Existing deterministic insights */

  const today = todayKey();

  const hidden = s.dismissed ?? {};

  const list = insights(s).filter(
    (i) =>
      !hidden[i.id] ||
      hidden[i.id] < addDays(today, -7)
  );

  const shown = all
    ? list
    : list.slice(0, 3);

  return (
    <Card
      variant="editorial"
      padding="none"
      className="min-w-0 space-y-4 py-5"
    >
      {/* 06 — SECTION IDENTITY */}

      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Sparkles
            aria-hidden="true"
            className="size-4 shrink-0 text-ink-2"
          />

          <p className="ayra-editorial">
            AYRA Intelligence
          </p>
        </div>

        <Link
          href="/assistant/"
          className={[
            "ayra-press",
            "flex min-h-11 shrink-0",
            "items-center gap-1",
            "text-sub text-ink-3",
          ].join(" ")}
        >
          Спросить

          <ArrowUpRight
            aria-hidden="true"
            className="size-4"
          />
        </Link>
      </div>

      <CardTitle className="text-title">
        Быстрая запись
      </CardTitle>

      {/* 07 — COMPOSER */}

      <form
        className="flex min-w-0 items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setVoiceError("");
          }}
          placeholder={
            listening
              ? "Говорите…"
              : "Например: кофе 250"
          }
          aria-label="Быстрая запись: что и сколько"
          enterKeyHint="done"
          autoComplete="off"
          className="min-w-0 flex-1"
        />

        {canMic ? (
          <Button
            type="button"
            size="icon"
            variant={
              listening
                ? "default"
                : "secondary"
            }
            aria-label={
              listening
                ? "Остановить запись голоса"
                : "Сказать голосом"
            }
            aria-pressed={listening}
            onClick={listen}
            className="shrink-0"
          >
            {listening ? (
              <MicOff aria-hidden="true" />
            ) : (
              <Mic aria-hidden="true" />
            )}
          </Button>
        ) : null}

        <Button
          type="submit"
          size="icon"
          disabled={!parsed || listening}
          aria-label="Записать"
          className="shrink-0"
        >
          <ArrowUp aria-hidden="true" />
        </Button>
      </form>

      {listening && (
        <p
          role="status"
          className="text-caption text-ink-2"
        >
          Слушаю. Проверьте текст
          перед сохранением.
        </p>
      )}

      {voiceError && (
        <p
          role="status"
          className="text-caption text-ink-2"
        >
          {voiceError}
        </p>
      )}

      {/* 08 — TRANSACTION PREVIEW */}

      <div aria-live="polite">
        {parsed ? (
          <div className="space-y-3 rounded-card border border-line-soft bg-card p-4">
            <p className="ayra-editorial">
              Предпросмотр операции
            </p>

            <div className="flex min-w-0 items-start gap-3">
              <CategoryIcon
                name={parsed.category}
                className="size-10 shrink-0 bg-surface-2"
              />

              <div className="min-w-0 flex-1">
                <p className="num break-words text-headline font-semibold">
                  {parsed.type === "income"
                    ? "+"
                    : "−"}

                  {fmtMoney(
                    parsed.amount,
                    s.currency
                  )}
                </p>

                <p className="mt-1 break-words text-sub font-medium">
                  {parsed.category}
                </p>

                <p className="mt-1 break-words text-caption text-ink-3">
                  {parsed.type === "income"
                    ? "Доход"
                    : "Расход"}

                  {" · "}

                  {
                    s.accounts.find(
                      (a) =>
                        a.id ===
                        (
                          parsed.accountId ??
                          s.accounts[0]?.id
                        )
                    )?.name
                  }

                  {parsed.date !== today
                    ? ` · ${shortDate(parsed.date)}`
                    : ""}

                  {parsed.note &&
                  parsed.note !== parsed.category
                    ? ` · ${parsed.note}`
                    : ""}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              fullWidth
              onClick={() =>
                setReview(
                  parsedDraft(s, parsed)
                )
              }
            >
              Исправить
            </Button>
          </div>
        ) : (
          <p className="text-caption text-ink-3">
            {text.trim()
              ? "Добавьте сумму, например «такси 430»."
              : "Пишите как в заметках: «вчера продукты 1200», «iphone за 90 000». Проверьте запись и нажмите ↑."}
          </p>
        )}
      </div>

      {/* 09 — EDIT BEFORE SAVING */}

      <DraftSheet
        s={s}
        draft={review}
        onClose={() => setReview(null)}
        onSaved={(tx) => {
          setText("");
          onAdded(tx);
        }}
      />

      {/* 10 — INTELLIGENCE FEED */}

      {shown.length ? (
        <div className="space-y-3 border-t border-line pt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="ayra-editorial">
              Финансовые рекомендации
            </p>

            <span className="num text-caption text-ink-3">
              {shown.length} / {list.length}
            </span>
          </div>

          <ul className="space-y-2">
            {shown.map((i) => (
              <InsightRow
                key={i.id}
                i={i}
                s={s}
              />
            ))}
          </ul>

          {list.length > 3 ? (
            <Button
              variant="ghost"
              fullWidth
              aria-expanded={all}
              onClick={() =>
                setAll((v) => !v)
              }
            >
              {all
                ? "Свернуть"
                : `Ещё советы: ${list.length - 3}`}

              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "transition-transform",
                  "motion-reduce:transition-none",
                  all && "rotate-180"
                )}
              />
            </Button>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

/* ==========================================================
   11 — INTELLIGENCE FEED ITEM

   Existing recommendation actions preserved.
   ========================================================== */

function InsightRow({
  i,
  s,
}: {
  i: Insight;
  s: State;
}) {
  const Icon =
    i.tone === "warn"
      ? AlertCircle
      : i.tone === "good"
        ? ThumbsUp
        : Lightbulb;

  const m = monthKey(todayKey());

  return (
    <li
      className={cn(
        "flex min-w-0 items-start gap-3",
        "rounded-card border p-3",
        i.tone === "warn"
          ? "border-line bg-surface-2"
          : "border-line-soft bg-surface"
      )}
    >
      <span
        aria-hidden="true"
        className={[
          "grid size-9 shrink-0",
          "place-items-center",
          "rounded-tile bg-card",
          "text-ink-2",
        ].join(" ")}
      >
        <Icon className="size-[18px]" />
      </span>

      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-caption text-ink-3">
          {i.tone === "warn"
            ? "Обратите внимание"
            : i.tone === "good"
              ? "Положительная динамика"
              : "Рекомендация"}
        </p>

        <p className="break-words text-sub font-semibold leading-snug">
          {i.title}
        </p>

        <p className="break-words text-caption text-ink-3">
          {i.text}
        </p>

        {i.action ? (
          i.action.href ? (
            <Link
              href={i.action.href}
              className={[
                "inline-flex min-h-11",
                "items-center gap-1",
                "text-caption font-semibold",
                "underline underline-offset-2",
              ].join(" ")}
            >
              {i.action.label}

              <ArrowUpRight
                aria-hidden="true"
                className="size-3 shrink-0"
              />
            </Link>
          ) : i.action.recurring ? (
            <button
              type="button"
              className={[
                "min-h-11 text-left",
                "text-caption font-semibold",
                "underline underline-offset-2",
              ].join(" ")}
              onClick={() => {
                const r =
                  i.action!.recurring!;

                const paidNow =
                  s.transactions.some(
                    (t) =>
                      t.type === "expense" &&
                      t.note?.toLowerCase() ===
                        r.name.toLowerCase() &&
                      monthKey(t.date) === m
                  );

                update((st) => ({
                  ...st,
                  recurring: [
                    ...st.recurring,
                    {
                      id: uid(),
                      type: "expense",
                      paid: paidNow ? [m] : [],
                      createdAt: todayKey(),
                      ...r,
                    },
                  ],
                }));
              }}
            >
              {i.action.label}
            </button>
          ) : null
        ) : null}
      </div>

      <button
        type="button"
        aria-label="Скрыть совет"
        className={[
          "-mr-2 -mt-2",
          "grid size-11 shrink-0",
          "place-items-center",
          "rounded-field text-ink-3",
          "active:bg-card",
        ].join(" ")}
        onClick={() =>
          update((st) => ({
            ...st,
            dismissed: {
              ...st.dismissed,
              [i.id]: todayKey(),
            },
          }))
        }
      >
        <X
          aria-hidden="true"
          className="size-4"
        />
      </button>
    </li>
  );
}

/* ==========================================================
   AYRA LIFE 3.0
   END OF INTELLIGENCE COMPOSER
   ========================================================== */
