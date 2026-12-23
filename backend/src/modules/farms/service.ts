import { prisma } from "../../config/prisma";
import { AppError } from "../../errors/AppError";
import { farmInput, cropInput } from "./validation";

export function list(ownerId: string) {
  return prisma.farm.findMany({ where: { ownerId }, orderBy: { createdAt: "desc" },
    include: { crops: { orderBy: { createdAt: "asc" } } } });
}

function check(count: number) {
  if (!count) throw new AppError(404, "NOT_FOUND", "Record unavailable");
}

export async function save(ownerId: string, body: unknown, id?: string) {
  const data = { ...farmInput.parse(body), areaUnit: "ACRES" };
  if (id) check((await prisma.farm.updateMany({ where: { id, ownerId }, data })).count);
  else await prisma.farm.create({ data: { ...data, ownerId } });
}

export async function remove(ownerId: string, id: string) {
  const result = await prisma.farm.deleteMany({ where: { id, ownerId,
    crops: { none: {} }, expenses: { none: {} }, tasks: { none: {} } } });
  if (!result.count) throw new AppError(409, "NOT_EMPTY", "Only an empty farm you own can be removed.");
}

export async function addCrop(ownerId: string, id: string, body: unknown) {
  const data = cropInput.parse(body);
  const farm = await prisma.farm.findFirst({ where: { id, ownerId } });
  if (!farm) throw new AppError(404, "NOT_FOUND", "Farm unavailable");
  await prisma.crop.create({ data: { ...data, farmId: id } });
}

export async function changeCrop(ownerId: string, farmId: string, id: string, body?: unknown) {
  const where = { id, farmId, farm: { ownerId } };
  const result = body === undefined ? await prisma.crop.deleteMany({ where })
    : await prisma.crop.updateMany({ where, data: cropInput.parse(body) });
  check(result.count);
}

