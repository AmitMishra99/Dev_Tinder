const cloudinary = require("../config/clodinary");
const fs = require("fs");

const uploadOnCloudinary = async (filePath) => {
  if (!filePath) return null;

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: "public/images",
    });

    return result.secure_url;
  } catch (error) {
    console.error("Cloudinary status:", error.http_code);
    console.error("Cloudinary message:", error.message);
    console.error("Cloudinary details:", error.error);
    console.log(error);
    return null;
  } finally {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

module.exports = uploadOnCloudinary;
