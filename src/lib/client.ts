export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "content-type": "application/json" }),
      ...(init?.headers ?? {}),
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    const error = new Error(data.error || "Something went wrong.") as Error & { status?: number; data?: unknown };
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export function photoUrl(id: string | null | undefined): string | null {
  return id ? `/api/photos/${id}` : null;
}

export async function uploadPhoto(file: File, groupId?: string): Promise<{ id: string; url: string }> {
  const form = new FormData();
  form.set("file", file);
  if (groupId) form.set("groupId", groupId);
  return api("/api/photos", { method: "POST", body: form });
}
