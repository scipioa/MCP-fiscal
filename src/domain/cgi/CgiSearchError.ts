export interface CgiSearchError {
  readonly type: "LegifranceTokenError" | "LegifranceSearchError";
  readonly message: string;
}
