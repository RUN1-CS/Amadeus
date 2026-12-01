// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 RUN1-CS

import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { getErrorMessage } from "./errors.js";
import { getErrorType, logger } from "./logger.js";
import { handleAdminRequest } from "./http/admin.js";
import { handleAuthRequest } from "./http/auth.js";
import { handleChatRequest } from "./http/chats.js";
import { handleComfyRequest } from "./http/comfy.js";
import { handleMemoryRequest } from "./http/memories.js";
import {
  requireUser,
  sendError,
  sendJson,
  sendNoContent,
} from "./http/shared.js";
import { HttpError } from "./classes/httpError.js";
import {
  rateLimitMaxRequests,
  rateLimitWindowMs,
  trustProxy,
} from "./config.js";
import { createRateLimiter } from "./rate-limit.js";

const checkRateLimit = createRateLimiter(
  rateLimitMaxRequests,
  rateLimitWindowMs,
);

function getClientAddress(request: IncomingMessage) {
  const forwarded =
    trustProxy && typeof request.headers["x-forwarded-for"] === "string"
      ? request.headers["x-forwarded-for"].split(",").at(-1)?.trim()
      : undefined;
  return forwarded || request.socket.remoteAddress || "unknown";
}

function isRateLimitedApiRequest(request: IncomingMessage) {
  const path = request.url?.split("?", 1)[0] ?? "/";
  return path === "/api" || path.startsWith("/api/");
}

function getSafeErrorDiagnostic(error: unknown) {
  return getErrorMessage(error)
    .replace(/([a-z][a-z\d+.-]*:\/\/)[^/\s@]+@/gi, "$1[REDACTED]@")
    .replace(
      /\b(password|passwd|pwd|token)(\s*[:=]\s*)("[^"]*"|'[^']*'|[^\s&,;]+)/gi,
      "$1$2[REDACTED]",
    )
    .slice(0, 1_000);
}

async function handleRequest(
  request: IncomingMessage,
  response: ServerResponse,
) {
  if (request.method === "OPTIONS") {
    sendNoContent(response);
    return;
  }

  const url = new URL(
    request.url ?? "/",
    `http://${request.headers.host ?? "localhost"}`,
  );
  const path = url.pathname;

  try {
    if (request.method === "GET" && path === "/health") {
      sendJson(response, 200, { status: "ok" });
      return;
    }

    if (await handleAuthRequest(request, response, path)) return;

    const user = await requireUser(request, response);
    if (!user) return;

    if (await handleAdminRequest(request, response, url, user)) return;
    if (await handleComfyRequest(request, response, url, user)) return;
    if (await handleChatRequest(request, response, path, user)) return;
    if (await handleMemoryRequest(request, response, path, user)) return;

    sendError(response, 404, "NOT_FOUND", "Not found.");
  } catch (error) {
    if (response.headersSent) {
      response.destroy();
      return;
    }
    if (error instanceof HttpError) {
      sendError(
        response,
        error.status,
        error.localizationCode,
        error.message,
        error.localizationParams,
      );
      return;
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      sendError(
        response,
        409,
        "USERNAME_TAKEN",
        "That username is already taken.",
      );
      return;
    }
    logger.error(
      {
        event: "http.request_failed",
        method: request.method,
        path,
        errorType: getErrorType(error),
        errorMessage: getSafeErrorDiagnostic(error),
      },
      "HTTP request failed",
    );
    const message =
      process.env.NODE_ENV === "production"
        ? "Something went wrong."
        : getErrorMessage(error);
    sendError(response, 500, "UNEXPECTED_SERVER_ERROR", message, { message });
  }
}

export function createHttpServer() {
  return createServer((request, response) => {
    const startedAt = Date.now();
    response.once("finish", () => {
      logger.info({
        event: "http.request",
        method: request.method,
        statusCode: response.statusCode,
        durationMs: Date.now() - startedAt,
      });
    });
    if (request.method !== "OPTIONS" && isRateLimitedApiRequest(request)) {
      const rateLimit = checkRateLimit(getClientAddress(request));
      if (rateLimit.limited) {
        const retryAfterSeconds = rateLimit.retryAfterSeconds;
        if (retryAfterSeconds !== undefined) {
          response.setHeader("Retry-After", String(retryAfterSeconds));
        }
        sendError(
          response,
          429,
          "RATE_LIMIT_EXCEEDED",
          "Too many requests. Try again later.",
        );
        return;
      }
    }
    void handleRequest(request, response);
  });
}
