export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  meta?: {
    kind?: "questions" | "roadmap";
    roadmap_id?: string;
    trace?: unknown;
    sources?: { url: string; title?: string; why?: string }[];
  };
};

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function draftKey() {
  return "cg:chat:draft";
}

function chatKey(threadId: string) {
  return `cg:roadmap:${threadId}:chat`;
}

export function loadDraftChat(): ChatMessage[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(draftKey());
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveDraftChat(messages: ChatMessage[]) {
  if (!isBrowser()) return;
  window.localStorage.setItem(draftKey(), JSON.stringify(messages));
}

export function clearDraftChat() {
  if (!isBrowser()) return;
  window.localStorage.removeItem(draftKey());
}

export function loadRoadmapChat(roadmapId: string): ChatMessage[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(chatKey(roadmapId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveRoadmapChat(roadmapId: string, messages: ChatMessage[]) {
  if (!isBrowser()) return;
  window.localStorage.setItem(chatKey(roadmapId), JSON.stringify(messages));
}

export function deleteRoadmapChat(roadmapId: string) {
  if (!isBrowser()) return;
  window.localStorage.removeItem(chatKey(roadmapId));
}
