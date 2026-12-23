export default function Home() {
  return (
    <main className="min-h-screen bg-[#173f31] text-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <strong className="text-xl">AgroNexus</strong>
        <div className="flex gap-3">
          <a href="/login" className="rounded-lg border border-white/30 px-4 py-2 text-sm">Sign in</a>
          <a href="/register" className="rounded-lg bg-lime-300 px-4 py-2 text-sm font-semibold text-green-950">Create account</a>
        </div>
      </nav>
      <section className="mx-auto grid min-h-[70vh] max-w-6xl items-center px-6 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-lime-300">Pakistan&apos;s agricultural network</p>
          <h1 className="mt-5 text-5xl font-semibold leading-tight md:text-7xl">Grow smarter. Trade better.</h1>
          <p className="mt-6 max-w-xl text-lg text-white/70">A centralized marketplace and decision platform for farmers, buyers and agricultural experts.</p>
        </div>
        <div className="mt-10 rounded-3xl border border-white/10 bg-white/5 p-8">
          <p className="text-sm text-white/60">Phase 1 platform</p>
          <p className="mt-3 text-3xl font-semibold">Secure accounts<br />Connected farming</p>
        </div>
      </section>
    </main>
  );
}
