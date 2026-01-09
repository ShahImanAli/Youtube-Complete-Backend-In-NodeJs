import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

//access token hum user ko bhee daitay hain lakin refresh token hum db mai store karkay bhee rakhte hain
const generateAccessandRefreshToken = async (userId) => {
  try {
    //user ka document aagaya hai
    const user = await User.findById(userId);

    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    //user obj model mai refresh token add kiya hai inside refreshToken
    //refresh ko db mai save kiya hai
    user.refreshToken = refreshToken;
    //jb save karatay hai tou mongoose ky doosary model kick in hojate hai like password etc
    //iss liya hum validateBeforeSave ko false kar detay hain
    await user.save({ validateBeforeSave: false });

    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(500, "Error in generating tokens");
  }
};

const registerUser = asyncHandler(async (req, res) => {
  //get user details from frontend
  //validation - not empty
  //check if user already exists
  //check for images , avatar
  //upload them to cloudinary , avatar
  //create user object , create entry in db
  //remove password and refresh token from response
  //check for user creation
  //return response

  //firstly get user details from frontend
  //form sy yah kisi json sy data aaraha hai tou woh aapko req.body mein mil jayega
  //url sy aisay nhi laitay hai
  const { fullName, email, username, password } = req.body;
  
  // console.log("email: ", email);

  //user validation

  if (
    [fullName, email, username, password].some((field) => {
      field?.trim() === "";
    })
  ) {
    throw new ApiError("All fields are required", 400);
  }

  //check if user already exists

  const existedUser = await User.findOne({
    $or: [{ email }, { username }],
  });

  if (existedUser) {
    throw new ApiError(409, "User`s email or username already exists");
  }

  //check for images , avatar

  //we are naming avatar b/c we have given the name 'avatar' in  middleware in user.routes files
  //we will use req.files instead of req.body b/c multer has given access of files through req.files
  //first property mai aik obj hota jisko path kehte hain jisme file ka path hota hai

  //console.log("req.files: ", req.files);

  //avatar path
  const avatarLocalPath = req.files?.avatar?.[0]?.path;

  //cover image path
  // const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

  //cover image path
  let coverImageLocalPath;
  if (
    req.files &&
    Array.isArray(req.files.coverImage) &&
    req.files.coverImage.length > 0
  ) {
    coverImageLocalPath = req.files.coverImage[0].path;
  }

  if (!avatarLocalPath) {
    throw new ApiError(400, "Avatar file is required");
  }

  //upload them to cloudinary , avatar

  const avatar = await uploadOnCloudinary(avatarLocalPath);

  const coverImage = await uploadOnCloudinary(coverImageLocalPath);

  //check if avatar upload successful otherwise it will blow up the db as avatar is required field
  if (!avatar) {
    throw new ApiError(500, "Avatar file is required");
  }

  //create user object -> create entry in db

  const user = await User.create({
    fullName,
    avatar: avatar.url, //humay srif url chahiye aur hum cloudinary mai poora response return kar rahe hai iss liya srif url extract kiya hai .url sy kyun ky hum db srif url store kare gaye
    coverImage: coverImage?.url || "",
    email,
    username: username.toLowerCase(),
    password,
  });

  //check for user creation

  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );
  //in .select we add the fields that we want to select but in our case we want to exclude
  // some fields so we add - before field name

  //agar user mil gaya from user._id tou kuch nhi karna warna error throw karna

  if (!createdUser) {
    throw new ApiError(500, "Something went wrong while creating user");
  }

  //return response
  return res
    .status(201)
    .json(new ApiResponse(200, createdUser, "User registered successfully"));

  //we passed 200 , createdUser and user registered successfully to ApiResponse class
  //b/c ApiResponse class mai yeh 3 parameters hain constructor ke andar as statusCode, data, message
});

const loginUser = asyncHandler(async (req, res) => {
  //req body -> data
  //user name , email
  //find the user
  //password check
  //access token , refresh token
  //send cookies
  //return response

  const { username, email, password } = req.body;

  if (!username && !email) {
    throw new ApiError(400, "username and email are required");
  }

  // if (!(username || email)) {
  //   throw new ApiError(400, "username or email is required");

  // }

  const user = await User.findOne({
    $or: [{ email }, { username }],
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isPasswordValid = await user.isPasswordCorrect(password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid password");
  }

  const { accessToken, refreshToken } = await generateAccessandRefreshToken(
    user._id
  );

  const loggedInUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  //send cookies

  //by default koi bhee modify kar sakta hai cookies ko
  //lakin httpOnly true and secure true karne sy srif server sy modifiable hoti hai
  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
      new ApiResponse(
        200,
        { user: loggedInUser, accessToken, refreshToken },

        "User logged in successfully"
      )
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        refreshToken: undefined,  //also use $unset : { refreshToken: 1}
      },
    },
    {
      new: true, //return mai jo response mile woh new updated value hoogee
    }
  );

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User logged out successfully"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
  //user apna refresh token bhejta hai woh access kiya hai hum ny in incomingRefreshToken variable mai
  const incomingRefreshToken =
    req.cookies.refreshToken || req.body.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, "unauthorized request");
  }

  try {
    const decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET
    );

    const user = await User.findById(decodedToken?._id);

    if (!user) {
      throw new ApiError(401, "Invalid refresh token");
    }

    if (incomingRefreshToken !== user?.refreshToken) {
      throw new ApiError(401, "Refresh token is expired or not used");
    }

    const options = {
      httpOnly: true,
      secure: true,
    };

    const { accessToken, newRefreshToken } =
      await generateAccessandRefreshToken(user._id);

    return res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", newRefreshToken, options)
      .json(
        new ApiResponse(
          200,
          { accessToken, refreshToken: newRefreshToken },

          "Access token refreshed successfully"
        )
      );
  } catch (error) {
    throw new ApiError(401, error?.message || "Invalid refresh token");
  }
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  const user = await User.findById(req?.user._id);

  const isPasswordValid = await user.isPasswordCorrect(oldPassword);

  if (!isPasswordValid) {
    throw new ApiError(400, "Invalid old password");
  }

  user.password = newPassword;

  await user.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password changed successfully"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, req.user, "Current user fetched successfully"));
});

