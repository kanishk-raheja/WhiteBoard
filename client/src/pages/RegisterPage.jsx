import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const RegisterPage = () => {
  const navigate = useNavigate();
  const { register, isAuthenticated } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated) navigate("/");
  }, [isAuthenticated, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await register(form);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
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
          <h1 className="text-2xl font-extrabold text-cyan-100 sm:text-3xl">Create Account</h1>
        </div>
        {error ? <p className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p> : null}
        <input
          type="text"
          placeholder="Name (optional)"
          className="w-full rounded-xl border border-cyan-500/30 bg-slate-900/70 px-3 py-2.5 text-cyan-100 placeholder:text-cyan-300/45"
          value={form.name}
          onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
        />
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
        <input
          type="password"
          required
          placeholder="Confirm password"
          className="w-full rounded-xl border border-cyan-500/30 bg-slate-900/70 px-3 py-2.5 text-cyan-100 placeholder:text-cyan-300/45"
          value={form.confirmPassword}
          onChange={(e) => setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
        />
        <button className="game-btn w-full rounded-xl py-2.5 font-semibold">
          Register
        </button>
        <p className="text-sm text-cyan-100/70">
          Already have account? <Link className="text-cyan-300 underline" to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
};

export default RegisterPage;
