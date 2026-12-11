import "dotenv/config";
import express from "express";
import cookieSession from "cookie-session";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectToDatabase, reconnectToDatabase } from "./db.js";
import adminRouter from "./routes/admin.js";
import inquiriesRouter from "./routes/inquiries.js";
import propertiesRouter from "./routes/properties.js";
import { getAllowedOrigins, isRequestOriginAllowed } from "./origin.js";

const app = express();
const port = Number(process.env.PORT) || 5000;
const sessionSecret = process.env.SESSION_SECRET || randomBytes(32).toString("hex");
const backendRoot = path.dirname(fileURLToPath(import.meta.url));
const clientBuild = path.resolve(backendRoot, "../frontend/dist");

app.disable("x-powered-by");
app.use((request, response, next) => {
  const origin = request.get("origin");
  if (origin && getAllowedOrigins(request).has(origin)) {
    response.set("Access-Control-Allow-Origin", origin);
    response.set("Vary", "Origin");
    response.set("Access-Control-Allow-Credentials", "true");
  }

  if (request.method === "OPTIONS") {
    if (!isRequestOriginAllowed(request)) {
      return response.status(403).json({ error: "Request origin is not allowed." });
    }
    response.set("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
    response.set("Access-Control-Allow-Headers", "Content-Type,Authorization");
    return response.sendStatus(204);
  }

  return next();
});
app.use(express.json({ limit: "100kb" }));
app.use(cookieSession({
  name: "giza.admin",
  keys: [sessionSecret],
  maxAge: 8 * 60 * 60 * 1000,
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "strict",
  secure: process.env.NODE_ENV === "production",
}));

app.get("/api/health", (_request, response) => {
  const databaseConnected = mongoose.connection.readyState === 1;
  return response
    .status(databaseConnected ? 200 : 503)
    .json({ api: "ok", database: databaseConnected ? "connected" : "disconnected" });
});

app.use("/api/properties", propertiesRouter);
app.use("/api/inquiries", inquiriesRouter);
app.use("/api/admin", adminRouter);
app.use("/api", (_request, response) => {
  response.status(404).json({ error: "API endpoint not found." });
});

if (process.env.NODE_ENV === "production") {
  app.use(express.static(clientBuild));
  app.get("/{*path}", (_request, response, next) => {
    response.sendFile(path.join(clientBuild, "index.html"), (error) => {
      if (error) next(error);
    });
  });
}

app.use((error, _request, response, _next) => {
  console.error(error);
  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return response.status(status).json({
      error: status === 413
        ? "Each image must be 8 MB or smaller."
        : "Upload no more than 6 images at a time.",
    });
  }
  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 600) {
    return response.status(error.status).json({ error: error.message });
  }
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    return response.status(400).json({ error: "Property details are invalid." });
  }
  response.status(500).json({ error: "An unexpected server error occurred." });
});

async function startServer() {
  if (process.env.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET must be set in production.");
  }

  const databaseConnected = await connectToDatabase();
  if (!databaseConnected && process.env.MONGODB_URI) {
    void reconnectToDatabase();
  }

  mongoose.connection.on("disconnected", () => {
    if (process.env.MONGODB_URI) {
      console.warn("MongoDB disconnected; attempting to reconnect with backoff.");
      void reconnectToDatabase();
    }
  });

  await new Promise((resolve, reject) => {
    const server = app.listen(port, "0.0.0.0", resolve);
    server.once("error", reject);
  });
  console.log(`Giza Properties API listening on 0.0.0.0:${port}.`);
}

startServer().catch((error) => {
  console.error("Failed to start the Giza Properties API:", error);
  process.exitCode = 1;
});
