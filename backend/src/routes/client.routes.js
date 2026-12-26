import { Router } from "express";
import Client from "../models/Client.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);
router.get("/", async (req, res, next) => {
  try {
    const clients = await Client.find({ owner: req.userId }).sort({ createdAt: -1 });
    res.json(clients);
  } catch (e) { next(e); }
});
router.post("/", async (req, res, next) => {
  try {
    const { name, type, email, phone, address, city, country, taxId } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: "Le nom du client est obligatoire." });
    const client = await Client.create({ owner: req.userId, name, type, email, phone, address, city, country, taxId });
    res.status(201).json(client);
  } catch (e) { next(e); }
});
export default router;
