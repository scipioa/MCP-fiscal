export interface InvalidSearchParams {
  readonly type: "InvalidSearchParams";
  readonly message: string;
}

export const createInvalidSearchParams = (
  message: string,
): InvalidSearchParams => ({
  type: "InvalidSearchParams",
  message,
});
