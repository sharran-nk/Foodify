import mongoose from "mongoose";

// Cache database connection promise across Lambda warm invocations
let cachedConnection = null;

export const connectDB = async () => {
  // If already connected, return cached connection
  if (mongoose.connection.readyState >= 1) {
    return mongoose.connection;
  }

  if (!cachedConnection) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      console.warn("MONGODB_URI is not defined in environment variables.");
      return null;
    }

    cachedConnection = mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    }).then((m) => {
      console.log("DB connected");
      return m;
    }).catch((error) => {
      cachedConnection = null; // Reset so subsequent requests can retry
      console.error("DB ERROR:", error);
      throw error;
    });
  }

  try {
    await cachedConnection;
    return mongoose.connection;
  } catch (err) {
    cachedConnection = null;
    throw err;
  }
};
