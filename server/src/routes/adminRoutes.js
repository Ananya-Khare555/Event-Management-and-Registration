import { Router } from "express";
import {
  adminLogin,
  adminLogout,
  adminTakeDownEvent,
  getAdminMe,
  getAdminOverview,
  toggleOrganizationActive,
} from "../controllers/adminController.js";
import { requireAdmin } from "../middleware/adminMiddleware.js";

const router = Router();

router.post("/login", adminLogin);
router.post("/logout", adminLogout);
router.get("/me", requireAdmin, getAdminMe);
router.get("/overview", requireAdmin, getAdminOverview);
router.patch("/organizations/:id/status", requireAdmin, toggleOrganizationActive);
router.patch("/events/:id/takedown", requireAdmin, adminTakeDownEvent);

export default router;
