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
