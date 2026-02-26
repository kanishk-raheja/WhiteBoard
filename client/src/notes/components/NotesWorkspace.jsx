import { useEffect, useMemo, useRef, useState } from "react";
import "react-quill/dist/quill.snow.css";
import { useAuth } from "../../hooks/useAuth";
import {
  getNotesActivityApi,
  getNotesDocumentApi,
  restoreNotesVersionApi,
  setNotesLockApi,
  updateNotesPermissionApi,
  uploadRoomFileApi
} from "../api/notesApi";
import { createNotesSocket } from "../socket/notesSocket";
import { createBaseContent, createBlock, toYoutubeEmbedUrl } from "../utils/notesBlocks";
import ActivityLogPanel from "./ActivityLogPanel";
import NoteBlock from "./NoteBlock";
import PermissionPanel from "./PermissionPanel";

const NotesWorkspace = ({ roomId, users }) => {
  const { token, user } = useAuth();
  const [content, setContent] = useState(createBaseContent());
  const [logs, setLogs] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [role, setRole] = useState("can_edit");
  const [isHost, setIsHost] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [saveStatus, setSaveStatus] = useState("Saved");
  const [error, setError] = useState("");

  const socketRef = useRef(null);
  const isHostRef = useRef(false);
  const dropRef = useRef(null);
  const pendingSaveRef = useRef(null);
  const videoUploadRef = useRef(null);
  const imageUploadRef = useRef(null);

  const canEdit = useMemo(() => {
    if (isHost) return true;
    if (isLocked) return false;
    return role === "can_edit";
  }, [isHost, isLocked, role]);

  const resolveRole = (permissionList, hostFlag) => {
    if (hostFlag) return "can_edit";
    const item = permissionList.find((perm) => String(perm.userId) === String(user?.id || user?._id));
    return item?.role || "can_edit";
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [docData, activityData] = await Promise.all([getNotesDocumentApi(roomId), getNotesActivityApi(roomId)]);

        setContent(docData.document?.content || createBaseContent());
        setIsLocked(Boolean(docData.document?.isLocked));
        setIsHost(Boolean(docData.isHost));
        isHostRef.current = Boolean(docData.isHost);
        setPermissions(docData.permissions || []);
        setRole(resolveRole(docData.permissions || [], Boolean(docData.isHost)));
        setLogs(activityData.logs || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load notes workspace");
      }
    };

    bootstrap();
  }, [roomId]);

  useEffect(() => {
    const socket = createNotesSocket(token);
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("joinNotesRoom", { roomId });
    });

    socket.on("joinNotesRoom", (payload) => {
      setContent(payload.content || createBaseContent());
      setIsLocked(Boolean(payload.isLocked));
      setIsHost(Boolean(payload.isHost));
      isHostRef.current = Boolean(payload.isHost);
      setPermissions(payload.permissions || []);
      setRole(resolveRole(payload.permissions || [], Boolean(payload.isHost)));
      setLogs(payload.activityLogs || []);
      setSaveStatus("Saved");
    });

    socket.on("noteContentChange", (payload) => {
      setContent(payload.content || createBaseContent());
      setSaveStatus("Saved");
    });

    socket.on("addMedia", (payload) => {
      setContent(payload.content || createBaseContent());
      setSaveStatus("Saved");
    });

    socket.on("undoOperation", (payload) => {
      setContent(payload.content || createBaseContent());
      setSaveStatus("Saved");
    });

    socket.on("redoOperation", (payload) => {
      setContent(payload.content || createBaseContent());
      setSaveStatus("Saved");
    });

    socket.on("permissionUpdate", (payload) => {
      const nextPermissions = payload.permissions || [];
      setPermissions(nextPermissions);
      setIsLocked(Boolean(payload.isLocked));
      setRole(resolveRole(nextPermissions, isHostRef.current));
    });

    socket.on("activityLogUpdate", (activity) => {
      setLogs((prev) => [activity, ...prev].slice(0, 200));
    });

    socket.on("notes:error", (payload) => {
      setError(payload?.message || "Notes socket error");
    });

    return () => {
      socket.disconnect();
      if (pendingSaveRef.current) {
        clearTimeout(pendingSaveRef.current);
      }
    };
  }, [roomId, token]);

  const emitContent = (nextContent, actionType, payload = {}, eventName = "noteContentChange") => {
    setContent(nextContent);
    setSaveStatus("Saving...");

    if (pendingSaveRef.current) {
      clearTimeout(pendingSaveRef.current);
    }

    pendingSaveRef.current = setTimeout(() => {
      socketRef.current?.emit(eventName, {
        roomId,
        content: nextContent,
        actionType,
        payload
      });
    }, 150);
  };

  const updateBlock = (blockId, patch, actionType = "Edited text") => {
    if (!canEdit) return;
    const nextBlocks = (content.blocks || []).map((block) => (block.id === blockId ? { ...block, ...patch } : block));
    emitContent({ ...content, blocks: nextBlocks }, actionType, { blockId, patch });
  };

  const deleteBlock = (blockId) => {
    if (!canEdit) return;
    const nextBlocks = (content.blocks || []).filter((block) => block.id !== blockId);
    emitContent({ ...content, blocks: nextBlocks }, "Deleted block", { blockId });
  };

  const addBlock = (block, actionType = "Added text") => {
    if (!canEdit) return;
    const nextBlocks = [...(content.blocks || []), block];
    emitContent({ ...content, blocks: nextBlocks }, actionType, { blockId: block.id });
    setSelectedBlockId(block.id);
  };

  const addTextBlock = () => {
    addBlock(createBlock({ type: "text", data: { html: "<p>Start typing...</p>" } }), "Added text");
  };

  const addDrawingBlock = () => {
    addBlock(createBlock({ type: "drawing", data: { dataUrl: "" }, width: 360, height: 220 }), "Added drawing");
  };

  const addImageFromUpload = async (file) => {
    if (!canEdit || !file) return;
    const upload = await uploadRoomFileApi(roomId, file);
    const block = createBlock({ type: "image", data: { url: upload.file.url }, width: 280, height: 220 });
    const nextBlocks = [...(content.blocks || []), block];
    emitContent({ ...content, blocks: nextBlocks }, "Inserted image", { file: upload.file }, "addMedia");
  };

  const addVideoFromUpload = async (file) => {
    if (!canEdit || !file) return;
    const upload = await uploadRoomFileApi(roomId, file);
    const block = createBlock({ type: "video", data: { url: upload.file.url, sourceType: "mp4" }, width: 320, height: 220 });
    const nextBlocks = [...(content.blocks || []), block];
    emitContent({ ...content, blocks: nextBlocks }, "Inserted video", { file: upload.file }, "addMedia");
  };

  const addYoutubeVideo = () => {
    if (!canEdit) return;
    const rawUrl = window.prompt("Enter YouTube URL");
    const embed = toYoutubeEmbedUrl(rawUrl || "");
    if (!embed) return;

    const block = createBlock({ type: "video", data: { url: embed, sourceType: "youtube" }, width: 360, height: 240 });
    const nextBlocks = [...(content.blocks || []), block];
    emitContent({ ...content, blocks: nextBlocks }, "Inserted video", { url: rawUrl, sourceType: "youtube" }, "addMedia");
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    if (!canEdit) return;

    const file = event.dataTransfer.files?.[0];
    if (!file) return;

    if (file.type.startsWith("image/")) {
      await addImageFromUpload(file);
      return;
    }

    if (file.type === "video/mp4") {
      await addVideoFromUpload(file);
    }
  };

  const handleUndo = () => {
    socketRef.current?.emit("undoOperation", { roomId });
    setSaveStatus("Saving...");
  };

  const handleRedo = () => {
    socketRef.current?.emit("redoOperation", { roomId });
    setSaveStatus("Saving...");
  };

  const handleRoleChange = async (targetUserId, nextRole) => {
    if (!isHost) return;
    await updateNotesPermissionApi(roomId, targetUserId, nextRole);
    socketRef.current?.emit("permissionUpdate", {
      roomId,
      targetUserId,
      role: nextRole
    });
  };

  const handleToggleLock = async (nextLockState) => {
    if (!isHost) return;
    await setNotesLockApi(roomId, nextLockState);
    socketRef.current?.emit("permissionUpdate", {
      roomId,
      isLocked: nextLockState
    });
  };

  const handleRestore = async (log) => {
    if (!isHost) return;
    const restored = await restoreNotesVersionApi(roomId, log.id);
    emitContent(restored.content, "Undo action", { restoredFromLogId: log.id }, "noteContentChange");
  };

  const onTextChange = (blockId, html) => {
    if (!canEdit) return;
    const nextBlocks = (content.blocks || []).map((block) =>
      block.id === blockId ? { ...block, data: { ...(block.data || {}), html } } : block
    );
    emitContent({ ...content, blocks: nextBlocks }, "Edited text", { blockId });
  };

  const onDrawingCommit = (blockId, dataUrl) => {
    if (!canEdit) return;
    const nextBlocks = (content.blocks || []).map((block) =>
      block.id === blockId ? { ...block, data: { ...(block.data || {}), dataUrl } } : block
    );
    emitContent({ ...content, blocks: nextBlocks }, "Edited text", { blockId, drawing: true });
  };

  const onMediaUrlChange = (blockId, url) => {
    if (!canEdit) return;

    const nextBlocks = (content.blocks || []).map((block) =>
      block.id === blockId ? { ...block, data: { ...(block.data || {}), url } } : block
    );
    emitContent({ ...content, blocks: nextBlocks }, "Edited text", { blockId, url });
  };

  const hydratedPermissions = useMemo(() => {
    const existingIds = new Set((permissions || []).map((perm) => String(perm.userId)));
    const userPermissions = users
      .filter((roomUser) => !existingIds.has(String(roomUser.userId)))
      .map((roomUser) => ({
        id: `temp-${roomUser.userId}`,
        userId: roomUser.userId,
        userName: roomUser.name || roomUser.email,
        role: "can_edit"
      }));
    return [...(permissions || []), ...userPermissions];
  }, [permissions, users]);

  return (
    <div className="flex min-h-0 flex-1 flex-col xl:flex-row">
      <section className="flex min-h-0 flex-1 flex-col p-2 sm:p-3">
        <div className="game-panel mb-2 grid gap-2 rounded-xl p-2 sm:grid-cols-2">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={!canEdit} onClick={addTextBlock} className="game-btn rounded px-3 py-1.5 text-xs font-semibold disabled:opacity-50">Text Box</button>
            <button type="button" disabled={!canEdit} onClick={addDrawingBlock} className="game-btn rounded px-3 py-1.5 text-xs font-semibold disabled:opacity-50">Draw</button>
            <button type="button" disabled={!canEdit} onClick={() => imageUploadRef.current?.click()} className="game-btn rounded px-3 py-1.5 text-xs font-semibold disabled:opacity-50">Image</button>
            <button type="button" disabled={!canEdit} onClick={addYoutubeVideo} className="game-btn rounded px-3 py-1.5 text-xs font-semibold disabled:opacity-50">YouTube</button>
            <button type="button" disabled={!canEdit} onClick={() => videoUploadRef.current?.click()} className="game-btn rounded px-3 py-1.5 text-xs font-semibold disabled:opacity-50">Upload MP4</button>
            <button type="button" disabled={!canEdit} onClick={handleUndo} className="game-btn rounded px-3 py-1.5 text-xs font-semibold disabled:opacity-50">Undo</button>
            <button type="button" disabled={!canEdit} onClick={handleRedo} className="game-btn rounded px-3 py-1.5 text-xs font-semibold disabled:opacity-50">Redo</button>
          </div>
          <PermissionPanel
            isHost={isHost}
            isLocked={isLocked}
            permissions={hydratedPermissions}
            currentUserId={String(user?.id || user?._id || "")}
            onRoleChange={handleRoleChange}
            onToggleLock={handleToggleLock}
          />

          <input
            ref={imageUploadRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) addImageFromUpload(file);
              event.target.value = "";
            }}
          />
          <input
            ref={videoUploadRef}
            type="file"
            accept="video/mp4"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) addVideoFromUpload(file);
              event.target.value = "";
            }}
          />
        </div>

        {error ? <p className="mb-2 rounded border border-orange-500/40 bg-orange-900/30 px-3 py-2 text-xs text-orange-200">{error}</p> : null}

        <div
          ref={dropRef}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-cyan-500/30 bg-slate-900/55"
        >
          {(content.blocks || []).map((block) => (
            <NoteBlock
              key={block.id}
              block={block}
              selected={selectedBlockId === block.id}
              canEdit={canEdit}
              onSelect={setSelectedBlockId}
              onUpdateBlock={(id, patch) => updateBlock(id, patch, "Edited text")}
              onDeleteBlock={deleteBlock}
              onTextChange={onTextChange}
              onDrawingCommit={onDrawingCommit}
              onMediaUrlChange={onMediaUrlChange}
            />
          ))}
        </div>

        <div className="game-panel mt-2 flex flex-wrap items-center justify-between rounded-xl px-3 py-2 text-xs">
          <span>Save status: {saveStatus}</span>
          <span>
            Permission: {isHost ? "Host (Can Edit)" : role === "can_edit" ? "Can Edit" : "View Only"}
            {isLocked ? " | Locked by host" : ""}
          </span>
        </div>
      </section>

      <ActivityLogPanel logs={logs} isHost={isHost} onRestore={handleRestore} />
    </div>
  );
};

export default NotesWorkspace;
