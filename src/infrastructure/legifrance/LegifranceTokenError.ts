export interface LegifranceTokenError {
  readonly type: "LegifranceTokenError";
  readonly message: string;
}

export const createLegifranceTokenError = (
  message: string,
): LegifranceTokenError => ({
  type: "LegifranceTokenError",
  message,
});
