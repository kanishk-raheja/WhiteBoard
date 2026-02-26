import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const LoginPage = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated) navigate("/");
  }, [isAuthenticated, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await login(form);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center p-3 sm:p-4">
      <form
        onSubmit={submit}
        className="game-panel w-full max-w-md space-y-4 rounded-2xl p-5 sm:p-7"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Mission Console</p>
          <h1 className="text-2xl font-extrabold text-cyan-100 sm:text-3xl">Welcome Back</h1>
        </div>
        {error ? <p className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p> : null}
        <input
          type="email"
          required
          placeholder="Email"
          className="w-full rounded-xl border border-cyan-500/30 bg-slate-900/70 px-3 py-2.5 text-cyan-100 placeholder:text-cyan-300/45"
          value={form.email}
          onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
        />
        <input
          type="password"
          required
          placeholder="Password"
          className="w-full rounded-xl border border-cyan-500/30 bg-slate-900/70 px-3 py-2.5 text-cyan-100 placeholder:text-cyan-300/45"
          value={form.password}
          onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
        />
        <button className="game-btn w-full rounded-xl py-2.5 font-semibold">
          Login
        </button>
        <p className="text-sm text-cyan-100/70">
          New user? <Link className="text-cyan-300 underline" to="/register">Create account</Link>
        </p>
      </form>
    </div>
  );
};

export default LoginPage;
