const ToolButton = ({ active, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-xl px-2 py-2 text-sm font-semibold ${active ? "game-btn border-cyan-300/60 bg-cyan-600/25 text-cyan-100" : "game-btn text-cyan-100/85"}`}
  >
    {label}
  </button>
);

const pencilTypes = [
  { value: "classic", label: "Classic" },
  { value: "marker", label: "Marker" },
  { value: "calligraphy", label: "Calligraphy" },
  { value: "dotted", label: "Dotted" }
];

const ToolsPanel = ({
  className = "",
  tool,
  setTool,
  pencilType,
  setPencilType,
  color,
  setColor,
  strokeSize,
  setStrokeSize,
  eraserSize,
  setEraserSize,
  onUndo,
  onRedo,
  onClear
}) => {
  return (
    <aside className={`game-panel flex w-full shrink-0 flex-col gap-2 overflow-y-auto border-y-0 border-l-0 p-3 sm:w-56 sm:overflow-visible ${className}`}>
      <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300/85">Tools</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
        <ToolButton active={tool === "pencil"} label="Pencil" onClick={() => setTool("pencil")} />
        <ToolButton active={tool === "eraser"} label="Eraser" onClick={() => setTool("eraser")} />
      </div>

      {tool === "pencil" ? (
        <>
          <label className="text-xs font-medium">Pencil Type</label>
          <select
            value={pencilType}
            onChange={(e) => setPencilType(e.target.value)}
            className="rounded-xl border border-cyan-500/30 bg-slate-900/70 px-2 py-1 text-sm text-cyan-100"
          >
            {pencilTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </>
      ) : null}

      <label className="text-xs">Color</label>
      <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-full rounded-lg border border-cyan-500/35 bg-slate-900/70" />

      <label className="text-xs font-medium">Stroke Size: {strokeSize}px</label>
      <input
        type="range"
        min="1"
        max="30"
        value={strokeSize}
        onChange={(e) => setStrokeSize(Number(e.target.value))}
      />

      <label className="text-xs font-medium">Eraser Size: {eraserSize}px</label>
      <input
        type="range"
        min="4"
        max="40"
        value={eraserSize}
        onChange={(e) => setEraserSize(Number(e.target.value))}
      />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
        <ToolButton active={false} label="Undo" onClick={onUndo} />
        <ToolButton active={false} label="Redo" onClick={onRedo} />
      </div>
      <button
        type="button"
        onClick={onClear}
        className="game-btn game-btn-warn rounded-xl px-2 py-2 text-sm font-semibold"
      >
        Clear All
      </button>
    </aside>
  );
};

export default ToolsPanel;
