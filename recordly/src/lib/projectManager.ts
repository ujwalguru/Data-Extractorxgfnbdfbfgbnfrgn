const API_BASE = "/api";
const MAX_PROJECTS = 50;

export interface SavedProject {
  id: string;
  name: string;
  savedAt: string;
  updatedAt: string;
  videoFileName: string;
  thumbnailDataUrl?: string;
  projectData: unknown;
}

function toSavedProject(p: {
  id: string;
  name: string;
  videoFileName: string;
  thumbnailDataUrl?: string | null;
  projectData: unknown;
  savedAt: string | Date;
  updatedAt: string | Date;
}): SavedProject {
  return {
    id: p.id,
    name: p.name,
    videoFileName: p.videoFileName,
    thumbnailDataUrl: p.thumbnailDataUrl ?? undefined,
    projectData: p.projectData,
    savedAt: typeof p.savedAt === "string" ? p.savedAt : p.savedAt.toISOString(),
    updatedAt: typeof p.updatedAt === "string" ? p.updatedAt : p.updatedAt.toISOString(),
  };
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${await res.text()}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function getSavedProjects(): Promise<SavedProject[]> {
  const projects = await apiFetch<SavedProject[]>("/projects");
  return projects.slice(0, MAX_PROJECTS).map(toSavedProject);
}

export async function saveProject(
  name: string,
  videoFileName: string,
  projectData: unknown,
  thumbnailDataUrl?: string,
  existingId?: string,
): Promise<SavedProject> {
  if (existingId) {
    const updated = await apiFetch<SavedProject>(`/projects/${existingId}`, {
      method: "PUT",
      body: JSON.stringify({ name, projectData, thumbnailDataUrl: thumbnailDataUrl ?? null }),
    });
    return toSavedProject(updated);
  }
  const created = await apiFetch<SavedProject>("/projects", {
    method: "POST",
    body: JSON.stringify({ name, videoFileName, projectData, thumbnailDataUrl: thumbnailDataUrl ?? null }),
  });
  return toSavedProject(created);
}

export async function updateProject(
  id: string,
  updates: Partial<Pick<SavedProject, "name" | "projectData" | "thumbnailDataUrl">>,
): Promise<void> {
  await apiFetch(`/projects/${id}`, {
    method: "PUT",
    body: JSON.stringify({
      name: updates.name,
      projectData: updates.projectData,
      thumbnailDataUrl: updates.thumbnailDataUrl ?? null,
    }),
  });
}

export async function deleteProject(id: string): Promise<void> {
  await apiFetch(`/projects/${id}`, { method: "DELETE" });
}

export async function getProject(id: string): Promise<SavedProject | null> {
  try {
    const project = await apiFetch<SavedProject>(`/projects/${id}`);
    return toSavedProject(project);
  } catch {
    return null;
  }
}
