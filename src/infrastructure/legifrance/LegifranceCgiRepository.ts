import { ResultAsync, okAsync, errAsync } from "neverthrow";

import type {
  CgiRepository,
  CgiSearchParams,
  CgiSearchResult,
  CgiArticle,
} from "../../domain/cgi/index.js";
import type { TokenManager } from "./PisteTokenManager.js";
import type { LegifranceSearchError } from "./LegifranceSearchError.js";
import { createLegifranceSearchError } from "./LegifranceSearchError.js";
import type { LegifranceTokenError } from "./LegifranceTokenError.js";
import { legifranceSearchResponseSchema } from "./legifranceSearchResponseSchema.js";
import { pipe, groupBy, mapValues, values, firstBy, filter, isDefined } from "remeda";

type FetchFn = typeof globalThis.fetch;
type ApiResults = ReturnType<typeof legifranceSearchResponseSchema.parse>["results"];
type ApiExtract = ApiResults[number]["sections"][number]["extracts"][number];

const TIMEOUT_MS = 30_000;
const MAX_ARTICLES_PER_REQUEST = 100;

const CGI_CODES = [
  "Code général des impôts",
  "Code général des impôts, annexe I",
  "Code général des impôts, annexe II",
  "Code général des impôts, annexe III",
  "Code général des impôts, annexe IV",
  "Livre des procédures fiscales",
];

const EXCLUDED_STATES = new Set([
  "ABROGE",
  "ABROGE_DIFF",
  "MODIFIE_MORT_NE",
  "PERIME",
]);

const STATE_PRIORITY: Record<string, number> = {
  VIGUEUR: 0,
  MODIFIE: 1,
};

const statePriority = (state: string): number =>
  STATE_PRIORITY[state] ?? 2;

const buildSearchRequestBody =
  (codeName: string) =>
  (keywords: string) => ({
    fond: "CODE_ETAT",
    recherche: {
      champs: [
        {
          typeChamp: "ALL",
          criteres: [
            {
              typeRecherche: "UN_DES_MOTS",
              valeur: keywords,
              operateur: "ET",
            },
          ],
          operateur: "ET",
        },
      ],
      filtres: [
        {
          facette: "TEXT_NOM_CODE",
          valeurs: [codeName],
        },
      ],
      pageNumber: 1,
      pageSize: MAX_ARTICLES_PER_REQUEST,
      sort: "PERTINENCE",
      typePagination: "ARTICLE",
      operateur: "ET",
    },
  });

const isValidExtract = (
  extract: ApiExtract,
): extract is ApiExtract & { id: string; num: string } =>
  extract.id !== null &&
  extract.num !== null &&
  !EXCLUDED_STATES.has(extract.legalStatus ?? "");

const buildArticleTitle =
  (codeTitle: string) =>
  (sectionTitle: string | null): string => {
    if (sectionTitle) {
      return `${codeTitle} — ${sectionTitle}`;
    }
    return codeTitle;
  };

const convertExtractToArticle =
  (codeTitle: string) =>
  (sectionTitle: string | null) =>
  (extract: ApiExtract & { id: string; num: string }): CgiArticle => ({
    identifiant: extract.id,
    title: buildArticleTitle(codeTitle)(sectionTitle),
    texteIntegral: extract.values.join("\n"),
    dateVersion: extract.dateVersion ?? "",
    etat: extract.legalStatus ?? "",
    numeroDansCode: extract.num,
  });

const extractAllArticles = (results: ApiResults) =>
  results.flatMap((result) => {
    const codeTitle =
      result.titles[0]?.title ?? "Code général des impôts";
    const convert = convertExtractToArticle(codeTitle);

    return result.sections.flatMap((section) =>
      section.extracts
        .filter(isValidExtract)
        .map(convert(section.title)),
    );
  });

const deduplicateByPriority = (
  articles: ReadonlyArray<CgiArticle>,
): ReadonlyArray<CgiArticle> =>
  pipe(
    articles,
    groupBy((a) => `${a.title}:${a.numeroDansCode}`),
    mapValues((group) => firstBy(group, (a) => statePriority(a.etat))),
    values(),
    filter(isDefined),
  );

const extractArticles = (results: ApiResults): ReadonlyArray<CgiArticle> =>
  pipe(results, extractAllArticles, deduplicateByPriority);

const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown error";
};

const toSearchError = (error: unknown): LegifranceSearchError =>
  createLegifranceSearchError(extractErrorMessage(error));

const sendSearchRequest =
  (fetchFn: FetchFn) =>
  (apiUrl: string) =>
  (token: string) =>
  (codeName: string) =>
  (keywords: string) =>
    ResultAsync.fromPromise(
      fetchFn(`${apiUrl}/search`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildSearchRequestBody(codeName)(keywords)),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
      toSearchError,
    );

const validateHttpResponse = (response: Response) => {
  if (!response.ok) {
    return errAsync(
      createLegifranceSearchError(
        `Legifrance search failed (status ${response.status})`,
      ),
    );
  }
  return ResultAsync.fromPromise(
    response.json() as Promise<unknown>,
    () => createLegifranceSearchError("Error reading response"),
  );
};

const validateResponseSchema = (
  json: unknown,
): ResultAsync<ReadonlyArray<CgiArticle>, LegifranceSearchError> => {
  const parseResult = legifranceSearchResponseSchema.safeParse(json);

  if (!parseResult.success) {
    return errAsync(createLegifranceSearchError("Invalid Legifrance response"));
  }
  return okAsync(extractArticles(parseResult.data.results));
};

const executeSearch =
  (fetchFn: FetchFn) =>
  (apiUrl: string) =>
  (token: string) =>
  (codeName: string) =>
  (keywords: string): ResultAsync<ReadonlyArray<CgiArticle>, LegifranceSearchError> =>
    sendSearchRequest(fetchFn)(apiUrl)(token)(codeName)(keywords)
      .andThen(validateHttpResponse)
      .andThen(validateResponseSchema);

const paginateArticles =
  (pageNumber: number) =>
  (pageSize: number) =>
  (articles: ReadonlyArray<CgiArticle>): CgiSearchResult => {
    const start = (pageNumber - 1) * pageSize;

    return {
      articles: articles.slice(start, start + pageSize),
      totalCount: articles.length,
      page: pageNumber,
    };
  };

export const createLegifranceCgiRepository =
  (apiUrl: string) =>
  (tokenManager: TokenManager) =>
  (fetchFn: FetchFn = globalThis.fetch): CgiRepository => {
    const searchInCode = executeSearch(fetchFn)(apiUrl);

    return {
      searchArticles: (
        params: CgiSearchParams,
      ): ResultAsync<
        CgiSearchResult,
        LegifranceTokenError | LegifranceSearchError
      > =>
        tokenManager.getToken().andThen((token) => {
          const searchCode = searchInCode(token);

          return ResultAsync.combine(
            CGI_CODES.map((codeName) =>
              searchCode(codeName)(params.keywords),
            ),
          ).map((resultsPerCode) =>
            paginateArticles(params.pageNumber)(params.pageSize)(
              deduplicateByPriority(resultsPerCode.flat()),
            ),
          );
        }),
    };
  };
