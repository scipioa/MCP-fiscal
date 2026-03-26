import type { CgiSearchResult, CgiArticle } from "../../domain/cgi/index.js";

const formatArticle = (article: CgiArticle): string =>
  [
    `## ${article.title} (N° ${article.numeroDansCode})`,
    `State: ${article.etat} | Version date: ${article.dateVersion}`,
    `ID: ${article.identifiant}`,
    "",
    article.texteIntegral,
  ].join("\n");

const formatHeader = (result: CgiSearchResult): string =>
  `${result.totalCount} result(s) found — Page ${result.page}`;

export const formatSearchResult = (result: CgiSearchResult): string => {
  if (result.articles.length === 0) {
    return "No articles found for this search.";
  }

  const formattedArticles = result.articles.map(formatArticle);

  return [formatHeader(result), "", ...formattedArticles].join("\n\n");
};
