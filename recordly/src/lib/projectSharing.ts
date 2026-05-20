import type { EditorProjectData } from "@/components/video-editor/projectPersistence";

export function exportProjectAsJson(data: EditorProjectData, fileName?: string): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName ? `${fileName}.recordly` : "project.recordly";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importProjectFromJson(): Promise<EditorProjectData | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".recordly,.json";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const parsed = JSON.parse(e.target?.result as string);
          resolve(parsed as EditorProjectData);
        } catch {
          resolve(null);
        }
      };
      reader.readAsText(file);
    };
    input.oncancel = () => resolve(null);
    document.body.appendChild(input);
    input.click();
    document.body.removeChild(input);
  });
}

export function encodeProjectStateToUrl(editorState: Record<string, unknown>): string {
  try {
    const minimal = {
      wallpaper: editorState.wallpaper,
      shadowIntensity: editorState.shadowIntensity,
      borderRadius: editorState.borderRadius,
      padding: editorState.padding,
      aspectRatio: editorState.aspectRatio,
      cursorStyle: editorState.cursorStyle,
      branding: editorState.branding,
    };
    const json = JSON.stringify(minimal);
    const encoded = btoa(encodeURIComponent(json));
    const url = new URL(window.location.href);
    url.searchParams.set("preset", encoded);
    return url.toString();
  } catch {
    return window.location.href;
  }
}

export function decodeProjectStateFromUrl(): Record<string, unknown> | null {
  try {
    const url = new URL(window.location.href);
    const encoded = url.searchParams.get("preset");
    if (!encoded) return null;
    const json = decodeURIComponent(atob(encoded));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    document.body.removeChild(el);
    return Promise.resolve(true);
  } catch {
    return Promise.resolve(false);
  }
}
