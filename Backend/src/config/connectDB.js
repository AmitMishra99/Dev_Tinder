const mongoose = require("mongoose");

mongoose.set("bufferCommands", false);

const connectDb = async () => {
  const uri = process.env.MONGO_URL || process.env.MONGODB_URI;
  if (!uri) {
    console.warn("MongoDB not connected (MONGO_URL not set) — some features may not work");
    return;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log("DB connected successfully !!");
  } catch (error) {
    console.warn("MongoDB not connected — some features may not work:", error.message);
  }
};

module.exports = connectDb;
