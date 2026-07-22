import "./App.css";
import { useEffect, useState } from "react";
import io from "socket.io-client";
import { Editor } from "@monaco-editor/react";
import { v4 as uuidv4 } from "uuid";

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ||
  "https://real-time-code-editor-wal9.onrender.com/";

const socket = io(SERVER_URL, {
  transports: ["websocket"],
});

const App = () => {
  const [joined, setJoined] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [username, setUsername] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState("// start code here");
  const [copySuccess, setCopySuccess] = useState("");
  const [users, setUsers] = useState([]);
  const [typingIndicator, setTypingIndicator] = useState("");
  const [output, setOutput] = useState("");
  const [userInput, setUserInput] = useState("");

  useEffect(() => {
    socket.on("userJoined", (users) => setUsers(users));
    socket.on("codeUpdate", (newCode) => setCode(newCode));
    socket.on("typing", (user) => {
      setTypingIndicator(`${user.slice(0, 8)}... is typing...`);
      setTimeout(() => setTypingIndicator(""), 2000);
    });
    socket.on("languageUpdate", (newLanguage) => setLanguage(newLanguage));
    socket.on("codeOutput", (newOutput) => setOutput(newOutput));

    return () => {
      socket.off("userJoined");
      socket.off("codeUpdate");
      socket.off("typing");
      socket.off("languageUpdate");
      socket.off("codeOutput");
    };
  }, []);

  useEffect(() => {
    const handleBeforeUnload = () => {
      socket.emit("leaveRoom");
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const joinRoom = () => {
    if (roomId && username) {
      socket.emit("join", { roomId, username });
      setJoined(true);
    }
  };

  const leaveRoom = () => {
    socket.emit("leaveRoom");
    setJoined(false);
    setRoomId("");
    setUsername("");
    setCode("// start code here");
    setLanguage("javascript");
    setOutput("");
    setUserInput("");
    setUsers([]);
  };

  const copyRoomId = async () => {
    await navigator.clipboard.writeText(roomId);
    setCopySuccess("Room ID copied to clipboard!");
    setTimeout(() => setCopySuccess(""), 2000);
  };

  const handleCodeChange = (newCode = "") => {
    setCode(newCode);
    socket.emit("codeChange", roomId, newCode);
    socket.emit("typing", roomId, username);
  };

  const handleLanguageChange = (e) => {
    const newLanguage = e.target.value;
    setLanguage(newLanguage);
    socket.emit("languageChange", roomId, newLanguage);
  };

  const runCode = () => {
    setOutput("Running...");
    socket.emit("compileCode", {
      roomId,
      code,
      language,
      input: userInput,
    });
  };

  const createRoomId = () => {
    setRoomId(uuidv4());
  };

  if (!joined) {
    return (
      <div className="join-container">
        <div className="join-form">
          <h1>Join Code Room</h1>
          <input
            type="text"
            placeholder="Room ID"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
          />
          <button onClick={createRoomId}>Create New Room</button>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <button onClick={joinRoom}>Join Room</button>
        </div>
      </div>
    );
  }

  return (
    <div className="editor-container">
      <div className="sidebar">
        <div className="room-info">
          <h2>Code Room: {roomId}</h2>
          <button onClick={copyRoomId} className="copy-button">
            Copy Id
          </button>
          {copySuccess && <span className="copy-success">{copySuccess}</span>}
        </div>

        <h3>Users in Room:</h3>
        <ul>
          {users.map((user, index) => (
            <li key={index}>{user.slice(0, 8)}...</li>
          ))}
        </ul>

        <p className="typing-indicator">{typingIndicator}</p>

        <select
          className="language-selector"
          value={language}
          onChange={handleLanguageChange}
        >
          <option value="javascript">JavaScript</option>
          <option value="python">Python</option>
          <option value="java">Java</option>
          <option value="cpp">C++</option>
        </select>

        <button className="leave-button" onClick={leaveRoom}>
          Leave Room
        </button>
      </div>

      <div className="editor-wrapper">
        <Editor
          height="60vh"
          language={language}
          value={code}
          onChange={handleCodeChange}
          theme="vs-dark"
          options={{
            fontSize: 16,
            minimap: { enabled: false },
          }}
        />

        <textarea
          className="input-area"
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          placeholder="Enter your input here..."
        />

        <button className="run-button" onClick={runCode}>
          Run Code
        </button>

        <textarea
          className="output-area"
          value={output}
          readOnly
          placeholder="Code output will appear here..."
        />
      </div>
    </div>
  );
};

export default App;
