import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import { createPisteTokenManager } from "../../../src/infrastructure/legifrance/PisteTokenManager.js";
import type { LegifranceConfiguration } from "../../../src/infrastructure/legifrance/LegifranceConfiguration.js";

const configuration: LegifranceConfiguration = {
  tokenUrl: "https://oauth.test/token",
  apiUrl: "https://api.test",
  clientId: "test-id",
  clientSecret: "test-secret",
};

const createSuccessfulFetch = (token: string, expiresIn: number) =>
  vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ access_token: token, expires_in: expiresIn }),
  });

const createFailedFetch = (status: number) =>
  vi.fn().mockResolvedValue({
    ok: false,
    status,
    text: () => Promise.resolve("Unauthorized"),
  });

describe("createPisteTokenManager", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("obtains a token via client_credentials", async () => {
    const fetchMock = createSuccessfulFetch("token-abc", 3600);
    const manager = createPisteTokenManager(configuration)(fetchMock);

    const result = await manager.getToken();

    expect(result.isOk()).toBe(true);
    expect(result._unsafeUnwrap()).toBe("token-abc");
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      "https://oauth.test/token",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "grant_type=client_credentials&client_id=test-id&client_secret=test-secret",
      }),
    );
  });

  it("returns cached token on second call", async () => {
    const fetchMock = createSuccessfulFetch("token-abc", 3600);
    const manager = createPisteTokenManager(configuration)(fetchMock);

    await manager.getToken();
    const result = await manager.getToken();

    expect(result._unsafeUnwrap()).toBe("token-abc");
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("renews token after cache expiration", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({ access_token: "token-1", expires_in: 120 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({ access_token: "token-2", expires_in: 3600 }),
      });

    const manager = createPisteTokenManager(configuration)(fetchMock);

    const first = await manager.getToken();
    vi.advanceTimersByTime(61 * 1000);
    const second = await manager.getToken();

    expect(first._unsafeUnwrap()).toBe("token-1");
    expect(second._unsafeUnwrap()).toBe("token-2");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("returns error when authentication fails", async () => {
    const fetchMock = createFailedFetch(401);
    const manager = createPisteTokenManager(configuration)(fetchMock);

    const result = await manager.getToken();

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().type).toBe("LegifranceTokenError");
  });
});
