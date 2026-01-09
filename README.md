# Video Platform Backend

A robust backend application built with Node.js, Express, and MongoDB for a video sharing platform similar to YouTube.

## Features

- 🔐 **User Authentication**: JWT-based authentication with access and refresh tokens
- 📹 **Video Management**: Upload, update, delete, and stream videos
- 💬 **Comments System**: Comment on videos with full CRUD operations
- 👍 **Like/Unlike**: Like videos, comments, and tweets
- 📝 **Tweets**: Create and manage text posts
- 📺 **Playlists**: Create and manage video playlists
- 👥 **Subscriptions**: Subscribe to channels
- 📊 **Dashboard**: Channel statistics and analytics
- ☁️ **Cloud Storage**: Video and image uploads via Cloudinary

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (JSON Web Tokens)
- **File Upload**: Multer
- **Cloud Storage**: Cloudinary
- **Password Hashing**: Bcrypt

## Prerequisites

Before running this project, make sure you have the following installed:

- Node.js (v14 or higher)
- MongoDB
- npm or yarn

## Installation

1. Clone the repository:

```bash
git clone <your-repository-url>
cd 14
```

2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the root directory and add your environment variables (see `.env.example`):

```env
PORT=8000
MONGODB_URI=your_mongodb_connection_string
CORS_ORIGIN=*
ACCESS_TOKEN_SECRET=your_access_token_secret
ACCESS_TOKEN_EXPIRY=1d
REFRESH_TOKEN_SECRET=your_refresh_token_secret
REFRESH_TOKEN_EXPIRY=10d
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

## Running the Application

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

The server will start on `http://localhost:8000` (or the PORT specified in your .env file).

## API Endpoints

### Authentication

- `POST /api/v1/users/register` - Register a new user
- `POST /api/v1/users/login` - Login user
- `POST /api/v1/users/logout` - Logout user
- `POST /api/v1/users/refresh-token` - Refresh access token

### Users

- `GET /api/v1/users/current-user` - Get current user details
- `PATCH /api/v1/users/update-account` - Update account details
- `PATCH /api/v1/users/avatar` - Update avatar
- `PATCH /api/v1/users/cover-image` - Update cover image

### Videos

- `GET /api/v1/videos` - Get all videos
- `POST /api/v1/videos` - Upload a video
- `GET /api/v1/videos/:videoId` - Get video by ID
- `PATCH /api/v1/videos/:videoId` - Update video
- `DELETE /api/v1/videos/:videoId` - Delete video

### Comments

- `GET /api/v1/comments/:videoId` - Get comments for a video
- `POST /api/v1/comments/:videoId` - Add a comment
- `PATCH /api/v1/comments/:commentId` - Update comment
- `DELETE /api/v1/comments/:commentId` - Delete comment

### Likes

- `POST /api/v1/likes/toggle/video/:videoId` - Toggle like on video
- `POST /api/v1/likes/toggle/comment/:commentId` - Toggle like on comment
- `POST /api/v1/likes/toggle/tweet/:tweetId` - Toggle like on tweet

### Playlists

- `GET /api/v1/playlists/:playlistId` - Get playlist by ID
- `POST /api/v1/playlists` - Create playlist
- `PATCH /api/v1/playlists/:playlistId` - Update playlist
- `DELETE /api/v1/playlists/:playlistId` - Delete playlist

### Subscriptions

- `POST /api/v1/subscriptions/c/:channelId` - Toggle subscription
- `GET /api/v1/subscriptions/c/:channelId` - Get channel subscribers
- `GET /api/v1/subscriptions/u/:subscriberId` - Get subscribed channels

### Tweets

- `GET /api/v1/tweets` - Get all tweets
- `POST /api/v1/tweets` - Create tweet
- `PATCH /api/v1/tweets/:tweetId` - Update tweet
- `DELETE /api/v1/tweets/:tweetId` - Delete tweet

### Dashboard

- `GET /api/v1/dashboard/stats` - Get channel statistics
- `GET /api/v1/dashboard/videos` - Get channel videos

### Health Check

- `GET /api/v1/healthcheck` - Check API health

## Project Structure

```
src/
├── controllers/     # Request handlers
├── models/          # Database models
├── routes/          # API routes
├── middlewares/     # Custom middleware (auth, multer)
├── utils/           # Utility functions
├── db/              # Database connection
├── constants.js     # App constants
├── app.js           # Express app configuration
└── index.js         # Entry point
```

## Environment Variables

| Variable                | Description                   |
| ----------------------- | ----------------------------- |
| `PORT`                  | Server port (default: 8000)   |
| `MONGODB_URI`           | MongoDB connection string     |
| `CORS_ORIGIN`           | CORS allowed origin           |
| `ACCESS_TOKEN_SECRET`   | Secret key for access tokens  |
| `ACCESS_TOKEN_EXPIRY`   | Access token expiration time  |
| `REFRESH_TOKEN_SECRET`  | Secret key for refresh tokens |
| `REFRESH_TOKEN_EXPIRY`  | Refresh token expiration time |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name         |
| `CLOUDINARY_API_KEY`    | Cloudinary API key            |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret         |

## Security Features

- Password hashing with bcrypt
- JWT-based authentication
- HTTP-only cookies for refresh tokens
- CORS configuration
- Input validation and sanitization

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

ISC

## Author

Shah Iman Ali

## Support

For support, email your-email@example.com or open an issue in the repository.
