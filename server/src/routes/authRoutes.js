import { Router } from "express";
import {
  getCurrentOrganization,
  loginOrganization,
  logoutOrganization,
  registerOrganization,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { uploadSingleImage } from "../services/uploadService.js";

const router = Router();

router.post("/register", uploadSingleImage("logo"), registerOrganization);
router.post("/login", loginOrganization);
router.post("/logout", logoutOrganization);
router.get("/me", requireAuth, getCurrentOrganization);

export default router;
