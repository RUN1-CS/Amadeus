// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 RUN1-CS

// Shared message contract for the client/server WebSocket protocol.
export type ClientMessage = {
  type: "authenticate" | "fetch_models" | "message" | "memory";
  token?: string;
  chatId?: number;
  model?: string;
  prompt?: string;
  tsundere?: boolean;
  thinking?: boolean;
  stream?: boolean;
  images?: string[];
  attachments?: { name: string; kind?: "image" | "pdf" | "file" }[];
};
