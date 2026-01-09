import mongoose, { isValidObjectId } from "mongoose";
import { Video } from "../models/video.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";

const getAllVideos = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, query, sortBy, sortType, userId } = req.query;
  //TODO: get all videos based on query, sort, pagination
  const match = {};

  if (query) {
    match.$or = [
      { title: { $regex: query, $options: "i" } },
      { description: { $regex: query, $options: "i" } },
    ];
  }

  if (userId) {
    if (!isValidObjectId(userId)) {
      throw new ApiError(400, "Invalid user id");
    }

    match.owner = new mongoose.Types.ObjectId(userId);
  }

  const sort = {};
  if (sortBy) {
    sort[sortBy] = sortType === "desc" ? -1 : 1;
  } else {
    sort.createdAt = -1;
  }

  const videoAggregate = Video.aggregate([
    {
      $match: match,
    },
    {
      $sort: sort,
    },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "ownerDetails",
        pipeline: [
          {
            $project: {
              username: 1,
              avatar: 1,
            },
          },
        ],
      },
    },
    {
      $addFields: {
        owner: {
          $first: "$ownerDetails",
        },
      },
    },
  ]);

  const options = {
    page: parseInt(page, 10),
    limit: parseInt(limit, 10),
  };

  const videos = await Video.aggregatePaginate(videoAggregate, options);

  return res
    .status(200)
    .json(new ApiResponse(200, videos, "videos fetched successfully"));
});


const publishAVideo = asyncHandler(async (req, res) => {
  // TODO: get video, upload to cloudinary, create video

  const { title, description } = req.body;
  const videoFileLocalPath = req.files?.videoFile[0]?.path;
  const thumbnailLocalPath = req.files?.thumbnail[0]?.path;

  if (!title) {
    throw new ApiError(400, "Title field is empty");
  }

  if (!description) {
    throw new ApiError(400, "description field is empty");
  }

  if (!videoFileLocalPath) {
    throw new ApiError(400, "Video file is required");
  }
  if (!thumbnailLocalPath) {
    throw new ApiError(400, "Thumbnail file is required");
  }

  const videoFile = await uploadOnCloudinary(videoFileLocalPath);

  if (!videoFile) {
    throw new ApiError(500, "Video File failed to upload");
  }
  const thumbnail = await uploadOnCloudinary(thumbnailLocalPath);

  if (!thumbnail) {
    throw new ApiError(500, "thumbnail file failed to upload");
  }

  const video = await Video.create({
    videoFile: videoFile.url,
    thumbnail: thumbnail.url,
    title: title,
    description: description,
    duration: videoFile.duration,
    owner: req.user._id,
  });

  if (!video) {
    throw new ApiError(500, "video failed to save to database");
  }

  return res
    .status(201)
    .json(new ApiResponse(201, video, "Video published successfully"));
});


const getVideoById = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  //TODO: get video by id

  if (!isValidObjectId(videoId)) {
    throw new ApiError(400, "Invalid videoId");
  }

 const videoExist = await Video.findOne({
    _id: videoId,
    isPublished: true,
 })
  
  if (!videoExist) {
    throw new ApiError(404,"Video does not exist")
  }

  await Video.findByIdAndUpdate(videoId, {
    $inc: { views: 1 }
  })

  if (req.user?._id) {
    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { watchedHistory: videoId }
    })
  }

  const video = await Video.aggregate([
    {
      $match: {
        _id: new mongoose.Types.ObjectId(videoId),
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "owner",
        foreignField: "_id",
        as: "owner",
        pipeline: [
          {
            $project: {
              username: 1,
              avatar: 1,
            },
          },
        ],
      },
    },
    {
      $addFields: {
        owner: {
          $first:"$owner"
        }
      }
    }
  ]);

   return res
     .status(200)
     .json(new ApiResponse(200, video, "Video successfuly fetched"));

});


const updateVideo = asyncHandler(async (req, res) => {
  //TODO: update video details like title, description, thumbnail
  const { videoId } = req.params;
  const { title, description } = req.body;

  const newThumbnailPath = req.files?.thumbnail?.[0]?.path;

  if (!isValidObjectId(videoId)) {
    throw new ApiError(400, "Invalid video id");
  }

  if (!title && !description && !newThumbnailPath) {
    throw new ApiError(
      400,
      "At least one field (title, description, or thumbnail) is required"
    );
  }

  const video = await Video.findById(videoId);

  if (!video) {
    throw new ApiError(404, "Video not found");
  }

  if (video.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to update this video");
  }

  let newThumbnailUrl = video.thumbnail;
  let newThumbnailPublicId = video.thumbnailPublic_id;

  if (newThumbnailPath) {
    const uploadedThumbnail = await uploadOnCloudinary(newThumbnailPath);

    if (!uploadedThumbnail?.url) {
      throw new ApiError(500, "Failed to upload new thumbnail");
    }

    newThumbnailUrl = uploadedThumbnail.url;
    newThumbnailPublicId = uploadedThumbnail.public_id;
  }

  const updatedVideo = await Video.findByIdAndUpdate(
    videoId,
    {
      $set: {
        title: title || video.title,
        description: description || video.description,
        thumbnail: newThumbnailUrl,
        thumbnailPublic_id: newThumbnailPublicId,
      },
    },
    { new: true }
  );

  if (newThumbnailPath && video.thumbnailPublic_id) {
    try {
      await deleteFromCloudinary(video.thumbnailPublic_id, {
        resource_type: "image",
      });
    } catch (error) {
      console.log("Failed to delete old thumbnail:", error);
    }
  }

  return res
    .status(200)
    .json(new ApiResponse(200, updatedVideo, "Video updated successfully"));
});

const deleteVideo = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  //TODO: delete video

  if (!isValidObjectId(videoId)) {
    throw new ApiError(400, "Invalid video id");
  }

  const video = await Video.findById(videoId);

  if (!video) {
    throw new ApiError(404, "Video not found");
  }

  if (video.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to delete this video");
  }


  try {
    if (video.videoPublic_id) {
      await deleteFromCloudinary(video.videoPublic_id, {
        resource_type: "video",
      });
    }

    if (video.thumbnailPublic_id) {
      await deleteFromCloudinary(video.thumbnailPublic_id, {
        resource_type: "image",
      });
    }
  } catch (error) {
    throw new ApiError(500, "Failed to delete video from Cloudinary");
    
  }

  await Video.findByIdAndDelete(videoId);

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Video deleted successfully"));
});

const togglePublishStatus = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  
  if (!isValidObjectId(videoId)) {
    throw new ApiError(400, "Invalid video id");
  }

  const video = await Video.findById(videoId);

  if (!video) {
    throw new ApiError(404, "video not found");
  }

  if (video.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "you are not authorized to toggle isPublished status"
    );
  }
  video.isPublished = !video.isPublished;
  await video.save()
   return res
     .status(200)
     .json(
       new ApiResponse(200, video, "video publish status toggled successfully")
     );
});

export {
  getAllVideos,
  publishAVideo,
  getVideoById,
  updateVideo,
  deleteVideo,
  togglePublishStatus,
};
