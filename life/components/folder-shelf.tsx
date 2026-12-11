"use client";

import { useEffect, useRef, useState } from "react";
import { Archive, Search, Folder, ChevronRight, ExternalLink, FileText, FolderPlus, Pencil, Share2, Trash2, Upload } from "lucide-react";
import GlassFolder, { type FolderFile } from "@/components/ui/glass-folder-cards";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { update, type DocFolder, type FolderArt, type FolderItem } from "@/lib/store";
import { askPersist, deleteFile, fmtSize, getFile, kindOf, putFile } from "@/lib/files";
import { shortDate, todayKey } from "@/lib/date";
import { uid } from "@/lib/format";

import { archiveStats, searchArchive } from "@/lib/archive";
import { Segmented } from "@/components/ui/segmented";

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
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"folders" | "list">("folders");
  const stats = archiveStats(folders);
  const visible = searchArchive(folders, query);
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
  const [creating, setCreating] = useState<string | null>(null);
  const [removing, setRemoving] = useState<DocFolder | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const pick = (folderId: string) => {
    if (busy) return;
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
    try { await deleteFile(file.id); } catch { alert("Не удалось удалить файл. Попробуйте снова."); return; }
    update((s) => ({
      ...s,
      folders: s.folders.map((x) => (x.id === folderId ? { ...x, files: x.files.filter((y) => y.id !== file.id) } : x)),
    }));
    setViewing(null);
  };

  const removeFolder = (f: DocFolder) => { setDeleteError(""); setRemoving(f); };
  const confirmRemove = async () => {
    if (!removing || busy) return;
    const f = folders.find(x => x.id === removing.id);
    if (!f) { setRemoving(null); return; }
    setBusy(true);
    setDeleteError("");
    try {
      for (const x of f.files) {
        await deleteFile(x.id);
        update(s => ({ ...s, folders: s.folders.map(y => y.id === f.id ? { ...y, files: y.files.filter(z => z.id !== x.id) } : y) }));
      }
      update(s => ({ ...s, folders: s.folders.filter(x => x.id !== f.id) }));
      setRemoving(null);
      setListId(null);
      setOpenId(null);
    } catch {
      setDeleteError("Удаление остановлено. Неудалённые файлы сохранены.");
    } finally { setBusy(false); }
  };

  const addFolder = () => { if (!busy) setCreating("Новая папка"); };
  const saveFolder = () => {
    const name = creating?.trim();
    if (!name || busy) return;
    update(s => ({ ...s, folders: [...s.folders, { id: uid(), name, art: ARTS[s.folders.length % ARTS.length], seed: 3 + s.folders.length * 4, files: [] }] }));
    setCreating(null);
    setQuery("");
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

      <section className="min-w-0 space-y-4 pb-4" aria-label="Архив документов">
        <div className="flex items-center justify-between">
          <p className="ayra-editorial">07 / Document Archive</p>
          <Archive className="size-5 text-ink-3" aria-hidden="true" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[[String(stats.folders), "Папки"], [String(stats.files), "Файлы"], [fmtSize(stats.bytes), "Объём файлов"]].map(([value, label]) => (
            <div key={label} className="min-w-0 rounded-field border border-line bg-surface p-3">
              <p className="num break-words text-headline font-semibold">{value}</p>
              <p className="text-caption text-ink-3">{label}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Search className="size-5 shrink-0 text-ink-3" aria-hidden="true" />
          <Input type="search" aria-label="Поиск документов и папок" placeholder="Найти документ" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <Segmented<"folders" | "list"> value={mode} onChange={setMode} options={[{value:"folders",label:"Папки"},{value:"list",label:"Список"}]} label="Вид архива" fullWidth />
        {busy && <p role="status" className="text-sub text-ink-3">Сохранение файлов…</p>}
        {!visible.length && <p role="status" className="rounded-field border border-line p-4 text-sub text-ink-3">{folders.length ? "Ничего не найдено" : "Архив пока пуст. Создайте папку."}</p>}
        {mode === "list" && visible.map(f => (
          <button key={f.id} type="button" onClick={() => { lastOpen.current = f.id; setListId(f.id); }} className="flex min-h-14 w-full items-center gap-3 rounded-field border border-line bg-surface p-3 text-left">
            <Folder className="size-5 shrink-0 text-ink-3" aria-hidden="true" />
            <span className="min-w-0 flex-1"><span className="block break-words text-body">{f.name}</span><span className="block text-caption text-ink-3">{f.files.length} {plural(f.files.length)}</span></span>
            <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden="true" />
          </button>
        ))}
      </section>
      {mode === "folders" && <div
        className={
          row
            ? "no-scrollbar -mx-4 flex snap-x snap-mandatory items-end gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain px-4 pb-7"
            : "flex flex-col items-center gap-2"
        }
        data-no-swipe={row ? "" : undefined}
      >
        {visible.map((f, i) => {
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
              architectural
              indexLabel={String(folders.findIndex(x => x.id === f.id) + 1).padStart(2, "0")}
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
            disabled={busy}
            className="mb-[6%] flex shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-tile bg-surface text-sub text-muted-foreground transition-colors active:bg-surface-2"
            style={{ width: Math.round(width * 0.62), height: Math.round(width * 0.72) }}
          >
            <span className="grid size-10 place-items-center rounded-full bg-surface text-foreground">
              <FolderPlus className="size-5" />
            </span>
            {busy ? "Сохраняю…" : "Новая папка"}
          </button>
        ) : null}
      </div>}

      {row && mode === "folders" ? null : (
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
      {row || mode === "list" ? null : (
        <p className="px-1 text-caption text-muted-foreground">
          Нажмите на папку, чтобы открыть, на «···» — чтобы добавить файл, переименовать или удалить.
        </p>
      )}

      {/* все файлы папки */}
      <Sheet open={!!listFolder} onClose={() => setListId(null)} title={listFolder?.name} variant="editorial" eyebrow="Architectural Folders">
        {listFolder && <div className="mb-4 grid grid-cols-2 gap-2"><Button variant="outline" disabled={busy} onClick={() => setRenaming({folder:listFolder.id,name:listFolder.name})}><Pencil /> Название</Button><Button variant="outline" disabled={busy} onClick={() => removeFolder(listFolder)}><Trash2 /> Удалить</Button></div>}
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
          <Button className="mt-3 w-full" disabled={busy} onClick={() => pick(listFolder.id)}>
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

      <Sheet open={creating !== null} onClose={() => setCreating(null)} title="Новая папка" variant="editorial" eyebrow="Document Archive">
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); saveFolder(); }}>
          <Input aria-label="Название папки" value={creating ?? ""} onChange={e => setCreating(e.target.value)} />
          <Button type="submit" fullWidth disabled={!creating?.trim() || busy}>Создать папку</Button>
        </form>
      </Sheet>
      <Sheet open={!!removing} onClose={() => { if (!busy) setRemoving(null); }} title="Удалить папку?" variant="editorial" closeOnBackdrop={!busy} closeOnEscape={!busy} showClose={!busy}>
        <div className="space-y-3">
          <p className="break-words text-body">Папка «{removing?.name}» и её документы будут удалены с устройства. Это действие нельзя отменить.</p>
          {deleteError && <p role="alert" className="text-sub">{deleteError}</p>}
          <Button fullWidth loading={busy} onClick={confirmRemove}>Удалить папку</Button>
          <Button fullWidth variant="outline" disabled={busy} onClick={() => setRemoving(null)}>Отмена</Button>
        </div>
      </Sheet>
      {/* переименование папки или файла */}
      <Sheet open={!!renaming} onClose={() => setRenaming(null)} title="Новое название" variant="editorial" eyebrow="Document Archive">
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
            <Input aria-label="Новое название" value={renaming.name} onChange={(e) => setRenaming({ ...renaming, name: e.target.value })} />
            <Button type="submit" disabled={!renaming.name.trim()} className="w-full">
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
