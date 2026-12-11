import { Router } from "express";
import {
  checkEventSlug,
  createEvent,
  getMyEventById,
  listMyEvents,
  updateMyEvent,
} from "../controllers/eventController.js";
import {
  requireAuth,
  requireEventOwner,
} from "../middleware/authMiddleware.js";
import { uploadEventMedia } from "../services/uploadService.js";

const router = Router();

router.use(requireAuth);

router.get("/check-slug", checkEventSlug);
router.get("/", listMyEvents);
router.post("/", uploadEventMedia, createEvent);
router.get("/:id", requireEventOwner, getMyEventById);
router.put("/:id", requireEventOwner, uploadEventMedia, updateMyEvent);

export default router;
