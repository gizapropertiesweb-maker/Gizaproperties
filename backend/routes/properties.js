import { Router } from "express";
import mongoose from "mongoose";
import Property from "../models/Property.js";

const router = Router();

router.get("/:id", async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ error: "Invalid property ID." });
  }

  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ error: "Property listings are temporarily unavailable." });
  }

  const property = await Property.findOne({
    _id: request.params.id,
    published: true,
  }).lean();

  if (!property) {
    return response.status(404).json({ error: "This property is not available." });
  }

  return response.json({ property });
});

router.get("/", async (_request, response) => {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ error: "Property listings are temporarily unavailable." });
  }

  const properties = await Property.find({ published: true })
    .sort({ featured: -1, updatedAt: -1 })
    .limit(60)
    .lean();

  return response.json({ properties });
});

export default router;
