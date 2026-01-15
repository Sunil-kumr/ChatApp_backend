import mongoose from "mongoose";

let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;

  if (!process.env.MONGODB_URI) {
    console.error(" MONGODB_URI is not set");
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000, // ✅ Allow Atlas cold start
    });

    isConnected = true;
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error(" MongoDB connection failed. Retrying in 5s...");
    setTimeout(connectDB, 5000); // ✅ retry without crashing
  }
};

/* ===================== CONNECTION EVENTS ===================== */
mongoose.connection.on("connected", () => {
  console.log(" MongoDB connection established");
});

mongoose.connection.on("disconnected", () => {
  isConnected = false;
  console.warn(" MongoDB disconnected");
});

mongoose.connection.on("error", (err) => {
  console.error(" MongoDB runtime error:", err);
});

export { connectDB };