const updateAccountDetails = asyncHandler(async (req, res) => {
  const { fullName, email } = req.body;

  if (!fullName || !email) {
    throw new ApiError(400, "All fields are required");
  }

  const user = await User.findByIdAndUpdate(
    req?.user._id,
    {
      $set: {
        fullName: fullName,

        email: email,
      },
    },

    { new: true }
  ).select("-password");

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Account details updated successfully"));
});

const updateUserAvatar = asyncHandler(async (req, res) => {
  const avatarLocalPath = req.file?.path; //req.file b/c single file upload and yeh multer sy aaraha hai

  if (!avatarLocalPath) {
    throw new ApiError(400, "Avatar file is missing");
  }

  const avatar = await uploadOnCloudinary(avatarLocalPath);

  if (!avatar.url) {
    throw new ApiError(500, "Error in uploading avatar file");
  }

  //TODO : DELETE OLD IMAGE - ASSIGNMENT

  // // Delete old avatar from cloudinary
  // if (req.user?.avatar) {
  //   await deleteOnCloudinary(req.user.avatar);
  // }

  const user = await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
        avatar: avatar.url,
      },
    },
    { new: true }
  ).select("-password");

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Avatar updated successfully"));
});

const updateUserCoverImage = asyncHandler(async (req, res) => {
  const coverImageLocalPath = req.file?.path;

  if (!coverImageLocalPath) {
    throw new ApiError(400, "Cover Image file is missing");
  }
  const coverImage = await uploadOnCloudinary(coverImageLocalPath);

  if (!coverImage.url) {
    throw new ApiError(500, "Error in uploading cover image file");
  }

  const user = await User.findByIdAndUpdate(
    req.user?._id,
    {
      $set: {
        coverImage: coverImage.url,
      },
    },
    { new: true }
  ).select("-password");

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Cover Image updated successfully"));
});

const getUserChannelProfile = asyncHandler(async (req, res) => {
  const { username } = req.params; //b/c we are getting user channel profile from url

  if (!username?.trim()) {
    throw new ApiError(400, "Username is missing");
  }

  const channel = await User.aggregate([
    {
      $match: {
        username: username.toLowerCase(),
      },
    },

    {
      //Get Subscribers of this channel (second pipeline)
      $lookup: {
        from: "subscriptions", //first letter small and last mai aajaye in Subscription b/c mongodb mai collections aisay he save hote hai
        localField: "_id",
        foreignField: "channel",
        as: "subscribers",
      },
    },

    {
      //Channels this user subscribed to (third pipeline)
      $lookup: {
        from: "subscriptions",
        localField: "_id",
        foreignField: "subscriber",
        as: "subscribedTo",
      },
    },

    {
      $addFields: {
        subscribersCount: { $size: "$subscribers" },
        channelsSubscribedToCount: { $size: "$subscribedTo" },
        isSubscribed: {
          $cond: {
            if: {
              $in: [req.user?._id, "$subscribers.subscriber"], //check if current user is in the list of subscribers
            },
            then: true,
            else: false,
          },
        },
      },
    },

    {
      $project: {
        fullName: 1,
        username: 1,
        subscribersCount: 1,
        channelsSubscribedToCount: 1,
        isSubscribed: 1,
        avatar: 1,
        coverImage: 1,
        email: 1,
      },
    },
  ]);

  if (!channel?.length) {
    throw new ApiError(404, "Channel does not exist");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        channel[0],
        "User channel profile fetched successfully"
      )
    );
});

const getWatchHistory = asyncHandler(async (req, res) => {
  const user = await User.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(req.user._id), //convert string to ObjectId b/c aggregation pipeline direct code send karta without conversion from string to ObjectId so you have to make mongoose ObjectId
      },
    },

    {
      $lookup: {
        from: "videos", //real collection name Video hai lakin hum videos likhtay hain b/c mongodb mai collections aisay he save hote hai
        localField: "watchHistory", //watchHistory jo hai woh array of objects hai jisme video field hai jisme video id hota hai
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
                    fullName: 1,
                    username: 1,
                    avatar: 1,
                  },
                },
                {
                  $addFields: {
                    //just added this pipeline for the ease of frontend dev
                    owner: {
                      $first: "$owner",
                    },
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ]);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        user[0]?.watchHistory,
        "User watch history fetched successfully"
      )
    );
});

export {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  changeCurrentPassword,
  getCurrentUser,
  updateAccountDetails,
  updateUserAvatar,
  updateUserCoverImage,
  getUserChannelProfile,
  getWatchHistory,
};



//you can also use .populate instead of aggregation pipeline in 
//getWatchHistory and getUserChannelProfile