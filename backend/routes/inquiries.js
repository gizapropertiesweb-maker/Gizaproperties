import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import Inquiry from "../models/Inquiry.js";
import Property from "../models/Property.js";

const router = Router();
const inquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({ error: "Too many messages. Please try again later." });
  },
});
const inquiryTopics = new Set([
  "Schedule a property viewing",
  "Ask about the price",
  "Request more photos or videos",
  "Request more information",
  "Discuss payment or rental terms",
  "Other",
  "Finding a home",
  "Buying a property",
  "Renting a property",
  "Property investment",
  "Something else",
]);
const propertyInquiryTopics = new Set([
  "Schedule a property viewing",
  "Ask about the price",
  "Request more photos or videos",
  "Request more information",
  "Discuss payment or rental terms",
  "Other",
]);
const controlCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function cleanText(value) {
  return value.replace(controlCharacters, "").trim();
}

function isAllowedOrigin(request) {
  const origin = request.get("origin");
  if (!origin) return false;

  const configuredOrigins = process.env.CLIENT_ORIGIN;
  const allowedOrigins = configuredOrigins
    ? configuredOrigins.split(",")
      .map((value) => value.trim())
      .filter(Boolean)
      .map((value) => new URL(value).origin)
    : process.env.NODE_ENV === "production"
      ? [`${request.protocol}://${request.get("host")}`]
      : ["http://localhost:5173", "http://127.0.0.1:5173"];

  return allowedOrigins.includes(origin);
}

router.post("/", inquiryLimiter, async (request, response) => {
  if (!isAllowedOrigin(request)) {
    return response.status(403).json({ error: "Request origin is not allowed." });
  }

  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ error: "Messages cannot be submitted right now. Please try again later." });
  }

  const { name, phone, email, topic, message, propertyId, company } = request.body || {};
  if (
    typeof name !== "string"
    || (email !== undefined && typeof email !== "string")
    || typeof topic !== "string"
    || (phone !== undefined && typeof phone !== "string")
    || (message !== undefined && typeof message !== "string")
    || (propertyId !== undefined && typeof propertyId !== "string")
    || (company !== undefined && typeof company !== "string")
  ) {
    return response.status(400).json({ error: "Complete each field before sending your message." });
  }

  if (company?.trim()) {
    return response.status(400).json({ error: "Your inquiry could not be submitted. Please review the form and try again." });
  }

  const trimmedName = cleanText(name).replace(/\s+/g, " ");
  const trimmedEmail = cleanText(email || "").toLowerCase();
  const trimmedPhone = cleanText(phone || "").replace(/\s+/g, " ");
  const trimmedMessage = cleanText(message || "");
  const isPropertyInquiry = propertyId !== undefined;
  if (
    !trimmedName
    || trimmedName.length > 120
    || trimmedEmail.length > 254
    || (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail))
    || (!isPropertyInquiry && !trimmedEmail)
    || (isPropertyInquiry && (
      !mongoose.isValidObjectId(propertyId)
      || !trimmedPhone
      || trimmedPhone.length > 30
      || !/^\+?[\d\s().-]{7,25}$/.test(trimmedPhone)
      || trimmedPhone.replace(/\D/g, "").length < 7
    ))
    || !inquiryTopics.has(topic)
    || trimmedMessage.length > 5000
    || (!isPropertyInquiry && !trimmedMessage)
    || (isPropertyInquiry && !propertyInquiryTopics.has(topic))
  ) {
    return response.status(400).json({ error: "Check your details and message, then try again." });
  }

  const inquiryData = {
    name: trimmedName,
    phone: trimmedPhone,
    email: trimmedEmail,
    topic,
    message: trimmedMessage,
  };

  if (isPropertyInquiry) {
    const property = await Property.findOne({
      _id: propertyId,
      published: true,
    }).select("title location city price status imageUrl").lean();

    if (!property) {
      return response.status(404).json({ error: "This property is no longer available for inquiries." });
    }

    inquiryData.propertyId = property._id;
    inquiryData.propertyTitle = property.title;
    inquiryData.propertyLocation = [property.location, property.city].filter(Boolean).join(", ");
    inquiryData.propertyPrice = property.price || "Price on request";
    inquiryData.propertyStatus = property.status;
    inquiryData.propertyImageUrl = property.imageUrl || "";
  }

  const inquiry = await Inquiry.create(inquiryData);

  return response.status(201).json({ submitted: true, id: inquiry.id });
});

export default router;
