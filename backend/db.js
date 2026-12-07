import mongoose from "mongoose";

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn("MONGODB_URI is not set; the API will run without database-backed listings.");
    return false;
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB.");
  return true;
}
