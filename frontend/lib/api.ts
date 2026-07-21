export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function resolveApiBaseUrl() {
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL;
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    // Map localhost to 127.0.0.1 to avoid IPv6 (::1) binding mismatches with FastAPI
    const apiHost = host === "localhost" ? "127.0.0.1" : host;
    return `${window.location.protocol}//${apiHost}:8000`;
  }
  return "http://127.0.0.1:8000";
}

function getStoredToken() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem("cybershield-session");
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { accessToken?: string };
    return parsed.accessToken ?? null;
  } catch {
    return null;
  }
}

async function parseErrorMessage(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const payload = await response.json();
    
    // Handle FastAPI 422 validation array
    if (Array.isArray(payload.detail)) {
      return payload.detail.map((err: any) => `${err.loc.at(-1)}: ${err.msg}`).join(", ");
    }
    
    return payload.detail || `Request failed with ${response.status}`;
  }

  const text = await response.text();
  return text || `Request failed with ${response.status}`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${resolveApiBaseUrl()}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      `Unable to reach the CyberShield AI API at ${resolveApiBaseUrl()}. Confirm the FastAPI service is running.`,
      503,
    );
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("cybershield:unauthorized"));
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function apiGet<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET" });
}

export async function apiPostForm<T>(path: string, body: FormData): Promise<T> {
  return request<T>(path, { method: "POST", body });
}

export async function apiPostJson<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// THE NEW PATCH FUNCTION WE ADDED
export async function apiPatchJson<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function apiUrl(path: string) {
  return `${resolveApiBaseUrl()}${path}`;
}

export function fileUrl(path?: string | null) {
  return path ? apiUrl(path) : "";
}