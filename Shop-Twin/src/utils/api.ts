export const apiFetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

  let target = input;
  if (typeof input === "string" && (input.startsWith("/api") || input.startsWith("/auth"))) {
    target = apiBase + input;
  }

  // Ensure credentials (cookies) are sent if cross-origin API is configured
  if (apiBase && init) {
    if (!init.credentials) {
      init.credentials = "include";
    }
  }

  return fetch(target, init);
};
