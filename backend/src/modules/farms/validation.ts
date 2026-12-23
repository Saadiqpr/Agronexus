import { z } from "zod";
import { CropStatus } from "@prisma/client";

const text = z.string().trim().min(1).max(100);
export const farmInput = z.object({
  name: text, city: text, province: text,
  areaDecimal: z.number().min(0.001).max(999999999).multipleOf(0.001),
}).strict();
export const cropInput = z.object({
  name: text, status: z.nativeEnum(CropStatus),
}).strict();
