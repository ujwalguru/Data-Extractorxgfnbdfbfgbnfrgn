import {
        AlignCenterHorizontal as AlignCenter,
        AlignLeft,
        AlignRight,
        Aperture,
        ArrowLeft,
        ArrowRight,
        ArrowUp,
        ArrowDown,
        TextB as Bold,
        CaretDown as ChevronDown,
        ChatDots,
        ImageSquare as ImageIcon,
        Info,
        TextItalic as Italic,
        Smiley,
        BoundingBox as SquareDashed,
        Tag,
        Trash as Trash2,
        TextT as Type,
        TextUnderline as Underline,
        UploadSimple as Upload,
} from "@phosphor-icons/react";
import Block from "@uiw/react-color-block";
import EmojiPicker, { Theme as EmojiTheme } from "emoji-picker-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
        Select,
        SelectContent,
        SelectItem,
        SelectTrigger,
        SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { type CustomFont, getCustomFonts } from "@/lib/customFonts";
import { cn } from "@/lib/utils";
import { useScopedT } from "../../contexts/I18nContext";
import { AddCustomFontDialog } from "./AddCustomFontDialog";
import { getArrowComponent } from "./ArrowSvgs";
import type { AnnotationRegion, AnnotationType, ArrowDirection, CalloutPointerSide, FigureData, StickerShape, SpotlightShape } from "./types";

interface AnnotationSettingsPanelProps {
        annotation: AnnotationRegion;
        onContentChange: (content: string) => void;
        onTypeChange: (type: AnnotationType) => void;
        onStyleChange: (style: Partial<AnnotationRegion["style"]>) => void;
        onFigureDataChange?: (figureData: FigureData) => void;
        onBlurIntensityChange?: (intensity: number) => void;
        onBlurColorChange?: (color: string) => void;
        onStickerShapeChange?: (shape: StickerShape) => void;
        onSpotlightShapeChange?: (shape: SpotlightShape) => void;
        onSpotlightOpacityChange?: (opacity: number) => void;
        onCalloutPointerSideChange?: (side: CalloutPointerSide) => void;
        onDelete: () => void;
}

export const FONT_FAMILY_VALUES = [
        { value: "system-ui, -apple-system, sans-serif", labelKey: "fontStyles.classic" },
        { value: "Georgia, serif", labelKey: "fontStyles.editor" },
        { value: "Impact, Arial Black, sans-serif", labelKey: "fontStyles.strong" },
        { value: "Courier New, monospace", labelKey: "fontStyles.typewriter" },
        { value: "Brush Script MT, cursive", labelKey: "fontStyles.deco" },
        { value: "Arial, sans-serif", labelKey: "fontStyles.simple" },
        { value: "Verdana, sans-serif", labelKey: "fontStyles.modern" },
        { value: "Trebuchet MS, sans-serif", labelKey: "fontStyles.clean" },
];

export const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80, 96, 128];

