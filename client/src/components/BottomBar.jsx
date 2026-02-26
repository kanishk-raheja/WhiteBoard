const BottomBar = ({ onShareToggle, isSharing, onThemeToggle, theme, onSaveImage, hasRemoteScreens }) => {
  return (
    <footer className="game-panel space-y-2 border-x-0 border-b-0 px-3 py-2.5 sm:px-4 sm:py-3">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <button
          type="button"
          onClick={onShareToggle}
          className={`game-btn rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm ${isSharing ? "game-btn-warn" : ""}`}
        >
          {isSharing ? "Stop Share" : "Start Screen Share"}
        </button>
        <button
          type="button"
          onClick={onThemeToggle}
          className="game-btn rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm"
        >
          Theme: {theme}
        </button>
        <button
          type="button"
          onClick={onSaveImage}
          className="game-btn col-span-2 rounded-xl px-3 py-2 text-xs font-semibold sm:col-auto sm:text-sm"
        >
          Save Canvas Image
        </button>
      </div>
      {hasRemoteScreens ? <p className="text-xs text-cyan-100/65">Remote screen streams:</p> : null}
    </footer>
  );
};

export default BottomBar;
