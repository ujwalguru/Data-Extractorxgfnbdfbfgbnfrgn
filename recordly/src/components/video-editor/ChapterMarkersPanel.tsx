import { useState } from "react";
import { Flag, Plus, X } from "@phosphor-icons/react";
import type { ChapterMarker } from "./types";

interface ChapterMarkersPanelProps {
        chapterMarkers: ChapterMarker[];
        currentTimeMs: number;
        durationMs: number;
        onAdd: (marker: Omit<ChapterMarker, "id">) => void;
        onUpdate: (id: string, updates: Partial<Omit<ChapterMarker, "id">>) => void;
        onDelete: (id: string) => void;
        onSeek: (timeMs: number) => void;
}

function formatMs(ms: number): string {
        const totalSec = Math.floor(ms / 1000);
        const m = Math.floor(totalSec / 60);
        const s = totalSec % 60;
        return `${m}:${s.toString().padStart(2, "0")}`;
}

export function ChapterMarkersPanel({
        chapterMarkers,
        currentTimeMs,
        durationMs: _durationMs,
        onAdd,
        onUpdate,
        onDelete,
        onSeek,
}: ChapterMarkersPanelProps) {
        const [editingId, setEditingId] = useState<string | null>(null);
        const [editTitle, setEditTitle] = useState("");

        const sorted = [...chapterMarkers].sort((a, b) => a.timeMs - b.timeMs);

        function handleAdd() {
                onAdd({ timeMs: currentTimeMs, title: `Chapter ${chapterMarkers.length + 1}` });
        }

        function startEdit(marker: ChapterMarker) {
                setEditingId(marker.id);
                setEditTitle(marker.title);
        }

        function commitEdit(id: string) {
                if (editTitle.trim()) {
                        onUpdate(id, { title: editTitle.trim() });
                }
                setEditingId(null);
        }

        return (
                <div className="flex h-full flex-col overflow-hidden">
                        <div className="border-b border-foreground/8 px-4 py-3">
                                <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-semibold text-foreground">Chapter Markers</h3>
                                        <button
                                                type="button"
                                                onClick={handleAdd}
                                                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground/70 transition-colors hover:bg-foreground/8 hover:text-foreground"
                                                title="Add marker at current playhead"
                                        >
                                                <Plus className="h-3.5 w-3.5" />
                                                Add here
                                        </button>
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                        Current time:{" "}
                                        <span className="font-mono text-foreground/70">{formatMs(currentTimeMs)}</span>
                                </p>
                        </div>

                        <div className="flex-1 overflow-y-auto">
                                {sorted.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground/[0.06]">
                                                        <Flag className="h-5 w-5 text-muted-foreground" />
                                                </div>
                                                <div>
                                                        <p className="text-sm font-medium text-foreground/70">
                                                                No chapters yet
                                                        </p>
                                                        <p className="mt-1 text-xs text-muted-foreground">
                                                                Scrub the timeline and click "Add here"
                                                        </p>
                                                </div>
                                        </div>
                                ) : (
                                        <div className="divide-y divide-foreground/5">
                                                {sorted.map((marker, i) => (
                                                        <div
                                                                key={marker.id}
                                                                className="group flex items-center gap-2 px-4 py-2.5 transition-colors hover:bg-foreground/[0.03]"
                                                        >
                                                                <button
                                                                        type="button"
                                                                        onClick={() => onSeek(marker.timeMs)}
                                                                        className="flex h-7 w-14 shrink-0 items-center justify-center rounded-md bg-foreground/[0.06] font-mono text-xs text-foreground/70 transition-colors hover:bg-[#2563EB]/20 hover:text-[#2563EB]"
                                                                        title="Seek to chapter"
                                                                >
                                                                        {formatMs(marker.timeMs)}
                                                                </button>

                                                                {editingId === marker.id ? (
                                                                        <input
                                                                                type="text"
                                                                                value={editTitle}
                                                                                autoFocus
                                                                                onChange={(e) =>
                                                                                        setEditTitle(e.target.value)
                                                                                }
                                                                                onBlur={() => commitEdit(marker.id)}
                                                                                onKeyDown={(e) => {
                                                                                        if (e.key === "Enter")
                                                                                                commitEdit(marker.id);
                                                                                        if (e.key === "Escape")
                                                                                                setEditingId(null);
                                                                                }}
                                                                                className="min-w-0 flex-1 rounded-md border border-foreground/15 bg-foreground/[0.06] px-2 py-1 text-sm text-foreground outline-none focus:border-[#2563EB]/50 focus:bg-[#2563EB]/5"
                                                                        />
                                                                ) : (
                                                                        <button
                                                                                type="button"
                                                                                onClick={() => startEdit(marker)}
                                                                                className="min-w-0 flex-1 truncate rounded-md px-1.5 py-0.5 text-left text-sm text-foreground/85 transition-colors hover:text-foreground"
                                                                                title="Click to rename"
                                                                        >
                                                                                <span className="mr-1.5 text-xs text-muted-foreground">
                                                                                        {i + 1}.
                                                                                </span>
                                                                                {marker.title}
                                                                        </button>
                                                                )}

                                                                <button
                                                                        type="button"
                                                                        onClick={() => onDelete(marker.id)}
                                                                        className="shrink-0 rounded-md p-1 text-muted-foreground opacity-0 transition-all group-hover:opacity-100 hover:bg-foreground/8 hover:text-foreground"
                                                                        title="Delete chapter"
                                                                >
                                                                        <X className="h-3.5 w-3.5" />
                                                                </button>
                                                        </div>
                                                ))}
                                        </div>
                                )}
                        </div>

                        {sorted.length > 0 && (
                                <div className="border-t border-foreground/8 px-4 py-3">
                                        <p className="text-xs text-muted-foreground">
                                                {sorted.length} chapter{sorted.length !== 1 ? "s" : ""}
                                        </p>
                                </div>
                        )}
                </div>
        );
}
