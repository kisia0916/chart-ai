import { z } from "zod";

export const ChartItemSchema = z.object({
  X: z.union([z.string(), z.number()]),
  Y: z.number(),
  name: z.string().optional(),
});

const SourceSchema = z
  .union([
    z.string(),
    z.object({
      text: z.string(),
      url: z.string().url().optional(),
    }),
  ])
  .optional();

export const ChartPayloadSchema = z.object({
  title: z.string().default(""),
  type: z.enum(["bar", "pie", "bar-horizontal"]),
  data: z.array(ChartItemSchema).min(1, "data は1件以上必要です"),
  unit: z.string().optional(),
  source: SourceSchema,
});

export type ChartPayload = z.infer<typeof ChartPayloadSchema>;
