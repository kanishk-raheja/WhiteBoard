const ActivityLogPanel = ({ logs, isHost, onRestore }) => {
  return (
    <aside className="game-panel flex h-full w-full flex-col border-y-0 border-r-0 p-3 lg:w-80">
      <h3 className="mb-3 text-sm font-semibold">Activity Log</h3>
      <div className="space-y-2 overflow-y-auto text-xs">
        {!logs.length ? <p className="text-cyan-100/55">No activity yet.</p> : null}
        {logs.map((log) => (
          <div key={log.id || log.timestamp} className="rounded-lg border border-cyan-500/20 bg-slate-900/55 p-2">
            <p className="font-semibold text-cyan-100">{log.userName}</p>
            <p className="text-cyan-100/80">{log.actionType}</p>
            <p className="text-[11px] text-cyan-100/55">{new Date(log.timestamp).toLocaleString()}</p>
            {isHost && log.payload?.nextContent ? (
              <button
                type="button"
                onClick={() => onRestore(log)}
                className="game-btn mt-1 rounded px-2 py-1 text-[11px] font-semibold"
              >
                Restore
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </aside>
  );
};

export default ActivityLogPanel;
