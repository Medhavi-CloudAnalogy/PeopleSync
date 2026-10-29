import type { Response } from "express";
import { Client } from "pg";
import config from "../config";
import logger from "../config/logger";
import prisma from "../config/prisma";

const CHANNEL = "peoplesync_notifications";
const HEARTBEAT_INTERVAL_MS = 25_000;
const POLL_INTERVAL_MS = 1_000;
const POLL_OVERLAP_MS = 10_000;
const DELIVERED_ID_TTL_MS = 60_000;
const RECONNECT_DELAY_MS = 5_000;

const subscribers = new Map<string, Set<Response>>();
const deliveredNotificationIds = new Map<string, number>();
let pollTimer: NodeJS.Timeout | null = null;
let reconnectTimer: NodeJS.Timeout | null = null;
let listener: Client | null = null;
let lastPolledAt = new Date();
let polling = false;
let pollUnavailable = false;
let listenerUnavailable = false;
let connecting = false;
let stopping = false;

function sendEvent(response: Response, event: string, data: string) {
  if (response.writableEnded || response.destroyed) return false;
  return response.write(`event: ${event}\ndata: ${data}\n\n`);
}

function dispatchNotification(recipientId: string) {
  const recipients = subscribers.get(recipientId);
  if (!recipients) return;

  for (const response of recipients) sendEvent(response, "notification", "{}");
}

function refreshAllSubscribers() {
  for (const recipientId of subscribers.keys()) dispatchNotification(recipientId);
}

async function pollNotifications() {
  if (polling || subscribers.size === 0) return;
  polling = true;
  const now = new Date();
  try {
    const notifications = await prisma.notification.findMany({
      where: {
        recipientId: { in: [...subscribers.keys()] },
        createdAt: { gte: new Date(lastPolledAt.getTime() - POLL_OVERLAP_MS) },
      },
      select: { id: true, recipientId: true },
    });

    lastPolledAt = now;
    if (pollUnavailable) {
      logger.info("Live notification polling recovered");
      pollUnavailable = false;
    }
    for (const [id, deliveredAt] of deliveredNotificationIds) {
      if (now.getTime() - deliveredAt > DELIVERED_ID_TTL_MS) {
        deliveredNotificationIds.delete(id);
      }
    }
    for (const notification of notifications) {
      if (deliveredNotificationIds.has(notification.id)) continue;
      deliveredNotificationIds.set(notification.id, now.getTime());
      dispatchNotification(notification.recipientId);
    }
  } catch (error) {
    if (!pollUnavailable) {
      logger.error({ err: error }, "Could not poll for live notifications");
      pollUnavailable = true;
    }
  } finally {
    polling = false;
  }
}

function startNotificationPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(() => {
    void pollNotifications();
  }, POLL_INTERVAL_MS);
  pollTimer.unref();
}

function stopNotificationPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function scheduleReconnect() {
  if (stopping || reconnectTimer || !config.database.directUrl) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    void connectListener();
  }, RECONNECT_DELAY_MS);
  reconnectTimer.unref();
}

function handleListenerDisconnect(client: Client, error?: Error) {
  if (listener !== client) return;
  listener = null;
  if (error) {
    if (!listenerUnavailable) {
      logger.error({ err: error }, "PostgreSQL notification listener failed");
      listenerUnavailable = true;
    }
  } else {
    if (!listenerUnavailable) {
      logger.warn("PostgreSQL notification listener connection ended");
      listenerUnavailable = true;
    }
  }
  void client.end().catch(() => undefined);
  startNotificationPolling();
  scheduleReconnect();
}

async function connectListener() {
  if (stopping || connecting || listener || !config.database.directUrl) return;
  connecting = true;
  const client = new Client({
    connectionString: config.database.directUrl,
    connectionTimeoutMillis: 10_000,
  });

  try {
    await client.connect();
    if (stopping) {
      await client.end();
      return;
    }

    await client.query(`LISTEN ${CHANNEL}`);
    listener = client;
    client.on("notification", (message) => {
      if (message.channel === CHANNEL && message.payload) {
        dispatchNotification(message.payload);
      }
    });
    client.on("error", (error) => handleListenerDisconnect(client, error));
    client.on("end", () => handleListenerDisconnect(client));
    stopNotificationPolling();
    lastPolledAt = new Date();
    if (listenerUnavailable) {
      logger.info("PostgreSQL notification listener recovered");
      listenerUnavailable = false;
    }
    logger.info("PostgreSQL notification listener connected");
    refreshAllSubscribers();
  } catch (error) {
    if (!listenerUnavailable) {
      logger.error({ err: error }, "Could not connect PostgreSQL notification listener");
      listenerUnavailable = true;
    }
    await client.end().catch(() => undefined);
    startNotificationPolling();
    scheduleReconnect();
  } finally {
    connecting = false;
  }
}

export function startNotificationDelivery() {
  stopping = false;
  if (!config.database.directUrl) {
    logger.warn("DATABASE_DIRECT_URL is not configured; using notification polling");
    startNotificationPolling();
    return;
  }
  void connectListener();
}

export async function stopNotificationDelivery() {
  stopping = true;
  stopNotificationPolling();
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  const currentListener = listener;
  listener = null;
  if (currentListener) await currentListener.end();
}

export function subscribeToNotifications(recipientId: string, response: Response) {
  let recipientSubscribers = subscribers.get(recipientId);
  if (!recipientSubscribers) {
    if (subscribers.size === 0) lastPolledAt = new Date();
    recipientSubscribers = new Set();
    subscribers.set(recipientId, recipientSubscribers);
  }
  recipientSubscribers.add(response);

  const heartbeat = setInterval(() => {
    if (!response.writableEnded && !response.destroyed) response.write(": keep-alive\n\n");
  }, HEARTBEAT_INTERVAL_MS);
  heartbeat.unref();

  return () => {
    clearInterval(heartbeat);
    recipientSubscribers?.delete(response);
    if (recipientSubscribers?.size === 0) subscribers.delete(recipientId);
  };
}
