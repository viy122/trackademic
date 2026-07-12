import { API_URL } from './config';

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request(path: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(
      `Could not reach the server at ${API_URL}. Check that the API is running and EXPO_PUBLIC_API_URL is correct.`,
      0
    );
  }

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(data?.error ?? `Request failed with status ${res.status}`, res.status);
  }

  return data;
}

export const api = {
  get: (path: string) => request(path),
  post: (path: string, body?: unknown) =>
    request(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  put: (path: string, body?: unknown) =>
    request(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined }),
  patch: (path: string, body?: unknown) =>
    request(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  /** Multipart upload — pass a prepared FormData; Content-Type is set by fetch. */
  upload: async (path: string, formData: FormData) => {
    const headers: Record<string, string> = {};
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    let res: Response;
    try {
      res = await fetch(`${API_URL}${path}`, { method: 'POST', headers, body: formData });
    } catch {
      throw new ApiError(`Could not reach the server at ${API_URL}.`, 0);
    }
    const isJson = res.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await res.json() : null;
    if (!res.ok) {
      throw new ApiError(data?.error ?? `Upload failed with status ${res.status}`, res.status);
    }
    return data;
  },
};

/** Uploaded files come back as relative /uploads/... paths — prefix with the API host. */
export function resolveFileUrl(fileUrl: string) {
  return fileUrl.startsWith('/') ? `${API_URL}${fileUrl}` : fileUrl;
}
