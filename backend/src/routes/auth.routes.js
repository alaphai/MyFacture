import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = Router();
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password || password.length < 10)
      return res.status(400).json({ message: "Nom, e-mail et mot de passe (10 caractères minimum) requis." });
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail }))
      return res.status(409).json({ message: "Cette adresse e-mail est déjà utilisée." });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
    res.status(201).json({ message: "Compte créé.", user: { id: user._id, name: user.name, email: user.email } });
  } catch (e) { next(e); }
});
router.post("/login", async (req, res, next) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const user = await User.findOne({ email });
    const valid = user && await bcrypt.compare(req.body.password || "", user.passwordHash);
    if (!valid) return res.status(401).json({ message: "Identifiants incorrects." });
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET non configuré.");
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (e) { next(e); }
});
export default router;
