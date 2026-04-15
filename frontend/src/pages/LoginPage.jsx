import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("aarav@example.com");
  const [password, setPassword] = useState("Pass@123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-md">
      <div className="glass-panel">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">Welcome Back</p>
        <h1 className="mt-1 text-3xl font-bold">Sign in to ShopAI</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Login to unlock personalized recommendations and real-time updates.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">
            Email
            <input className="input-base mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>

          <label className="block text-sm font-medium">
            Password
            <input
              className="input-base mt-1"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error ? <p className="text-sm text-rose-600">{error}</p> : null}

          <button className="btn-primary w-full" type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          New here? <Link className="font-semibold text-brand-700 dark:text-brand-300" to="/register">Create account</Link>
        </p>
      </div>
    </section>
  );
}

export default LoginPage;
