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
      <header className="flex items-center gap-2 px-[var(--page-gutter)] pb-3 pt-[calc(env(safe-area-inset-top)+14px)]">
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

      <section className="space-y-[var(--panel-gap)] px-[var(--page-gutter)]">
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

        <div className="no-scrollbar -mx-[var(--page-gutter)] flex gap-1.5 overflow-x-auto px-[var(--page-gutter)]" data-no-swipe>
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
