import { z } from "zod";

const extractSchema = z.object({
  id: z.string().nullable(),
  legalStatus: z.string().nullable(),
  dateVersion: z.string().nullable(),
  num: z.string().nullable(),
  values: z.array(z.string()),
});

const sectionSchema = z.object({
  id: z.string().nullable(),
  title: z.string().nullable(),
  extracts: z.array(extractSchema),
});

const titleSchema = z.object({
  id: z.string().nullable(),
  title: z.string().nullable(),
});

const resultSchema = z.object({
  titles: z.array(titleSchema),
  sections: z.array(sectionSchema),
  etat: z.string().nullable(),
});

export const legifranceSearchResponseSchema = z.object({
  totalResultNumber: z.number(),
  totalArticleResultNumber: z.number().optional(),
  results: z.array(resultSchema),
});

