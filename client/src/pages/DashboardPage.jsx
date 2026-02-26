import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createRoomApi, joinRoomApi } from "../api/roomApi";
import { useAuth } from "../hooks/useAuth";

const DashboardPage = () => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const createRoom = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await createRoomApi();
      navigate(`/room/${data.room.roomId}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create room");
    } finally {
      setLoading(false);
    }
  };

  const joinRoom = async () => {
    if (!joinCode.trim()) return;
    setError("");
    setLoading(true);
    try {
      await joinRoomApi(joinCode.trim().toUpperCase());
      navigate(`/room/${joinCode.trim().toUpperCase()}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not join room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center p-3 sm:p-4">
      <div className="game-panel w-full max-w-xl space-y-5 rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Command Deck</p>
            <h1 className="text-2xl font-extrabold text-cyan-100 sm:text-3xl">Whiteboard Dashboard</h1>
          </div>
          <button
            onClick={logout}
            className="game-btn self-start rounded-xl px-3 py-2 text-sm font-semibold"
          >
            Logout
          </button>
        </div>
        <p className="text-sm text-cyan-100/70">Signed in as {user?.email}</p>
        {error ? <p className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p> : null}
        <button
          onClick={createRoom}
          disabled={loading}
          className="game-btn w-full rounded-xl py-3 font-semibold disabled:opacity-50"
        >
          Create New Room
        </button>
        <div className="game-panel space-y-2 rounded-xl p-4">
          <p className="text-sm font-semibold text-cyan-100">Join Existing Room</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter room ID"
              className="flex-1 rounded-xl border border-cyan-500/30 bg-slate-900/70 px-3 py-2 text-cyan-100 placeholder:text-cyan-300/45"
            />
            <button
              onClick={joinRoom}
              disabled={loading}
              className="game-btn rounded-xl px-4 py-2 font-semibold sm:w-auto"
            >
              Join
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
