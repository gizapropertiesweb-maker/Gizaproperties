import { Router } from "express";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import multer from "multer";
import Inquiry from "../models/Inquiry.js";
import Property from "../models/Property.js";
import { isRequestOriginAllowed } from "../origin.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({ error: "Too many sign-in attempts. Try again in 15 minutes." });
  },
});
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 6 },
  fileFilter: (_request, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      const error = new Error("Choose JPEG, PNG, or WebP images.");
      error.status = 400;
      return callback(error);
    }
    return callback(null, true);
  },
});
const acceptedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxGalleryImages = 12;
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

function isValidImageFile(file) {
  const { buffer, mimetype } = file;
  if (mimetype === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === "image/png") {
    return buffer.length >= 8
      && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mimetype === "image/webp") {
    return buffer.length >= 12
      && buffer.toString("ascii", 0, 4) === "RIFF"
      && buffer.toString("ascii", 8, 12) === "WEBP";
  }
  return false;
}

async function uploadToImgBB(file) {
  const body = new FormData();
  body.set("image", file.buffer.toString("base64"));
  const endpoint = new URL("https://api.imgbb.com/1/upload");
  endpoint.searchParams.set("key", process.env.IMGBB_API_KEY);

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    const error = new Error("Could not reach ImgBB. Check your internet connection and try again.");
    error.status = 502;
    throw error;
  }

  let result;
  try {
    result = await response.json();
  } catch {
    const error = new Error("ImgBB returned an unreadable response. Please try again.");
    error.status = 502;
    throw error;
  }

  if (!response.ok || !result.success || typeof result.data?.display_url !== "string") {
    console.error("ImgBB upload failed:", result.error?.message || response.statusText);
    const error = new Error("ImgBB could not upload this image. Check the API key and try again.");
    error.status = 502;
    throw error;
  }

  const imageUrl = new URL(result.data.display_url);
  if (imageUrl.protocol !== "https:") {
    const error = new Error("ImgBB returned an insecure image URL.");
    error.status = 502;
    throw error;
  }
  return imageUrl.toString();
}

function adminIsConfigured() {
  return Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD && process.env.SESSION_SECRET);
}

function createAdminToken() {
  const payload = Buffer.from(JSON.stringify({
    admin: process.env.ADMIN_USERNAME,
    expiresAt: Date.now() + 8 * 60 * 60 * 1000,
  })).toString("base64url");
  const signature = createHmac("sha256", process.env.SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function verifyAdminToken(request) {
  const authorization = request.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return false;

  const token = authorization.slice(7);
  const separator = token.lastIndexOf(".");
  if (separator < 1) return false;

  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expectedSignature = createHmac("sha256", process.env.SESSION_SECRET)
    .update(payload)
    .digest("base64url");

  const supplied = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return false;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.admin === process.env.ADMIN_USERNAME
      && Number.isFinite(data.expiresAt)
      && data.expiresAt > Date.now();
  } catch {
    return false;
  }
}

function adminAuthenticated(request) {
  return request.session?.admin === process.env.ADMIN_USERNAME || verifyAdminToken(request);
}

function requireAdmin(request, response, next) {
  if (!adminIsConfigured()) {
    return response.status(503).json({ error: "Admin sign-in is not configured on the server." });
  }

  if (!adminAuthenticated(request)) {
    return response.status(401).json({ error: "Please sign in to manage properties." });
  }

  return next();
}

function requireDatabase(_request, response, next) {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ error: "MongoDB is not connected. Property changes are unavailable." });
  }

  return next();
}

function requireSameOrigin(request, response, next) {
  if (!isRequestOriginAllowed(request)) {
    return response.status(403).json({ error: "Request origin is not allowed." });
  }

  return next();
}

function passwordMatches(password) {
  const salt = `giza-properties-admin:${process.env.ADMIN_USERNAME}`;
  const supplied = scryptSync(password, salt, 64);
  const expected = scryptSync(process.env.ADMIN_PASSWORD, salt, 64);
  return timingSafeEqual(supplied, expected);
}

