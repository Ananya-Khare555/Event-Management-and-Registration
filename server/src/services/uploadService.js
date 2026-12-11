import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, "../../uploads");

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const hasCloudinaryConfig =
  env.storageProvider === "cloudinary" &&
  env.cloudinary.cloudName &&
  env.cloudinary.apiKey &&
  env.cloudinary.apiSecret;

if (hasCloudinaryConfig) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
      const err = new Error("Only JPG, PNG, WebP, or GIF images are allowed");
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

export function uploadSingleImage(fieldName) {
  return (req, res, next) => {
    upload.single(fieldName)(req, res, (err) => {
      if (!err) return next();

      if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
        return res
          .status(400)
          .json({ message: "Image size must be 5 MB or smaller" });
      }

      return res
        .status(err.statusCode || 400)
        .json({ message: err.message || "Invalid file upload" });
    });
  };
}

export function uploadEventMedia(req, res, next) {
  const handler = upload.fields([
    { name: "banner", maxCount: 1 },
    { name: "logo", maxCount: 1 },
    { name: "gallery", maxCount: 6 },
  ]);

  handler(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json({ message: "Each image must be 5 MB or smaller" });
    }

    return res
      .status(err.statusCode || 400)
      .json({ message: err.message || "Invalid media upload" });
  });
}

const ALLOWED_DOCUMENT_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const documentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_DOCUMENT_TYPES.has(file.mimetype)) {
      const err = new Error("Only PDF, JPG, PNG, or WebP files are allowed");
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

export function uploadSingleDocument(fieldName) {
  return (req, res, next) => {
    documentUpload.single(fieldName)(req, res, (err) => {
      if (!err) return next();

      if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
        return res
          .status(400)
          .json({ message: "File size must be 5 MB or smaller" });
      }

      return res
        .status(err.statusCode || 400)
        .json({ message: err.message || "Invalid file upload" });
    });
  };
}

function getExtensionFromMime(mimetype) {
  const map = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "application/pdf": ".pdf",
  };
  return map[mimetype] || ".bin";
}

export async function saveUploadedFile(file, folder = "general", resourceType = "image") {
  if (!file) return null;

  if (hasCloudinaryConfig) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `eventhub/${folder}`,
          resource_type: resourceType,
        },
        (error, uploadResult) => {
          if (error) return reject(error);
          resolve(uploadResult);
        }
      );
      stream.end(file.buffer);
    });
    return result.secure_url;
  }

  const targetDir = path.join(UPLOADS_ROOT, folder);
  fs.mkdirSync(targetDir, { recursive: true });

  const ext = getExtensionFromMime(file.mimetype);
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const fullPath = path.join(targetDir, filename);

  await fs.promises.writeFile(fullPath, file.buffer);
  return `/uploads/${folder}/${filename}`;
}

export async function saveImageFile(file, folder = "general") {
  return saveUploadedFile(file, folder, "image");
}

export async function saveDocumentFile(file, folder = "submissions") {
  return saveUploadedFile(file, folder, "auto");
}
