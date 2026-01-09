import mongoose, { isValidObjectId } from "mongoose";
import { Like } from "../models/like.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Video } from "../models/video.model.js";
import { Tweet } from "../models/tweet.model.js";
import { Comment } from "../models/comment.model.js";

const toggleVideoLike = asyncHandler(async (req, res) => {
  const { videoId } = req.params;
  const userId = req.user._id;

  if (!videoId || !isValidObjectId(videoId)) {
    throw new ApiError(400, "Invalid Video ID");
  }

  const video = await Video.findById(videoId);
  if (!video) throw new ApiError(404, "Video not found");

  const existingLike = await Like.findOne({ video: videoId, likedBy: userId });

  if (existingLike) {
    await existingLike.deleteOne();
    const totalLikes = await Like.countDocuments({ video: videoId });

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { isLiked: false, totalLikes },
          "Like removed from this video"
        )
      );
  }

  await Like.create({ video: videoId, likedBy: userId });
  const totalLikes = await Like.countDocuments({ video: videoId });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { isLiked: true, totalLikes },
        "Successfully liked this video"
      )
    );
});

// Toggle Comment Like
const toggleCommentLike = asyncHandler(async (req, res) => {
  const { commentId } = req.params;

  const userId = req.user._id;

  if (!commentId || !isValidObjectId(commentId)) {
    throw new ApiError(400, "Invalid Comment ID");
  }

  const comment = await Comment.findById(commentId);
  if (!comment) throw new ApiError(404, "Comment not found");

  const existingLike = await Like.findOne({
    comment: commentId,
    likedBy: userId,
  });

  if (existingLike) {
    await existingLike.deleteOne();
    const totalLikes = await Like.countDocuments({ comment: commentId });

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { isLiked: false, totalLikes },
          "Like removed from this comment"
        )
      );
  }

  await Like.create({ comment: commentId, likedBy: userId });
  const totalLikes = await Like.countDocuments({ comment: commentId });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { isLiked: true, totalLikes },
        "Successfully liked this comment"
      )
    );
});

const toggleTweetLike = asyncHandler(async (req, res) => {
  const { tweetId } = req.params;
  const userId = req.user._id;

  if (!tweetId || !isValidObjectId(tweetId)) {
    throw new ApiError(400, "Invalid tweet Id");
  }

  const tweet = await Tweet.findById(tweetId);
  if (!tweet) throw new ApiError(404, "Tweet not found");

  const existingLike = await Like.findOne({
    tweet: tweetId,
    likedBy: userId,
  });

  if (existingLike) {
    await existingLike.deleteOne();

    const totalLikes = await Like.countDocuments({ tweet: tweetId });

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { isLiked: false, totalLikes },
          "Tweet like removed successfully"
        )
      );
  }

  await Like.create({ tweet: tweetId, likedBy: userId });

  const totalLikes = await Like.countDocuments({ tweet: tweetId });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { isLiked: true, totalLikes },
        "Tweet is liked successfully"
      )
    );
});

const getLikedVideos = asyncHandler(async (req, res) => {
  //TODO: get all liked videos

  const likes = await Like.find({
    likedBy: req.user._id,
    video: { $exists: true },
  })
    .populate("video", "videoFile title thumbnail description duration ")
    .sort({ createdAt: -1 });

  if (!likes.length) {
    throw new ApiError(400, "No liked video found");
  }

  const likedVideos = likes.map((like) => like.video);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { likedVideos },
        "All liked videos fetched successfully"
      )
    );
});

export { toggleCommentLike, toggleTweetLike, toggleVideoLike, getLikedVideos };
