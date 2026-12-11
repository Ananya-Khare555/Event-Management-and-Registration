import { Router } from "express";
import {
  checkEventSlug,
  createEvent,
  deleteMyEvent,
  getMyEventById,
  listMyEvents,
  updateEventStatus,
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
  getEventTickets,
  saveEventTickets,
} from "../controllers/ticketController.js";
import {
  exportEventRegistrationsCsv,
  getEventRegistrations,
} from "../controllers/registrationManageController.js";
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
router.patch("/:id/status", requireEventOwner, updateEventStatus);
router.delete("/:id", requireEventOwner, deleteMyEvent);

router.get("/:id/registrations", requireEventOwner, getEventRegistrations);
router.get(
  "/:id/registrations/export",
  requireEventOwner,
  exportEventRegistrationsCsv
);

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

router.get("/:id/tickets", requireEventOwner, getEventTickets);
router.put("/:id/tickets", requireEventOwner, saveEventTickets);

export default router;
