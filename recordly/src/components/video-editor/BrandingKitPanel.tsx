import type { BrandingSettings } from "./types";

interface BrandingKitPanelProps {
        branding: BrandingSettings;
        onChange: (branding: BrandingSettings) => void;
}

const POSITIONS: { value: BrandingSettings["watermarkPosition"]; label: string }[] = [
        { value: "top-left", label: "Top Left" },
        { value: "top-right", label: "Top Right" },
        { value: "bottom-left", label: "Bottom Left" },
        { value: "bottom-right", label: "Bottom Right" },
];

export function BrandingKitPanel({ branding, onChange }: BrandingKitPanelProps) {
        function update(updates: Partial<BrandingSettings>) {
                onChange({ ...branding, ...updates });
        }

        const previewPos: React.CSSProperties = {
                position: "absolute",
                ...(branding.watermarkPosition === "top-left" ? { top: 8, left: 8 } : {}),
                ...(branding.watermarkPosition === "top-right" ? { top: 8, right: 8 } : {}),
                ...(branding.watermarkPosition === "bottom-left" ? { bottom: 8, left: 8 } : {}),
                ...(branding.watermarkPosition === "bottom-right" ? { bottom: 8, right: 8 } : {}),
        };

        return (
                <div className="flex h-full flex-col overflow-hidden">
                        <div className="border-b border-foreground/8 px-4 py-3">
                                <h3 className="text-sm font-semibold text-foreground">Branding Kit</h3>
                                <p className="mt-1 text-xs text-muted-foreground">
                                        Add a persistent watermark to your exported video.
                                </p>
                        </div>

                        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                                <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-foreground">Show watermark</span>
                                        <button
                                                type="button"
                                                role="switch"
                                                aria-checked={branding.enabled}
                                                onClick={() => update({ enabled: !branding.enabled })}
                                                className={[
                                                        "relative h-5 w-9 rounded-full transition-colors",
                                                        branding.enabled ? "bg-[#2563EB]" : "bg-foreground/15",
                                                ].join(" ")}
                                        >
                                                <span
                                                        className={[
                                                                "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform",
                                                                branding.enabled ? "translate-x-4" : "translate-x-0.5",
                                                        ].join(" ")}
                                                />
                                        </button>
                                </div>

                                {branding.enabled && (
                                        <>
                                                <div className="space-y-1.5">
                                                        <label className="text-xs font-medium text-foreground/70">
                                                                Watermark text
                                                        </label>
                                                        <input
                                                                type="text"
                                                                value={branding.watermarkText}
                                                                onChange={(e) =>
                                                                        update({ watermarkText: e.target.value })
                                                                }
                                                                placeholder="e.g. © Your Company"
                                                                className="w-full rounded-lg border border-foreground/12 bg-foreground/[0.04] px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-[#2563EB]/50 focus:bg-[#2563EB]/5"
                                                        />
                                                </div>

                                                <div className="space-y-1.5">
                                                        <label className="text-xs font-medium text-foreground/70">
                                                                Position
                                                        </label>
                                                        <div className="grid grid-cols-2 gap-1.5">
                                                                {POSITIONS.map((pos) => (
                                                                        <button
                                                                                key={pos.value}
                                                                                type="button"
                                                                                onClick={() =>
                                                                                        update({
                                                                                                watermarkPosition: pos.value,
                                                                                        })
                                                                                }
                                                                                className={[
                                                                                        "rounded-lg border px-3 py-2 text-xs font-medium transition-all",
                                                                                        branding.watermarkPosition ===
                                                                                                pos.value
                                                                                                ? "border-[#2563EB]/30 bg-[#2563EB]/12 text-foreground"
                                                                                                : "border-foreground/10 bg-foreground/[0.04] text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground",
                                                                                ].join(" ")}
                                                                        >
                                                                                {pos.label}
                                                                        </button>
                                                                ))}
                                                        </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                        <div className="flex items-center justify-between">
                                                                <label className="text-xs font-medium text-foreground/70">
                                                                        Opacity
                                                                </label>
                                                                <span className="text-xs text-muted-foreground">
                                                                        {Math.round(branding.watermarkOpacity * 100)}%
                                                                </span>
                                                        </div>
                                                        <input
                                                                type="range"
                                                                min={0.1}
                                                                max={1}
                                                                step={0.05}
                                                                value={branding.watermarkOpacity}
                                                                onChange={(e) =>
                                                                        update({
                                                                                watermarkOpacity: parseFloat(
                                                                                        e.target.value,
                                                                                ),
                                                                        })
                                                                }
                                                                className="w-full accent-[#2563EB]"
                                                        />
                                                </div>

                                                <div className="space-y-1.5">
                                                        <div className="flex items-center justify-between">
                                                                <label className="text-xs font-medium text-foreground/70">
                                                                        Font size
                                                                </label>
                                                                <span className="text-xs text-muted-foreground">
                                                                        {branding.watermarkFontSize}px
                                                                </span>
                                                        </div>
                                                        <input
                                                                type="range"
                                                                min={12}
                                                                max={72}
                                                                step={2}
                                                                value={branding.watermarkFontSize}
                                                                onChange={(e) =>
                                                                        update({
                                                                                watermarkFontSize: parseInt(
                                                                                        e.target.value,
                                                                                ),
                                                                        })
                                                                }
                                                                className="w-full accent-[#2563EB]"
                                                        />
                                                </div>

                                                <div className="space-y-1.5">
                                                        <label className="text-xs font-medium text-foreground/70">
                                                                Preview
                                                        </label>
                                                        <div
                                                                className="relative h-24 overflow-hidden rounded-xl"
                                                                style={{
                                                                        background:
                                                                                "linear-gradient(135deg, #1e3a5f 0%, #0f1a2e 100%)",
                                                                        border: "1px solid rgba(255,255,255,0.08)",
                                                                }}
                                                        >
                                                                {branding.watermarkText && (
                                                                        <span
                                                                                className="pointer-events-none select-none font-medium text-white"
                                                                                style={{
                                                                                        ...previewPos,
                                                                                        opacity: branding.watermarkOpacity,
                                                                                        fontSize: Math.max(
                                                                                                8,
                                                                                                branding.watermarkFontSize *
                                                                                                        0.38,
                                                                                        ),
                                                                                }}
                                                                        >
                                                                                {branding.watermarkText}
                                                                        </span>
                                                                )}
                                                                {!branding.watermarkText && (
                                                                        <span className="absolute inset-0 flex items-center justify-center text-xs text-white/20">
                                                                                Enter watermark text above
                                                                        </span>
                                                                )}
                                                        </div>
                                                </div>
                                        </>
                                )}
                        </div>
                </div>
        );
}
