const DEFAULT_BUILD_OUT_DIR = "../pb_public";
const DEFAULT_POCKETBASE_BASE_URL = "/";

export function resolveBuildOutDir(): string {
  return DEFAULT_BUILD_OUT_DIR;
}

export function resolvePocketBaseBaseUrl(): string {
  const runtimeBaseUrl =
    (typeof import.meta !== "undefined" ? import.meta.env?.VITE_POCKETBASE_BASE_URL : undefined) ??
    process.env.VITE_POCKETBASE_BASE_URL;

  return runtimeBaseUrl?.trim() || DEFAULT_POCKETBASE_BASE_URL;
}
