import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { createTokenCache } from "../../../src/infrastructure/cache/TokenCache.js";

describe("createTokenCache", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns undefined when cache is empty", () => {
    const cache = createTokenCache();

    expect(cache.retrieve()).toBeUndefined();
  });

  it("returns stored token before expiration", () => {
    const cache = createTokenCache();

    cache.store("my-token")(3600);

    expect(cache.retrieve()).toBe("my-token");
  });

  it("returns undefined when token has expired", () => {
    const cache = createTokenCache();

    cache.store("my-token")(3600);
    vi.advanceTimersByTime(3600 * 1000);

    expect(cache.retrieve()).toBeUndefined();
  });

  it("returns undefined 60 seconds before actual expiration (safety margin)", () => {
    const cache = createTokenCache();

    cache.store("my-token")(120);
    vi.advanceTimersByTime(61 * 1000);

    expect(cache.retrieve()).toBeUndefined();
  });

  it("replaces existing token with new one", () => {
    const cache = createTokenCache();

    cache.store("old-token")(3600);
    cache.store("new-token")(7200);

    expect(cache.retrieve()).toBe("new-token");
  });
});
