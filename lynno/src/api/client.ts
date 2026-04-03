import { resolvePocketBaseBaseUrl } from "@/utils/business/runtime";

type RequestOptions = {
  method?: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
};

type ListResponse<T> = {
  items: T[];
};

function buildBaseUrl() {
  const baseUrl = resolvePocketBaseBaseUrl().trim();

  if (!baseUrl || baseUrl === "/") {
    return "";
  }

  return baseUrl.replace(/\/+$/, "");
}

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const baseUrl = buildBaseUrl();
  const url = /^https?:\/\//.test(baseUrl)
    ? new URL(normalizedPath, `${baseUrl}/`)
    : new URL(`${baseUrl}${normalizedPath}`, "http://localhost");

  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });

  if (/^https?:\/\//.test(baseUrl)) {
    return `${url.origin}${url.pathname}${url.search}`;
  }

  return `${baseUrl}${url.pathname}${url.search}`;
}

async function parseResponse(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text ? { message: text } : null;
}

export async function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", query, body } = options;
  const response = await fetch(buildUrl(path, query), {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const payload = await parseResponse(response);

  if (!response.ok) {
    throw payload ?? new Error(`${response.status} ${response.statusText}`);
  }

  return payload as T;
}

export async function listRecords<T>(collection: string, sort: string): Promise<T[]> {
  const response = await requestJson<ListResponse<T>>(`/api/collections/${collection}/records`, {
    query: {
      perPage: 500,
      sort,
      skipTotal: 1
    }
  });

  return response.items;
}

export function createRecord<T>(collection: string, body: unknown) {
  return requestJson<T>(`/api/collections/${collection}/records`, {
    method: "POST",
    body
  });
}

export function updateRecord<T>(collection: string, id: string, body: unknown) {
  return requestJson<T>(`/api/collections/${collection}/records/${id}`, {
    method: "PATCH",
    body
  });
}

export function deleteRecord(collection: string, id: string) {
  return requestJson<unknown>(`/api/collections/${collection}/records/${id}`, {
    method: "DELETE"
  });
}
