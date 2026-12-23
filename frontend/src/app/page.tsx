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
          <h1 className="mt-5 text-5xl font-semibold leading-tight md:text-7xl">Track every field.</h1>
          <p className="mt-6 max-w-xl text-lg text-white/70">Record your land, plan new crops and follow each planting from sowing to harvest.</p>
        </div>
        <div className="mt-10 flex min-h-96 flex-col justify-end rounded-3xl bg-cover bg-center p-8" style={{backgroundImage:"linear-gradient(transparent,#072e20),url(/fields.jpg)"}} data-image="fields">
          <p className="text-sm text-white/60">Farm management</p>
          <p className="mt-3 text-3xl font-semibold">Your land, crops and harvests</p>
        </div>
      </section>
    </main>
  );
}

