import ReactQuill from "react-quill";
import NotesDrawingCanvas from "./NotesDrawingCanvas";

const NoteBlock = ({
  block,
  selected,
  canEdit,
  onSelect,
  onUpdateBlock,
  onDeleteBlock,
  onTextChange,
  onDrawingCommit,
  onMediaUrlChange
}) => {
  const startDrag = (event) => {
    if (!canEdit) return;
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const initialX = block.x;
    const initialY = block.y;

    const onMove = (moveEvent) => {
      onUpdateBlock(block.id, {
        x: Math.max(0, initialX + (moveEvent.clientX - startX)),
        y: Math.max(0, initialY + (moveEvent.clientY - startY))
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startResize = (event) => {
    if (!canEdit) return;
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const initialW = block.width;
    const initialH = block.height;

    const onMove = (moveEvent) => {
      onUpdateBlock(block.id, {
        width: Math.max(160, initialW + (moveEvent.clientX - startX)),
        height: Math.max(120, initialH + (moveEvent.clientY - startY))
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      className={`absolute overflow-hidden rounded-xl border bg-slate-900/85 shadow-lg ${selected ? "border-cyan-300" : "border-cyan-500/30"}`}
      style={{ left: block.x, top: block.y, width: block.width, height: block.height }}
      onPointerDown={() => onSelect(block.id)}
    >
      <div className="flex items-center justify-between border-b border-cyan-500/25 bg-slate-950/80 px-2 py-1 text-xs" onPointerDown={startDrag}>
        <span className="font-semibold capitalize">{block.type} block</span>
        {canEdit ? (
          <button type="button" onClick={() => onDeleteBlock(block.id)} className="game-btn game-btn-warn rounded px-2 py-0.5 text-[11px]">
            Delete
          </button>
        ) : null}
      </div>

      <div className="h-[calc(100%-28px)]">
        {block.type === "text" ? (
          <ReactQuill
            theme="snow"
            value={block.data?.html || ""}
            onChange={(html) => onTextChange(block.id, html)}
            readOnly={!canEdit}
            className="h-full"
          />
        ) : null}

        {block.type === "drawing" ? (
          <NotesDrawingCanvas value={block.data?.dataUrl || ""} onCommit={(dataUrl) => onDrawingCommit(block.id, dataUrl)} disabled={!canEdit} />
        ) : null}

        {block.type === "image" ? (
          <img src={block.data?.url} alt="note media" className="h-full w-full object-cover" />
        ) : null}

        {block.type === "video" && block.data?.sourceType === "youtube" ? (
          <iframe src={block.data?.url} title="video" className="h-full w-full" allow="autoplay; encrypted-media" allowFullScreen />
        ) : null}

        {block.type === "video" && block.data?.sourceType !== "youtube" ? (
          <video src={block.data?.url} controls className="h-full w-full object-cover" />
        ) : null}
      </div>

      {canEdit && (block.type === "image" || block.type === "video") ? (
        <div className="absolute bottom-7 left-2 right-2">
          <input
            value={block.data?.url || ""}
            onChange={(e) => onMediaUrlChange(block.id, e.target.value)}
            className="w-full rounded border border-cyan-500/35 bg-slate-900/90 px-2 py-1 text-[11px] text-cyan-100"
            placeholder="Media URL"
          />
        </div>
      ) : null}

      {canEdit ? <button type="button" onPointerDown={startResize} className="absolute bottom-0 right-0 h-4 w-4 cursor-se-resize bg-cyan-500" /> : null}
    </div>
  );
};

export default NoteBlock;
