const OnlineUsers = ({ users }) => {
  return (
    <section className="min-h-24 border-b border-cyan-500/20 p-3 lg:h-[25%] lg:min-h-0">
      <h3 className="mb-2 text-sm font-semibold">Online Users</h3>
      <div className="space-y-1 overflow-y-auto text-sm">
        {!users.length ? <p className="text-xs text-cyan-100/55">No active users.</p> : null}
        {users.map((u) => (
          <div key={u.socketId} className="flex items-center justify-between rounded-lg border border-cyan-500/20 bg-slate-900/55 px-2 py-1.5">
            <span className="flex items-center gap-2 truncate">
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
              <span className="truncate">{u.name || u.email}</span>
            </span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.role === "host" ? "bg-orange-500/20 text-orange-200" : "bg-cyan-500/20 text-cyan-100"}`}>
              {u.role}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default OnlineUsers;
