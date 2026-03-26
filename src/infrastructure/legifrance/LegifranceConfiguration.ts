export interface LegifranceConfiguration {
  readonly tokenUrl: string;
  readonly apiUrl: string;
  readonly clientId: string;
  readonly clientSecret: string;
}

export const createLegifranceConfiguration =
  (clientId: string) =>
  (clientSecret: string): LegifranceConfiguration => ({
    tokenUrl: "https://oauth.piste.gouv.fr/api/oauth/token",
    apiUrl: "https://api.piste.gouv.fr/dila/legifrance/lf-engine-app",
    clientId,
    clientSecret,
  });
