import express from "express";
import http from "http";
import { Server } from "socket.io";
import path from "path";
import axios from "axios";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const rooms = new Map();
const __dirname = path.resolve();
const port = process.env.PORT || 3000;

const FRONTEND_DIST_PATH = path.join(
  __dirname,
  "../frontend/code editor/dist"
);

const JUDGE0_BASE_URL = process.env.JUDGE0_BASE_URL || "https://ce.judge0.com";
const JUDGE0_AUTH_TOKEN = process.env.JUDGE0_AUTH_TOKEN || "";

const LANGUAGE_IDS = {
  javascript: 102,
  python: 109,
  java: 91,
  cpp: 105,
};

const judge0 = axios.create({
  baseURL: JUDGE0_BASE_URL,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
    ...(JUDGE0_AUTH_TOKEN ? { "X-Auth-Token": JUDGE0_AUTH_TOKEN } : {}),
  },
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildOutput(result) {
  const parts = [
    result.compile_output,
    result.stdout,
    result.stderr,
    result.message,
  ].filter(Boolean);

  if (parts.length === 0) {
    return `Finished: ${result.status?.description || "Unknown status"}\nNo output.`;
  }

  return parts.join("\n");
}

async function waitForResult(token) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const { data } = await judge0.get(`/submissions/${token}`, {
      params: {
        base64_encoded: false,
        fields: "stdout,stderr,compile_output,message,status",
      },
    });

    const statusId = data?.status?.id;

    if (statusId !== 1 && statusId !== 2) {
      return data;
    }

    await sleep(1500);
  }

  throw new Error("Execution timed out while waiting for Judge0.");
}

io.on("connection", (socket) => {
  console.log("a user connected", socket.id);

  let currentRoom = null;
  let currentUser = null;

  socket.on("join", ({ roomId, username }) => {
    if (currentRoom && rooms.has(currentRoom)) {
      socket.leave(currentRoom);
      rooms.get(currentRoom).users.delete(currentUser);
      io.to(currentRoom).emit(
        "userJoined",
        Array.from(rooms.get(currentRoom).users)
      );
    }

    currentRoom = roomId;
    currentUser = username;
    socket.join(roomId);

    if (!rooms.has(roomId)) {
      rooms.set(roomId, {
        users: new Set(),
        code: "// start code here",
      });
    }

    rooms.get(roomId).users.add(username);

    socket.emit("codeUpdate", rooms.get(roomId).code);
    io.to(roomId).emit("userJoined", Array.from(rooms.get(roomId).users));
  });

  socket.on("codeChange", (roomId, code) => {
    if (rooms.has(roomId)) {
      rooms.get(roomId).code = code;
      socket.to(roomId).emit("codeUpdate", code);
    }
  });

  socket.on("leaveRoom", () => {
    if (currentRoom && currentUser && rooms.has(currentRoom)) {
      rooms.get(currentRoom).users.delete(currentUser);
      io.to(currentRoom).emit(
        "userJoined",
        Array.from(rooms.get(currentRoom).users)
      );
      socket.leave(currentRoom);
    }

    currentRoom = null;
    currentUser = null;
  });

  socket.on("typing", (roomId, username) => {
    if (roomId) {
      socket.to(roomId).emit("typing", username);
    }
  });

  socket.on("languageChange", (roomId, language) => {
    if (roomId) {
      socket.to(roomId).emit("languageUpdate", language);
    }
  });

  socket.on("compileCode", async ({ roomId, code, language, input }) => {
    if (!rooms.has(roomId)) return;

    const languageId = LANGUAGE_IDS[language];

    if (!languageId) {
      io.to(roomId).emit("codeOutput", `Unsupported language: ${language}`);
      return;
    }

    try {
      const submissionResponse = await judge0.post("/submissions", {
        language_id: languageId,
        source_code: code,
        stdin: input || "",
      });

      const token = submissionResponse.data?.token;

      if (!token) {
        throw new Error("Judge0 did not return a submission token.");
      }

      const result = await waitForResult(token);
      io.to(roomId).emit("codeOutput", buildOutput(result));
    } catch (err) {
      const message =
        err.response?.data?.error ||
        err.response?.data?.message ||
        err.message ||
        "Unknown error";

      console.error("Judge0 error:", message);
      io.to(roomId).emit("codeOutput", `Compilation error: ${message}`);
    }
  });

  socket.on("disconnect", () => {
    if (currentRoom && currentUser && rooms.has(currentRoom)) {
      rooms.get(currentRoom).users.delete(currentUser);
      io.to(currentRoom).emit(
        "userJoined",
        Array.from(rooms.get(currentRoom).users)
      );
    }

    console.log("user disconnected");
  });
});

app.use(express.static(FRONTEND_DIST_PATH));

app.get("/*path", (req, res) => {
  res.sendFile(path.join(FRONTEND_DIST_PATH, "index.html"));
});

server.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
