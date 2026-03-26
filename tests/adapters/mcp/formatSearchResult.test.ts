import { describe, it, expect } from "vitest";

import { formatSearchResult } from "../../../src/adapters/mcp/formatSearchResult.js";
import type { CgiSearchResult } from "../../../src/domain/cgi/index.js";

describe("formatSearchResult", () => {
  it("formats a result with articles", () => {
    const result: CgiSearchResult = {
      articles: [
        {
          identifiant: "LEGIARTI000006302199",
          title: "Article 1 A",
          texteIntegral: "An annual income tax is established.",
          dateVersion: "2002-03-31",
          etat: "VIGUEUR",
          numeroDansCode: "1 A",
        },
        {
          identifiant: "LEGIARTI000006302200",
          title: "Article 2",
          texteIntegral: "The net global income consists of...",
          dateVersion: "2023-01-01",
          etat: "VIGUEUR",
          numeroDansCode: "2",
        },
      ],
      totalCount: 42,
      page: 1,
    };

    const formatted = formatSearchResult(result);

    expect(formatted).toContain("42 result(s) found");
    expect(formatted).toContain("Page 1");
    expect(formatted).toContain("Article 1 A");
    expect(formatted).toContain("N° 1 A");
    expect(formatted).toContain("An annual income tax is established.");
    expect(formatted).toContain("Article 2");
    expect(formatted).toContain("The net global income consists of...");
  });

  it("formats an empty result", () => {
    const result: CgiSearchResult = {
      articles: [],
      totalCount: 0,
      page: 1,
    };

    const formatted = formatSearchResult(result);

    expect(formatted).toContain("No articles found");
  });
});
