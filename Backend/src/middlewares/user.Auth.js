const jwt = require("jsonwebtoken");
const User = require("../models/user.model.js");

const userAuth = async (req, res, next) => {
  try {
    const { token } = req.cookies;

    if (!token) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized access",
      });
    }

    const decodedObj = jwt.verify(
      token,
      process.env.JWT_SECRET || "dev_tinder_secret",
    );
    const { _id } = decodedObj;

    const user = await User.findById(_id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    if (
      err.name === "MongooseError" ||
      err.name === "MongoNetworkError" ||
      err.name === "MongoServerSelectionError" ||
      err.message?.includes("buffering timed out")
    ) {
      return next(err);
    }

    console.error("Authentication middleware error:", err.message);

    return res.status(401).json({
      success: false,
      error: "Invalid or expired token",
    });
  }
};

module.exports = { userAuth };
