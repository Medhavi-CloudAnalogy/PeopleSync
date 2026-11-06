import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("@/providers/AuthProvider", () => ({
  useAuth: () => ({ firebaseUser: { getIdToken: async () => "test-token" } }),
}));

import { useNotificationEvents } from "@/hooks/useNotificationEvents";

afterEach(() => vi.unstubAllGlobals());

it("refreshes workflow data on connection and notification events", async () => {
  const encoded = new TextEncoder().encode("event: notification\ndata: {}\n\n");
  const read = vi.fn().mockResolvedValueOnce({ done: false, value: encoded })
    .mockImplementation(() => new Promise(() => {}));
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, body: { getReader: () => ({ read }) } }));
  process.env.NEXT_PUBLIC_GRAPHQL_URL = "http://localhost:4000/graphql";
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = renderHook(() => useNotificationEvents(), { wrapper });
  await waitFor(() => expect(invalidate.mock.calls.length).toBeGreaterThanOrEqual(22));
  for (const key of ["notifications", "leave", "leave-queue", "regularizations", "attendance", "timesheet", "projects", "dashboardStats"]) {
    expect(invalidate.mock.calls.some(([options]) => options?.queryKey?.[0] === key)).toBe(true);
  }
  hook.unmount();
});
