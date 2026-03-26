import { describe, it, expect } from "vitest";
import { okAsync } from "neverthrow";

import { createSearchCgiArticles } from "../../../src/application/use-cases/SearchCgiArticlesUseCase.js";
import type { CgiRepository, CgiSearchResult } from "../../../src/domain/cgi/index.js";

const createRepositoryStub = (
  result: CgiSearchResult,
): CgiRepository => ({
  searchArticles: () => okAsync(result),
});

const EMPTY_RESULT: CgiSearchResult = {
  articles: [],
  totalCount: 0,
  page: 1,
};

describe("createSearchCgiArticles", () => {
  it("delegates search to repository with default params", async () => {
    const repository = createRepositoryStub(EMPTY_RESULT);
    const searchArticles = createSearchCgiArticles(repository);

    const result = await searchArticles("income tax")()();

    expect(result.isOk()).toBe(true);
  });

  it("returns repository result", async () => {
    const expected: CgiSearchResult = {
      articles: [
        {
          identifiant: "LEGIARTI000006302199",
          title: "Article 1 A",
          texteIntegral: "Full text",
          dateVersion: "2002-03-31",
          etat: "VIGUEUR",
          numeroDansCode: "1 A",
        },
      ],
      totalCount: 1,
      page: 1,
    };
    const repository = createRepositoryStub(expected);
    const searchArticles = createSearchCgiArticles(repository);

    const result = await searchArticles("tax")()();

    expect(result._unsafeUnwrap()).toEqual(expected);
  });

  it("returns InvalidSearchParams when keywords are empty", async () => {
    const repository = createRepositoryStub(EMPTY_RESULT);
    const searchArticles = createSearchCgiArticles(repository);

    const result = await searchArticles("")()();

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().type).toBe("InvalidSearchParams");
  });

  it("returns InvalidSearchParams when keywords are only spaces", async () => {
    const repository = createRepositoryStub(EMPTY_RESULT);
    const searchArticles = createSearchCgiArticles(repository);

    const result = await searchArticles("   ")()();

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().type).toBe("InvalidSearchParams");
  });

  it("returns InvalidSearchParams when page is less than 1", async () => {
    const repository = createRepositoryStub(EMPTY_RESULT);
    const searchArticles = createSearchCgiArticles(repository);

    const result = await searchArticles("tax")(0)();

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().type).toBe("InvalidSearchParams");
  });

  it("returns InvalidSearchParams when page size is less than 1", async () => {
    const repository = createRepositoryStub(EMPTY_RESULT);
    const searchArticles = createSearchCgiArticles(repository);

    const result = await searchArticles("tax")(1)(0);

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().type).toBe("InvalidSearchParams");
  });
});
