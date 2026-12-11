import { Router } from "express";
import { getOrganizationDashboard } from "../controllers/dashboardController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", requireAuth, getOrganizationDashboard);

export default router;
