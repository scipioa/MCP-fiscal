const SAFETY_MARGIN_MS = 60 * 1000;

interface StoredToken {
  readonly value: string;
  readonly expirationTimestamp: number;
}

export interface TokenCache {
  readonly store: (token: string) => (durationInSeconds: number) => void;
  readonly retrieve: () => string | undefined;
}

const isExpired = (token: StoredToken): boolean =>
  Date.now() >= token.expirationTimestamp - SAFETY_MARGIN_MS;

export const createTokenCache = (): TokenCache => {
  let storedToken: StoredToken | undefined;

  return {
    store: (token) => (durationInSeconds) => {
      storedToken = {
        value: token,
        expirationTimestamp: Date.now() + durationInSeconds * 1000,
      };
    },

    retrieve: () => {
      if (!storedToken || isExpired(storedToken)) {
        storedToken = undefined;
        return undefined;
      }
      return storedToken.value;
    },
  };
};
