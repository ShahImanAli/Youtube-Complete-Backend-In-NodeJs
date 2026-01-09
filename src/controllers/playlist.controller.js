import mongoose, { isValidObjectId } from "mongoose";
import { Playlist } from "../models/playlist.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Video } from "../models/video.model.js";

const createPlaylist = asyncHandler(async (req, res) => {
  //TODO: create playlist
  const { name, description } = req.body;

  if (!name || !description) {
    throw new ApiError(400, "Name & description should not be empty");
  }

  const playlist = await Playlist.create({
    name,
    description,
    owner: req.user._id,
    videos: [],
  });

  const populatedPlaylist = await Playlist.findById(playlist._id).populate(
    "owner",
    "username avatar"
  );

  return res
    .status(201)
    .json(
      new ApiResponse(201, populatedPlaylist, "Playlist created successfully")
    );
});





const getUserPlaylists = asyncHandler(async (req, res) => {
  //TODO: get user playlists
 const { userId } = req.params;

 if (!isValidObjectId(userId)) {
   throw new ApiError(400, "Invalid user id");
 }

 const playlists = await Playlist.find({ owner: userId })
   .sort({ createdAt: -1 })
   .populate("owner", "username avatar")
   .populate(
     "videos",
     "videoFile thumbnail title description duration views likes"
   );

 return res
   .status(200)
   .json(
     new ApiResponse(200, playlists, "User playlists fetched successfully")
   );
});

const getPlaylistById = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  //TODO: get playlist by id
   if (!isValidObjectId(playlistId)) {
     throw new ApiError(400, "Invalid playlist Id");
   }

   const playlist = await Playlist.findById(playlistId)
     .populate("owner", "username avatar")
     .populate(
       "videos",
       "videoFile thumbnail title description duration views likes"
     );

   if (!playlist) {
     throw new ApiError(404, "Playlist not found");
   }

   return res
     .status(200)
     .json(new ApiResponse(200, playlist, "Playlist fetched successfully"));
});

const addVideoToPlaylist = asyncHandler(async (req, res) => {
  const { playlistId, videoId } = req.params;

  if (!isValidObjectId(playlistId))
    throw new ApiError(400, "Invalid playlist Id");
  if (!isValidObjectId(videoId))
    throw new ApiError(400, "Invalid video Id");

  const playlist = await Playlist.findById(playlistId);
  if (!playlist) throw new ApiError(404, "Playlist not found");

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to modify this playlist");
  }

  const video = await Video.findById(videoId);
  if (!video) throw new ApiError(404, "Video not found");

  if (playlist.videos.includes(videoId)) {
    return res
      .status(200)
      .json(
        new ApiResponse(200, playlist, "Video already exists in playlist")
      );
  }

  playlist.videos.push(videoId);
  await playlist.save();

  const updatedPlaylist = await playlist.populate([
    { path: "owner", select: "username avatar" },
    {
      path: "videos",
      select: "videoFile thumbnail title description duration views likes",
    },
  ]);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        updatedPlaylist,
        "Video added to playlist successfully"
      )
    );
});

const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
  // TODO: remove video from playlist
  const { playlistId, videoId } = req.params;

  if (!isValidObjectId(playlistId))
    throw new ApiError(400, "Invalid playlist Id");
  if (!isValidObjectId(videoId)) throw new ApiError(400, "Invalid video Id");

  const playlist = await Playlist.findById(playlistId);
  if (!playlist) throw new ApiError(404, "Playlist not found");

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not authorized to modify this playlist");
  }

  if (!playlist.videos.includes(videoId)) {
    throw new ApiError(400, "Video does not exist in playlist");
  }

  playlist.videos.pull(videoId);
  await playlist.save();

  const updatedPlaylist = await playlist.populate([
    { path: "owner", select: "username avatar" },
    {
      path: "videos",
      select: "videoFile thumbnail title description duration views likes",
    },
  ]);

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        updatedPlaylist,
        "Video removed from playlist successfully"
      )
    );
});

const deletePlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  // TODO: delete playlist

   if (!isValidObjectId(playlistId)) {
     throw new ApiError(400, "Invalid playlist Id");
   }

   const playlist = await Playlist.findById(playlistId);
   if (!playlist) throw new ApiError(404, "Playlist not found");

   if (playlist.owner.toString() !== req.user._id.toString()) {
     throw new ApiError(403, "You are not authorized to delete this playlist");
   }

   await Playlist.findByIdAndDelete(playlistId);

   return res
     .status(200)
     .json(new ApiResponse(200, {}, "Playlist deleted successfully"));
});

const updatePlaylist = asyncHandler(async (req, res) => {
  const { playlistId } = req.params;
  const { name, description } = req.body;
  //TODO: update playlist
  if (!isValidObjectId(playlistId)) {
    throw new ApiError(400, "Invalid playlist Id");
  }

  if (!name && !description) {
    throw new ApiError(400, "At least one field is required to update");
  }

  const playlist = await Playlist.findById(playlistId);
  if (!playlist) throw new ApiError(404, "Playlist not found");

  if (playlist.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Access denied");
  }

  if (name) playlist.name = name;
  if (description) playlist.description = description;

  await playlist.save();

  const updatedPlaylist = await playlist.populate([
    { path: "owner", select: "username avatar" },
    {
      path: "videos",
      select: "videoFile thumbnail title description duration views likes",
    },
  ]);

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedPlaylist, "Playlist updated successfully")
    );



});

export {
  createPlaylist,
  getUserPlaylists,
  getPlaylistById,
  addVideoToPlaylist,
  removeVideoFromPlaylist,
  deletePlaylist,
  updatePlaylist,
};
