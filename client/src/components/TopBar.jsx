import { useAuth } from "../hooks/useAuth";

const TopBar = ({ roomId, participantCount, onLeave }) => {
  const { user } = useAuth();

  return (
    <header className="game-panel flex flex-wrap items-center justify-between gap-2 border-x-0 border-t-0 px-3 py-2.5 sm:px-4 sm:py-3">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-xs sm:text-sm">
        <span className="rounded-full border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 font-semibold text-cyan-200 sm:px-3">Room {roomId}</span>
        <span className="rounded-full border border-cyan-400/25 bg-slate-900/70 px-3 py-1 font-medium text-cyan-100">
          {participantCount} online
        </span>
        <span className="max-w-40 truncate rounded-full border border-cyan-500/25 bg-slate-900/70 px-3 py-1 text-cyan-100 sm:max-w-56">
          {user?.email}
        </span>
      </div>
      <button
        type="button"
        onClick={onLeave}
        className="game-btn game-btn-warn shrink-0 rounded-xl px-3 py-2 text-xs font-semibold sm:px-4 sm:text-sm"
      >
        Leave
      </button>
    </header>
  );
};

export default TopBar;
