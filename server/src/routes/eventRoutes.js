import { Router } from "express";
import {
  checkEventSlug,
  createEvent,
  getMyEventById,
  listMyEvents,
  updateMyEvent,
} from "../controllers/eventController.js";
import {
  getLandingPage,
  updateLandingPage,
  uploadLandingMedia,
} from "../controllers/landingPageController.js";
import {
  getEventFormFields,
  saveEventFormFields,
} from "../controllers/formBuilderController.js";
import {
  requireAuth,
  requireEventOwner,
} from "../middleware/authMiddleware.js";
import {
  uploadEventMedia,
  uploadSingleImage,
} from "../services/uploadService.js";

const router = Router();

router.use(requireAuth);

router.get("/check-slug", checkEventSlug);
router.get("/", listMyEvents);
router.post("/", uploadEventMedia, createEvent);
router.get("/:id", requireEventOwner, getMyEventById);
router.put("/:id", requireEventOwner, uploadEventMedia, updateMyEvent);

router.get("/:id/landing-page", requireEventOwner, getLandingPage);
router.put("/:id/landing-page", requireEventOwner, updateLandingPage);
router.post(
  "/:id/landing-page/upload",
  requireEventOwner,
  uploadSingleImage("image"),
  uploadLandingMedia
);

router.get("/:id/form-fields", requireEventOwner, getEventFormFields);
router.put("/:id/form-fields", requireEventOwner, saveEventFormFields);

export default router;
