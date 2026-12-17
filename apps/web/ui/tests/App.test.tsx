import "@testing-library/jest-dom/vitest";

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listLibraryItems } from "../src/service/library.service";
import { notifyReadingHistoryChanged } from "../src/utils/readingHistoryEvents";
import routes from "../src/App";
import AuthProvider from "../src/auth/AuthProvider";
import { TooltipProvider } from "../src/components/ui/tooltip";
import { refreshSession } from "../src/service/auth.service";

vi.mock("../src/auth/authEvents", () => ({
  subscribeToAuthLoss: vi.fn(() => () => undefined),
}));

vi.mock("../src/auth/tokenStore", () => ({
  clearAccessToken: vi.fn(),
}));

vi.mock("../src/service/auth.service", () => ({
  refreshSession: vi.fn(),
  login: vi.fn(),
  signUp: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("../src/service/library.service", () => ({ listLibraryItems: vi.fn(async () => []) }));
vi.mock("../src/service/folders.service", () => ({ folderService: { list: async () => [] } }));
vi.mock("../src/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

const session = {
  accessToken: "test-token",
  user: {
    id: "reader",
    email: "reader@example.com",
    displayName: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
};

function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AuthProvider>
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
    </AuthProvider>,
  );
  return router;
}

beforeEach(() => {
  vi.mocked(refreshSession).mockResolvedValue(null);
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("App routes", () => {
  it("shows the landing page to guests after restoring the session", async () => {
    renderApp("/");
    expect(screen.getByRole("status")).toHaveTextContent("A little walk while we get ready…");
    expect(await screen.findByRole("heading", { name: "Read deeply in a noisy world.", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
    for (const link of screen.getAllByRole("link", { name: "Get started" })) {
      expect(link).toHaveAttribute("href", "/login");
    }
  });

  it("shares the library request with Most recent read and refreshes on history changes", async () => {
    vi.mocked(refreshSession).mockResolvedValue(session);
    const reading = {
      title: "Article", domain: "example.com", type: "article", state: "reading",
      createdAt: "2026-01-01", readingProgress: 10,
    } as const;
    vi.mocked(listLibraryItems).mockClear().mockResolvedValueOnce([
      { ...reading, id: "older", lastOpenedAt: "2026-01-01" },
      { ...reading, id: "latest", lastOpenedAt: "2026-01-02" },
    ]);
    renderApp("/library");
    const link = await screen.findByRole("link", { name: "Most recent read" });
    expect(link).toHaveAttribute("href", "/library/read/latest");
    expect(listLibraryItems).toHaveBeenCalledTimes(1);
    notifyReadingHistoryChanged();
    await waitFor(() => expect(screen.queryByRole("link", { name: "Most recent read" })).toBeNull());
    expect(listLibraryItems).toHaveBeenCalledTimes(2);
  });

  it("redirects signed-in visitors from home to Library", async () => {
    vi.mocked(refreshSession).mockResolvedValue(session);
    const router = renderApp("/");
    expect(await screen.findByRole("heading", { name: "Library", level: 1 })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/library");
  });
});
