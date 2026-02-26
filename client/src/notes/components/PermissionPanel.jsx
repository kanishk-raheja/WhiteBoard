const PermissionPanel = ({ isHost, isLocked, permissions, currentUserId, onRoleChange, onToggleLock }) => {
  const myPermission = permissions.find((perm) => perm.userId === currentUserId);

  return (
    <section className="game-panel rounded-xl p-3">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-sm font-semibold">Permissions</h4>
        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${isLocked ? "bg-orange-500/20 text-orange-200" : "bg-cyan-500/20 text-cyan-100"}`}>
          {isLocked ? "Locked" : "Unlocked"}
        </span>
      </div>

      {!isHost ? (
        <p className="text-xs text-cyan-100/70">Your role: {myPermission?.role || "can_edit"}</p>
      ) : (
        <>
          <button
            type="button"
            onClick={() => onToggleLock(!isLocked)}
            className="game-btn mb-2 rounded px-3 py-1.5 text-xs font-semibold"
          >
            {isLocked ? "Unlock Document" : "Lock Document"}
          </button>
          <div className="space-y-2">
            {permissions.map((perm) => (
              <div key={perm.id || perm.userId} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate">{perm.userName}</span>
                <select
                  value={perm.role}
                  onChange={(e) => onRoleChange(perm.userId, e.target.value)}
                  className="rounded border border-cyan-500/30 bg-slate-900/70 px-2 py-1 text-cyan-100"
                >
                  <option value="view_only">View Only</option>
                  <option value="can_edit">Can Edit</option>
                </select>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

export default PermissionPanel;
