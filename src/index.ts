import "dotenv/config";

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import {
  createLegifranceConfiguration,
  createPisteTokenManager,
  createLegifranceCgiRepository,
} from "./infrastructure/legifrance/index.js";
import { createSearchCgiArticles } from "./application/use-cases/index.js";
import { createMcpServer } from "./adapters/mcp/index.js";

const clientId = process.env["LEGIFRANCE_CLIENT_ID"];
const clientSecret = process.env["LEGIFRANCE_CLIENT_SECRET"];

if (!clientId || !clientSecret) {
  console.error(
    "LEGIFRANCE_CLIENT_ID and LEGIFRANCE_CLIENT_SECRET must be defined",
  );
  process.exit(1);
}

const configuration = createLegifranceConfiguration(clientId)(clientSecret);
const tokenManager = createPisteTokenManager(configuration)();

const connectionResult = await tokenManager.getToken();

if (connectionResult.isErr()) {
  console.error(
    `Legifrance connection failed: ${connectionResult.error.message}`,
  );
  process.exit(1);
}

console.error("Legifrance connection OK");

const cgiRepository = createLegifranceCgiRepository(configuration.apiUrl)(tokenManager)();
const searchCgiArticles = createSearchCgiArticles(cgiRepository);
const server = createMcpServer(searchCgiArticles);

const transport = new StdioServerTransport();
await server.connect(transport);
