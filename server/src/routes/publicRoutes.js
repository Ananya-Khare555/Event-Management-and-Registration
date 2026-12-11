import { Router } from "express";
import {
  getPublicEventBySlug,
  getRegistrationConfirmation,
  registerForPublicEvent,
} from "../controllers/publicController.js";

const router = Router();

router.get("/events/:slug", getPublicEventBySlug);
router.post("/events/:slug/register", registerForPublicEvent);
router.get("/registrations/:code", getRegistrationConfirmation);

export default router;
