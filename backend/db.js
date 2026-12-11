import mongoose from "mongoose";

const connectionOptions = {
  connectTimeoutMS: 10_000,
  serverSelectionTimeoutMS: 10_000,
};
const retryIntervalMs = 5_000;
const maxRetryIntervalMs = 60_000;
let reconnectTask;

function redactCredentials(value) {
  return value.replace(/(mongodb(?:\+srv)?:\/\/)[^/\s@]+@/gi, "$1[REDACTED]@");
}

function logConnectionError(error) {
  const name = error?.name || "Error";
  const code = error?.code ? `, code ${error.code}` : "";
  const message = error?.message ? redactCredentials(error.message) : "No error message provided.";
  console.error(`MongoDB connection failed (${name}${code}): ${message}`);

  const servers = error?.reason?.servers;
  if (servers && typeof servers.values === "function") {
    for (const server of servers.values()) {
      if (server.error?.message) {
        console.error(`MongoDB server ${server.address}: ${redactCredentials(server.error.message)}`);
      }
    }
  }
}

export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error("MONGODB_URI is not set; database-backed API operations will remain unavailable.");
    return false;
  }

  try {
    await mongoose.connect(uri, connectionOptions);
    console.log("Connected to MongoDB.");
    return true;
  } catch (error) {
    logConnectionError(error);
    return false;
  }
}

export function reconnectToDatabase() {
  if (reconnectTask || !process.env.MONGODB_URI) {
    return reconnectTask;
  }

  reconnectTask = (async () => {
    let delayMs = retryIntervalMs;
    while (mongoose.connection.readyState !== 1) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      if (await connectToDatabase()) {
        return;
      }
      delayMs = Math.min(delayMs * 2, maxRetryIntervalMs);
    }
  })().finally(() => {
    reconnectTask = undefined;
  });

  return reconnectTask;
}
