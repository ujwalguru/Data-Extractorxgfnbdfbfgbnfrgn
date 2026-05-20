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

const BENTO = [
        {
                title: "Auto-Zoom",
                desc: "Intelligently zooms into key moments with smooth, cinematic transitions.",
                media: "/demos/feature1.gif",
                tag: "Smart",
                span: "lg:col-span-2 lg:row-span-2",
                large: true,
        },
        {
                title: "Cursor Effects",
                desc: "Spotlight, click rings, size scaling — make every interaction pop.",
                media: "/demos/CursorSwayDemo.gif",
                tag: "Visual",
                span: "lg:col-span-1 lg:row-span-1",
                large: false,
        },
        {
                title: "Styled Backgrounds",
                desc: "Gradient wallpapers, solid fills, or your own custom backdrop.",
                media: "/demos/feature3.png",
                tag: "Design",
                span: "lg:col-span-1 lg:row-span-1",
                large: false,
        },
        {
                title: "Webcam Overlay",
                desc: "Floating webcam bubble with custom size, shape, and position.",
                media: "/demos/feature2.gif",
                tag: "Presence",
                span: "lg:col-span-2 lg:row-span-1",
                large: false,
        },
        {
                title: "Timeline Editor",
                desc: "Drag-and-drop trimming, speed regions, and text annotations.",
                media: "/demos/demo.gif",
                tag: "Edit",
                span: "lg:col-span-2 lg:row-span-1",
                large: false,
        },
        {
                title: "One-Click Export",
                desc: "Hardware-accelerated MP4 export. Fully local, zero uploads.",
                media: "/demos/CursorLoop.gif",
                tag: "Export",
                span: "lg:col-span-2 lg:row-span-1",
                large: false,
        },
];

