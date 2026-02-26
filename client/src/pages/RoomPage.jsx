import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getChatMessagesApi } from "../api/chatApi";
import { joinRoomApi, leaveRoomApi } from "../api/roomApi";
import { uploadFileApi } from "../api/uploadApi";
import { getWhiteboardSessionApi, saveWhiteboardSessionApi } from "../api/whiteboardApi";
import BottomBar from "../components/BottomBar";
import ChatPanel from "../components/ChatPanel";
import FileUploadPanel from "../components/FileUploadPanel";
import OnlineUsers from "../components/OnlineUsers";
import RemoteScreens from "../components/RemoteScreens";
import ToolsPanel from "../components/ToolsPanel";
import TopBar from "../components/TopBar";
import WhiteboardCanvas from "../components/WhiteboardCanvas";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import NotesWorkspace from "../notes/components/NotesWorkspace";
import { createSocket } from "../socket/socket";

const rtcConfig = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

const RoomPage = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [tool, setTool] = useState("pencil");
  const [activeTab, setActiveTab] = useState("whiteboard");
  const [pencilType, setPencilType] = useState("classic");
  const [color, setColor] = useState("#0f172a");
  const [strokeSize, setStrokeSize] = useState(3);
  const [eraserSize, setEraserSize] = useState(14);
  const [strokes, setStrokes] = useState([]);
  const [undoneStrokes, setUndoneStrokes] = useState([]);
  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [files, setFiles] = useState([]);
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState([]);

  const socketRef = useRef(null);
  const peerConnectionsRef = useRef({});
  const localScreenStreamRef = useRef(null);
  const canvasContainerRef = useRef(null);

  const usersBySocket = useMemo(() => {
    const map = {};
    users.forEach((u) => {
      map[u.socketId] = u;
    });
    return map;
  }, [users]);

  useEffect(() => {
    const init = async () => {
      await joinRoomApi(roomId);
      const [chatData, boardData] = await Promise.all([getChatMessagesApi(roomId), getWhiteboardSessionApi(roomId)]);

      setMessages(chatData.messages || []);
      setStrokes(boardData.strokes || []);
      setUndoneStrokes(boardData.undoneStrokes || []);
    };

    init().catch(() => navigate("/"));
  }, [navigate, roomId]);

  const createPeerConnection = (targetSocketId) => {
    if (peerConnectionsRef.current[targetSocketId]) return peerConnectionsRef.current[targetSocketId];

    const pc = new RTCPeerConnection(rtcConfig);
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current?.emit("webrtc:ice-candidate", { targetSocketId, candidate: event.candidate });
      }
    };

    pc.ontrack = (event) => {
      const remoteStream = event.streams[0];
      setRemoteStreams((prev) => {
        const exists = prev.find((s) => s.socketId === targetSocketId);
        if (exists) return prev.map((s) => (s.socketId === targetSocketId ? { ...s, stream: remoteStream } : s));
        return [...prev, { socketId: targetSocketId, stream: remoteStream, name: usersBySocket[targetSocketId]?.name }];
      });
    };

    if (localScreenStreamRef.current) {
      localScreenStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, localScreenStreamRef.current));
    }

    peerConnectionsRef.current[targetSocketId] = pc;
    return pc;
  };

  useEffect(() => {
    const socket = createSocket(token);
    socketRef.current = socket;

    socket.on("connect", () => socket.emit("room:join", { roomId }));

    socket.on("room:joined", (payload) => {
      setUsers(payload.users || []);
      if ((payload.state?.strokes || []).length) {
        setStrokes(payload.state.strokes);
        setUndoneStrokes(payload.state.undoneStrokes || []);
      }
    });

    socket.on("room:users", setUsers);
    socket.on("chat:new", (msg) => setMessages((prev) => [...prev, msg]));

    socket.on("whiteboard:draw", (stroke) => {
      setStrokes((prev) => [...prev, stroke]);
      setUndoneStrokes([]);
    });

    socket.on("whiteboard:undo", () => {
      setStrokes((prev) => {
        if (!prev.length) return prev;
        const copy = [...prev];
        const popped = copy.pop();
        setUndoneStrokes((undoPrev) => [...undoPrev, popped]);
        return copy;
      });
    });

    socket.on("whiteboard:redo", (stroke) => {
      setStrokes((prev) => [...prev, stroke]);
      setUndoneStrokes((prev) => prev.slice(0, -1));
    });

    socket.on("whiteboard:clear", () => {
      setStrokes([]);
      setUndoneStrokes([]);
    });

    socket.on("file:new", (file) => setFiles((prev) => [...prev, file]));

    socket.on("webrtc:offer", async ({ fromSocketId, offer }) => {
      const pc = createPeerConnection(fromSocketId);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("webrtc:answer", { targetSocketId: fromSocketId, answer });
    });

    socket.on("webrtc:answer", async ({ fromSocketId, answer }) => {
      const pc = peerConnectionsRef.current[fromSocketId];
      if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
    });

    socket.on("webrtc:ice-candidate", async ({ fromSocketId, candidate }) => {
      const pc = peerConnectionsRef.current[fromSocketId];
      if (pc && candidate) await pc.addIceCandidate(new RTCIceCandidate(candidate));
    });

    socket.on("room:user-left", ({ socketId }) => {
      if (peerConnectionsRef.current[socketId]) {
        peerConnectionsRef.current[socketId].close();
        delete peerConnectionsRef.current[socketId];
      }
      setRemoteStreams((prev) => prev.filter((stream) => stream.socketId !== socketId));
    });

    return () => {
      socket.disconnect();
      Object.values(peerConnectionsRef.current).forEach((pc) => pc.close());
      peerConnectionsRef.current = {};
    };
  }, [roomId, token]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      socketRef.current?.emit("whiteboard:sync", { roomId, strokes, undoneStrokes });
      saveWhiteboardSessionApi(roomId, { strokes, undoneStrokes }).catch(() => {});
    }, 700);

    return () => clearTimeout(timeout);
  }, [roomId, strokes, undoneStrokes]);

  const handleUndo = () => {
    setStrokes((prev) => {
      if (!prev.length) return prev;
      const copy = [...prev];
      const popped = copy.pop();
      setUndoneStrokes((undoPrev) => [...undoPrev, popped]);
      socketRef.current?.emit("whiteboard:undo", { roomId });
      return copy;
    });
  };

  const handleRedo = () => {
    setUndoneStrokes((prev) => {
      if (!prev.length) return prev;
      const copy = [...prev];
      const stroke = copy.pop();
      setStrokes((strokePrev) => [...strokePrev, stroke]);
      socketRef.current?.emit("whiteboard:redo", { roomId });
      return copy;
    });
  };

  const handleClear = () => {
    if (!window.confirm("Clear board for everyone?")) return;
    setStrokes([]);
    setUndoneStrokes([]);
    socketRef.current?.emit("whiteboard:clear", { roomId });
  };

  const handleSendMessage = (content) => {
    socketRef.current?.emit("chat:send", { roomId, content });
  };

  const handleUpload = async (file) => {
    const response = await uploadFileApi(roomId, file);
    setFiles((prev) => [...prev, response.file]);
    socketRef.current?.emit("file:share", { roomId, file: response.file });
  };

  const stopSharing = () => {
    if (localScreenStreamRef.current) {
      localScreenStreamRef.current.getTracks().forEach((track) => track.stop());
      localScreenStreamRef.current = null;
    }
    Object.values(peerConnectionsRef.current).forEach((pc) => pc.close());
    peerConnectionsRef.current = {};
    setIsSharingScreen(false);
    socketRef.current?.emit("webrtc:screen-share", { roomId, isSharing: false });
  };

  const startSharing = async () => {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    localScreenStreamRef.current = stream;
    setIsSharingScreen(true);
    socketRef.current?.emit("webrtc:screen-share", { roomId, isSharing: true });

    stream.getVideoTracks()[0].onended = () => stopSharing();

    const peers = users.filter((u) => u.socketId !== socketRef.current?.id);
    for (const peer of peers) {
      const pc = createPeerConnection(peer.socketId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socketRef.current?.emit("webrtc:offer", { targetSocketId: peer.socketId, offer, roomId });
    }
  };

  const toggleScreenShare = async () => {
    try {
      if (isSharingScreen) stopSharing();
      else await startSharing();
    } catch {
      setIsSharingScreen(false);
    }
  };

  const handleSaveImage = () => {
    const canvas = canvasContainerRef.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = `${roomId}-whiteboard.png`;
    link.click();
  };

  const handleLeave = async () => {
    stopSharing();
    await saveWhiteboardSessionApi(roomId, { strokes, undoneStrokes }).catch(() => {});
    await leaveRoomApi(roomId).catch(() => {});
    navigate("/");
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar roomId={roomId} participantCount={users.length} onLeave={handleLeave} />
      <div className="flex min-h-0 flex-1">
        <aside className="game-panel flex w-[88px] shrink-0 flex-col gap-2 border-y-0 border-l-0 p-2">
          <button
            type="button"
            onClick={() => setActiveTab("whiteboard")}
            className={`rounded px-2 py-2 text-[11px] font-semibold ${activeTab === "whiteboard" ? "game-btn border-cyan-300/60 bg-cyan-600/25 text-cyan-100" : "game-btn text-cyan-100/85"}`}
          >
            Whiteboard
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`rounded px-2 py-2 text-[11px] font-semibold ${activeTab === "notes" ? "game-btn border-cyan-300/60 bg-cyan-600/25 text-cyan-100" : "game-btn text-cyan-100/85"}`}
          >
            Notes
          </button>
        </aside>

        {activeTab === "whiteboard" ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
              <ToolsPanel
                className="order-2 lg:order-1"
                tool={tool}
                setTool={setTool}
                pencilType={pencilType}
                setPencilType={setPencilType}
                color={color}
                setColor={setColor}
                strokeSize={strokeSize}
                setStrokeSize={setStrokeSize}
                eraserSize={eraserSize}
                setEraserSize={setEraserSize}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onClear={handleClear}
              />

              <main ref={canvasContainerRef} className="order-1 min-h-0 h-[44vh] flex-1 sm:h-[50vh] lg:order-2 lg:h-auto">
                <WhiteboardCanvas
                  tool={tool}
                  pencilType={pencilType}
                  color={color}
                  strokeSize={strokeSize}
                  eraserSize={eraserSize}
                  strokes={strokes}
                  setStrokes={setStrokes}
                  setUndoneStrokes={setUndoneStrokes}
                  socket={socketRef.current}
                  roomId={roomId}
                />
              </main>

              <aside className="game-panel order-3 flex h-[42vh] w-full flex-col border-y-0 border-r-0 sm:h-[46vh] lg:h-auto lg:w-80">
                <ChatPanel messages={messages} onSend={handleSendMessage} />
                <OnlineUsers users={users} />
                <FileUploadPanel files={files} onUpload={handleUpload} />
              </aside>
            </div>

            <BottomBar
              onShareToggle={toggleScreenShare}
              isSharing={isSharingScreen}
              onThemeToggle={toggleTheme}
              theme={theme}
              onSaveImage={handleSaveImage}
              hasRemoteScreens={remoteStreams.length > 0}
            />

            {remoteStreams.length > 0 ? <RemoteScreens streams={remoteStreams} /> : null}
          </div>
        ) : (
          <NotesWorkspace roomId={roomId} users={users} />
        )}
      </div>
    </div>
  );
};

export default RoomPage;