function normalizeProperty(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    const error = new Error("Provide property details.");
    error.status = 400;
    throw error;
  }

  const stringFields = [
    "title",
    "location",
    "city",
    "status",
    "price",
    "imageUrl",
    "imageAlt",
  ];
  for (const field of stringFields) {
    if (body[field] !== undefined && typeof body[field] !== "string") {
      const error = new Error(`${field} must be text.`);
      error.status = 400;
      throw error;
    }
  }

  if (!body.title?.trim() || !body.location?.trim()) {
    const error = new Error("Title and location are required.");
    error.status = 400;
    throw error;
  }

  if (body.status !== undefined && !["For sale", "For rent"].includes(body.status)) {
    const error = new Error("Status must be For sale or For rent.");
    error.status = 400;
    throw error;
  }

  for (const field of ["published", "featured"]) {
    if (body[field] !== undefined && typeof body[field] !== "boolean") {
      const error = new Error(`${field} must be true or false.`);
      error.status = 400;
      throw error;
    }
  }

  const numericFields = ["bedrooms", "bathrooms", "areaSqm"];
  const propertyNumbers = {};
  for (const field of numericFields) {
    if (body[field] === undefined || (typeof body[field] === "string" && !body[field].trim())) continue;
    if (typeof body[field] !== "number" && typeof body[field] !== "string") {
      const error = new Error(`${field} must be a number.`);
      error.status = 400;
      throw error;
    }
    const value = Number(body[field]);
    const isCount = field === "bedrooms" || field === "bathrooms";
    const minimum = 0;
    const maximum = isCount ? 100 : 1000000;
    if (
      !Number.isFinite(value)
      || value < minimum
      || value > maximum
      || (isCount && !Number.isInteger(value))
    ) {
      const error = new Error(`${field} must be a valid ${isCount ? "whole number" : "area"}.`);
      error.status = 400;
      throw error;
    }
    propertyNumbers[field] = value;
  }

  if (body.imageUrl?.trim()) {
    let imageUrl;
    try {
      imageUrl = new URL(body.imageUrl.trim());
    } catch {
      const error = new Error("Image URL must be a valid HTTPS URL.");
      error.status = 400;
      throw error;
    }

    if (imageUrl.protocol !== "https:") {
      const error = new Error("Image URL must use HTTPS.");
      error.status = 400;
      throw error;
    }
  }

  if (body.galleryImages !== undefined) {
    if (!Array.isArray(body.galleryImages) || body.galleryImages.length > maxGalleryImages) {
      const error = new Error(`Choose no more than ${maxGalleryImages} gallery images.`);
      error.status = 400;
      throw error;
    }
    for (const imageUrl of body.galleryImages) {
      if (typeof imageUrl !== "string") {
        const error = new Error("Every gallery image must be a URL.");
        error.status = 400;
        throw error;
      }
      let parsedUrl;
      try {
        parsedUrl = new URL(imageUrl);
      } catch {
        const error = new Error("Every gallery image must have a valid HTTPS URL.");
        error.status = 400;
        throw error;
      }
      if (parsedUrl.protocol !== "https:") {
        const error = new Error("Every gallery image must have a valid HTTPS URL.");
        error.status = 400;
        throw error;
      }
    }
  }

  return {
    title: body.title.trim(),
    location: body.location.trim(),
    city: body.city?.trim() || "Kigali",
    status: body.status || "For sale",
    price: body.price?.trim() || "On request",
    ...propertyNumbers,
    imageUrl: body.imageUrl?.trim() || "",
    imageAlt: body.imageAlt?.trim() || "",
    galleryImages: body.galleryImages || [],
    published: body.published === true,
    featured: body.featured === true,
  };
}

router.get("/session", (request, response) => {
  return response.json({
    configured: adminIsConfigured(),
    authenticated: adminIsConfigured() && adminAuthenticated(request),
    imageUploadsConfigured: Boolean(process.env.IMGBB_API_KEY),
  });
});

