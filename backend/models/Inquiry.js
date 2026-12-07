import mongoose from "mongoose";

const inquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, trim: true, default: "", maxlength: 30 },
    email: { type: String, trim: true, lowercase: true, default: "", maxlength: 254 },
    topic: {
      type: String,
      required: true,
      enum: [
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
      ],
    },
    message: { type: String, trim: true, default: "", maxlength: 5000 },
    propertyId: { type: mongoose.Schema.Types.ObjectId, ref: "Property", default: null },
    propertyTitle: { type: String, trim: true, default: "", maxlength: 120 },
    propertyLocation: { type: String, trim: true, default: "", maxlength: 180 },
    propertyPrice: { type: String, trim: true, default: "", maxlength: 60 },
    propertyStatus: { type: String, enum: ["", "For sale", "For rent"], default: "" },
    propertyImageUrl: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["New", "Contacted", "Viewing Scheduled", "Completed", "Cancelled", "Closed"],
      default: "New",
    },
  },
  { timestamps: true },
);

inquirySchema.index({ status: 1, createdAt: -1 });
inquirySchema.index({ propertyId: 1, createdAt: -1 });

export default mongoose.model("Inquiry", inquirySchema);
