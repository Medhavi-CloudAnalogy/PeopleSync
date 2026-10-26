"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider, useIsFetching } from "@tanstack/react-query";

// Thin top bar so every list/page change gives instant feedback while data loads.
function FetchIndicator() {
  const fetching = useIsFetching() > 0;
  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden transition-opacity duration-150 ${
        fetching ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="h-full w-1/3 animate-[fetchbar_1s_ease-in-out_infinite] bg-primary" />
    </div>
  );
}

export default function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: false, staleTime: 30_000, gcTime: 5 * 60_000 },
        },
      })
  );
  return (
    <QueryClientProvider client={client}>
      <FetchIndicator />
      {children}
    </QueryClientProvider>
  );
}