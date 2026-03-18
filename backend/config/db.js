const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("MONGO_URI is not defined. Please update your .env file.");
  }

  try {
    mongoose.set("strictQuery", true);
    await mongoose.connect(uri, {
      dbName: process.env.MONGO_DB_NAME || undefined,
    });
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection error", error.message);
    throw error;
  }
};

module.exports = connectDB;
