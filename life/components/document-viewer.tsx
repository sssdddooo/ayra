"use client";
import { useEffect, useState } from "react";
import { Download, ExternalLink, FileText, Minus, Plus, Pencil, Share2, Trash2 } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { getFile, fmtSize, kindOf } from "@/lib/files";
import { shortDate } from "@/lib/date";
import { previewKind } from "@/lib/archive";
import type { FolderItem } from "@/lib/store";

export type Viewing = { folder: string; file: FolderItem };
type Load = { id: string; status: "loading" | "missing" | "error" } |
  { id: string; status: "ready"; blob: Blob; url: string; kind: ReturnType<typeof previewKind>; text: string };

export function DocumentViewer({ viewing, folderName, onClose, onDelete, onRename, busy }: {
  viewing: Viewing | null; folderName?: string; onClose: () => void;
  onDelete: (v: Viewing) => Promise<void>; onRename: (v: Viewing) => void; busy: boolean;
}) {
  if (!viewing) return null;
  return <DocumentViewerSession key={JSON.stringify([viewing.file.id, viewing.file.name, viewing.file.type])} {...{ viewing, folderName, onClose, onDelete, onRename, busy }} />;
}

function DocumentViewerSession({ viewing, folderName, onClose, onDelete, onRename, busy }: {
  viewing: Viewing; folderName?: string; onClose: () => void;
  onDelete: (v: Viewing) => Promise<void>; onRename: (v: Viewing) => void; busy: boolean;
}) {
  const id = viewing.file.id;
  const [load, setLoad] = useState<Load | null>(null);
  const [retry, setRetry] = useState(0);
  const [zoom, setZoom] = useState(100);
  const [previewError, setPreviewError] = useState(false);
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const name = viewing?.file.name ?? "";
  const type = viewing?.file.type ?? "";
  useEffect(() => {
    let live = true;
    let url = "";
    (async () => {
      try {
        const blob = await getFile(id);
        if (!live) return;
        if (!blob) { setLoad({ id, status: "missing" }); return; }
        const kind = previewKind(blob.type || type, name);
        const text = kind === "text" ? await blob.slice(0, 262144).text() : "";
        if (!live) return;
        // Never navigate to an arbitrary active MIME type from the app origin.
        const mime = kind === "pdf" ? "application/pdf" : kind === "image" && /^image\/(jpeg|png|gif|webp|heic|heif|avif|bmp|tiff)$/i.test(blob.type) ? blob.type : "application/octet-stream";
        url = URL.createObjectURL(new Blob([blob], { type: mime }));
        setLoad({ id, status: "ready", blob, url, kind, text });
      } catch { if (live) setLoad({ id, status: "error" }); }
    })();
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [id, retry, name, type]);
  const f = viewing.file;
  const current = load?.id === id ? load : null;
  const ready = current?.status === "ready" ? current : null;
  const locked = busy || deleting;
  const share = async () => {
    if (!ready) return;
    try {
      const file = new File([ready.blob], f.name, { type: ready.blob.type || f.type });
      if (!navigator.share || (navigator.canShare && !navigator.canShare({ files: [file] }))) {
        setMessage("Передача этого файла недоступна. Используйте «Сохранить»."); return;
      }
      await navigator.share({ files: [file], title: f.name });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setMessage("Не удалось поделиться файлом. Используйте «Сохранить».");
    }
  };
  return <Sheet open onClose={() => { if (!locked) onClose(); }} title={f.name} variant="editorial" eyebrow="Document Viewer" size="large" closeOnEscape={!locked} closeOnBackdrop={!locked} showClose={!locked}>
    <div className="space-y-4">
      <p className="break-words text-caption text-ink-3">{kindOf(f.type, f.name)} · {fmtSize(f.size)} · {shortDate(f.date)}</p>
      <div className="rounded-card border border-line bg-surface p-3">
        {!current || current.status === "loading" ? <p role="status" className="p-6 text-center text-sub">Загрузка документа…</p> :
          !ready ? <div className="space-y-3 p-3"><p role="alert">{current.status === "missing" ? "Файл не найден на этом устройстве." : "Не удалось прочитать файл."}</p><Button variant="outline" fullWidth onClick={() => { setLoad({ id, status: "loading" }); setZoom(100); setPreviewError(false); setMessage(""); setConfirming(false); setRetry(x => x + 1); }}>Повторить</Button></div> :
          ready.kind === "image" && !previewError ? <>
            <div className="max-h-[55svh] overflow-auto" data-no-swipe="">
              <img src={ready.url} alt={f.name} onError={() => setPreviewError(true)} style={{ width: zoom + "%", maxWidth: "none" }} className="mx-auto h-auto" />
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <Button variant="outline" size="icon" aria-label="Уменьшить" disabled={zoom <= 50} onClick={() => setZoom(z => z - 25)}><Minus /></Button>
              <Button variant="ghost" onClick={() => setZoom(100)}>{zoom}%</Button>
              <Button variant="outline" size="icon" aria-label="Увеличить" disabled={zoom >= 200} onClick={() => setZoom(z => z + 25)}><Plus /></Button>
            </div>
          </> : ready.kind === "pdf" ? <>
            <iframe src={ready.url} title={f.name} sandbox="" className="h-[50svh] w-full rounded-field bg-white" />
            <p className="mt-2 text-caption text-ink-3">Если PDF не отображается полностью, откройте его отдельно.</p>
          </> : ready.kind === "text" ? <>
            <pre className="max-h-[50svh] overflow-auto whitespace-pre-wrap break-words text-sub">{ready.text}</pre>
            {ready.blob.size > 262144 && <p className="mt-2 text-caption">Показаны первые 256 КБ. Полный файл доступен для сохранения.</p>}
          </> : <div className="space-y-2 py-8 text-center"><FileText className="mx-auto size-10 text-ink-3"/><p className="text-sub">Встроенный просмотр недоступен. Сохраните файл или поделитесь им.</p></div>}
      </div>
      {ready && <div className="grid grid-cols-2 gap-2">
        <a href={ready.url} download={f.name} className="flex min-h-12 items-center justify-center gap-2 rounded-field bg-primary px-2 text-primary-foreground"><Download className="size-4"/> Сохранить</a>
        <Button variant="secondary" disabled={locked} onClick={share}><Share2/> Поделиться</Button>
        {(ready.kind === "pdf" || (ready.kind === "image" && !previewError)) && <a href={ready.url} target="_blank" rel="noopener noreferrer" className="col-span-2 flex min-h-12 items-center justify-center gap-2 rounded-field border border-line"><ExternalLink className="size-4"/> Открыть отдельно</a>}
      </div>}
      <details className="rounded-field border border-line p-3">
        <summary className="cursor-pointer text-body">Информация о файле</summary>
        <dl className="mt-3 space-y-2 break-words text-sub"><dt className="text-ink-3">Папка</dt><dd>{folderName || "Архив"}</dd><dt className="text-ink-3">Тип</dt><dd>{f.type || "Не указан"}</dd><dt className="text-ink-3">Хранилище</dt><dd>На устройстве · IndexedDB</dd></dl>
      </details>
      {message && <p role="status" className="text-sub">{message}</p>}
      <Button variant="outline" fullWidth disabled={locked} onClick={() => onRename(viewing)}><Pencil/> Переименовать</Button>
      {!confirming ? <Button variant="outline" fullWidth disabled={locked} onClick={() => setConfirming(true)}><Trash2/> Удалить документ</Button> :
        <div className="space-y-3 rounded-field border border-line p-3">
          <p>Удалить «{f.name}» с устройства? Отменить это действие нельзя.</p>
          <Button fullWidth loading={deleting} disabled={busy} onClick={async () => {
            setDeleting(true); setMessage("");
            try { await onDelete(viewing); } catch { setMessage("Не удалось удалить файл. Документ сохранён."); } finally { setDeleting(false); }
          }}>Удалить окончательно</Button>
          <Button variant="outline" fullWidth disabled={locked} onClick={() => setConfirming(false)}>Отмена</Button>
        </div>}
    </div>
  </Sheet>;
}