export function AnnotationSettingsPanel({
        annotation,
        onContentChange,
        onTypeChange,
        onStyleChange,
        onFigureDataChange,
        onBlurIntensityChange,
        onBlurColorChange,
        onStickerShapeChange,
        onSpotlightShapeChange,
        onSpotlightOpacityChange,
        onCalloutPointerSideChange,
        onDelete,
}: AnnotationSettingsPanelProps) {
        const t = useScopedT("editor");
        const fileInputRef = useRef<HTMLInputElement>(null);
        const [customFonts, setCustomFonts] = useState<CustomFont[]>([]);

        const fontFamilies = useMemo(
                () => FONT_FAMILY_VALUES.map((f) => ({ value: f.value, label: t(f.labelKey) })),
                [t],
        );

        // Load custom fonts on mount
        useEffect(() => {
                setCustomFonts(getCustomFonts());
        }, []);

        const colorPalette = [
                "#FF0000", // Red
                "#FFD700", // Yellow/Gold
                "#00FF00", // Green
                "#FFFFFF", // White
                "#0000FF", // Blue
                "#FF6B00", // Orange
                "#9B59B6", // Purple
                "#E91E63", // Pink
                "#00BCD4", // Cyan
                "#FF5722", // Deep Orange
                "#8BC34A", // Light Green
                "#FFC107", // Amber
                "#2563EB", // Brand Blue
                "#000000", // Black
                "#607D8B", // Blue Grey
                "#795548", // Brown
        ];

        const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
                const files = event.target.files;
                if (!files || files.length === 0) return;

                const file = files[0];

                // Validate file type
                const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
                if (!validTypes.includes(file.type)) {
                        toast.error(t("annotations.imageUploadError"), {
                                description: t("annotations.imageUploadErrorDescription"),
                        });
                        event.target.value = "";
                        return;
                }

                const reader = new FileReader();

                reader.onload = (e) => {
                        const dataUrl = e.target?.result as string;
                        if (dataUrl) {
                                onContentChange(dataUrl);
                                toast.success(t("annotations.imageUploadSuccess"));
                        }
                };

                reader.onerror = () => {
                        toast.error(t("annotations.imageUploadFailed"), {
                                description: t("annotations.imageUploadFailedDescription"),
                        });
                };

                reader.readAsDataURL(file);
                event.target.value = "";
        };

        return (
                <div className="flex-[2] min-w-0 bg-editor-panel border border-foreground/10 rounded-2xl flex flex-col shadow-xl h-full overflow-hidden">
                        <div className="flex-1 min-h-0 p-4 overflow-y-auto custom-scrollbar">
                                <div className="mb-6">
                                <div className="flex items-center justify-between mb-4">
                                        <span className="text-sm font-medium text-foreground">
                                                {t("annotations.settings")}
                                        </span>
                                        <span className="text-[10px] uppercase tracking-wider font-medium text-[#2563EB] bg-[#2563EB]/10 px-2 py-1 rounded-full">
                                                {t("annotations.active")}
                                        </span>
                                </div>

                                {/* Type Selector */}
                                <Tabs
                                        value={annotation.type}
                                        onValueChange={(value) => onTypeChange(value as AnnotationType)}
                                        className="mb-6"
                                >
                                        <TabsList className="mb-4 bg-foreground/5 border border-foreground/5 p-1 w-full grid grid-cols-7 h-auto rounded-xl">
                                                {[
                                                        { value: "text",     icon: <Type className="w-4 h-4" />,        title: "Text" },
                                                        { value: "image",    icon: <ImageIcon className="w-4 h-4" />,   title: "Image" },
                                                        { value: "figure",   icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12h16m0 0l-6-6m6 6l-6 6" strokeLinecap="round" strokeLinejoin="round"/></svg>, title: "Arrow" },
                                                        { value: "blur",     icon: <SquareDashed className="w-4 h-4" />, title: "Blur" },
                                                        { value: "sticker",  icon: <Tag className="w-4 h-4" />,         title: "Sticker" },
                                                        { value: "spotlight", icon: <Aperture className="w-4 h-4" />,   title: "Spotlight" },
                                                        { value: "callout",  icon: <ChatDots className="w-4 h-4" />,    title: "Callout" },
                                                ].map(({ value, icon, title }) => (
                                                        <TabsTrigger
                                                                key={value}
                                                                value={value}
                                                                title={title}
                                                                className="data-[state=active]:bg-[#2563EB] data-[state=active]:text-white text-muted-foreground py-2.5 rounded-lg transition-all flex items-center justify-center"
                                                        >
                                                                {icon}
                                                        </TabsTrigger>
                                                ))}
                                        </TabsList>

                                        {/* Text Content */}
                                        <TabsContent value="text" className="mt-0 space-y-4">
                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">
                                                                {t("annotations.textContent")}
                                                        </label>
                                                        <textarea
                                                                value={annotation.textContent || annotation.content}
                                                                onChange={(e) => onContentChange(e.target.value)}
                                                                placeholder={t("annotations.textPlaceholder")}
                                                                rows={5}
                                                                className="w-full px-3 py-2 bg-foreground/5 border border-foreground/10 rounded-lg text-foreground text-sm placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent resize-none"
                                                        />
                                                </div>

                                                {/* Styling Controls */}
                                                <div className="space-y-4">
                                                        {/* Font Family & Size */}
                                                        <div className="grid grid-cols-2 gap-2">
                                                                <div>
                                                                        <label className="text-xs font-medium text-foreground mb-2 block">
                                                                                {t("annotations.fontStyle")}
                                                                        </label>
                                                                        <Select
                                                                                value={annotation.style.fontFamily}
                                                                                onValueChange={(value) =>
                                                                                        onStyleChange({ fontFamily: value })
                                                                                }
                                                                        >
                                                                                <SelectTrigger className="w-full bg-foreground/5 border-foreground/10 text-foreground h-9 text-xs">
                                                                                        <SelectValue
                                                                                                placeholder={t("annotations.selectStyle")}
                                                                                        />
                                                                                </SelectTrigger>
                                                                                <SelectContent className="bg-editor-surface-alt border-foreground/10 text-foreground max-h-[300px]">
                                                                                        {fontFamilies.map((font) => (
                                                                                                <SelectItem
                                                                                                        key={font.value}
                                                                                                        value={font.value}
                                                                                                        style={{ fontFamily: font.value }}
                                                                                                >
                                                                                                        {font.label}
                                                                                                </SelectItem>
                                                                                        ))}
                                                                                        {customFonts.length > 0 && (
                                                                                                <>
                                                                                                        <div className="px-2 py-1.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                                                                                                                Custom Fonts
                                                                                                        </div>
                                                                                                        {customFonts.map((font) => (
                                                                                                                <SelectItem
                                                                                                                        key={font.id}
                                                                                                                        value={font.fontFamily}
                                                                                                                        style={{ fontFamily: font.fontFamily }}
                                                                                                                >
                                                                                                                        {font.name}
                                                                                                                </SelectItem>
                                                                                                        ))}
                                                                                                </>
                                                                                        )}
                                                                                </SelectContent>
                                                                        </Select>
                                                                </div>
                                                                <div>
                                                                        <label className="text-xs font-medium text-foreground mb-2 block">
                                                                                {t("annotations.size")}
                                                                        </label>
                                                                        <Select
                                                                                value={annotation.style.fontSize.toString()}
                                                                                onValueChange={(value) =>
                                                                                        onStyleChange({ fontSize: parseInt(value) })
                                                                                }
                                                                        >
                                                                                <SelectTrigger className="w-full bg-foreground/5 border-foreground/10 text-foreground h-9 text-xs">
                                                                                        <SelectValue placeholder={t("annotations.size")} />
                                                                                </SelectTrigger>
                                                                                <SelectContent className="bg-editor-surface-alt border-foreground/10 text-foreground max-h-[200px]">
                                                                                        {FONT_SIZES.map((size) => (
                                                                                                <SelectItem key={size} value={size.toString()}>
                                                                                                        {size}px
                                                                                                </SelectItem>
                                                                                        ))}
                                                                                </SelectContent>
                                                                        </Select>
                                                                </div>
                                                        </div>

                                                        {/* Add Custom Font Button */}
                                                        <div>
                                                                <AddCustomFontDialog
                                                                        onFontAdded={(font) => {
                                                                                setCustomFonts(getCustomFonts());
                                                                                onStyleChange({ fontFamily: font.fontFamily });
                                                                        }}
                                                                />
                                                        </div>

                                                        {/* Formatting Toggles */}
                                                        <div className="flex items-center justify-between gap-2">
                                                                <ToggleGroup
                                                                        type="multiple"
                                                                        className="justify-start bg-foreground/5 p-1 rounded-lg border border-foreground/5"
                                                                >
                                                                        <ToggleGroupItem
                                                                                value="bold"
                                                                                aria-label={t("annotations.toggleBold")}
                                                                                data-state={
                                                                                        annotation.style.fontWeight === "bold" ? "on" : "off"
                                                                                }
                                                                                onClick={() =>
                                                                                        onStyleChange({
                                                                                                fontWeight:
                                                                                                        annotation.style.fontWeight === "bold"
                                                                                                                ? "normal"
                                                                                                                : "bold",
                                                                                        })
                                                                                }
                                                                                className="h-8 w-8 data-[state=on]:bg-[#2563EB] data-[state=on]:text-white text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                                                                        >
                                                                                <Bold className="h-4 w-4" />
                                                                        </ToggleGroupItem>
                                                                        <ToggleGroupItem
                                                                                value="italic"
                                                                                aria-label={t("annotations.toggleItalic")}
                                                                                data-state={
                                                                                        annotation.style.fontStyle === "italic" ? "on" : "off"
                                                                                }
                                                                                onClick={() =>
                                                                                        onStyleChange({
                                                                                                fontStyle:
                                                                                                        annotation.style.fontStyle === "italic"
                                                                                                                ? "normal"
                                                                                                                : "italic",
                                                                                        })
                                                                                }
                                                                                className="h-8 w-8 data-[state=on]:bg-[#2563EB] data-[state=on]:text-white text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                                                                        >
                                                                                <Italic className="h-4 w-4" />
                                                                        </ToggleGroupItem>
                                                                        <ToggleGroupItem
                                                                                value="underline"
                                                                                aria-label={t("annotations.toggleUnderline")}
                                                                                data-state={
                                                                                        annotation.style.textDecoration === "underline"
                                                                                                ? "on"
                                                                                                : "off"
                                                                                }
                                                                                onClick={() =>
                                                                                        onStyleChange({
                                                                                                textDecoration:
                                                                                                        annotation.style.textDecoration === "underline"
                                                                                                                ? "none"
                                                                                                                : "underline",
                                                                                        })
                                                                                }
                                                                                className="h-8 w-8 data-[state=on]:bg-[#2563EB] data-[state=on]:text-white text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                                                                        >
                                                                                <Underline className="h-4 w-4" />
                                                                        </ToggleGroupItem>
                                                                </ToggleGroup>

                                                                <ToggleGroup
                                                                        type="single"
                                                                        value={annotation.style.textAlign}
                                                                        className="justify-start bg-foreground/5 p-1 rounded-lg border border-foreground/5"
                                                                >
                                                                        <ToggleGroupItem
                                                                                value="left"
                                                                                aria-label={t("annotations.alignLeft")}
                                                                                onClick={() => onStyleChange({ textAlign: "left" })}
                                                                                className="h-8 w-8 data-[state=on]:bg-[#2563EB] data-[state=on]:text-white text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                                                                        >
                                                                                <AlignLeft className="h-4 w-4" />
                                                                        </ToggleGroupItem>
                                                                        <ToggleGroupItem
                                                                                value="center"
                                                                                aria-label={t("annotations.alignCenter")}
                                                                                onClick={() => onStyleChange({ textAlign: "center" })}
                                                                                className="h-8 w-8 data-[state=on]:bg-[#2563EB] data-[state=on]:text-white text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                                                                        >
                                                                                <AlignCenter className="h-4 w-4" />
                                                                        </ToggleGroupItem>
                                                                        <ToggleGroupItem
                                                                                value="right"
                                                                                aria-label={t("annotations.alignRight")}
                                                                                onClick={() => onStyleChange({ textAlign: "right" })}
                                                                                className="h-8 w-8 data-[state=on]:bg-[#2563EB] data-[state=on]:text-white text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
                                                                        >
                                                                                <AlignRight className="h-4 w-4" />
                                                                        </ToggleGroupItem>
                                                                </ToggleGroup>
                                                        </div>

                                                        {/* Colors */}
                                                        <div className="grid grid-cols-2 gap-4">
                                                                <div>
                                                                        <label className="text-xs font-medium text-foreground mb-2 block">
                                                                                {t("annotations.textColor")}
                                                                        </label>
                                                                        <Popover>
                                                                                <PopoverTrigger asChild>
                                                                                        <Button
                                                                                                variant="outline"
                                                                                                className="w-full h-9 justify-start gap-2 bg-foreground/5 border-foreground/10 hover:bg-foreground/10 px-2"
                                                                                        >
                                                                                                <div
                                                                                                        className="w-4 h-4 rounded-full border border-foreground/20"
                                                                                                        style={{
                                                                                                                backgroundColor: annotation.style.color,
                                                                                                        }}
                                                                                                />
                                                                                                <span className="text-xs text-muted-foreground truncate flex-1 text-left">
                                                                                                        {annotation.style.color}
                                                                                                </span>
                                                                                                <ChevronDown className="h-3 w-3 opacity-50" />
                                                                                        </Button>
                                                                                </PopoverTrigger>
                                                                                <PopoverContent className="w-[260px] p-3 bg-editor-surface-alt border border-foreground/10 rounded-xl shadow-xl">
                                                                                        <Block
                                                                                                color={annotation.style.color}
                                                                                                colors={colorPalette}
                                                                                                onChange={(color) => {
                                                                                                        onStyleChange({ color: color.hex });
                                                                                                }}
                                                                                                style={{
                                                                                                        borderRadius: "8px",
                                                                                                }}
                                                                                        />
                                                                                </PopoverContent>
                                                                        </Popover>
                                                                </div>
                                                                <div>
                                                                        <label className="text-xs font-medium text-foreground mb-2 block">
                                                                                {t("annotations.background")}
                                                                        </label>
                                                                        <Popover>
                                                                                <PopoverTrigger asChild>
                                                                                        <Button
                                                                                                variant="outline"
                                                                                                className="w-full h-9 justify-start gap-2 bg-foreground/5 border-foreground/10 hover:bg-foreground/10 px-2"
                                                                                        >
                                                                                                <div className="w-4 h-4 rounded-full border border-foreground/20 relative overflow-hidden">
                                                                                                        <div className="absolute inset-0 checkerboard-bg opacity-50" />
                                                                                                        <div
                                                                                                                className="absolute inset-0"
                                                                                                                style={{
                                                                                                                        backgroundColor:
                                                                                                                                annotation.style.backgroundColor,
                                                                                                                }}
                                                                                                        />
                                                                                                </div>
                                                                                                <span className="text-xs text-muted-foreground truncate flex-1 text-left">
                                                                                                        {annotation.style.backgroundColor ===
                                                                                                        "transparent"
                                                                                                                ? t("annotations.none")
                                                                                                                : "Color"}
                                                                                                </span>
                                                                                                <ChevronDown className="h-3 w-3 opacity-50" />
                                                                                        </Button>
                                                                                </PopoverTrigger>
                                                                                <PopoverContent className="w-[260px] p-3 bg-editor-surface-alt border border-foreground/10 rounded-xl shadow-xl">
                                                                                        <Block
                                                                                                color={
                                                                                                        annotation.style.backgroundColor ===
                                                                                                        "transparent"
                                                                                                                ? "#000000"
                                                                                                                : annotation.style.backgroundColor
                                                                                                }
                                                                                                colors={colorPalette}
                                                                                                onChange={(color) => {
                                                                                                        onStyleChange({ backgroundColor: color.hex });
                                                                                                }}
                                                                                                style={{
                                                                                                        borderRadius: "8px",
                                                                                                }}
                                                                                        />
                                                                                        <Button
                                                                                                variant="ghost"
                                                                                                size="sm"
                                                                                                className="w-full mt-2 text-xs h-7 hover:bg-foreground/5 text-muted-foreground"
                                                                                                onClick={() => {
                                                                                                        onStyleChange({
                                                                                                                backgroundColor: "transparent",
                                                                                                        });
                                                                                                }}
                                                                                        >
                                                                                                {t("annotations.clearBackground")}
                                                                                        </Button>
                                                                                </PopoverContent>
                                                                        </Popover>
                                                                </div>
                                                        </div>
                                                </div>
                                        </TabsContent>

                                        {/* Image Upload */}
                                        <TabsContent value="image" className="mt-0 space-y-4">
                                                <input
                                                        type="file"
                                                        ref={fileInputRef}
                                                        onChange={handleImageUpload}
                                                        accept=".jpg,.jpeg,.png,.gif,.webp,image/*"
                                                        className="hidden"
                                                />
                                                <Button
                                                        onClick={() => fileInputRef.current?.click()}
                                                        variant="outline"
                                                        className="w-full gap-2 bg-foreground/5 text-foreground border-foreground/10 hover:bg-[#2563EB] hover:text-white hover:border-[#2563EB] transition-all py-8"
                                                >
                                                        <Upload className="w-5 h-5" />
                                                        {t("annotations.uploadImage")}
                                                </Button>

                                                {annotation.content && annotation.content.startsWith("data:image") && (
                                                        <div className="rounded-lg border border-foreground/10 overflow-hidden bg-foreground/5 p-2">
                                                                <img
                                                                        src={annotation.content}
                                                                        alt="Uploaded annotation"
                                                                        className="w-full h-auto rounded-md"
                                                                />
                                                        </div>
                                                )}

                                                <p className="text-xs text-muted-foreground/70 text-center leading-relaxed">
                                                        {t("annotations.supportedFormats")}
                                                </p>
                                        </TabsContent>

                                        <TabsContent value="figure" className="mt-0 space-y-4">
                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-3 block">
                                                                {t("annotations.arrowDirection")}
                                                        </label>
                                                        <div className="grid grid-cols-4 gap-2">
                                                                {(
                                                                        [
                                                                                "up",
                                                                                "down",
                                                                                "left",
                                                                                "right",
                                                                                "up-right",
                                                                                "up-left",
                                                                                "down-right",
                                                                                "down-left",
                                                                        ] as ArrowDirection[]
                                                                ).map((direction) => {
                                                                        const ArrowComponent = getArrowComponent(direction);
                                                                        return (
                                                                                <button
                                                                                        key={direction}
                                                                                        onClick={() => {
                                                                                                const newFigureData: FigureData = {
                                                                                                        ...annotation.figureData!,
                                                                                                        arrowDirection: direction,
                                                                                                };
                                                                                                onFigureDataChange?.(newFigureData);
                                                                                        }}
                                                                                        aria-label={t(
                                                                                                "annotations.arrowDirectionOption",
                                                                                                "Arrow direction: {{direction}}",
                                                                                                { direction: direction.replace(/-/g, " ") },
                                                                                        )}
                                                                                        className={cn(
                                                                                                "h-16 rounded-lg border flex items-center justify-center transition-all p-2",
                                                                                                annotation.figureData?.arrowDirection === direction
                                                                                                        ? "bg-[#2563EB] border-[#2563EB]"
                                                                                                        : "bg-foreground/5 border-foreground/10 hover:bg-foreground/10 hover:border-foreground/20",
                                                                                        )}
                                                                                >
                                                                                        <ArrowComponent
                                                                                                color={
                                                                                                        annotation.figureData?.arrowDirection ===
                                                                                                        direction
                                                                                                                ? "#ffffff"
                                                                                                                : "#94a3b8"
                                                                                                }
                                                                                                strokeWidth={3}
                                                                                        />
                                                                                </button>
                                                                        );
                                                                })}
                                                        </div>
                                                </div>

                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">
                                                                {t("annotations.strokeWidth", undefined, {
                                                                        width: annotation.figureData?.strokeWidth || 4,
                                                                })}
                                                        </label>
                                                        <Slider
                                                                value={[annotation.figureData?.strokeWidth || 4]}
                                                                onValueChange={([value]) => {
                                                                        const newFigureData: FigureData = {
                                                                                ...annotation.figureData!,
                                                                                strokeWidth: value,
                                                                        };
                                                                        onFigureDataChange?.(newFigureData);
                                                                }}
                                                                min={1}
                                                                max={6}
                                                                step={1}
                                                                className="w-full"
                                                        />
                                                </div>

                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">
                                                                {t("annotations.arrowColor")}
                                                        </label>
                                                        <Popover>
                                                                <PopoverTrigger asChild>
                                                                        <Button
                                                                                variant="outline"
                                                                                className="w-full h-10 justify-start gap-2 bg-foreground/5 border-foreground/10 hover:bg-foreground/10"
                                                                        >
                                                                                <div
                                                                                        className="w-5 h-5 rounded-full border border-foreground/20"
                                                                                        style={{
                                                                                                backgroundColor:
                                                                                                        annotation.figureData?.color || "#2563EB",
                                                                                        }}
                                                                                />
                                                                                <span className="text-xs text-muted-foreground truncate flex-1 text-left">
                                                                                        {annotation.figureData?.color || "#2563EB"}
                                                                                </span>
                                                                                <ChevronDown className="h-3 w-3 opacity-50" />
                                                                        </Button>
                                                                </PopoverTrigger>
                                                                <PopoverContent className="w-[260px] p-3 bg-editor-surface-alt border border-foreground/10 rounded-xl shadow-xl">
                                                                        <Block
                                                                                color={annotation.figureData?.color || "#2563EB"}
                                                                                colors={colorPalette}
                                                                                onChange={(color) => {
                                                                                        const newFigureData: FigureData = {
                                                                                                ...annotation.figureData!,
                                                                                                color: color.hex,
                                                                                        };
                                                                                        onFigureDataChange?.(newFigureData);
                                                                                }}
                                                                                style={{
                                                                                        borderRadius: "8px",
                                                                                }}
                                                                        />
                                                                </PopoverContent>
                                                        </Popover>
                                                </div>
                                        </TabsContent>

                                        <TabsContent value="blur" className="mt-0 space-y-4">
                                                <div className="p-4 bg-foreground/5 rounded-xl border border-foreground/10 flex flex-col items-center">
                                                        <div className="w-full space-y-3">
                                                                <div className="flex items-center justify-between">
                                                                        <span className="text-xs font-medium text-foreground">
                                                                                {t("annotations.blurStrength", undefined, {
                                                                                        strength: annotation.blurIntensity ?? 20,
                                                                                })}
                                                                        </span>
                                                                </div>
                                                                <Slider
                                                                        value={[annotation.blurIntensity ?? 20]}
                                                                        onValueChange={([value]) => onBlurIntensityChange?.(value)}
                                                                        min={1}
                                                                        max={100}
                                                                        step={1}
                                                                        className="w-full"
                                                                />
                                                        </div>

                                                        <div className="w-full space-y-3 mt-4">
                                                                <div className="flex items-center justify-between">
                                                                        <span className="text-xs font-medium text-foreground">
                                                                                {t("annotations.solidColor", "Solid Color (Censorship)")}
                                                                        </span>
                                                                </div>
                                                                <div className="flex flex-wrap gap-2">
                                                                        <button
                                                                                onClick={() => onBlurColorChange?.("")}
                                                                                className={cn(
                                                                                        "w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all",
                                                                                        !annotation.blurColor ||
                                                                                                annotation.blurColor === "transparent"
                                                                                                ? "border-[#2563EB] scale-110"
                                                                                                : "border-transparent hover:border-foreground/20",
                                                                                )}
                                                                                title={t("annotations.none", "None")}
                                                                        >
                                                                                <div className="w-5 h-5 rounded-full bg-editor-bg flex items-center justify-center overflow-hidden relative">
                                                                                        <div className="absolute w-full h-0.5 bg-red-500 rotate-45" />
                                                                                </div>
                                                                        </button>
                                                                        <button
                                                                                onClick={() => onBlurColorChange?.("#000000")}
                                                                                className={cn(
                                                                                        "w-8 h-8 rounded-full border-2 transition-all bg-black",
                                                                                        annotation.blurColor === "#000000"
                                                                                                ? "border-[#2563EB] scale-110"
                                                                                                : "border-transparent hover:border-foreground/20",
                                                                                )}
                                                                                title="Black"
                                                                        />
                                                                        <button
                                                                                onClick={() => onBlurColorChange?.("#FFFFFF")}
                                                                                className={cn(
                                                                                        "w-8 h-8 rounded-full border-2 transition-all bg-white",
                                                                                        annotation.blurColor === "#FFFFFF"
                                                                                                ? "border-[#2563EB] scale-110"
                                                                                                : "border-transparent hover:border-foreground/20",
                                                                                )}
                                                                                title="White"
                                                                        />

                                                                        <Popover>
                                                                                <PopoverTrigger asChild>
                                                                                        <button
                                                                                                className={cn(
                                                                                                        "w-8 h-8 rounded-full border-2 transition-all flex items-center justify-center overflow-hidden relative",
                                                                                                        annotation.blurColor &&
                                                                                                                ![
                                                                                                                        "#000000",
                                                                                                                        "#FFFFFF",
                                                                                                                        "transparent",
                                                                                                                        "",
                                                                                                                ].includes(annotation.blurColor)
                                                                                                                ? "border-[#2563EB] scale-110"
                                                                                                                : "border-transparent hover:border-foreground/20",
                                                                                                )}
                                                                                                style={{
                                                                                                        backgroundColor:
                                                                                                                annotation.blurColor &&
                                                                                                                ![
                                                                                                                        "#000000",
                                                                                                                        "#FFFFFF",
                                                                                                                        "transparent",
                                                                                                                        "",
                                                                                                                ].includes(annotation.blurColor)
                                                                                                                        ? annotation.blurColor
                                                                                                                        : "transparent",
                                                                                                }}
                                                                                                title="Custom Color"
                                                                                        >
                                                                                                {(!annotation.blurColor ||
                                                                                                        [
                                                                                                                "#000000",
                                                                                                                "#FFFFFF",
                                                                                                                "transparent",
                                                                                                                "",
                                                                                                        ].includes(annotation.blurColor)) && (
                                                                                                        <div className="w-full h-full flex items-center justify-center bg-foreground/5">
                                                                                                                <div className="w-full h-full bg-gradient-to-tr from-red-500 via-green-500 to-blue-500 opacity-50" />
                                                                                                        </div>
                                                                                                )}
                                                                                        </button>
                                                                                </PopoverTrigger>
                                                                                <PopoverContent className="w-[260px] p-3 bg-editor-surface-alt border border-foreground/10 rounded-xl shadow-xl">
                                                                                        <Block
                                                                                                color={annotation.blurColor || "#2563EB"}
                                                                                                colors={colorPalette}
                                                                                                onChange={(color) => {
                                                                                                        onBlurColorChange?.(color.hex);
                                                                                                }}
                                                                                                style={{
                                                                                                        borderRadius: "8px",
                                                                                                }}
                                                                                        />
                                                                                </PopoverContent>
                                                                        </Popover>
                                                                </div>
                                                        </div>
                                                </div>
                                        </TabsContent>

                                        {/* Sticker Content */}
                                        <TabsContent value="sticker" className="mt-0 space-y-4">
                                                {/* Template presets */}
                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">Templates</label>
                                                        <div className="grid grid-cols-2 gap-1.5">
                                                                {([
                                                                        { label: "🔥 Hot",     bg: "#dc2626", color: "#ffffff", shape: "pill"    },
                                                                        { label: "✅ Done",    bg: "#16a34a", color: "#ffffff", shape: "pill"    },
                                                                        { label: "🚀 Launch",  bg: "#2563EB", color: "#ffffff", shape: "rounded" },
                                                                        { label: "⚠️ WIP",     bg: "#d97706", color: "#ffffff", shape: "rounded" },
                                                                        { label: "🆕 New",     bg: "#7c3aed", color: "#ffffff", shape: "pill"    },
                                                                        { label: "💡 Tip",     bg: "#0891b2", color: "#ffffff", shape: "tag"     },
                                                                        { label: "🏆 Winner",  bg: "#b45309", color: "#ffffff", shape: "pill"    },
                                                                        { label: "📌 Note",    bg: "#111827", color: "#f9fafb", shape: "tag"     },
                                                                ] as const).map((tpl) => (
                                                                        <button
                                                                                key={tpl.label}
                                                                                type="button"
                                                                                onClick={() => {
                                                                                        onContentChange(tpl.label);
                                                                                        onStyleChange({ backgroundColor: tpl.bg, color: tpl.color });
                                                                                        onStickerShapeChange?.(tpl.shape);
                                                                                }}
                                                                                className="h-8 px-3 rounded-lg border border-transparent text-[11px] font-semibold text-white transition-all hover:scale-[1.03] hover:brightness-110 active:scale-95 text-left truncate"
                                                                                style={{ backgroundColor: tpl.bg }}
                                                                        >
                                                                                {tpl.label}
                                                                        </button>
                                                                ))}
                                                        </div>
                                                </div>

                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">
                                                                Label text
                                                        </label>
                                                        <textarea
                                                                value={annotation.content}
                                                                onChange={(e) => onContentChange(e.target.value)}
                                                                placeholder="e.g. $29 · New · CTA"
                                                                rows={2}
                                                                className="w-full px-3 py-2 bg-foreground/5 border border-foreground/10 rounded-lg text-foreground text-sm placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent resize-none"
                                                        />
                                                </div>

                                                {/* Emoji quick-picks + full picker */}
                                                <div>
                                                        <div className="flex items-center justify-between mb-2">
                                                                <label className="text-xs font-medium text-foreground">Quick emoji</label>
                                                                <Popover>
                                                                        <PopoverTrigger asChild>
                                                                                <Button
                                                                                        variant="ghost"
                                                                                        size="sm"
                                                                                        className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground gap-1"
                                                                                >
                                                                                        <Smiley className="w-3.5 h-3.5" />
                                                                                        More
                                                                                </Button>
                                                                        </PopoverTrigger>
                                                                        <PopoverContent
                                                                                className="w-auto p-0 border-0 shadow-2xl"
                                                                                side="left"
                                                                                align="start"
                                                                                sideOffset={8}
                                                                        >
                                                                                <EmojiPicker
                                                                                        theme={EmojiTheme.DARK}
                                                                                        lazyLoadEmojis
                                                                                        height={380}
                                                                                        width={300}
                                                                                        onEmojiClick={(emojiData) => {
                                                                                                onContentChange(
                                                                                                        annotation.content
                                                                                                                ? annotation.content + " " + emojiData.emoji
                                                                                                                : emojiData.emoji,
                                                                                                );
                                                                                        }}
                                                                                />
                                                                        </PopoverContent>
                                                                </Popover>
                                                        </div>
                                                        <div className="grid grid-cols-8 gap-1">
                                                                {[
                                                                        "🔥", "✅", "⭐", "🎯", "🚀", "💡", "❤️", "👍",
                                                                        "🆕", "🎉", "⚡", "🏆", "💬", "📌", "🔔", "✨",
                                                                        "💰", "🎁", "🔑", "📢", "⚠️", "✍️", "📈", "🌟",
                                                                ].map((emoji) => (
                                                                        <button
                                                                                key={emoji}
                                                                                type="button"
                                                                                title={emoji}
                                                                                onClick={() =>
                                                                                        onContentChange(
                                                                                                annotation.content
                                                                                                        ? annotation.content + " " + emoji
                                                                                                        : emoji,
                                                                                        )
                                                                                }
                                                                                className="h-8 w-8 flex items-center justify-center text-base rounded-lg hover:bg-foreground/10 transition-colors"
                                                                        >
                                                                                {emoji}
                                                                        </button>
                                                                ))}
                                                        </div>
                                                </div>

                                                {/* Shape presets */}
                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">Shape</label>
                                                        <div className="grid grid-cols-3 gap-2">
                                                                {(["rounded", "pill", "tag"] as const).map((shape) => (
                                                                        <button
                                                                                key={shape}
                                                                                type="button"
                                                                                onClick={() => onStickerShapeChange?.(shape)}
                                                                                className={cn(
                                                                                        "h-9 rounded-lg border text-xs font-medium transition-all",
                                                                                        (annotation.stickerShape ?? "rounded") === shape
                                                                                                ? "bg-[#2563EB] border-[#2563EB] text-white"
                                                                                                : "bg-foreground/5 border-foreground/10 text-muted-foreground hover:bg-foreground/10",
                                                                                )}
                                                                                style={{
                                                                                        borderRadius:
                                                                                                shape === "pill"
                                                                                                        ? "9999px"
                                                                                                        : shape === "tag"
                                                                                                          ? "6px 2px 2px 6px"
                                                                                                          : "8px",
                                                                                }}
                                                                        >
                                                                                {shape.charAt(0).toUpperCase() + shape.slice(1)}
                                                                        </button>
                                                                ))}
                                                        </div>
                                                </div>

                                                {/* Quick color presets */}
                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">Background</label>
                                                        <div className="flex flex-wrap gap-2 mb-2">
                                                                {[
                                                                        { bg: "#2563EB", label: "Blue" },
                                                                        { bg: "#16a34a", label: "Green" },
                                                                        { bg: "#dc2626", label: "Red" },
                                                                        { bg: "#d97706", label: "Amber" },
                                                                        { bg: "#7c3aed", label: "Violet" },
                                                                        { bg: "#db2777", label: "Pink" },
                                                                        { bg: "#0891b2", label: "Cyan" },
                                                                        { bg: "#111827", label: "Dark" },
                                                                ].map(({ bg, label }) => (
                                                                        <button
                                                                                key={bg}
                                                                                type="button"
                                                                                title={label}
                                                                                onClick={() => onStyleChange({ backgroundColor: bg })}
                                                                                className={cn(
                                                                                        "w-7 h-7 rounded-full border-2 transition-all",
                                                                                        annotation.style.backgroundColor === bg
                                                                                                ? "border-white scale-110 shadow-md"
                                                                                                : "border-transparent hover:scale-105",
                                                                                )}
                                                                                style={{ backgroundColor: bg }}
                                                                        />
                                                                ))}
                                                                <Popover>
                                                                        <PopoverTrigger asChild>
                                                                                <button
                                                                                        type="button"
                                                                                        title="Custom color"
                                                                                        className="w-7 h-7 rounded-full border-2 border-transparent hover:scale-105 transition-all overflow-hidden"
                                                                                >
                                                                                        <div className="w-full h-full bg-gradient-to-tr from-red-500 via-green-500 to-blue-500" />
                                                                                </button>
                                                                        </PopoverTrigger>
                                                                        <PopoverContent className="w-[260px] p-3 bg-editor-surface-alt border border-foreground/10 rounded-xl shadow-xl">
                                                                                <Block
                                                                                        color={annotation.style.backgroundColor === "transparent" ? "#2563EB" : annotation.style.backgroundColor}
                                                                                        colors={colorPalette}
                                                                                        onChange={(color) => onStyleChange({ backgroundColor: color.hex })}
                                                                                        style={{ borderRadius: "8px" }}
                                                                                />
                                                                        </PopoverContent>
                                                                </Popover>
                                                        </div>
                                                </div>

                                                {/* Text color + font size */}
                                                <div className="grid grid-cols-2 gap-3">
                                                        <div>
                                                                <label className="text-xs font-medium text-foreground mb-2 block">Text color</label>
                                                                <Popover>
                                                                        <PopoverTrigger asChild>
                                                                                <Button variant="outline" className="w-full h-9 justify-start gap-2 bg-foreground/5 border-foreground/10 hover:bg-foreground/10 px-2">
                                                                                        <div className="w-4 h-4 rounded-full border border-foreground/20" style={{ backgroundColor: annotation.style.color }} />
                                                                                        <span className="text-xs text-muted-foreground truncate flex-1 text-left">{annotation.style.color}</span>
                                                                                        <ChevronDown className="h-3 w-3 opacity-50" />
                                                                                </Button>
                                                                        </PopoverTrigger>
                                                                        <PopoverContent className="w-[260px] p-3 bg-editor-surface-alt border border-foreground/10 rounded-xl shadow-xl">
                                                                                <Block color={annotation.style.color} colors={colorPalette} onChange={(color) => onStyleChange({ color: color.hex })} style={{ borderRadius: "8px" }} />
                                                                        </PopoverContent>
                                                                </Popover>
                                                        </div>
                                                        <div>
                                                                <label className="text-xs font-medium text-foreground mb-2 block">Font size</label>
                                                                <Select value={annotation.style.fontSize.toString()} onValueChange={(v) => onStyleChange({ fontSize: parseInt(v) })}>
                                                                        <SelectTrigger className="w-full bg-foreground/5 border-foreground/10 text-foreground h-9 text-xs">
                                                                                <SelectValue />
                                                                        </SelectTrigger>
                                                                        <SelectContent className="bg-editor-surface-alt border-foreground/10 text-foreground max-h-[200px]">
                                                                                {FONT_SIZES.map((size) => (
                                                                                        <SelectItem key={size} value={size.toString()}>{size}px</SelectItem>
                                                                                ))}
                                                                        </SelectContent>
                                                                </Select>
                                                        </div>
                                                </div>

                                                {/* Bold / Italic toggles */}
                                                <div className="flex items-center gap-2">
                                                        <ToggleGroup type="multiple" className="justify-start bg-foreground/5 p-1 rounded-lg border border-foreground/5">
                                                                <ToggleGroupItem
                                                                        value="bold"
                                                                        data-state={annotation.style.fontWeight === "bold" ? "on" : "off"}
                                                                        onClick={() => onStyleChange({ fontWeight: annotation.style.fontWeight === "bold" ? "normal" : "bold" })}
                                                                        className="h-8 w-8 data-[state=on]:bg-[#2563EB] data-[state=on]:text-white text-muted-foreground hover:bg-foreground/5"
                                                                >
                                                                        <Bold className="h-4 w-4" />
                                                                </ToggleGroupItem>
                                                                <ToggleGroupItem
                                                                        value="italic"
                                                                        data-state={annotation.style.fontStyle === "italic" ? "on" : "off"}
                                                                        onClick={() => onStyleChange({ fontStyle: annotation.style.fontStyle === "italic" ? "normal" : "italic" })}
                                                                        className="h-8 w-8 data-[state=on]:bg-[#2563EB] data-[state=on]:text-white text-muted-foreground hover:bg-foreground/5"
                                                                >
                                                                        <Italic className="h-4 w-4" />
                                                                </ToggleGroupItem>
                                                        </ToggleGroup>
                                                        <span className="text-[10px] text-muted-foreground">Drag &amp; resize on the preview to position</span>
                                                </div>
                                        </TabsContent>

                                        {/* Spotlight Content */}
                                        <TabsContent value="spotlight" className="mt-0 space-y-5">
                                                {/* Shape */}
                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">Shape</label>
                                                        <div className="grid grid-cols-2 gap-2">
                                                                {(["circle", "rectangle"] as const).map((shape) => (
                                                                        <button
                                                                                key={shape}
                                                                                type="button"
                                                                                onClick={() => onSpotlightShapeChange?.(shape)}
                                                                                className={cn(
                                                                                        "h-16 rounded-lg border flex flex-col items-center justify-center gap-2 text-xs font-medium transition-all",
                                                                                        (annotation.spotlightShape ?? "circle") === shape
                                                                                                ? "bg-[#2563EB]/20 border-[#2563EB] text-[#2563EB]"
                                                                                                : "bg-foreground/5 border-foreground/10 text-muted-foreground hover:bg-foreground/10",
                                                                                )}
                                                                        >
                                                                                <div
                                                                                        className="w-8 h-8 bg-white/80"
                                                                                        style={{
                                                                                                borderRadius: shape === "circle" ? "50%" : "4px",
                                                                                                boxShadow: "0 0 0 6px rgba(0,0,0,0.55)",
                                                                                        }}
                                                                                />
                                                                                <span>{shape.charAt(0).toUpperCase() + shape.slice(1)}</span>
                                                                        </button>
                                                                ))}
                                                        </div>
                                                </div>

                                                {/* Dim opacity */}
                                                <div>
                                                        <div className="flex items-center justify-between mb-2">
                                                                <label className="text-xs font-medium text-foreground">Dim strength</label>
                                                                <span className="text-xs text-muted-foreground tabular-nums">
                                                                        {Math.round((annotation.spotlightDimOpacity ?? 0.6) * 100)}%
                                                                </span>
                                                        </div>
                                                        <input
                                                                type="range"
                                                                min={0}
                                                                max={100}
                                                                step={5}
                                                                value={Math.round((annotation.spotlightDimOpacity ?? 0.6) * 100)}
                                                                onChange={(e) => onSpotlightOpacityChange?.(Number(e.target.value) / 100)}
                                                                className="w-full accent-[#2563EB]"
                                                        />
                                                        <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                                                                <span>Light</span>
                                                                <span>Dark</span>
                                                        </div>
                                                </div>

                                                <p className="text-[11px] text-muted-foreground/70 leading-relaxed">
                                                        Drag and resize the spotlight on the preview to frame the area you want to highlight.
                                                </p>
                                        </TabsContent>

                                        {/* Callout Content */}
                                        <TabsContent value="callout" className="mt-0 space-y-4">
                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">Bubble text</label>
                                                        <textarea
                                                                value={annotation.content}
                                                                onChange={(e) => onContentChange(e.target.value)}
                                                                placeholder="e.g. Click here to continue"
                                                                rows={2}
                                                                className="w-full px-3 py-2 bg-foreground/5 border border-foreground/10 rounded-lg text-foreground text-sm placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent resize-none"
                                                        />
                                                </div>

                                                {/* Pointer side */}
                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">Pointer side</label>
                                                        <div className="grid grid-cols-4 gap-2">
                                                                {([
                                                                        { side: "top",    Icon: ArrowUp    },
                                                                        { side: "bottom", Icon: ArrowDown  },
                                                                        { side: "left",   Icon: ArrowLeft  },
                                                                        { side: "right",  Icon: ArrowRight },
                                                                ] as const).map(({ side, Icon }) => (
                                                                        <button
                                                                                key={side}
                                                                                type="button"
                                                                                title={side}
                                                                                onClick={() => onCalloutPointerSideChange?.(side)}
                                                                                className={cn(
                                                                                        "h-10 rounded-lg border flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-all",
                                                                                        (annotation.calloutPointerSide ?? "bottom") === side
                                                                                                ? "bg-[#2563EB] border-[#2563EB] text-white"
                                                                                                : "bg-foreground/5 border-foreground/10 text-muted-foreground hover:bg-foreground/10",
                                                                                )}
                                                                        >
                                                                                <Icon className="w-4 h-4" />
                                                                                <span className="capitalize">{side}</span>
                                                                        </button>
                                                                ))}
                                                        </div>
                                                </div>

                                                {/* Background color */}
                                                <div>
                                                        <label className="text-xs font-medium text-foreground mb-2 block">Color</label>
                                                        <div className="flex flex-wrap gap-2 mb-2">
                                                                {[
                                                                        "#111827", "#2563EB", "#16a34a", "#dc2626",
                                                                        "#d97706", "#7c3aed", "#db2777", "#0891b2",
                                                                ].map((c) => (
                                                                        <button
                                                                                key={c}
                                                                                type="button"
                                                                                onClick={() => onStyleChange({ backgroundColor: c })}
                                                                                className={cn(
                                                                                        "w-7 h-7 rounded-full border-2 transition-all",
                                                                                        annotation.style.backgroundColor === c
                                                                                                ? "border-white scale-110 shadow-md"
                                                                                                : "border-transparent hover:scale-105",
                                                                                )}
                                                                                style={{ backgroundColor: c }}
                                                                        />
                                                                ))}
                                                                <Popover>
                                                                        <PopoverTrigger asChild>
                                                                                <button type="button" className="w-7 h-7 rounded-full border-2 border-transparent hover:scale-105 transition-all overflow-hidden">
                                                                                        <div className="w-full h-full bg-gradient-to-tr from-red-500 via-green-500 to-blue-500" />
                                                                                </button>
                                                                        </PopoverTrigger>
                                                                        <PopoverContent className="w-[260px] p-3 bg-editor-surface-alt border border-foreground/10 rounded-xl shadow-xl">
                                                                                <Block color={annotation.style.backgroundColor} colors={colorPalette} onChange={(c) => onStyleChange({ backgroundColor: c.hex })} style={{ borderRadius: "8px" }} />
                                                                        </PopoverContent>
                                                                </Popover>
                                                        </div>
                                                </div>

                                                {/* Text color + font size */}
                                                <div className="grid grid-cols-2 gap-3">
                                                        <div>
                                                                <label className="text-xs font-medium text-foreground mb-2 block">Text color</label>
                                                                <Popover>
                                                                        <PopoverTrigger asChild>
                                                                                <Button variant="outline" className="w-full h-9 justify-start gap-2 bg-foreground/5 border-foreground/10 hover:bg-foreground/10 px-2">
                                                                                        <div className="w-4 h-4 rounded-full border border-foreground/20" style={{ backgroundColor: annotation.style.color }} />
                                                                                        <span className="text-xs text-muted-foreground truncate flex-1 text-left">{annotation.style.color}</span>
                                                                                        <ChevronDown className="h-3 w-3 opacity-50" />
                                                                                </Button>
                                                                        </PopoverTrigger>
                                                                        <PopoverContent className="w-[260px] p-3 bg-editor-surface-alt border border-foreground/10 rounded-xl shadow-xl">
                                                                                <Block color={annotation.style.color} colors={colorPalette} onChange={(c) => onStyleChange({ color: c.hex })} style={{ borderRadius: "8px" }} />
                                                                        </PopoverContent>
                                                                </Popover>
                                                        </div>
                                                        <div>
                                                                <label className="text-xs font-medium text-foreground mb-2 block">Font size</label>
                                                                <Select value={annotation.style.fontSize.toString()} onValueChange={(v) => onStyleChange({ fontSize: parseInt(v) })}>
                                                                        <SelectTrigger className="w-full bg-foreground/5 border-foreground/10 text-foreground h-9 text-xs">
                                                                                <SelectValue />
                                                                        </SelectTrigger>
                                                                        <SelectContent className="bg-editor-surface-alt border-foreground/10 text-foreground max-h-[200px]">
                                                                                {FONT_SIZES.map((size) => (
                                                                                        <SelectItem key={size} value={size.toString()}>{size}px</SelectItem>
                                                                                ))}
                                                                        </SelectContent>
                                                                </Select>
                                                        </div>
                                                </div>
                                        </TabsContent>
                                </Tabs>

                                <div className="mt-6 p-3 bg-foreground/5 rounded-lg border border-foreground/5">
                                        <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                                                <Info className="w-3.5 h-3.5" />
                                                <span className="text-xs font-medium">
                                                        {t("annotations.shortcutsAndTips")}
                                                </span>
                                        </div>
                                        <ul className="text-[10px] text-muted-foreground space-y-1.5 list-disc pl-3 leading-relaxed">
                                                <li>{t("annotations.tipSelectAnnotation")}</li>
                                                <li>{t("annotations.tipCycleForward")}</li>
                                                <li>{t("annotations.tipCycleBackward")}</li>
                                        </ul>
                                </div>
                                </div>
                        </div>
                        <div className="flex-shrink-0 border-t border-foreground/10 bg-editor-panel p-4 pt-3">
                                <Button
                                        onClick={onDelete}
                                        variant="destructive"
                                        size="sm"
                                        className="w-full gap-2 bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 hover:border-red-500/30 transition-all"
                                >
                                        <Trash2 className="w-4 h-4" />
                                        {t("annotations.deleteAnnotation")}
                                </Button>
                        </div>
                </div>
        );
}
