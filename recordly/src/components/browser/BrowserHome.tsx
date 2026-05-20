import { useCallback, useEffect, useRef, useState } from "react";
import { setBrowserVideo } from "@/browserVideoStore";
import {
        addRecordingHistoryEntry,
        clearRecordingHistory,
        formatFileSize,
        formatRelativeTime,
        getRecordingHistory,
        type RecordingHistoryEntry,
        removeRecordingHistoryEntry,
} from "@/lib/recordingHistory";
import {
        deleteProject,
        getSavedProjects,
        type SavedProject,
} from "@/lib/projectManager";
import { importProjectFromJson } from "@/lib/projectSharing";

const ACCEPTED = ["video/mp4", "video/webm", "video/quicktime", "video/x-matroska", "video/avi"];
const ACCEPT_EXT = ".mp4,.webm,.mov,.mkv,.avi";

interface BrowserHomeProps {
        onVideoReady: () => void;
        onTryDemo: () => void;
        onLoadProject?: (projectData: unknown) => void;
}

const FEATURES = [
        {
                icon: (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
                                <path d="M11 8v6M8 11h6" />
                        </svg>
                ),
                title: "Auto-Zoom",
                desc: "Intelligently zooms into key moments — clicks, keypresses, and cursor activity — with smooth, cinematic transitions.",
                media: "/demos/feature1.gif",
        },
        {
                icon: (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
                                <circle cx="12" cy="12" r="3" />
                                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
                        </svg>
                ),
                title: "Cursor Effects",
                desc: "Polish your cursor with spotlight, click highlights, size scaling, and smooth motion — make every interaction shine.",
                media: "/demos/CursorSwayDemo.gif",
        },
        {
                icon: (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                                <path d="M3 9h18M9 21V9" />
                        </svg>
                ),
                title: "Styled Backgrounds",
                desc: "Choose from beautiful gradient wallpapers, solid colors, or upload your own custom background image or video.",
                media: "/demos/feature3.png",
        },
        {
                icon: (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="8" r="4" /><path d="M20 21a8 8 0 1 0-16 0" />
                        </svg>
                ),
                title: "Webcam Overlay",
                desc: "Add a floating webcam bubble with customizable size, position, and shape to put a face to your recordings.",
                media: "/demos/feature2.gif",
        },
        {
                icon: (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M3 6h18M3 12h18M3 18h18" />
                        </svg>
                ),
                title: "Timeline Editor",
                desc: "Drag-and-drop timeline trimming, speed regions, text annotations, and figure overlays in a non-destructive workflow.",
                media: "/demos/demo.gif",
        },
        {
                icon: (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="7 10 12 15 17 10" />
                                <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                ),
                title: "One-Click Export",
                desc: "Export to high-quality MP4 with hardware acceleration. Share a link or save locally — entirely offline, zero uploads.",
                media: "/demos/CursorLoop.gif",
        },
];

const STEPS = [
        { num: "01", title: "Upload your recording", desc: "Drop an MP4, WebM, MOV, MKV, or AVI file directly into the editor. No account, no waiting." },
        { num: "02", title: "Polish the details", desc: "Add backgrounds, trim the timeline, refine cursor effects, and set up auto-zoom regions." },
        { num: "03", title: "Export & share", desc: "One-click export to a production-ready video file. Fully local — your footage never leaves your machine." },
];

