import { asyncHandler } from "../utils/asyncHandler.js";
import ApiError from "../utils/apiError.js";
import { User } from "../models/user.model.js";
import { apiResponse } from "../utils/apiResponse.js";
import uploadOnCloudinary from "../utils/cloudinary.js";
import jwt from "jsonwebtoken";
import mongoose from 'mongoose'

//separate method for access token and refresh token generation
const generateAccessAndRefreshToken = async (userId) => {
  try {
    const user = await User.findById(userId);
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    return { accessToken, refreshToken };
  } catch (err) {
    throw new ApiError("Token generation failed", 500);
  }
};
export const registerUser = asyncHandler(async (req, res) => {
  //get details from frontend
  const { username, email, password, fullname, avatar, coverImage } = req.body;
  //validation -not empty
  if (!username || !email || !password || !fullname) {
    throw new ApiError("All fields are required", 400);
  }
  const userExisted = await User.findOne({
    $or: [{ username }, { email }],
  });
  if (userExisted) {
    throw new ApiError("User already existed", 409);
  }

  //upload image to cloudinary
  const avatarLocalPath = req.files?.avatar[0]?.path;
  const coverImageLocalPath = req.files?.coverImage[0]?.path;
  if (!avatarLocalPath) {
    throw new ApiError("Avatar is required", 400);
  }
  const avatarFile = await uploadOnCloudinary(avatarLocalPath);
  const coverImageFile = await uploadOnCloudinary(coverImageLocalPath);
  if (!avatarFile) {
    throw new ApiError("Avatar upload failed", 500);
  }

  //create user object-create entry in db
  const user = await User.create({
    fullname,
    username,
    email,
    password,
    avatar: avatarFile.url,
    coverImage: coverImageFile?.url || null,
  });
  //remove password and refresh token from response
  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken",
  );
  //check for user creation success and send response
  if (!createdUser) {
    throw new ApiError("User creation failed", 500);
  }
  return res
    .status(201)
    .json(new apiResponse(200, createdUser, "User created successfully"));
});
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password, username } = req.body;
  if (!username && !email) {
    throw new ApiError("Username or email is required", 400);
  }
  const user = await User.findOne({
    $or: [{ username }, { email }],
  });
  if (!user) {
    throw new ApiError("User not found", 404);
  }
  const validPass = await user.isPasswordCorrect(password);
  if (!validPass) {
    throw new ApiError("Invalid password", 401);
  }
  const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
    user._id,
  );
  const loggedInUser = await User.findById(user._id).select(
    "-password -refreshToken",
  );
  const options = {
    httpOnly: true,
    secure: true,
  };
  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
      new apiResponse(
        200,
        {
          user: loggedInUser,
          accessToken,
          refreshToken,
        },
        "Login successful",
      ),
    );
});
export const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        refreshToken: undefined,
      },
    },
    { new: true },
  );
  const options = {
    httpOnly: true,
    secure: true,
  };
  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new apiResponse(200, null, "Logout successful"));
});
export const refreshTokenAccess = asyncHandler(async (req, res) => {
  const incomingRefreshToken =
    req.cookies?.refreshToken || req.body.refreshToken;
  if (!incomingRefreshToken) {
    throw new ApiError("Refresh token is required", 400);
  }
  try {
    const decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET,
    );

    //find user fro db via decoded token
    const user = await User.findById(decodedToken._id);
    if (!user) {
      throw new ApiError("User not found", 404);
    }
    //check if incoming refresh token matches the one in db
    if (incomingRefreshToken !== user.refreshToken) {
      throw new ApiError("Invalid refresh token", 401);
    }

    //generate new access token and refresh token
    const options = {
      httpOnly: true,
      secure: true,
    };
    const { accessToken, refreshToken: newRefreshToken } =
      await generateAccessAndRefreshToken(user._id);
    return res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", newRefreshToken, options)
      .json(
        new apiResponse(
          200,
          {
            accessToken,
            newRefreshToken,
          },
          "Token refreshed successfully",
        ),
      );
  } catch (err) {
    throw new ApiError("Invalid refresh token", 401);
  }
});
export const changeCurrPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  //to find user we have implemented middleware
  const user = await User.findById(req.user?._id);
  const isPasswordCorrect = await user.isPasswordCorrect(currentPassword);
  if (!isPasswordCorrect) {
    throw new ApiError("Invalid Password", 400);
  }
  user.password = newPassword;

  await user.save({ validateBeforeSave: false });
  return res.status(200).json(new apiResponse(200, {}, "Password changed"));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new apiResponse(200, "cuurent user fetched suucessfully", req.user));
});
export const updateAccount = asyncHandler(async (req, res) => {
  const { fullname, email } = req.body;
  if (!fullname || !email) {
    throw new ApiError(400, "All fields are required");
  }
  const user = await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
        fullname: fullname,
        email: email,
      },
    },
    { new: true },
  ).select("-password");
  return res
    .status(200)
    .json(new apiResponse(200, "Account details are updated", user));
});
export const updateUserCoverImage = asyncHandler(async (req, res) => {
  //find path from req.files
  const coverImageLocalPath = req.files?.path;
  if (!coverImageLocalPath) {
    throw new ApiError("cover file is missing", 400);
  }
  const coverImage = await uploadOnCloudinary(coverImageLocalPath);
  if (!coverImage.url) {
    throw new ApiError("error while cover uploading", 400);
  }
  const updatedCoverImageUser = await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
        coverImage: coverImage.url,
      },
    },
    { new: true },
  ).select("-password");
  return res
    .status(200)
    .json(
      new apiResponse(
        200,
        "coverImage successsFully changed",
        updatedCoverImageUser,
      ),
    );
});
export const updateAvatar = asyncHandler(async (req, res) => {
  //find path from req.files
  const avatarLocalPath = req.files?.path;
  if (!avatarLocalPath) {
    throw new ApiError("Avatar file is missing", 400);
  }
  const avatar = await uploadOnCloudinary(avatarLocalPath);
  if (!avatar.url) {
    throw new ApiError("error while avatar uploading", 400);
  }
  const updatedAvatarUser = await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
        avatar: avatar.url,
      },
    },
    { new: true },
  ).select("-password");
  return res
    .status(200)
    .json(
      new apiResponse(200, "Avatar successsFully changes", updatedAvatarUser),
    );
});
//subscrivber count of perticular user
export const getUserChannelProfile = asyncHandler(async (req, res) => {
  const { username } = req.params;
  if (!username?.trim()) {
    throw new ApiError("username is required", 400);
  }
  const channel = await User.aggregate([
    {
      $match: {
        username: username,
      },
    },
    {
      // subscrivber count of perticular user
      $lookup: {
        from: "subscriptions",
        localField: "_id",
        foreignField: "channel",
        as: "subscribers",
      },
    },
    //how many channel a user have subscribed
    {
      $lookup: {
        from: "subscriptions",
        localField: "_id",
        foreignField: "subscriber",
        as: "subscribedTo",
      },
    },
    {
      $addFields: {
        subscribersCount: {
          $size: "$subscribers",
        },
        channelSubscribedToCount: {
          $size: "$subscribedTo",
        },
        isSubscribed: {
          $cond: {
            if: { $in: [req.user?._id, "$subscribers.subscriber"] },
            then: true,
            else: false,
          },
        },
      },
    },
    {
        $project:{
            fullname:1,
            username:1,
            subscribersCount:1,
            channelSubscribedToCount:1,
            isSubscribed:1,
            avatar:1,
            coverImage:1,
            email:1
        }
    }
  ]);
  if(!channel?.length){
    throw new ApiError(404,"channel does not exist");
  }
  return res.status(200).json( new apiResponse(
    200,"Data fetched",channel[0]
  ))

});
export const getWatchHistory = asyncHandler(async (req, res) => {
  const user = await User.aggregate([
    {
      $match: {
        _id: req.user._id,
      },
    },
    {
      $lookup: {
        from: "videos",
        localField: "watchHistory",
        foreignField: "_id",
        as: "watchHistory",
        pipeline: [
          {
            $lookup: {
              from: "users",
              localField: "owner",
              foreignField: "_id",
              as: "owner",
              pipeline: [
                {
                  $project: {
                    fullname: 1,
                    username: 1,
                    avatar: 1,
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ]);

  if (!user.length) {
    throw new ApiError(404, "User not found");
  }

  return res.status(200).json(
    new apiResponse(200, "Data fetched", user[0].watchHistory),
  );
});