import type { CgiArticle } from "./CgiArticle.js";

export interface CgiSearchResult {
  readonly articles: ReadonlyArray<CgiArticle>;
  readonly totalCount: number;
  readonly page: number;
}
