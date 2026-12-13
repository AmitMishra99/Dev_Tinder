const express = require("express");
const upload = require("../middlewares/multer.auth.js");

const profileRouter = express.Router();

const {
  getProfile,
  editProfile,
} = require("../controllers/profile.controller.js");

profileRouter.get("/", getProfile);
profileRouter.patch("/edit", upload.single("image"), editProfile);

module.exports = profileRouter;