export function BrowserHome({ onVideoReady, onTryDemo, onLoadProject }: BrowserHomeProps) {
        const [dragging, setDragging] = useState(false);
        const [error, setError] = useState<string | null>(null);
        const [history, setHistory] = useState<RecordingHistoryEntry[]>([]);
        const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
        const [projectsLoading, setProjectsLoading] = useState(true);
        const [projectsError, setProjectsError] = useState<string | null>(null);
        const inputRef = useRef<HTMLInputElement>(null);
        const uploadRef = useRef<HTMLDivElement>(null);
        const projectsRef = useRef<HTMLDivElement>(null);

        const refreshProjects = useCallback(async () => {
                try {
                        const projects = await getSavedProjects();
                        setSavedProjects(projects);
                        setProjectsError(null);
                } catch {
                        setProjectsError("Could not load projects. Is the API server running?");
                } finally {
                        setProjectsLoading(false);
                }
        }, []);

        useEffect(() => {
                setHistory(getRecordingHistory());
                void refreshProjects();
        }, [refreshProjects]);

        const handleFile = useCallback(
                (file: File) => {
                        if (!ACCEPTED.includes(file.type) && !ACCEPT_EXT.split(",").some((ext) => file.name.toLowerCase().endsWith(ext))) {
                                setError("Unsupported format. Please upload an MP4, WebM, MOV, MKV, or AVI.");
                                return;
                        }
                        setError(null);
                        addRecordingHistoryEntry({
                                fileName: file.name,
                                fileSizeBytes: file.size,
                        });
                        setBrowserVideo(file);
                        onVideoReady();
                },
                [onVideoReady],
        );

        const onDrop = useCallback((e: React.DragEvent) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files[0];
                if (file) handleFile(file);
        }, [handleFile]);

        const onDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setDragging(true); }, []);
        const onDragLeave = useCallback(() => setDragging(false), []);
        const onInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = "";
        }, [handleFile]);

        const scrollToUpload = useCallback(() => {
                uploadRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, []);

        const scrollToProjects = useCallback(() => {
                projectsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, []);

        const handleRemoveHistory = useCallback((id: string, e: React.MouseEvent) => {
                e.stopPropagation();
                removeRecordingHistoryEntry(id);
                setHistory(getRecordingHistory());
        }, []);

        const handleClearHistory = useCallback(() => {
                clearRecordingHistory();
                setHistory([]);
        }, []);

        const handleDeleteProject = useCallback(async (id: string, e: React.MouseEvent) => {
                e.stopPropagation();
                setSavedProjects((prev) => prev.filter((p) => p.id !== id));
                try {
                        await deleteProject(id);
                } catch {
                        void refreshProjects();
                }
        }, [refreshProjects]);

        const handleLoadProject = useCallback(async () => {
                const data = await importProjectFromJson();
                if (data && onLoadProject) {
                        onLoadProject(data);
                } else if (data) {
                        alert("Project loaded. Please open a video file to apply it.");
                }
        }, [onLoadProject]);

        return (
                <div
                        className="relative min-h-full w-full overflow-y-auto text-white"
                        style={{ background: "linear-gradient(135deg, #05050f 0%, #0a0a2e 50%, #05050f 100%)" }}
                >
                        {/* Ambient glow blobs */}
                        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
                                <div style={{ position: "absolute", top: "-20%", left: "10%", width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(circle, rgba(37,99,235,0.18) 0%, transparent 70%)", filter: "blur(40px)" }} />
                                <div style={{ position: "absolute", bottom: "10%", right: "5%", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)", filter: "blur(60px)" }} />
                        </div>

                        {/* NAV */}
                        <nav className="sticky top-0 z-50 flex items-center justify-between px-8 py-4" style={{ background: "rgba(5,5,20,0.7)", backdropFilter: "blur(16px)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                                <div className="flex items-center gap-3">
                                        <img src="/app-icons/recordly-128.png" alt="Recordly" className="h-8 w-8 rounded-lg" />
                                        <span className="text-lg font-bold tracking-tight">Recordly</span>
                                </div>
                                <div className="hidden sm:flex items-center gap-8 text-sm text-white/60">
                                        <button type="button" onClick={scrollToProjects} className="hover:text-white transition-colors">My Projects</button>
                                        <a href="#features" className="hover:text-white transition-colors">Features</a>
                                        <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
                                        <a href="https://github.com/webadderallorg/Recordly" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">GitHub</a>
                                </div>
                                <div className="flex items-center gap-2">
                                        <button
                                                type="button"
                                                onClick={handleLoadProject}
                                                className="hidden sm:flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-white/60 transition-all hover:text-white hover:bg-white/5"
                                                title="Import a .recordly project file"
                                        >
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                                Load Project
                                        </button>
                                        <button
                                                type="button"
                                                onClick={scrollToUpload}
                                                className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-95"
                                                style={{ background: "linear-gradient(135deg, #2563eb, #1d4ed8)" }}
                                        >
                                                Open Editor
                                        </button>
                                </div>
                        </nav>

                        {/* HERO */}
                        <section className="relative flex flex-col items-center justify-center px-6 pt-24 pb-16 text-center">
                                <div className="mb-5 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium" style={{ background: "rgba(37,99,235,0.12)", borderColor: "rgba(59,130,246,0.3)", color: "#93c5fd" }}>
                                        <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-pulse" />
                                        Open-source · Fully local · No account needed
                                </div>
                                <h1 className="max-w-3xl text-5xl sm:text-6xl font-extrabold tracking-tight leading-tight mb-6">
                                        Screen recordings that{" "}
                                        <span style={{ background: "linear-gradient(90deg, #60a5fa 0%, #3b82f6 50%, #2563eb 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                                                look professional
                                        </span>
                                </h1>
                                <p className="max-w-xl text-lg text-white/55 mb-10 leading-relaxed">
                                        Auto-zoom, cursor effects, styled backgrounds, webcam overlays, and timeline editing —
                                        all in a beautiful editor that runs entirely in your browser.
                                </p>
                                <div className="flex flex-col sm:flex-row items-center gap-4">
                                        <button
                                                type="button"
                                                onClick={scrollToUpload}
                                                className="flex items-center gap-2 rounded-xl px-8 py-3.5 text-base font-bold text-white shadow-2xl transition-all hover:opacity-90 active:scale-95"
                                                style={{ background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)", boxShadow: "0 0 40px rgba(37,99,235,0.4)" }}
                                        >
                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                                Upload a Video
                                        </button>
                                        <button
                                                type="button"
                                                onClick={onTryDemo}
                                                className="flex items-center gap-2 rounded-xl border px-8 py-3.5 text-base font-semibold text-white/80 transition-all hover:bg-white/5 hover:text-white active:scale-95"
                                                style={{ borderColor: "rgba(255,255,255,0.15)" }}
                                        >
                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                                                Try Demo
                                        </button>
                                </div>
                        </section>

                        {/* MY PROJECTS */}
                        <section ref={projectsRef as React.RefObject<HTMLDivElement>} className="px-6 py-16 max-w-6xl mx-auto">
                                <div className="flex items-center justify-between mb-8">
                                        <div>
                                                <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#60a5fa" }}>My Projects</p>
                                                <h2 className="text-2xl font-bold tracking-tight">Saved recordings</h2>
                                        </div>
                                        <div className="flex items-center gap-3">
                                                <button
                                                        type="button"
                                                        onClick={() => void refreshProjects()}
                                                        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white/40 hover:text-white/70 transition-colors"
                                                        title="Refresh projects"
                                                >
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
                                                        Refresh
                                                </button>
                                                <button
                                                        type="button"
                                                        onClick={handleLoadProject}
                                                        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white/60 hover:text-white transition-colors"
                                                        style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
                                                >
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                                        Import .recordly
                                                </button>
                                        </div>
                                </div>

                                {/* Loading skeleton */}
                                {projectsLoading && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                {[0, 1, 2].map((i) => (
                                                        <div key={i} className="rounded-2xl overflow-hidden animate-pulse" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                                                                <div style={{ height: 140, background: "rgba(255,255,255,0.04)" }} />
                                                                <div className="p-4 space-y-2">
                                                                        <div className="h-3 rounded-full" style={{ width: "60%", background: "rgba(255,255,255,0.07)" }} />
                                                                        <div className="h-2.5 rounded-full" style={{ width: "40%", background: "rgba(255,255,255,0.04)" }} />
                                                                </div>
                                                        </div>
                                                ))}
                                        </div>
                                )}

                                {/* API error */}
                                {!projectsLoading && projectsError && (
                                        <div className="rounded-xl px-5 py-4 text-sm" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#fca5a5" }}>
                                                {projectsError}
                                        </div>
                                )}

                                {/* Empty state */}
                                {!projectsLoading && !projectsError && savedProjects.length === 0 && (
                                        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl py-16 text-center" style={{ background: "rgba(255,255,255,0.02)", border: "2px dashed rgba(255,255,255,0.08)" }}>
                                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: "rgba(37,99,235,0.15)", border: "1px solid rgba(59,130,246,0.25)" }}>
                                                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>
                                                </div>
                                                <div>
                                                        <p className="text-base font-semibold text-white/70 mb-1">No saved projects yet</p>
                                                        <p className="text-sm text-white/35 max-w-xs">Upload a video and save your project — it will appear here for quick access.</p>
                                                </div>
                                                <button
                                                        type="button"
                                                        onClick={scrollToUpload}
                                                        className="mt-1 rounded-lg px-5 py-2 text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-95"
                                                        style={{ background: "linear-gradient(135deg, #2563eb, #1d4ed8)" }}
                                                >
                                                        Upload your first video
                                                </button>
                                        </div>
                                )}

                                {/* Project grid */}
                                {!projectsLoading && !projectsError && savedProjects.length > 0 && (
                                        <>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                        {savedProjects.slice(0, 6).map((project) => (
                                                                <div
                                                                        key={project.id}
                                                                        className="group rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                                                                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                                                                        onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(59,130,246,0.35)")}
                                                                        onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
                                                                >
                                                                        {/* Thumbnail */}
                                                                        <div className="relative overflow-hidden" style={{ height: 140, background: "rgba(0,0,0,0.4)" }}>
                                                                                {project.thumbnailDataUrl ? (
                                                                                        <img
                                                                                                src={project.thumbnailDataUrl}
                                                                                                alt={project.name}
                                                                                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                                                        />
                                                                                ) : (
                                                                                        <div className="w-full h-full flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(37,99,235,0.15), rgba(29,78,216,0.08))" }}>
                                                                                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(96,165,250,0.4)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><path d="m10 9 5 3-5 3V9z"/></svg>
                                                                                        </div>
                                                                                )}
                                                                                <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, transparent 55%, rgba(5,5,20,0.75) 100%)" }} />
                                                                                {/* Delete button */}
                                                                                <button
                                                                                        type="button"
                                                                                        onClick={(e) => void handleDeleteProject(project.id, e)}
                                                                                        className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500/80"
                                                                                        style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}
                                                                                        title="Delete project"
                                                                                >
                                                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
                                                                                </button>
                                                                        </div>

                                                                        {/* Meta */}
                                                                        <div className="px-4 py-3 flex flex-col gap-0.5">
                                                                                <p className="truncate text-sm font-semibold text-white/90">{project.name}</p>
                                                                                <p className="truncate text-xs text-white/35">{formatRelativeTime(project.updatedAt)} · {project.videoFileName}</p>
                                                                        </div>
                                                                </div>
                                                        ))}
                                                </div>
                                                {savedProjects.length > 6 && (
                                                        <p className="mt-4 text-center text-sm text-white/30">
                                                                Showing 6 of {savedProjects.length} projects
                                                        </p>
                                                )}
                                        </>
                                )}
                        </section>

                        {/* RECENT FILES */}
                        {history.length > 0 && (
                                <section className="px-6 pb-10 max-w-6xl mx-auto">
                                        <div className="flex items-center justify-between mb-4">
                                                <h2 className="text-sm font-semibold text-white/40 uppercase tracking-widest">Recent Files</h2>
                                                <button
                                                        type="button"
                                                        onClick={handleClearHistory}
                                                        className="text-xs text-white/25 hover:text-white/50 transition-colors"
                                                >
                                                        Clear all
                                                </button>
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                                {history.slice(0, 5).map((entry) => (
                                                        <div
                                                                key={entry.id}
                                                                className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all hover:bg-white/[0.04] cursor-pointer"
                                                                style={{ border: "1px solid rgba(255,255,255,0.06)" }}
                                                                onClick={() => inputRef.current?.click()}
                                                                role="button"
                                                                tabIndex={0}
                                                                onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
                                                                title="Click to open a file"
                                                        >
                                                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg" style={{ background: "rgba(255,255,255,0.05)" }}>
                                                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(147,197,253,0.7)" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>
                                                                </div>
                                                                <div className="min-w-0 flex-1">
                                                                        <p className="truncate text-sm font-medium text-white/80">{entry.fileName}</p>
                                                                        <p className="text-xs text-white/35">
                                                                                {formatRelativeTime(entry.openedAt)} · {formatFileSize(entry.fileSizeBytes)}
                                                                        </p>
                                                                </div>
                                                                <button
                                                                        type="button"
                                                                        onClick={(e) => handleRemoveHistory(entry.id, e)}
                                                                        className="shrink-0 rounded-md p-1 text-white/20 opacity-0 transition-all group-hover:opacity-100 hover:text-white/50"
                                                                >
                                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
                                                                </button>
                                                        </div>
                                                ))}
                                        </div>
                                </section>
                        )}

                        {/* FEATURES */}
                        <section id="features" className="px-6 py-20 max-w-6xl mx-auto">
                                <div className="text-center mb-14">
                                        <p className="text-sm font-semibold uppercase tracking-widest mb-3" style={{ color: "#60a5fa" }}>Features</p>
                                        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Everything you need to ship<br />polished recordings</h2>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                        {FEATURES.map((f) => (
                                                <div
                                                        key={f.title}
                                                        className="group rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl"
                                                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", backdropFilter: "blur(12px)", boxShadow: "0 0 0 0 rgba(37,99,235,0)" }}
                                                        onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 8px 40px rgba(37,99,235,0.18)")}
                                                        onMouseLeave={e => (e.currentTarget.style.boxShadow = "0 0 0 0 rgba(37,99,235,0)")}
                                                >
                                                        {/* GIF preview */}
                                                        <div className="relative overflow-hidden" style={{ height: 180, background: "rgba(0,0,0,0.3)" }}>
                                                                <img
                                                                        src={f.media}
                                                                        alt={f.title}
                                                                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                                        loading="lazy"
                                                                />
                                                                <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, transparent 50%, rgba(5,5,20,0.7) 100%)" }} />
                                                        </div>

                                                        {/* Card content */}
                                                        <div className="p-5 flex flex-col gap-3">
                                                                <div className="flex items-center gap-3">
                                                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ background: "rgba(37,99,235,0.2)", color: "#60a5fa" }}>
                                                                                {f.icon}
                                                                        </div>
                                                                        <h3 className="font-semibold text-base">{f.title}</h3>
                                                                </div>
                                                                <p className="text-sm leading-relaxed text-white/50">{f.desc}</p>
                                                        </div>
                                                </div>
                                        ))}
                                </div>
                        </section>

                        {/* HOW IT WORKS */}
                        <section id="how-it-works" className="px-6 py-20" style={{ background: "rgba(37,99,235,0.04)" }}>
                                <div className="max-w-4xl mx-auto">
                                        <div className="text-center mb-14">
                                                <p className="text-sm font-semibold uppercase tracking-widest mb-3" style={{ color: "#60a5fa" }}>How it works</p>
                                                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">From raw recording to polished video<br />in minutes</h2>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                                                {STEPS.map((s) => (
                                                        <div key={s.num} className="flex flex-col items-center text-center gap-4">
                                                                <div
                                                                        className="flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-black"
                                                                        style={{ background: "linear-gradient(135deg, rgba(37,99,235,0.3), rgba(29,78,216,0.15))", border: "1px solid rgba(59,130,246,0.3)", color: "#60a5fa" }}
                                                                >
                                                                        {s.num}
                                                                </div>
                                                                <div>
                                                                        <h3 className="font-semibold text-base mb-2">{s.title}</h3>
                                                                        <p className="text-sm text-white/50 leading-relaxed">{s.desc}</p>
                                                                </div>
                                                        </div>
                                                ))}
                                        </div>
                                </div>
                        </section>

                        {/* UPLOAD SECTION */}
                        <section className="px-6 py-20 max-w-3xl mx-auto" ref={uploadRef as React.RefObject<HTMLDivElement>}>
                                <div className="text-center mb-10">
                                        <p className="text-sm font-semibold uppercase tracking-widest mb-3" style={{ color: "#60a5fa" }}>Get started</p>
                                        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">Ready to try it?</h2>
                                        <p className="text-white/50 text-base">Drop your video below — no account, no upload, 100% local.</p>
                                </div>

                                <div
                                        role="button"
                                        tabIndex={0}
                                        aria-label="Upload a video file"
                                        onClick={() => inputRef.current?.click()}
                                        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
                                        onDrop={onDrop}
                                        onDragOver={onDragOver}
                                        onDragLeave={onDragLeave}
                                        className="relative flex w-full cursor-pointer flex-col items-center justify-center gap-6 rounded-2xl px-8 py-16 transition-all duration-200 select-none"
                                        style={{
                                                background: dragging ? "rgba(37,99,235,0.15)" : "rgba(255,255,255,0.03)",
                                                border: `2px dashed ${dragging ? "rgba(59,130,246,0.7)" : "rgba(255,255,255,0.12)"}`,
                                                backdropFilter: "blur(16px)",
                                                boxShadow: dragging ? "0 0 40px rgba(37,99,235,0.25) inset" : undefined,
                                                transform: dragging ? "scale(1.01)" : undefined,
                                        }}
                                >
                                        <div
                                                className="flex h-20 w-20 items-center justify-center rounded-2xl"
                                                style={{ background: dragging ? "rgba(37,99,235,0.3)" : "rgba(37,99,235,0.15)", border: "1px solid rgba(59,130,246,0.25)", color: "#60a5fa", transition: "all 0.2s" }}
                                        >
                                                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                                        <polyline points="17 8 12 3 7 8" />
                                                        <line x1="12" y1="3" x2="12" y2="15" />
                                                </svg>
                                        </div>

                                        <div className="text-center">
                                                <p className="text-xl font-bold mb-1">
                                                        {dragging ? "Drop to open in editor" : "Drop your video here"}
                                                </p>
                                                <p className="text-sm text-white/40">
                                                        or click to browse &nbsp;·&nbsp; MP4 · WebM · MOV · MKV · AVI
                                                </p>
                                        </div>

                                        <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
                                                className="rounded-xl px-8 py-3 text-base font-bold text-white shadow-2xl transition-all hover:opacity-90 active:scale-95"
                                                style={{ background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)", boxShadow: "0 0 30px rgba(37,99,235,0.4)" }}
                                        >
                                                Choose File
                                        </button>

                                        {error && (
                                                <p className="absolute bottom-4 text-sm text-red-400">{error}</p>
                                        )}
                                </div>

                                <input
                                        ref={inputRef}
                                        type="file"
                                        accept={ACCEPT_EXT}
                                        className="hidden"
                                        onChange={onInputChange}
                                />
                        </section>

                        {/* FOOTER */}
                        <footer className="px-6 py-10 text-center" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                                <div className="flex items-center justify-center gap-2 mb-3">
                                        <img src="/app-icons/recordly-128.png" alt="Recordly" className="h-6 w-6 rounded-md opacity-70" />
                                        <span className="text-sm font-semibold text-white/50">Recordly</span>
                                </div>
                                <p className="text-xs text-white/25">Free & open-source screen recording editor · No account, no uploads, 100% local</p>
                                <div className="mt-3 flex items-center justify-center gap-5">
                                        <a href="https://github.com/webadderallorg/Recordly" target="_blank" rel="noopener noreferrer" className="text-xs text-white/30 transition-colors hover:text-white/60">GitHub</a>
                                </div>
                        </footer>
                </div>
        );
}
