"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, Session } from "@/lib/api";
import { setSession } from "@/lib/session";

type Mode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const payload = {
      name: fd.get("name"),
      email: fd.get("email"),
      password: fd.get("password"),
      role: fd.get("role"),
    };

    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const data = await apiRequest<Session>(path, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setSession(data);
      router.push(data.user.role === "BORROWER" ? "/borrower" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <div className="mx-auto max-w-md">
        <div className="mb-4 text-center">
          <h1 className="text-3xl font-bold">{mode === "login" ? "Welcome Back" : "Create Account"}</h1>
          <p className="muted mt-1">Access borrower portal or operations dashboard securely.</p>
        </div>

        <div className="card">
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
        <button
          className={`rounded-md px-3 py-2 text-sm font-medium ${mode === "login" ? "bg-white text-blue-700 shadow" : "text-slate-600"} disabled:opacity-60`}
          onClick={() => setMode("login")}
          disabled={loading}
          type="button"
        >
          Login
        </button>
        <button
          className={`rounded-md px-3 py-2 text-sm font-medium ${mode === "register" ? "bg-white text-blue-700 shadow" : "text-slate-600"} disabled:opacity-60`}
          onClick={() => setMode("register")}
          disabled={loading}
          type="button"
        >
          Register
        </button>
      </div>
      <form onSubmit={onSubmit} className="space-y-3">
        {mode === "register" && (
          <>
            <input className="input" name="name" placeholder="Full name" required />
            <select className="input" name="role" defaultValue="BORROWER">
              <option value="BORROWER">Borrower</option>
              <option value="SALES">Sales</option>
              <option value="SANCTION">Sanction</option>
              <option value="DISBURSEMENT">Disbursement</option>
              <option value="COLLECTION">Collection</option>
              <option value="ADMIN">Admin</option>
            </select>
          </>
        )}
        <input className="input" name="email" type="email" placeholder="Email" required />
        <div className="relative">
          <input
            className="input pr-20"
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            required
          />
          <button
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            onClick={() => setShowPassword((prev) => !prev)}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <p className="muted">Tip: use seeded credentials from the README for quick role testing.</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn-success w-full disabled:opacity-60" disabled={loading} type="submit">
          {loading ? "Please wait..." : mode === "login" ? "Login" : "Register"}
        </button>
      </form>
    </div>
    </div>
    </main>
  );
}
