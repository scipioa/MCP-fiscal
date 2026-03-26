import { ResultAsync, okAsync, errAsync } from "neverthrow";

import { createTokenCache } from "../cache/TokenCache.js";
import type { LegifranceConfiguration } from "./LegifranceConfiguration.js";
import type { LegifranceTokenError } from "./LegifranceTokenError.js";
import { createLegifranceTokenError } from "./LegifranceTokenError.js";
import { tokenResponseSchema } from "./tokenResponseSchema.js";

const TIMEOUT_MS = 30_000;

type FetchFn = typeof globalThis.fetch;

export interface TokenManager {
  readonly getToken: () => ResultAsync<string, LegifranceTokenError>;
}

const buildTokenBody = (configuration: LegifranceConfiguration) =>
  new URLSearchParams({
    grant_type: "client_credentials",
    client_id: configuration.clientId,
    client_secret: configuration.clientSecret,
  }).toString();

const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown error";
};

const toTokenError = (error: unknown): LegifranceTokenError =>
  createLegifranceTokenError(extractErrorMessage(error));

const sendTokenRequest =
  (configuration: LegifranceConfiguration) =>
  (fetchFn: FetchFn) =>
    ResultAsync.fromPromise(
      fetchFn(configuration.tokenUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: buildTokenBody(configuration),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
      toTokenError,
    );

const validateTokenResponse = (
  response: Response,
): ResultAsync<{ access_token: string; expires_in: number }, LegifranceTokenError> => {
  if (!response.ok) {
    return errAsync(
      createLegifranceTokenError(
        `PISTE authentication failed (status ${response.status})`,
      ),
    );
  }

  return ResultAsync.fromPromise(response.json(), toTokenError).andThen(
    (json) => {
      const parsed = tokenResponseSchema.safeParse(json);
      if (!parsed.success) {
        return errAsync(createLegifranceTokenError("Invalid PISTE token response"));
      }
      return okAsync(parsed.data);
    },
  );
};

const requestNewToken =
  (configuration: LegifranceConfiguration) =>
  (fetchFn: FetchFn) =>
  () =>
    sendTokenRequest(configuration)(fetchFn).andThen(validateTokenResponse);

export const createPisteTokenManager =
  (configuration: LegifranceConfiguration) =>
  (fetchFn: FetchFn = globalThis.fetch): TokenManager => {
    const cache = createTokenCache();
    const requestToken = requestNewToken(configuration)(fetchFn);

    return {
      getToken: () => {
        const cachedToken = cache.retrieve();
        if (cachedToken) {
          return okAsync(cachedToken);
        }

        return requestToken().map(({ access_token, expires_in }) => {
          cache.store(access_token)(expires_in);
          return access_token;
        });
      },
    };
  };