router.post("/login", requireSameOrigin, loginLimiter, (request, response) => {
  if (!adminIsConfigured()) {
    return response.status(503).json({ error: "Set ADMIN_USERNAME and ADMIN_PASSWORD in the server .env file." });
  }

  const { username, password } = request.body || {};
  if (
    typeof username !== "string"
    || typeof password !== "string"
    || username !== process.env.ADMIN_USERNAME
    || !passwordMatches(password)
  ) {
    return response.status(401).json({ error: "The username or password is incorrect." });
  }

  request.session = { admin: process.env.ADMIN_USERNAME };
  return response.json({ authenticated: true, token: createAdminToken() });
});

router.post("/logout", requireSameOrigin, requireAdmin, (request, response) => {
  request.session = null;
  return response.json({ authenticated: false });
});

router.post(
  "/images",
  requireSameOrigin,
  requireAdmin,
  uploadLimiter,
  (request, response, next) => {
    if (!process.env.IMGBB_API_KEY) {
      return response.status(503).json({ error: "Set IMGBB_API_KEY in the server .env file to upload images." });
    }
    return next();
  },
  imageUpload.array("images", 6),
  async (request, response) => {
    const files = request.files || [];
    if (files.length === 0) {
      return response.status(400).json({ error: "Choose at least one image to upload." });
    }

    if (files.some((file) => !acceptedImageTypes.has(file.mimetype) || !isValidImageFile(file))) {
      return response.status(400).json({ error: "One or more files are not valid JPEG, PNG, or WebP images." });
    }

    const urls = [];
    for (const file of files) {
      urls.push(await uploadToImgBB(file));
    }

    return response.status(201).json({ urls });
  },
);

router.get("/properties", requireAdmin, requireDatabase, async (_request, response) => {
  const properties = await Property.find()
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();

  return response.json({ properties });
});

router.get("/inquiries", requireAdmin, requireDatabase, async (_request, response) => {
  const inquiries = await Inquiry.find()
    .populate("propertyId", "title location city price status imageUrl")
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  return response.json({
    inquiries: inquiries.map((inquiry) => ({
      ...inquiry,
      status: inquiry.status === "Closed" ? "Completed" : inquiry.status,
    })),
  });
});

router.patch("/inquiries/:id", requireSameOrigin, requireAdmin, requireDatabase, async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ error: "Invalid inquiry ID." });
  }

  const { status } = request.body || {};
  if (!["New", "Contacted", "Viewing Scheduled", "Completed", "Cancelled"].includes(status)) {
    return response.status(400).json({ error: "Choose a valid inquiry status." });
  }

  const inquiry = await Inquiry.findByIdAndUpdate(
    request.params.id,
    { status },
    { new: true, runValidators: true },
  ).populate("propertyId", "title location city price status imageUrl");
  if (!inquiry) {
    return response.status(404).json({ error: "Inquiry not found." });
  }

  return response.json({ inquiry });
});

router.delete("/inquiries/:id", requireSameOrigin, requireAdmin, requireDatabase, async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ error: "Invalid inquiry ID." });
  }

  const inquiry = await Inquiry.findByIdAndDelete(request.params.id);
  if (!inquiry) {
    return response.status(404).json({ error: "Inquiry not found." });
  }

  return response.status(204).end();
});

router.post("/properties", requireSameOrigin, requireAdmin, requireDatabase, async (request, response) => {
  const property = await Property.create(normalizeProperty(request.body));
  return response.status(201).json({ property });
});

router.put("/properties/:id", requireSameOrigin, requireAdmin, requireDatabase, async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ error: "Invalid property ID." });
  }

  const property = await Property.findByIdAndUpdate(
    request.params.id,
    normalizeProperty(request.body),
    { new: true, runValidators: true },
  );

  if (!property) {
    return response.status(404).json({ error: "Property not found." });
  }

  return response.json({ property });
});

router.delete("/properties/:id", requireSameOrigin, requireAdmin, requireDatabase, async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ error: "Invalid property ID." });
  }

  const property = await Property.findByIdAndDelete(request.params.id);
  if (!property) {
    return response.status(404).json({ error: "Property not found." });
  }

  return response.status(204).end();
});

export default router;
