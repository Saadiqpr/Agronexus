import { Router, Request, Response } from "express";
import { requireAuth, requireRole } from "../../middleware/auth";
import * as farms from "./service";

export const farmsRouter = Router();
farmsRouter.use(requireAuth, requireRole("FARMER"));

async function overview(req: Request, res: Response) {
  res.json({ success: true, data: await farms.list(req.auth!.userId), message: "Farm overview" });
}
farmsRouter.get("/", overview);
farmsRouter.post("/", async (req,res) => {
  await farms.save(req.auth!.userId, req.body);
  await overview(req,res.status(201));
});
farmsRouter.put("/:id", async (req,res) => {
  await farms.save(req.auth!.userId, req.body, req.params.id);
  await overview(req,res);
});
farmsRouter.delete("/:id", async (req,res) => {
  await farms.remove(req.auth!.userId, req.params.id);
  await overview(req,res);
});
farmsRouter.post("/:id/crops", async (req,res) => {
  await farms.addCrop(req.auth!.userId, req.params.id, req.body);
  await overview(req,res.status(201));
});
farmsRouter.put("/:id/crops/:crop", async (req,res) => {
  await farms.changeCrop(req.auth!.userId, req.params.id, req.params.crop, req.body ?? null);
  await overview(req,res);
});
farmsRouter.delete("/:id/crops/:crop", async (req,res) => {
  await farms.changeCrop(req.auth!.userId, req.params.id, req.params.crop);
  await overview(req,res);
});
