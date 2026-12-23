import { z } from "zod";

export const productSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(5000),
  categoryId: z.string().min(1),
  pricePkr: z.coerce.number().positive().finite(),
  stock: z.coerce.number().positive().finite(),
  weightUnit: z.enum(["KG", "MAUND", "TONNE"]),
  city: z.string().trim().min(2).max(80),
  province: z.string().trim().min(2).max(80),
  active: z.boolean().optional().default(true),
});
