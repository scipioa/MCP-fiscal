import { describe, it, expect, vi } from "vitest";
import { okAsync } from "neverthrow";

import { createLegifranceCgiRepository } from "../../../src/infrastructure/legifrance/LegifranceCgiRepository.js";
import type { TokenManager } from "../../../src/infrastructure/legifrance/PisteTokenManager.js";

const createTokenManagerStub = (): TokenManager => ({
  getToken: () => okAsync("bearer-token"),
});

const EMPTY_RESPONSE = {
  totalResultNumber: 0,
  results: [],
};

const CGI_RESPONSE = {
  totalResultNumber: 1,
  results: [
    {
      titles: [
        {
          id: "LEGITEXT000006069577",
          title: "Code général des impôts",
        },
      ],
      sections: [
        {
          id: "LEGISCTA000006162528",
          title: "Preliminary provisions",
          extracts: [
            {
              id: "LEGIARTI000006302199",
              legalStatus: "VIGUEUR",
              dateVersion: "2002-03-31T00:00:00.000+0000",
              num: "1 A",
              values: [
                "An annual income tax is established.",
              ],
            },
          ],
        },
      ],
      etat: "VIGUEUR",
    },
  ],
};

const createFetchMockWithResponse = (response: object) =>
  vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(response),
  });

const createFetchMockCgiOnly = () =>
  vi.fn().mockImplementation((_url: string, options: RequestInit) => {
    const body = JSON.parse(String(options.body));
    const codeName = body.recherche.filtres[0].valeurs[0];
    const response =
      codeName === "Code général des impôts" ? CGI_RESPONSE : EMPTY_RESPONSE;
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve(response),
    });
  });

describe("createLegifranceCgiRepository", () => {
  it("sends one request per fiscal code", async () => {
    const tokenManager = createTokenManagerStub();
    const fetchMock = createFetchMockWithResponse(EMPTY_RESPONSE);

    const repository = createLegifranceCgiRepository
      ("https://api.test/lf-engine-app")
      (tokenManager)
      (fetchMock);

    await repository.searchArticles({
      keywords: "income tax",
      pageSize: 10,
      pageNumber: 1,
    });

    expect(fetchMock).toHaveBeenCalledTimes(6);

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.test/lf-engine-app/search");
    expect(options.method).toBe("POST");
    expect(options.headers).toEqual({
      Authorization: "Bearer bearer-token",
      "Content-Type": "application/json",
    });

    const body = JSON.parse(String(options.body));
    expect(body.fond).toBe("CODE_ETAT");
    expect(body.recherche.filtres[0].facette).toBe("TEXT_NOM_CODE");
  });

  it("merges results from all codes", async () => {
    const tokenManager = createTokenManagerStub();
    const fetchMock = createFetchMockCgiOnly();

    const repository = createLegifranceCgiRepository
      ("https://api.test/lf-engine-app")
      (tokenManager)
      (fetchMock);

    const result = await repository.searchArticles({
      keywords: "tax",
      pageSize: 10,
      pageNumber: 1,
    });

    expect(result.isOk()).toBe(true);
    const value = result._unsafeUnwrap();
    expect(value.totalCount).toBe(1);
    expect(value.page).toBe(1);
    expect(value.articles).toHaveLength(1);
    expect(value.articles[0]).toEqual({
      identifiant: "LEGIARTI000006302199",
      title: "Code général des impôts — Preliminary provisions",
      texteIntegral: "An annual income tax is established.",
      dateVersion: "2002-03-31T00:00:00.000+0000",
      etat: "VIGUEUR",
      numeroDansCode: "1 A",
    });
  });

  it("returns LegifranceSearchError when API fails", async () => {
    const tokenManager = createTokenManagerStub();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: () => Promise.resolve("Internal Server Error"),
    });

    const repository = createLegifranceCgiRepository
      ("https://api.test/lf-engine-app")
      (tokenManager)
      (fetchMock);

    const result = await repository.searchArticles({
      keywords: "tax",
      pageSize: 10,
      pageNumber: 1,
    });

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().type).toBe("LegifranceSearchError");
  });

  it("returns LegifranceSearchError when response is invalid", async () => {
    const tokenManager = createTokenManagerStub();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ invalid: "response" }),
    });

    const repository = createLegifranceCgiRepository
      ("https://api.test/lf-engine-app")
      (tokenManager)
      (fetchMock);

    const result = await repository.searchArticles({
      keywords: "tax",
      pageSize: 10,
      pageNumber: 1,
    });

    expect(result.isErr()).toBe(true);
    expect(result._unsafeUnwrapErr().type).toBe("LegifranceSearchError");
  });
});
