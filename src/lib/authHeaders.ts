import { auth } from "../firebase";

export async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Fallback to unauthenticated headers; server will enforce access cleanly
    }
  }
  return headers;
}

export async function checkAiOwnerAccess(): Promise<boolean> {
  const currentUser = auth.currentUser;
  if (!currentUser) return false;
  try {
    const token = await currentUser.getIdToken();
    if (!token) return false;
    const response = await fetch("/api/auth/ai-access", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!response.ok) return false;
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) return false;
    const data = (await response.json()) as { allowed?: boolean };
    return data.allowed === true;
  } catch {
    return false;
  }
}
