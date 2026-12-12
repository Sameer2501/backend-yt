import {v2 as cloudinary} from 'cloudinary';
import fs from 'fs';
import dotnev from 'dotenv';
dotnev.config();
cloudinary.config({ 
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
  api_key: process.env.CLOUDINARY_API_KEY, 
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary=async(localFilePath)=>{
    try{
        if(!localFilePath) return null;
        const result=await cloudinary.uploader.upload(localFilePath,{
            resource_type:"auto"
        })
        //file has been succeessfull y uploaded on cloudinary, now we can remove the file from local storage
        console.log("file uploaded on cloudinary",result.url);
        return result;
    }
    catch(err){
        fs.unlinkSync(localFilePath);
        //remove the file from local storage if there is an error while uploading on cloudinary

    }
}
export default uploadOnCloudinary;