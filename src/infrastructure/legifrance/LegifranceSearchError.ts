export interface LegifranceSearchError {
  readonly type: "LegifranceSearchError";
  readonly message: string;
}

export const createLegifranceSearchError = (
  message: string,
): LegifranceSearchError => ({
  type: "LegifranceSearchError",
  message,
});
