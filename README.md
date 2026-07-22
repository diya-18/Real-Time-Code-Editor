# Collaborative Code Editor

This is a small real-time code editor for working on code with other people in the same room. Create a room, share the room ID, and everyone can edit the same file together. You can also choose a language, provide input, and run the code through Judge0 without leaving the editor.

It is still a work in progress, but the main collaboration loop is already there: join a room, write code, see other users typing, and run it.

**LIVE LINK : https://real-time-code-editor-wal9.onrender.com/**

## Features

- Create a new room with a generated room ID.
- Join an existing room with a room ID and username.
- Edit code together in real time with Monaco Editor.
- See the users currently connected to the room.
- Get a small typing indicator when another user is writing.
- Choose between JavaScript, Python, Java, and C++.
- Add standard input before running a program.
- Run code using the Judge0 execution API.
- View compiler messages, program output, and runtime errors in the editor.
- Copy the room ID to share it quickly.
- Leave a room and start or join another one.
- Use the baby-pink and black theme across the editor interface.

## Tech Stack

### Frontend

- React 19
- Vite
- Monaco Editor through `@monaco-editor/react`
- Socket.IO Client
- UUID for room ID generation
- CSS for the interface styling

### Backend

- Node.js
- Express
- Socket.IO for real-time rooms and code updates
- Axios for talking to Judge0
- Nodemon for local development

### Code Execution

The backend sends submissions to [Judge0](https://ce.judge0.com). Judge0 compiles and runs the code, then the result is sent back to everyone in the room.

## How to Run

### Requirements

- Node.js and npm installed
- A Judge0-compatible API endpoint
- Two terminal windows, or a way to run the frontend and backend at the same time

### 1. Install backend dependencies

From the project root:

```bash
npm install
```

### 2. Install frontend dependencies

```bash
cd "frontend/code editor"
npm install
```

### 3. Start the backend

Open a terminal at the project root and run:

```bash
npm run dev
```

The Socket.IO server runs on `http://localhost:3000` by default.

You can use a different port like this:

```bash
set PORT=3001
npm run dev
```

On PowerShell, use:

```powershell
$env:PORT = 3001
npm run dev
```

### 4. Start the frontend

In a second terminal:

```bash
cd "frontend/code editor"
npm run dev
```

Vite will print the local URL in the terminal, usually `http://localhost:5173`.

If the backend is running somewhere else, set the frontend server URL before starting Vite:

```powershell
$env:VITE_SERVER_URL = "http://localhost:3001"
npm run dev
```

### 5. Run the production build

To build the frontend:

```bash
cd "frontend/code editor"
npm run build
```

The backend serves the generated frontend from `frontend/code editor/dist`, so start the backend after building and open `http://localhost:3000`.

## Judge0 Configuration

The backend defaults to the public Judge0 endpoint:

```text
https://ce.judge0.com
```

You can provide a different endpoint or an authentication token with environment variables:

```powershell
$env:JUDGE0_BASE_URL = "https://your-judge0-host"
$env:JUDGE0_AUTH_TOKEN = "your-token"
npm run dev
```

The token is optional in the current setup, but some hosted Judge0 services require one.

## How I Want to Advance It

The next big feature is a proper chat panel, similar to the feeling of having a chat area inside VS Code while coding. The idea is to let everyone in a room talk without opening another app or browser tab.

The chat could include:

- A room chat panel beside or below the editor.
- Messages with the sender name and time.
- Real-time delivery through the existing Socket.IO connection.
- A small unread message count when the chat panel is closed.
- A typing indicator for chat, separate from the code typing indicator.
- Enter to send and Shift+Enter for a new line.
- A clear way to tell system messages, such as someone joining or leaving.

The backend would need a new `chatMessage` socket event and a message list for each room. The frontend could then keep the current editor and chat state separate, so chatting does not interfere with code updates. Later, this could grow into VS Code-style collaboration features such as direct messages, shared file tabs, cursor or selection presence, saved room history, and lightweight code comments.

## Useful Commands

From `frontend/code editor`:

```bash
npm run dev       # Start the Vite development server
npm run build     # Build the frontend for production
npm run preview   # Preview the production build locally
npm run lint      # Run ESLint
```

From the project root:

```bash
npm run dev       # Start the backend with Nodemon
npm start         # Start the backend with Nodemon
```
