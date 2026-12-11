import type { DocFolder } from "./store";

export function archiveStats(folders: DocFolder[]) {
  return folders.reduce((stats, folder) => {
    stats.files += folder.files.length;
    for (const file of folder.files) stats.bytes += file.size;
    return stats;
  }, { folders: folders.length, files: 0, bytes: 0 });
}

export function searchArchive(folders: DocFolder[], query: string) {
  const q = query.trim().toLocaleLowerCase("ru-RU");
  return folders.filter(folder => !q || folder.name.toLocaleLowerCase("ru-RU").includes(q) ||
    folder.files.some(file => file.name.toLocaleLowerCase("ru-RU").includes(q)));
}

export function previewKind(type: string, name: string): "image" | "pdf" | "text" | "external" {
  const mime = type.toLowerCase().split(";")[0].trim();
  const ext = name.toLowerCase().split(".").pop();
  if (mime === "image/svg+xml" || ext === "svg") return "external";
  if (mime.startsWith("image/")) return "image";
  if (mime === "application/pdf") return "pdf";
  if (mime === "text/plain") return "text";
  if (mime && mime !== "application/octet-stream") return "external";
  if (ext === "pdf") return "pdf";
  if (ext === "txt") return "text";
  if (["jpg","jpeg","png","webp","gif","heic","heif"].includes(ext ?? "")) return "image";
  return "external";
}
