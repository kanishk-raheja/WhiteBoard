# Real-Time Collaborative Whiteboard (MERN + Socket.io + WebRTC)

Production-ready collaborative whiteboard app (Zoom + Miro style) with authentication, rooms, real-time canvas sync, chat, file sharing, and screen sharing.

## Tech Stack

- Frontend: React (Vite), React Router, Context API, Tailwind CSS, Axios, Socket.io-client
- Backend: Node.js, Express.js, MongoDB (Mongoose), Socket.io, JWT, bcryptjs, dotenv, Multer
- Realtime: Socket.io room events, WebRTC signaling for screen sharing

## Folder Structure

```text
capstone/
  client/
    .env.example
    index.html
    package.json
    postcss.config.js
    tailwind.config.js
    vite.config.js
    src/
      api/
        axios.js
        authApi.js
        chatApi.js
        roomApi.js
        uploadApi.js
        whiteboardApi.js
      components/
        BottomBar.jsx
        ChatPanel.jsx
        FileUploadPanel.jsx
        OnlineUsers.jsx
        ProtectedRoute.jsx
        RemoteScreens.jsx
        ToolsPanel.jsx
        TopBar.jsx
        WhiteboardCanvas.jsx
      context/
        AuthContext.jsx
        ThemeContext.jsx
      hooks/
        useAuth.js
        useTheme.js
      pages/
        DashboardPage.jsx
        LoginPage.jsx
        NotFoundPage.jsx
        RegisterPage.jsx
        RoomPage.jsx
      notes/
        api/
          notesApi.js
        components/
          ActivityLogPanel.jsx
          NoteBlock.jsx
          NotesDrawingCanvas.jsx
          NotesWorkspace.jsx
          PermissionPanel.jsx
        socket/
          notesSocket.js
        utils/
          notesBlocks.js
      socket/
        socket.js
      utils/
        canvas.js
      App.jsx
      index.css
      main.jsx
  server/
    .env.example
    app.js
    package.json
    server.js
    config/
      db.js
    controllers/
      authController.js
      chatController.js
      roomController.js
      uploadController.js
      whiteboardController.js
    middleware/
      authMiddleware.js
      errorMiddleware.js
      validateMiddleware.js
    models/
      Message.js
      Room.js
      UploadedFile.js
      User.js
      WhiteboardSession.js
    routes/
      authRoutes.js
      chatRoutes.js
      roomRoutes.js
      uploadRoutes.js
      whiteboardRoutes.js
    notes/
      controllers/
        notesController.js
      models/
        NoteDocument.js
        NoteOperationLog.js
        Permissions.js
      routes/
        notesRoutes.js
      socket/
        notesSocket.js
      utils/
        notesAccess.js
    sockets/
      index.js
    uploads/
    utils/
      asyncHandler.js
      generateRoomId.js
      token.js
```

## Features Implemented

- JWT auth: register, login, profile, protected routes, bcrypt hashing
- Room system: create/join/leave rooms with host and participant roles
- Whiteboard: pencil, eraser, color, size, clear, undo/redo, real-time sync
- Chat: real-time room chat + MongoDB history
- Persistence: whiteboard strokes persisted to MongoDB and restored on re-entry
- UI layout: top bar, left tools, center canvas, right chat/users/files, bottom controls
- Advanced: screen sharing (WebRTC + Socket signaling), file uploads with Multer, theme toggle, save canvas image, user presence
- Notes Workspace (separate tab): collaborative rich-text + drawing blocks + draggable/resizable media, host permissions, lock mode, global undo/redo, activity log, and version restore

## Local Setup

### 1. Backend

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

### 2. Frontend

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

### 3. Required Services

- MongoDB running locally or via Atlas
- Backend default: `http://localhost:5000`
- Frontend default: `http://localhost:5173`

## Environment Variables

### Server (`server/.env`)

- `PORT` (default `5000`)
- `NODE_ENV` (`development` or `production`)
- `MONGO_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN` (e.g. `7d`)
- `CLIENT_URL` (frontend URL)
- `MAX_FILE_SIZE_MB`

### Client (`client/.env`)

- `VITE_API_URL` (e.g. `http://localhost:5000/api`)
- `VITE_SOCKET_URL` (e.g. `http://localhost:5000`)

## API Overview

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/rooms`
- `POST /api/rooms/join/:roomId`
- `GET /api/rooms/:roomId`
- `POST /api/rooms/leave/:roomId`
- `GET /api/chat/:roomId`
- `GET /api/whiteboard/:roomId`
- `PUT /api/whiteboard/:roomId`
- `POST /api/upload/:roomId`
- `GET /api/notes/:roomId/document`
- `GET /api/notes/:roomId/activity`
- `GET /api/notes/:roomId/permissions`
- `PATCH /api/notes/:roomId/permissions/:userId`
- `PATCH /api/notes/:roomId/lock`
- `POST /api/notes/:roomId/restore/:logId`

## Socket Events

- Room: `room:join`, `room:joined`, `room:users`, `room:user-joined`, `room:user-left`
- Chat: `chat:send`, `chat:new`
- Whiteboard: `whiteboard:draw`, `whiteboard:undo`, `whiteboard:redo`, `whiteboard:clear`, `whiteboard:sync`
- Files: `file:share`, `file:new`
- WebRTC signaling: `webrtc:offer`, `webrtc:answer`, `webrtc:ice-candidate`, `webrtc:screen-share`
- Notes namespace (`/notes`): `joinNotesRoom`, `noteContentChange`, `addMedia`, `permissionUpdate`, `undoOperation`, `redoOperation`, `activityLogUpdate`

## Notes Workspace Module

- Independent module path:
  - Backend: `server/notes/*`
  - Frontend: `client/src/notes/*`
- Room now includes two tabs:
  - `Whiteboard`
  - `Notes`
- Notes capabilities:
  - Rich text blocks (Quill)
  - Freehand drawing blocks (pointer events: mouse, touch, stylus)
  - Draggable and resizable blocks
  - Image/video insertion (upload + YouTube embed)
  - Real-time synchronization over `/notes` namespace
  - Host-only permission management (`view_only` / `can_edit`) and live document lock
  - Global undo/redo (shared stack for all collaborators)
  - Activity log with host restore actions

## Deployment

### Backend on Render

1. Push repo to GitHub.
2. Create Render Web Service pointing to `server` directory.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add env vars from `server/.env.example`.
6. Set `CLIENT_URL` to your Vercel frontend URL.

### Frontend on Vercel

1. Import repo in Vercel.
2. Set root directory to `client`.
3. Build command: `npm run build`
4. Output directory: `dist`
5. Add env vars:
   - `VITE_API_URL=https://<your-render-domain>/api`
   - `VITE_SOCKET_URL=https://<your-render-domain>`

## Production Notes

- Configure MongoDB Atlas and network rules securely.
- Use strong `JWT_SECRET` in production.
- Serve uploads from persistent storage for production workloads.
<<<<<<< HEAD
- Add HTTPS-only deployment (required for reliable screen sharing in production browsers).
=======
- Add HTTPS-only deployment (required for reliable screen sharing in production browsers).
>>>>>>> 0419bdb0a0e78a7cb49169d878e4d6754d798a9c
