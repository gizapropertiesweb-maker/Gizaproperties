import mongoose from "mongoose";

const propertySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    city: { type: String, default: "Kigali", trim: true },
    status: { type: String, enum: ["For sale", "For rent"], default: "For sale" },
    price: { type: String, trim: true, default: "On request" },
    bedrooms: { type: Number, min: 0, max: 100 },
    bathrooms: { type: Number, min: 0, max: 100 },
    areaSqm: { type: Number, min: 0, max: 1000000 },
    neighborhoodAmenities: {
      type: [{ type: String, trim: true, maxlength: 100 }],
      default: [],
      validate: {
        validator: (amenities) => amenities.length <= 20,
        message: "A property can have at most 20 neighborhood amenities.",
      },
    },
    floorPlanUrl: { type: String, trim: true, default: "" },
    imageUrl: { type: String, trim: true, default: "" },
    imageAlt: { type: String, trim: true, default: "" },
    galleryImages: {
      type: [{ type: String, trim: true }],
      default: [],
      validate: {
        validator: (images) => images.length <= 12,
        message: "A property can have at most 12 gallery images.",
      },
    },
    published: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("Property", propertySchema);
