const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("dw_token");
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    // `detail` may be a string or a structured object (e.g. quota_exceeded).
    const d = err.detail;
    const msg = typeof d === "string" ? d : d?.message ?? "Request failed";
    const error = new Error(msg) as Error & { status?: number; detail?: unknown };
    error.status = res.status;
    error.detail = d;
    throw error;
  }
  return res.json();
}

async function requestText(path: string): Promise<string> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) throw new Error("Request failed");
  return res.text();
}

// ── Auth ─────────────────────────────────────────────────────────────────────

export const auth = {
  register: (email: string, password: string) =>
    request<{ access_token: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ access_token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<User>("/api/auth/me"),
};

// ── Profile ───────────────────────────────────────────────────────────────────

export const profile = {
  get: () => request<DomainProfile>("/api/profile"),
  save: (data: ProfileInput) =>
    request<DomainProfile>("/api/profile", {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

// ── Feed ──────────────────────────────────────────────────────────────────────

export const feed = {
  get: (params?: { page?: number; source?: string; content_type?: string }) => {
    const q = new URLSearchParams();
    if (params?.page) q.set("page", String(params.page));
    if (params?.source) q.set("source", params.source);
    if (params?.content_type) q.set("content_type", params.content_type);
    return request<FeedPage>(`/api/feed?${q}`);
  },
};

// ── Digests ───────────────────────────────────────────────────────────────────

export const digests = {
  list: () => request<Digest[]>("/api/digests"),
  get: (id: string) => request<Digest>(`/api/digests/${id}`),
};

// ── Search ────────────────────────────────────────────────────────────────────

export const search = {
  query: (q: string) => request<SearchResult>(`/api/search?q=${encodeURIComponent(q)}`),
};

// ── Items: semantic discovery, assistant, citations ────────────────────────────

export const items = {
  discover: (text: string, opts?: { limit?: number; days?: number }) =>
    request<DiscoverResult>("/api/items/discover", {
      method: "POST",
      body: JSON.stringify({ text, limit: opts?.limit ?? 15, days: opts?.days ?? 90 }),
    }),
  similar: (id: string, limit = 10) =>
    request<DiscoverResult>(`/api/items/${id}/similar?limit=${limit}`),
  ask: (id: string, question: string) =>
    request<{ answer: string }>(`/api/items/${id}/ask`, {
      method: "POST",
      body: JSON.stringify({ question }),
    }),
  extract: (id: string) =>
    request<ExtractResult>(`/api/items/${id}/extract`, { method: "POST" }),
  relate: (id: string, project_id: string) =>
    request<{ relevance: string }>(`/api/items/${id}/relate`, {
      method: "POST",
      body: JSON.stringify({ project_id }),
    }),
  cite: (id: string, format: "bibtex" | "ris" = "bibtex") =>
    requestText(`/api/items/${id}/cite?format=${format}`),
};

// ── Projects / Workspaces ──────────────────────────────────────────────────────

export const projects = {
  list: () => request<Project[]>("/api/projects"),
  create: (data: ProjectInput) =>
    request<Project>("/api/projects", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<ProjectInput>) =>
    request<Project>(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id: string) =>
    fetch(`${BASE}/api/projects/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${getToken()}` },
    }).then(r => { if (!r.ok) throw new Error("Delete failed"); }),
  feed: (id: string, opts?: { limit?: number; days?: number }) => {
    const q = new URLSearchParams();
    if (opts?.limit) q.set("limit", String(opts.limit));
    if (opts?.days) q.set("days", String(opts.days));
    return request<DiscoverResult>(`/api/projects/${id}/feed?${q}`);
  },
  saved: (id: string) => request<SavedItem[]>(`/api/projects/${id}/saved`),
  save: (id: string, item_id: string, notes?: string) =>
    request<SavedItem>(`/api/projects/${id}/saved`, {
      method: "POST",
      body: JSON.stringify({ item_id, notes }),
    }),
  updateNote: (id: string, savedId: string, notes: string) =>
    request<SavedItem>(`/api/projects/${id}/saved/${savedId}`, {
      method: "PATCH",
      body: JSON.stringify({ notes }),
    }),
  unsave: (id: string, savedId: string) =>
    fetch(`${BASE}/api/projects/${id}/saved/${savedId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${getToken()}` },
    }).then(r => { if (!r.ok) throw new Error("Unsave failed"); }),
};

// ── Types ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  subscription_tier: string;
  created_at: string;
}

export interface DomainProfile {
  id: string;
  user_id: string;
  focus_area: string;
  keywords: string[];
  sources: string[];
  noise_filters: string[];
  worthy_reads: string | null;
  updated_at: string;
}

export interface ProfileInput {
  focus_area: string;
  keywords: string[];
  sources: string[];
  noise_filters: string[];
  worthy_reads?: string;
}

export interface ContentItem {
  id: string;
  title: string;
  abstract: string | null;
  summary: string | null;
  url: string;
  source: string;
  content_type: string;
  tags: string[];
  published_at: string | null;
  authors?: string[];
  doi?: string | null;
  citation_count?: number | null;
  influential_citation_count?: number | null;
  relevance_score: number | null;
  similarity?: number | null;
}

export interface DiscoverResult {
  items: ContentItem[];
  total: number;
}

export interface ExtractResult {
  contributions: string[];
  method: string;
  datasets: string[];
  limitations: string[];
}

export interface Project {
  id: string;
  user_id: string;
  title: string;
  description: string;
  keywords: string[];
  created_at: string;
  updated_at: string;
  saved_count: number;
}

export interface ProjectInput {
  title: string;
  description?: string;
  keywords?: string[];
}

export interface SavedItem {
  id: string;
  project_id: string;
  notes: string | null;
  saved_at: string;
  item: ContentItem;
}

export interface FeedPage {
  items: ContentItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface Digest {
  id: string;
  user_id: string;
  week_of: string;
  subject: string;
  body_html: string;
  opening: string | null;
  sent_at: string | null;
  item_count: number;
  filtered_count: number;
}

export interface SearchResult {
  items: ContentItem[];
  query: string;
  total: number;
}
