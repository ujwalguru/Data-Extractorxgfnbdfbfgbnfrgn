const HISTORY_KEY = "recordly.recording.history";
const MAX_ENTRIES = 20;

export interface RecordingHistoryEntry {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  openedAt: string;
  durationMs?: number;
  thumbnail?: string;
}

function load(): RecordingHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is RecordingHistoryEntry =>
        e &&
        typeof e.id === "string" &&
        typeof e.fileName === "string" &&
        typeof e.openedAt === "string",
    );
  } catch {
    return [];
  }
}

function save(entries: RecordingHistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage failures
  }
}

export function addRecordingHistoryEntry(entry: Omit<RecordingHistoryEntry, "id" | "openedAt">): void {
  const entries = load();
  const newEntry: RecordingHistoryEntry = {
    ...entry,
    id: crypto.randomUUID(),
    openedAt: new Date().toISOString(),
  };
  const deduped = entries.filter((e) => e.fileName !== entry.fileName);
  const updated = [newEntry, ...deduped].slice(0, MAX_ENTRIES);
  save(updated);
}

export function getRecordingHistory(): RecordingHistoryEntry[] {
  return load();
}

export function removeRecordingHistoryEntry(id: string): void {
  const entries = load().filter((e) => e.id !== id);
  save(entries);
}

export function clearRecordingHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function formatRelativeTime(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(isoDate).toLocaleDateString();
}
