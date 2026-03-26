import type { ResultAsync } from "neverthrow";

import type { CgiSearchError } from "./CgiSearchError.js";
import type { CgiSearchParams } from "./CgiSearchParams.js";
import type { CgiSearchResult } from "./CgiSearchResult.js";

export interface CgiRepository {
  searchArticles(
    params: CgiSearchParams,
  ): ResultAsync<CgiSearchResult, CgiSearchError>;
}
