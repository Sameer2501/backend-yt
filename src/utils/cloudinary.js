
import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary = async (localFilePath) => {
    try {
        if (!localFilePath) {
            console.log("No local file path provided");
            return null;
        }
        const result = await cloudinary.uploader.upload(
            localFilePath,
            {
                resource_type: "auto"
            }
        );

        console.log("UPLOAD SUCCESS:", result.secure_url);

        fs.unlinkSync(localFilePath);

        return result;

    } catch (err) {
        console.log("========== UPLOAD FAILED ==========");
        console.log("Error name:", err.name);
        console.log("Error message:", err.message);
        console.log("HTTP code:", err.http_code);
        console.log("Error response:", err.response);
        console.log("Response headers:", err.response?.headers);
        console.dir(err, { depth: 5 });

        // Keep the local file while debugging.
        return null;
    }
};
export default uploadOnCloudinary;