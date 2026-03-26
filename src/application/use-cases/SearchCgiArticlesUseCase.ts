import type { ResultAsync } from "neverthrow";
import type { Result } from "neverthrow";
import { ok, err } from "neverthrow";

import type { CgiRepository, CgiSearchError, CgiSearchResult } from "../../domain/cgi/index.js";
import type { InvalidSearchParams } from "./InvalidSearchParams.js";
import { createInvalidSearchParams } from "./InvalidSearchParams.js";

export type SearchCgiArticlesError =
  | InvalidSearchParams
  | CgiSearchError;

export type SearchCgiArticles = (
  keywords: string,
) => (
  page?: number,
) => (
  pageSize?: number,
) => ResultAsync<CgiSearchResult, SearchCgiArticlesError>;

const validateKeywords = (keywords: string): Result<string, InvalidSearchParams> => {
  if (!keywords.trim()) {
    return err(createInvalidSearchParams("Search keywords cannot be empty"));
  }
  return ok(keywords.trim());
};

const validateMinValue =
  (fieldName: string) =>
  (value: number): Result<number, InvalidSearchParams> => {
    if (value < 1) {
      return err(createInvalidSearchParams(`${fieldName} must be at least 1`));
    }
    return ok(value);
  };

const validatePage = validateMinValue("Page number");
const validatePageSize = validateMinValue("Page size");

export const createSearchCgiArticles =
  (cgiRepository: CgiRepository): SearchCgiArticles =>
  (keywords) =>
  (page = 1) =>
  (pageSize = 10) =>
    validateKeywords(keywords)
      .asyncAndThen(() => validatePage(page).asyncAndThen(() => validatePageSize(pageSize).asyncAndThen(() =>
        cgiRepository.searchArticles({
          keywords: keywords.trim(),
          pageSize,
          pageNumber: page,
        }),
      )));
