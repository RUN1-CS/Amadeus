// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 RUN1-CS

import { describe, expect, it } from "vitest";
import { createRateLimiter } from "../rate-limit.js";

describe("createRateLimiter", () => {
  it("limits a client until its fixed window expires", () => {
    const check = createRateLimiter(2, 1_000);

    expect(check("client", 0)).toEqual({ limited: false });
    expect(check("client", 100)).toEqual({ limited: false });
    expect(check("client", 200)).toEqual({
      limited: true,
      retryAfterSeconds: 1,
    });
    expect(check("client", 1_000)).toEqual({ limited: false });
  });

  it("tracks separate clients independently and supports disabling", () => {
    const check = createRateLimiter(1, 1_000);

    expect(check("first", 0)).toEqual({ limited: false });
    expect(check("second", 0)).toEqual({ limited: false });
    expect(check("first", 1)).toMatchObject({ limited: true });

    expect(createRateLimiter(0, 1_000)("first", 0)).toEqual({
      limited: false,
    });
  });
});
