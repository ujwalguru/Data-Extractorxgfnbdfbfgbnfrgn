import { SpeakerSlash } from "@phosphor-icons/react";

interface NoiseReductionPanelProps {
        enabled: boolean;
        strength: number;
        onEnabledChange: (enabled: boolean) => void;
        onStrengthChange: (strength: number) => void;
}

export function NoiseReductionPanel({
        enabled,
        strength,
        onEnabledChange,
        onStrengthChange,
}: NoiseReductionPanelProps) {
        return (
                <div className="flex h-full flex-col overflow-hidden">
                        <div className="border-b border-foreground/8 px-4 py-3">
                                <h3 className="text-sm font-semibold text-foreground">Noise Reduction</h3>
                                <p className="mt-1 text-xs text-muted-foreground">
                                        Reduce background hiss, hum, and ambient noise from your audio.
                                </p>
                        </div>

                        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                                <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium text-foreground">
                                                Enable noise reduction
                                        </span>
                                        <button
                                                type="button"
                                                role="switch"
                                                aria-checked={enabled}
                                                onClick={() => onEnabledChange(!enabled)}
                                                className={[
                                                        "relative h-5 w-9 rounded-full transition-colors",
                                                        enabled ? "bg-[#2563EB]" : "bg-foreground/15",
                                                ].join(" ")}
                                        >
                                                <span
                                                        className={[
                                                                "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform",
                                                                enabled ? "translate-x-4" : "translate-x-0.5",
                                                        ].join(" ")}
                                                />
                                        </button>
                                </div>

                                {enabled && (
                                        <>
                                                <div className="space-y-1.5">
                                                        <div className="flex items-center justify-between">
                                                                <label className="text-xs font-medium text-foreground/70">
                                                                        Reduction strength
                                                                </label>
                                                                <span className="text-xs text-muted-foreground">
                                                                        {strength}%
                                                                </span>
                                                        </div>
                                                        <input
                                                                type="range"
                                                                min={10}
                                                                max={100}
                                                                step={5}
                                                                value={strength}
                                                                onChange={(e) =>
                                                                        onStrengthChange(parseInt(e.target.value))
                                                                }
                                                                className="w-full accent-[#2563EB]"
                                                        />
                                                        <div className="flex justify-between text-[10px] text-muted-foreground/60">
                                                                <span>Subtle</span>
                                                                <span>Aggressive</span>
                                                        </div>
                                                </div>

                                                <div
                                                        className="rounded-xl p-3 space-y-1"
                                                        style={{
                                                                background: "rgba(37,99,235,0.08)",
                                                                border: "1px solid rgba(59,130,246,0.2)",
                                                        }}
                                                >
                                                        <p className="text-xs font-medium text-[#93c5fd]">
                                                                How it works
                                                        </p>
                                                        <p className="text-xs text-muted-foreground leading-relaxed">
                                                                Applies a high-pass filter and noise gate to the audio
                                                                track during export. Best for reducing steady background
                                                                noise like fans or HVAC. For heavy noise removal, use
                                                                dedicated audio software.
                                                        </p>
                                                </div>

                                                <div className="rounded-xl border border-foreground/10 bg-foreground/[0.04] px-3 py-3 space-y-2">
                                                        <p className="text-xs font-medium text-foreground/70">
                                                                Presets
                                                        </p>
                                                        <div className="flex flex-wrap gap-1.5">
                                                                {[
                                                                        { label: "Light", value: 25 },
                                                                        { label: "Medium", value: 50 },
                                                                        { label: "Strong", value: 75 },
                                                                        { label: "Max", value: 100 },
                                                                ].map((preset) => (
                                                                        <button
                                                                                key={preset.value}
                                                                                type="button"
                                                                                onClick={() =>
                                                                                        onStrengthChange(preset.value)
                                                                                }
                                                                                className={[
                                                                                        "rounded-lg border px-2.5 py-1 text-xs font-medium transition-all",
                                                                                        strength === preset.value
                                                                                                ? "border-[#2563EB]/30 bg-[#2563EB]/12 text-foreground"
                                                                                                : "border-foreground/10 text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground",
                                                                                ].join(" ")}
                                                                        >
                                                                                {preset.label}
                                                                        </button>
                                                                ))}
                                                        </div>
                                                </div>
                                        </>
                                )}

                                {!enabled && (
                                        <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground/[0.06]">
                                                        <SpeakerSlash className="h-5 w-5 text-muted-foreground" />
                                                </div>
                                                <p className="text-sm text-muted-foreground">
                                                        Enable to configure noise reduction settings.
                                                </p>
                                        </div>
                                )}
                        </div>
                </div>
        );
}
