import { Router } from "express";
import { getPublicEventBySlug } from "../controllers/publicController.js";

const router = Router();

router.get("/events/:slug", getPublicEventBySlug);

export default router;
