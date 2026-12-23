"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Sprout } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/v1/auth/login", { method: "POST", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      await refresh();
      router.push("/dashboard");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2 bg-[#f7f8f3]">
      <section className="hidden flex-col justify-between bg-[#173f31] p-12 text-white lg:flex">
        <div className="flex items-center gap-3 text-xl font-bold"><Sprout /> AgroNexus</div>
        <div><p className="text-sm font-semibold uppercase tracking-widest text-lime-300">Farmer-first intelligence</p><h1 className="mt-4 max-w-xl text-5xl font-semibold leading-tight">Grow with better information.</h1></div>
        <p className="text-sm text-white/70">Secure access for farmers, buyers and agricultural experts.</p>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-[0_20px_60px_rgba(28,79,56,.10)]">
          <h2 className="text-3xl font-semibold">Welcome back</h2>
          <p className="mt-2 text-sm text-slate-500">Sign in to your AgroNexus account.</p>
          {error && <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <label className="mt-7 block text-sm font-medium">Email address<input name="email" type="email" required className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4 outline-none focus:border-green-700" /></label>
          <label className="mt-5 block text-sm font-medium">Password
            <div className="relative mt-2"><input name="password" type={showPassword ? "text" : "password"} required className="h-12 w-full rounded-lg border border-slate-200 px-4 pr-12 outline-none focus:border-green-700" /><button type="button" aria-label="Toggle password visibility" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-3 text-slate-400">{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button></div>
          </label>
          <button disabled={busy} className="mt-7 h-12 w-full rounded-lg bg-[#1d563f] font-semibold text-white disabled:opacity-60">{busy ? "Signing in..." : "Sign in"}</button>
          <p className="mt-5 text-center text-sm text-slate-500">New here? <a className="font-semibold text-green-800" href="/register">Create an account</a></p>
        </form>
      </section>
    </main>
  );
}