const STATS = [
        { value: "100%", label: "Local" },
        { value: "0", label: "Dependencies" },
        { value: "6+", label: "Effects" },
        { value: "1-click", label: "Export" },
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

        /* ── Scroll-reveal: watch every [data-animate] element ── */
        useEffect(() => {
                const root = document.querySelector(".rbl-scroll-root");
                const els = root ? root.querySelectorAll("[data-animate]") : document.querySelectorAll("[data-animate]");
                const obs = new IntersectionObserver(
                        (entries) => {
                                entries.forEach((e) => {
                                        if (e.isIntersecting) {
                                                (e.target as HTMLElement).classList.add("in-view");
                                                obs.unobserve(e.target);
                                        }
                                });
                        },
                        { threshold: 0.1, rootMargin: "0px 0px -40px 0px", root: root as Element ?? null },
                );
                els.forEach((el) => obs.observe(el));
                return () => obs.disconnect();
        }, [projectsLoading]);

        const handleFile = useCallback(
                (file: File) => {
                        if (!ACCEPTED.includes(file.type) && !ACCEPT_EXT.split(",").some((ext) => file.name.toLowerCase().endsWith(ext))) {
                                setError("Unsupported format. Please upload an MP4, WebM, MOV, MKV, or AVI.");
                                return;
                        }
                        setError(null);
                        addRecordingHistoryEntry({ fileName: file.name, fileSizeBytes: file.size });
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
                <div className="rbl-scroll-root relative min-h-full w-full overflow-y-auto text-white" style={{ background: "#03030f", fontFamily: "system-ui, -apple-system, sans-serif" }}>

                        {/* ── KEYFRAME STYLES ── */}
                        <style>{`
                                @keyframes rbl-float {
                                        0%,100% { transform: translateY(0) scale(1); }
                                        50% { transform: translateY(-28px) scale(1.04); }
                                }
                                @keyframes rbl-float2 {
                                        0%,100% { transform: translateY(0) scale(1); }
                                        50% { transform: translateY(22px) scale(0.97); }
                                }
                                @keyframes rbl-spin-slow {
                                        from { transform: rotate(0deg); }
                                        to { transform: rotate(360deg); }
                                }
                                @keyframes rbl-shimmer {
                                        0% { transform: translateX(-110%) skewX(-12deg); }
                                        100% { transform: translateX(210%) skewX(-12deg); }
                                }
                                @keyframes rbl-fade-up {
                                        from { opacity: 0; transform: translateY(32px); }
                                        to { opacity: 1; transform: translateY(0); }
                                }
                                @keyframes rbl-gradient-x {
                                        0%,100% { background-position: 0% 50%; }
                                        50% { background-position: 100% 50%; }
                                }
                                @keyframes rbl-pulse-ring {
                                        0% { transform: scale(1); opacity: 0.7; }
                                        100% { transform: scale(2.4); opacity: 0; }
                                }
                                @keyframes rbl-border-spin {
                                        from { --border-angle: 0turn; }
                                        to { --border-angle: 1turn; }
                                }
                                @keyframes rbl-ticker {
                                        from { transform: translateX(0); }
                                        to { transform: translateX(-50%); }
                                }
                                @keyframes rbl-blink {
                                        0%,100% { opacity: 1; } 50% { opacity: 0; }
                                }
                                .rbl-fade-up-1 { animation: rbl-fade-up 0.7s ease both; }
                                .rbl-fade-up-2 { animation: rbl-fade-up 0.7s 0.12s ease both; }
                                .rbl-fade-up-3 { animation: rbl-fade-up 0.7s 0.24s ease both; }
                                .rbl-fade-up-4 { animation: rbl-fade-up 0.7s 0.36s ease both; }
                                .rbl-shimmer-card:hover .rbl-shimmer-sweep {
                                        animation: rbl-shimmer 0.65s ease forwards;
                                }
                                .rbl-bento-card { transition: transform 0.25s ease, box-shadow 0.25s ease; }
                                .rbl-bento-card:hover { transform: translateY(-4px) scale(1.01); box-shadow: 0 20px 60px rgba(37,99,235,0.2); }
                                .rbl-grad-text {
                                        background: linear-gradient(90deg, #60a5fa 0%, #a78bfa 45%, #38bdf8 100%);
                                        background-size: 200% auto;
                                        -webkit-background-clip: text;
                                        -webkit-text-fill-color: transparent;
                                        background-clip: text;
                                        animation: rbl-gradient-x 4s ease infinite;
                                }
                                .rbl-cta-glow { box-shadow: 0 0 0 0 rgba(37,99,235,0.5); transition: box-shadow 0.3s ease; }
                                .rbl-cta-glow:hover { box-shadow: 0 0 40px 8px rgba(37,99,235,0.35); }
                                .rbl-nav-link { position: relative; }
                                .rbl-nav-link::after { content:''; position:absolute; bottom:-2px; left:0; width:0; height:1px; background:#60a5fa; transition: width 0.25s ease; }
                                .rbl-nav-link:hover::after { width:100%; }
                                .rbl-ticker-wrap { overflow: hidden; }
                                .rbl-ticker-inner { display: flex; animation: rbl-ticker 28s linear infinite; white-space: nowrap; }

                                /* ── Scroll-reveal ── */
                                [data-animate] {
                                        opacity: 0;
                                        transform: translateY(30px);
                                        transition: opacity 0.6s cubic-bezier(0.16,1,0.3,1), transform 0.6s cubic-bezier(0.16,1,0.3,1);
                                        will-change: opacity, transform;
                                }
                                [data-animate].in-view {
                                        opacity: 1;
                                        transform: translateY(0);
                                }
                                [data-animate-scale] {
                                        opacity: 0;
                                        transform: scale(0.94) translateY(20px);
                                        transition: opacity 0.65s cubic-bezier(0.16,1,0.3,1), transform 0.65s cubic-bezier(0.16,1,0.3,1);
                                        will-change: opacity, transform;
                                }
                                [data-animate-scale].in-view {
                                        opacity: 1;
                                        transform: scale(1) translateY(0);
                                }
                        `}</style>

                        {/* ── AMBIENT BACKGROUND ── */}
                        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
                                {/* Grid pattern */}
                                <div style={{
                                        position: "absolute", inset: 0,
                                        backgroundImage: "linear-gradient(rgba(59,130,246,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.06) 1px, transparent 1px)",
                                        backgroundSize: "80px 80px",
                                }} />
                                {/* Glow orbs */}
                                <div style={{ position: "absolute", top: "-10%", left: "5%", width: 700, height: 700, borderRadius: "50%", background: "radial-gradient(circle, rgba(37,99,235,0.22) 0%, transparent 65%)", filter: "blur(50px)", animation: "rbl-float 9s ease-in-out infinite" }} />
                                <div style={{ position: "absolute", bottom: "5%", right: "0%", width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 65%)", filter: "blur(60px)", animation: "rbl-float2 11s ease-in-out infinite" }} />
                                <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: 400, height: 400, borderRadius: "50%", background: "radial-gradient(circle, rgba(56,189,248,0.08) 0%, transparent 70%)", filter: "blur(40px)" }} />
                        </div>

                        {/* ── NAV ── */}
                        <nav className="sticky top-0 z-50 flex items-center justify-between px-6 sm:px-10 py-4"
                                style={{ background: "rgba(3,3,15,0.75)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                                <div className="flex items-center gap-3">
                                        <div className="relative">
                                                <img src="/app-icons/recordly-128.png" alt="Recordly" className="h-8 w-8 rounded-xl" />
                                        </div>
                                        <span className="text-base font-black tracking-tight">Recordly</span>
                                </div>
                                <div className="hidden sm:flex items-center gap-7 text-sm font-medium text-white/50">
                                        <button type="button" onClick={scrollToProjects} className="rbl-nav-link hover:text-white/90 transition-colors">My Projects</button>
                                        <a href="#features" className="rbl-nav-link hover:text-white/90 transition-colors">Features</a>
                                        <a href="#get-started" className="rbl-nav-link hover:text-white/90 transition-colors">Get Started</a>
                                        <a href="https://github.com/webadderallorg/Recordly" target="_blank" rel="noopener noreferrer" className="rbl-nav-link hover:text-white/90 transition-colors">GitHub</a>
                                </div>
                                <div className="flex items-center gap-2">
                                        <button type="button" onClick={handleLoadProject}
                                                className="hidden sm:flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white/50 hover:text-white/80 transition-colors hover:bg-white/5">
                                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                                Import
                                        </button>
                                        <button type="button" onClick={scrollToUpload}
                                                className="rbl-cta-glow rounded-xl px-5 py-2 text-sm font-bold text-white"
                                                style={{ background: "linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)" }}>
                                                Open Editor
                                        </button>
                                </div>
                        </nav>

                        {/* ── HERO ── */}
                        <section className="relative flex flex-col items-center justify-center px-6 pt-20 pb-8 text-center overflow-hidden">
                                {/* Rotating ring accent */}
                                <div style={{ position: "absolute", top: "8%", right: "8%", width: 180, height: 180, opacity: 0.12 }}>
                                        <div style={{ width: "100%", height: "100%", borderRadius: "50%", border: "1.5px dashed #60a5fa", animation: "rbl-spin-slow 20s linear infinite" }} />
                                </div>
                                <div style={{ position: "absolute", bottom: "5%", left: "6%", width: 100, height: 100, opacity: 0.08 }}>
                                        <div style={{ width: "100%", height: "100%", borderRadius: "50%", border: "1.5px dashed #a78bfa", animation: "rbl-spin-slow 15s linear infinite reverse" }} />
                                </div>

                                {/* Badge */}
                                <div className="rbl-fade-up-1 mb-7 inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-semibold"
                                        style={{ background: "rgba(37,99,235,0.12)", border: "1px solid rgba(59,130,246,0.25)", color: "#93c5fd" }}>
                                        <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "#3b82f6", boxShadow: "0 0 8px #3b82f6", animation: "rbl-blink 2s ease-in-out infinite" }} />
                                        Free · Open-source · Runs entirely in your browser
                                </div>

                                {/* Headline */}
                                <h1 className="rbl-fade-up-2 max-w-4xl font-black tracking-tighter leading-none mb-6"
                                        style={{ fontSize: "clamp(3rem, 8vw, 6.5rem)", letterSpacing: "-0.04em" }}>
                                        Screen recordings<br />
                                        <span className="rbl-grad-text">that look pro.</span>
                                </h1>

                                <p className="rbl-fade-up-3 max-w-lg text-base sm:text-lg leading-relaxed mb-10"
                                        style={{ color: "rgba(255,255,255,0.45)" }}>
                                        Auto-zoom, cursor effects, styled backgrounds, webcam overlays, and a full timeline editor — no account, no cloud, no compromise.
                                </p>

                                {/* CTAs */}
                                <div className="rbl-fade-up-4 flex flex-col sm:flex-row items-center gap-4 mb-16">
                                        <button type="button" onClick={scrollToUpload}
                                                className="rbl-cta-glow flex items-center gap-2.5 rounded-2xl px-9 py-4 text-base font-black text-white"
                                                style={{ background: "linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #4f46e5 100%)", backgroundSize: "200% auto", animation: "rbl-gradient-x 5s ease infinite" }}>
                                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                                Upload a Video
                                        </button>
                                        <button type="button" onClick={onTryDemo}
                                                className="group flex items-center gap-2.5 rounded-2xl border px-9 py-4 text-base font-bold text-white/70 transition-all hover:text-white hover:border-blue-500/50 hover:bg-blue-500/5"
                                                style={{ borderColor: "rgba(255,255,255,0.1)" }}>
                                                <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, borderRadius: "50%", background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.3)" }}>
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                                                </span>
                                                Watch Demo
                                        </button>
                                </div>

                                {/* Stats row */}
                                <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
                                        {STATS.map((s) => (
                                                <div key={s.label} className="flex flex-col items-center">
                                                        <span className="text-2xl sm:text-3xl font-black" style={{ color: "#60a5fa", letterSpacing: "-0.03em" }}>{s.value}</span>
                                                        <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.3)" }}>{s.label}</span>
                                                </div>
                                        ))}
                                </div>
                        </section>

                        {/* ── TICKER ── */}
                        <div className="rbl-ticker-wrap py-4 my-6" style={{ borderTop: "1px solid rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.05)", background: "rgba(37,99,235,0.04)" }}>
                                <div className="rbl-ticker-inner">
                                        {["Auto-Zoom", "Cursor Effects", "Timeline Editing", "Styled Backgrounds", "Webcam Overlay", "1-Click Export", "100% Local", "No Account Needed", "Open Source",
                                          "Auto-Zoom", "Cursor Effects", "Timeline Editing", "Styled Backgrounds", "Webcam Overlay", "1-Click Export", "100% Local", "No Account Needed", "Open Source"].map((t, i) => (
                                                <span key={i} className="inline-flex items-center gap-3 px-6 text-sm font-semibold" style={{ color: "rgba(255,255,255,0.3)" }}>
                                                        <span style={{ width: 4, height: 4, borderRadius: "50%", background: "#3b82f6", flexShrink: 0, display: "inline-block" }} />
                                                        {t}
                                                </span>
                                        ))}
                                </div>
                        </div>

                        {/* ── BENTO FEATURES ── */}
                        <section id="features" className="px-4 sm:px-8 py-16 max-w-7xl mx-auto">
                                <div className="text-center mb-12" data-animate>
                                        <p className="text-xs font-black uppercase tracking-[0.2em] mb-3" style={{ color: "#3b82f6" }}>Capabilities</p>
                                        <h2 className="font-black tracking-tighter" style={{ fontSize: "clamp(2rem, 5vw, 3.5rem)", letterSpacing: "-0.03em" }}>
                                                Everything in one<br /><span className="rbl-grad-text">beautiful editor.</span>
                                        </h2>
                                </div>

                                {/* Bento grid: 4 cols on desktop */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:grid-rows-3">
                                        {BENTO.map((f, i) => (
                                                <div key={f.title}
                                                        data-animate-scale
                                                        style={{ minHeight: f.large ? 380 : 200, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", transitionDelay: `${i * 0.07}s` }}
                                                        className={`rbl-bento-card rbl-shimmer-card relative overflow-hidden rounded-3xl cursor-default ${f.span}`}>

                                                        {/* GIF fill */}
                                                        <img src={f.media} alt={f.title}
                                                                className="absolute inset-0 w-full h-full object-cover opacity-60 transition-opacity duration-300"
                                                                style={{ filter: "saturate(0.9)" }}
                                                                loading="lazy"
                                                        />

                                                        {/* Gradient overlay */}
                                                        <div className="absolute inset-0" style={{
                                                                background: f.large
                                                                        ? "linear-gradient(to top, rgba(3,3,15,0.97) 0%, rgba(3,3,15,0.7) 40%, rgba(3,3,15,0.15) 100%)"
                                                                        : "linear-gradient(to top, rgba(3,3,15,0.95) 0%, rgba(3,3,15,0.6) 55%, rgba(3,3,15,0.1) 100%)",
                                                        }} />

                                                        {/* Shimmer sweep on hover */}
                                                        <div className="rbl-shimmer-sweep absolute inset-0 pointer-events-none"
                                                                style={{ background: "linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.08) 50%, transparent 60%)" }} />

                                                        {/* Tag */}
                                                        <div className="absolute top-4 left-4">
                                                                <span className="inline-block rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-widest"
                                                                        style={{ background: "rgba(37,99,235,0.3)", border: "1px solid rgba(59,130,246,0.35)", color: "#93c5fd" }}>
                                                                        {f.tag}
                                                                </span>
                                                        </div>

                                                        {/* Content at bottom */}
                                                        <div className="absolute bottom-0 left-0 right-0 p-5">
                                                                <h3 className={`font-black tracking-tight mb-1.5 ${f.large ? "text-2xl" : "text-lg"}`}>{f.title}</h3>
                                                                <p className={`leading-relaxed ${f.large ? "text-sm text-white/55" : "text-xs text-white/45"}`}>{f.desc}</p>
                                                        </div>
                                                </div>
                                        ))}
                                </div>
                        </section>

                        {/* ── MY PROJECTS ── */}
                        <section ref={projectsRef as React.RefObject<HTMLDivElement>} className="px-4 sm:px-8 py-16 max-w-7xl mx-auto">
                                <div className="flex items-end justify-between mb-8" data-animate>
                                        <div>
                                                <p className="text-xs font-black uppercase tracking-[0.2em] mb-2" style={{ color: "#3b82f6" }}>My Projects</p>
                                                <h2 className="font-black tracking-tighter" style={{ fontSize: "clamp(1.6rem, 3vw, 2.4rem)", letterSpacing: "-0.03em" }}>Saved recordings</h2>
                                        </div>
                                        <div className="flex items-center gap-2">
                                                <button type="button" onClick={() => void refreshProjects()}
                                                        className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white/40 hover:text-white/70 transition-colors hover:bg-white/5">
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
                                                        Refresh
                                                </button>
                                                <button type="button" onClick={handleLoadProject}
                                                        className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white/70 hover:text-white transition-colors"
                                                        style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                                        Import .recordly
                                                </button>
                                        </div>
                                </div>

                                {/* Loading skeleton */}
                                {projectsLoading && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                {[0, 1, 2].map((i) => (
                                                        <div key={i} className="rounded-2xl overflow-hidden animate-pulse"
                                                                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                                                                <div style={{ height: 150, background: "rgba(255,255,255,0.04)" }} />
                                                                <div className="p-4 space-y-2">
                                                                        <div className="h-3 rounded-full" style={{ width: "55%", background: "rgba(255,255,255,0.07)" }} />
                                                                        <div className="h-2.5 rounded-full" style={{ width: "35%", background: "rgba(255,255,255,0.04)" }} />
                                                                </div>
                                                        </div>
                                                ))}
                                        </div>
                                )}

                                {/* Error */}
                                {!projectsLoading && projectsError && (
                                        <div className="rounded-2xl px-5 py-4 text-sm font-medium"
                                                style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.18)", color: "#fca5a5" }}>
                                                {projectsError}
                                        </div>
                                )}

                                {/* Empty state */}
                                {!projectsLoading && !projectsError && savedProjects.length === 0 && (
                                        <div className="flex flex-col items-center justify-center gap-5 rounded-3xl py-20 text-center"
                                                style={{ background: "rgba(255,255,255,0.02)", border: "2px dashed rgba(59,130,246,0.15)" }}>
                                                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl"
                                                        style={{ background: "rgba(37,99,235,0.12)", border: "1px solid rgba(59,130,246,0.2)" }}>
                                                        <div className="absolute inset-0 rounded-2xl" style={{ background: "rgba(37,99,235,0.08)", animation: "rbl-pulse-ring 2.5s ease-out infinite" }} />
                                                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                                                <rect x="3" y="3" width="18" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><path d="m10 9 5 3-5 3V9z"/>
                                                        </svg>
                                                </div>
                                                <div>
                                                        <p className="text-lg font-bold text-white/70 mb-1.5">No saved projects yet</p>
                                                        <p className="text-sm text-white/35 max-w-xs leading-relaxed">Upload a video and save your edit — it'll appear here for instant access.</p>
                                                </div>
                                                <button type="button" onClick={scrollToUpload}
                                                        className="rbl-cta-glow mt-1 rounded-xl px-6 py-2.5 text-sm font-bold text-white"
                                                        style={{ background: "linear-gradient(135deg, #2563eb, #4f46e5)" }}>
                                                        Upload your first video
                                                </button>
                                        </div>
                                )}

                                {/* Project gallery */}
                                {!projectsLoading && !projectsError && savedProjects.length > 0 && (
                                        <>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                                        {savedProjects.slice(0, 6).map((project) => (
                                                                <div key={project.id}
                                                                        className="rbl-bento-card rbl-shimmer-card group relative rounded-2xl overflow-hidden flex flex-col cursor-pointer"
                                                                        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
                                                                        {/* Thumbnail */}
                                                                        <div className="relative overflow-hidden" style={{ height: 150, background: "rgba(0,0,0,0.4)" }}>
                                                                                {project.thumbnailDataUrl ? (
                                                                                        <img src={project.thumbnailDataUrl} alt={project.name}
                                                                                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                                                                ) : (
                                                                                        <div className="w-full h-full flex items-center justify-center"
                                                                                                style={{ background: "linear-gradient(135deg, rgba(37,99,235,0.12), rgba(79,70,229,0.08))" }}>
                                                                                                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="rgba(96,165,250,0.35)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                                                                                                        <rect x="3" y="3" width="18" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><path d="m10 9 5 3-5 3V9z"/>
                                                                                                </svg>
                                                                                        </div>
                                                                                )}
                                                                                <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(3,3,15,0.8) 0%, transparent 60%)" }} />
                                                                                <div className="rbl-shimmer-sweep absolute inset-0 pointer-events-none"
                                                                                        style={{ background: "linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.07) 50%, transparent 60%)" }} />
                                                                                {/* Delete */}
                                                                                <button type="button" onClick={(e) => void handleDeleteProject(project.id, e)}
                                                                                        className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-xl opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500/80"
                                                                                        style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }}
                                                                                        title="Delete project">
                                                                                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
                                                                                </button>
                                                                        </div>
                                                                        <div className="px-4 py-3">
                                                                                <p className="truncate text-sm font-bold text-white/90 mb-0.5">{project.name}</p>
                                                                                <p className="truncate text-xs font-medium" style={{ color: "rgba(255,255,255,0.3)" }}>{formatRelativeTime(project.updatedAt)} · {project.videoFileName}</p>
                                                                        </div>
                                                                </div>
                                                        ))}
                                                </div>
                                                {savedProjects.length > 6 && (
                                                        <p className="mt-5 text-center text-xs font-semibold" style={{ color: "rgba(255,255,255,0.25)" }}>
                                                                Showing 6 of {savedProjects.length} projects
                                                        </p>
                                                )}
                                        </>
                                )}
                        </section>

                        {/* ── HOW IT WORKS ── */}
                        <section id="how-it-works" className="px-4 sm:px-8 py-16"
                                style={{ background: "rgba(37,99,235,0.04)", borderTop: "1px solid rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                                <div className="max-w-5xl mx-auto">
                                        <div className="text-center mb-14" data-animate>
                                                <p className="text-xs font-black uppercase tracking-[0.2em] mb-3" style={{ color: "#3b82f6" }}>Workflow</p>
                                                <h2 className="font-black tracking-tighter" style={{ fontSize: "clamp(2rem, 4vw, 3rem)", letterSpacing: "-0.03em" }}>
                                                        Raw footage to polished video<br /><span className="rbl-grad-text">in minutes.</span>
                                                </h2>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                                {[
                                                        { num: "01", title: "Upload your recording", desc: "Drop an MP4, WebM, MOV, MKV, or AVI directly into the editor. No account, no waiting." },
                                                        { num: "02", title: "Polish the details", desc: "Add backgrounds, trim the timeline, refine cursor effects, and set up auto-zoom regions." },
                                                        { num: "03", title: "Export & share", desc: "One-click export to a production-ready MP4. Fully local — your footage never leaves your machine." },
                                                ].map((s, i) => (
                                                        <div key={s.num} data-animate className="relative rounded-3xl p-6 flex flex-col gap-4"
                                                                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", transitionDelay: `${i * 0.1}s` }}>
                                                                {/* Connector line (between steps) */}
                                                                {i < 2 && (
                                                                        <div className="hidden sm:block absolute top-10 -right-3 w-6 h-px" style={{ background: "rgba(59,130,246,0.3)", zIndex: 10 }} />
                                                                )}
                                                                <div className="flex items-center gap-4">
                                                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl font-black"
                                                                                style={{ background: "rgba(37,99,235,0.2)", border: "1px solid rgba(59,130,246,0.3)", color: "#60a5fa" }}>
                                                                                {s.num}
                                                                        </div>
                                                                        <h3 className="font-bold text-base leading-tight">{s.title}</h3>
                                                                </div>
                                                                <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>{s.desc}</p>
                                                        </div>
                                                ))}
                                        </div>
                                </div>
                        </section>

                        {/* ── UPLOAD / GET STARTED ── */}
                        <section id="get-started" className="px-4 sm:px-8 py-20 max-w-3xl mx-auto" ref={uploadRef as React.RefObject<HTMLDivElement>}>
                                <div className="text-center mb-10" data-animate>
                                        <p className="text-xs font-black uppercase tracking-[0.2em] mb-3" style={{ color: "#3b82f6" }}>Get Started</p>
                                        <h2 className="font-black tracking-tighter mb-3" style={{ fontSize: "clamp(2rem, 4vw, 3rem)", letterSpacing: "-0.03em" }}>
                                                Ready to try it?
                                        </h2>
                                        <p className="text-sm sm:text-base" style={{ color: "rgba(255,255,255,0.4)" }}>
                                                Drop your video below — no account, no upload, 100% local.
                                        </p>
                                </div>

                                <div
                                        data-animate
                                        role="button" tabIndex={0}
                                        aria-label="Upload a video file"
                                        onClick={() => inputRef.current?.click()}
                                        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
                                        onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave}
                                        className="relative flex w-full cursor-pointer flex-col items-center justify-center gap-6 rounded-3xl px-8 py-16 transition-all duration-300 select-none"
                                        style={{
                                                transitionDelay: "0.12s",
                                                background: dragging ? "rgba(37,99,235,0.1)" : "rgba(255,255,255,0.02)",
                                                border: `2px dashed ${dragging ? "rgba(59,130,246,0.6)" : "rgba(255,255,255,0.1)"}`,
                                                boxShadow: dragging ? "0 0 60px rgba(37,99,235,0.2) inset, 0 0 60px rgba(37,99,235,0.1)" : undefined,
                                                transform: dragging ? "scale(1.015)" : undefined,
                                        }}>
                                        {/* Pulse rings when dragging */}
                                        {dragging && (
                                                <div className="absolute inset-0 rounded-3xl pointer-events-none" style={{ border: "1px solid rgba(59,130,246,0.4)", animation: "rbl-pulse-ring 1.2s ease-out infinite" }} />
                                        )}

                                        <div className="flex h-20 w-20 items-center justify-center rounded-3xl transition-all duration-200"
                                                style={{ background: dragging ? "rgba(37,99,235,0.25)" : "rgba(37,99,235,0.12)", border: `1px solid ${dragging ? "rgba(59,130,246,0.5)" : "rgba(59,130,246,0.2)"}`, color: "#60a5fa" }}>
                                                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                                                        <polyline points="17 8 12 3 7 8"/>
                                                        <line x1="12" y1="3" x2="12" y2="15"/>
                                                </svg>
                                        </div>

                                        <div className="text-center">
                                                <p className="text-xl font-black tracking-tight mb-1.5">
                                                        {dragging ? "Drop to open in editor" : "Drop your video here"}
                                                </p>
                                                <p className="text-sm" style={{ color: "rgba(255,255,255,0.35)" }}>
                                                        or click to browse &nbsp;·&nbsp; MP4 · WebM · MOV · MKV · AVI
                                                </p>
                                        </div>

                                        <button type="button" onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
                                                className="rbl-cta-glow rounded-2xl px-10 py-3.5 text-base font-black text-white"
                                                style={{ background: "linear-gradient(135deg, #1d4ed8 0%, #2563eb 50%, #4f46e5 100%)", backgroundSize: "200% auto", animation: "rbl-gradient-x 5s ease infinite" }}>
                                                Choose File
                                        </button>

                                        {error && (
                                                <p className="absolute bottom-4 text-sm font-semibold text-red-400">{error}</p>
                                        )}
                                </div>

                                <input ref={inputRef} type="file" accept={ACCEPT_EXT} className="hidden" onChange={onInputChange} />
                        </section>

                        {/* ── RECENT FILES ── */}
                        {history.length > 0 && (
                                <section className="px-4 sm:px-8 pb-14 max-w-3xl mx-auto">
                                        <div className="flex items-center justify-between mb-4">
                                                <h2 className="text-xs font-black uppercase tracking-[0.18em]" style={{ color: "rgba(255,255,255,0.3)" }}>Recent Files</h2>
                                                <button type="button" onClick={handleClearHistory}
                                                        className="text-xs font-semibold transition-colors" style={{ color: "rgba(255,255,255,0.2)" }}
                                                        onMouseEnter={e => (e.currentTarget.style.color = "rgba(255,255,255,0.5)")}
                                                        onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.2)")}>
                                                        Clear all
                                                </button>
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                                {history.slice(0, 5).map((entry) => (
                                                        <div key={entry.id}
                                                                className="group flex items-center gap-3 rounded-2xl px-4 py-3 transition-all cursor-pointer"
                                                                style={{ border: "1px solid rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" }}
                                                                onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.04)")}
                                                                onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.02)")}
                                                                onClick={() => inputRef.current?.click()}
                                                                role="button" tabIndex={0}
                                                                onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}>
                                                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(255,255,255,0.05)" }}>
                                                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(147,197,253,0.6)" strokeWidth="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>
                                                                </div>
                                                                <div className="min-w-0 flex-1">
                                                                        <p className="truncate text-sm font-bold text-white/80">{entry.fileName}</p>
                                                                        <p className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.3)" }}>
                                                                                {formatRelativeTime(entry.openedAt)} · {formatFileSize(entry.fileSizeBytes)}
                                                                        </p>
                                                                </div>
                                                                <button type="button" onClick={(e) => handleRemoveHistory(entry.id, e)}
                                                                        className="shrink-0 rounded-lg p-1.5 opacity-0 group-hover:opacity-100 transition-all"
                                                                        style={{ color: "rgba(255,255,255,0.3)" }}
                                                                        onMouseEnter={e => (e.currentTarget.style.color = "rgba(255,255,255,0.7)")}
                                                                        onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.3)")}>
                                                                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6 6 18M6 6l12 12"/></svg>
                                                                </button>
                                                        </div>
                                                ))}
                                        </div>
                                </section>
                        )}

                        {/* ── FOOTER ── */}
                        <footer className="px-6 py-10 text-center" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                                <div className="flex items-center justify-center gap-2.5 mb-3">
                                        <img src="/app-icons/recordly-128.png" alt="Recordly" className="h-6 w-6 rounded-lg opacity-60" />
                                        <span className="text-sm font-black tracking-tight" style={{ color: "rgba(255,255,255,0.4)" }}>Recordly</span>
                                </div>
                                <p className="text-xs font-medium" style={{ color: "rgba(255,255,255,0.2)" }}>
                                        Free & open-source screen recording editor · No account, no uploads, 100% local
                                </p>
                                <div className="mt-4 flex items-center justify-center gap-6">
                                        <a href="https://github.com/webadderallorg/Recordly" target="_blank" rel="noopener noreferrer"
                                                className="text-xs font-semibold transition-colors"
                                                style={{ color: "rgba(255,255,255,0.25)" }}
                                                onMouseEnter={e => (e.currentTarget.style.color = "rgba(255,255,255,0.6)")}
                                                onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.25)")}>
                                                GitHub
                                        </a>
                                </div>
                        </footer>
                </div>
        );
}
