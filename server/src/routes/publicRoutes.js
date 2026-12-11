import { Router } from "express";
import {
  getPublicEventBySlug,
  getRegistrationConfirmation,
  registerForPublicEvent,
  uploadPublicParticipantFile,
} from "../controllers/publicController.js";
import { uploadSingleDocument } from "../services/uploadService.js";

const router = Router();

router.get("/events/:slug", getPublicEventBySlug);
router.post(
  "/events/:slug/upload",
  uploadSingleDocument("file"),
  uploadPublicParticipantFile
);
router.post("/events/:slug/register", registerForPublicEvent);
router.get("/registrations/:code", getRegistrationConfirmation);

export default router;
