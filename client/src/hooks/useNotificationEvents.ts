"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/providers/AuthProvider";

const COUNT_KEY = ["notifications", "unread-count"] as const;
const LIST_KEY = ["notifications", "list"] as const;
const LEAVE_QUERY_KEYS = [
  ["leave-approvals"],
  ["leave-balances"],
  ["leave-calendar"],
  ["leave-queue"],
  ["leave-request"],
  ["leave-requests"],
  ["leave"],
  ["regularizations"],
  ["attendance"],
  ["timesheet"],
  ["projects"],
  ["dashboardStats"],
] as const;
const MAX_RECONNECT_DELAY_MS = 30_000;

async function consumeEvents(
  response: Response,
  onNotification: () => void,
  signal: AbortSignal,
) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("The notification stream has no response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (!signal.aborted) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });

    let boundary = /\r?\n\r?\n/.exec(buffer);
    while (boundary) {
      const eventBlock = buffer.slice(0, boundary.index).replaceAll("\r", "");
      buffer = buffer.slice(boundary.index + boundary[0].length);
      if (eventBlock.split("\n").some((line) => line === "event: notification")) {
        onNotification();
      }
      boundary = /\r?\n\r?\n/.exec(buffer);
    }
  }
}

function wait(delay: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timeout = setTimeout(() => {
      signal.removeEventListener("abort", handleAbort);
      resolve();
    }, delay);
    const handleAbort = () => {
      clearTimeout(timeout);
      resolve();
    };
    signal.addEventListener("abort", handleAbort, { once: true });
  });
}

export function useNotificationEvents() {
  const { firebaseUser } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!firebaseUser) return;
    const user = firebaseUser;

    const controller = new AbortController();
    const refreshNotificationQueries = () => {
      void queryClient.invalidateQueries({ queryKey: COUNT_KEY });
      void queryClient.invalidateQueries({ queryKey: LIST_KEY });
      void queryClient.invalidateQueries({ queryKey: ["performance"] });
      for (const queryKey of LEAVE_QUERY_KEYS) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    async function connect() {
      let delay = 1_000;
      while (!controller.signal.aborted) {
        try {
          const token = await user.getIdToken();
          const graphqlUrl = process.env.NEXT_PUBLIC_GRAPHQL_URL;
          if (!graphqlUrl) throw new Error("GraphQL URL is not configured");
          const endpoint = new URL("/api/notifications/events", graphqlUrl);
          const response = await fetch(endpoint, {
            headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" },
            cache: "no-store",
            signal: controller.signal,
          });
          if (!response.ok) {
            throw new Error(`Notification stream returned HTTP ${response.status}`);
          }

          delay = 1_000;
          refreshNotificationQueries();
          await consumeEvents(response, refreshNotificationQueries, controller.signal);
          if (!controller.signal.aborted) throw new Error("Notification stream closed");
        } catch (error) {
          if (controller.signal.aborted) return;
          console.warn("Live notifications disconnected; reconnecting.", error);
          await wait(delay, controller.signal);
          delay = Math.min(delay * 2, MAX_RECONNECT_DELAY_MS);
        }
      }
    }

    void connect();
    return () => controller.abort();
  }, [firebaseUser, queryClient]);
}
