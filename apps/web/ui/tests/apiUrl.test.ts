import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it.each([
  ["/api", window.location.origin + "/api/auth/login"],
  ["https://example.com/api/", "https://example.com/api/auth/login"],
])("resolves login against %s", async (base, expected) => {
  vi.stubEnv("VITE_API_BASE_URL", base);
  const { apiUrl } = await import("../src/api/http");
  expect(apiUrl("/auth/login")).toBe(expected);
  expect(apiUrl("auth/login")).toBe(expected);
});
