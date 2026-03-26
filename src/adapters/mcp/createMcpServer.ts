import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { SearchCgiArticles, SearchCgiArticlesError } from "../../application/use-cases/index.js";
import type { CgiSearchResult } from "../../domain/cgi/index.js";
import { formatSearchResult } from "./formatSearchResult.js";

const publicErrorMessage = (error: SearchCgiArticlesError): string => {
  switch (error.type) {
    case "InvalidSearchParams":
      return "Invalid search parameters";
    case "LegifranceTokenError":
      return "Unable to connect to the Legifrance API";
    case "LegifranceSearchError":
      return "Legifrance search failed";
  }
};

const createTextContent = (text: string) => ({
  type: "text" as const,
  text,
});

const formatSuccess = (result: CgiSearchResult) => ({
  content: [createTextContent(formatSearchResult(result))],
});

const formatFailure = (error: SearchCgiArticlesError) => {
  console.error(`[search_cgi] ${error.type}: ${error.message}`);
  return {
    content: [createTextContent(publicErrorMessage(error))],
    isError: true,
  };
};

const cgiSearchSchema = {
  keywords: z
    .string()
    .min(1)
    .max(500)
    .describe(
      "Fiscal keywords extracted from the question (e.g. 'déduction TVA repas', not 'Can I deduct VAT?')",
    ),
  page: z
    .number()
    .int()
    .min(1)
    .max(1000)
    .optional()
    .describe("Page number (default: 1)"),
  pageSize: z
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .describe("Results per page (default: 10)"),
};

const TOOL_DESCRIPTION =
  "Search articles in the French Tax Code (CGI) via the Legifrance API. IMPORTANT: keywords must contain only relevant fiscal/legal terms (e.g. 'déduction TVA repas', 'impôt revenu', 'plus-value immobilière'), NOT a natural language question. Extract fiscal keywords from the user's question before calling this tool.";

const createCgiSearchHandler =
  (searchCgiArticles: SearchCgiArticles) =>
  async ({ keywords, page, pageSize }: { keywords: string; page?: number; pageSize?: number }) => {
    const result = await searchCgiArticles(keywords)(page)(pageSize);
    return result.match(formatSuccess, formatFailure);
  };

export const createMcpServer = (
  searchCgiArticles: SearchCgiArticles,
): McpServer => {
  const server = new McpServer({
    name: "mcp-fiscal-fr",
    version: "0.1.0",
  });

  server.tool(
    "search_cgi",
    TOOL_DESCRIPTION,
    cgiSearchSchema,
    createCgiSearchHandler(searchCgiArticles),
  );

  return server;
};
