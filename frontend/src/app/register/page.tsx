"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sprout } from "lucide-react";
import { api } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState("FARMER");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/v1/auth/register", { method: "POST", body: JSON.stringify({ fullName: form.get("fullName"), email: form.get("email"), password: form.get("password"), phone: form.get("phone"), city: form.get("city"), role, specialization: form.get("specialization") }) });
      router.push("/login?registered=1");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8f3] px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="flex items-center gap-2 font-bold text-green-900"><Sprout /> AgroNexus</Link>
        <form onSubmit={submit} className="mt-6 rounded-2xl bg-white p-7 shadow-[0_20px_60px_rgba(28,79,56,.10)] md:p-10">
          <h1 className="text-3xl font-semibold">Create your account</h1>
          <p className="mt-2 text-sm text-slate-500">Choose how you will use AgroNexus.</p>
          <div className="mt-6 grid grid-cols-3 gap-3">{["FARMER", "BUYER", "EXPERT"].map((item) => <button type="button" key={item} onClick={() => setRole(item)} className={`rounded-xl border px-3 py-4 text-sm font-semibold ${role === item ? "border-green-700 bg-green-50 text-green-900" : "border-slate-200"}`}>{item}</button>)}</div>
          {error && <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <label className="text-sm font-medium">Full name<input name="fullName" required className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4" /></label>
            <label className="text-sm font-medium">Email<input name="email" type="email" required className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4" /></label>
            <label className="text-sm font-medium">Password<input name="password" type="password" minLength={10} required className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4" /></label>
            <label className="text-sm font-medium">Phone<input name="phone" className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4" /></label>
            <label className="text-sm font-medium">City<input name="city" className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4" /></label>
            {role === "EXPERT" && <label className="text-sm font-medium">Specialization<input name="specialization" className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4" /></label>}
          </div>
          <button disabled={busy} className="mt-7 h-12 w-full rounded-lg bg-[#1d563f] font-semibold text-white">{busy ? "Creating account..." : "Create account"}</button>
          <p className="mt-5 text-center text-sm text-slate-500">Already registered? <a className="font-semibold text-green-800" href="/login">Sign in</a></p>
        </form>
      </div>
    </main>
  );
}
