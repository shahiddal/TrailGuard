import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

import AuthLayout from "../components/AuthLayout";
import Icon from "../components/Icon";
import PasswordInput from "../components/PasswordInput";
import { Alert } from "../components/ui/States";
import { btnPrimary, inputClass, labelClass } from "../components/ui/styles";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Your next adventure is waiting."
      sideTitle="Every trail starts with a plan."
      sideText="Log in to see your upcoming trips, packing lists and weather notes, all in one place."
    >
      <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft/55 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-brand-ink">
        <Icon name="shield" className="h-4 w-4" />
        Trail-ready, whenever you are
      </div>

      {error && <Alert className="mt-5">{error}</Alert>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label htmlFor="email" className={labelClass}>
            Email address
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className={inputClass}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="Your password"
          />
        </div>

        <button type="submit" disabled={loading} className={`${btnPrimary} w-full transition duration-200 hover:-translate-y-0.5`}>
          {loading && (
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              aria-hidden="true"
            />
          )}
          {loading ? "Logging in..." : "Login"}
          {!loading && <Icon name="arrow-right" className="h-4 w-4" />}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Don't have an account?{" "}
        <Link to="/register" className="rounded font-semibold text-brand-ink transition hover:underline">
          Register
        </Link>
      </p>
    </AuthLayout>
  );
}
