import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

import AuthLayout from "../components/AuthLayout";
import Icon from "../components/Icon";
import PasswordInput from "../components/PasswordInput";
import { Alert } from "../components/ui/States";
import { btnPrimary, inputClass, labelClass } from "../components/ui/styles";

export default function Register() {
  const { register, login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(form.name, form.email, form.password);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
      setLoading(false);
      return;
    }

    // Account created: log in with the same details, then go home
    try {
      await login(form.email, form.password);
      navigate("/");
    } catch {
      // Account exists but auto-login failed; let the user log in themselves
      navigate("/login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Start your adventure"
      subtitle="Create your account and plan safer trips."
      sideTitle="Explore more. Worry less."
      sideText="Build route checklists, keep weather notes and stay prepared for every trip you take."
    >
      <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft/55 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-brand-ink">
        <Icon name="compass" className="h-4 w-4" />
        Your next trail starts here
      </div>

      {error && <Alert className="mt-5">{error}</Alert>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label htmlFor="name" className={labelClass}>
            Full name
          </label>
          <input
            id="name"
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            minLength={2}
            maxLength={50}
            autoComplete="name"
            className={inputClass}
            placeholder="Your name"
          />
        </div>

        <div>
          <label htmlFor="email" className={labelClass}>
            Email address
          </label>
          <input
            id="email"
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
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
            name="password"
            value={form.password}
            onChange={handleChange}
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            aria-describedby="password-hint"
            placeholder="At least 8 characters"
          />
          <p id="password-hint" className="mt-1.5 text-xs text-ink-subtle">
            Use 8 or more characters.
          </p>
        </div>

        <button type="submit" disabled={loading} className={`${btnPrimary} w-full transition duration-200 hover:-translate-y-0.5`}>
          {loading && (
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
              aria-hidden="true"
            />
          )}
          {loading ? "Creating account..." : "Create account"}
          {!loading && <Icon name="arrow-right" className="h-4 w-4" />}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link to="/login" className="rounded font-semibold text-brand-ink transition hover:underline">
          Login
        </Link>
      </p>
    </AuthLayout>
  );
}
