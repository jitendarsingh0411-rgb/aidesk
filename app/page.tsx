export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-800 p-5">
        <h1 className="text-2xl font-bold text-blue-400">AI Desk</h1>
        <p className="mt-1 text-sm text-slate-400">
          Your Personal AI Workspace
        </p>
      </header>

      {/* Main Dashboard */}
      <main className="mx-auto max-w-6xl p-6">
        <h2 className="mb-2 text-3xl font-bold">Welcome to AI Desk</h2>

        <p className="mb-8 text-slate-400">
          Manage your AI tools from one place.
        </p>

        {/* Dashboard Cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["AI Agents", "0"],
            ["AI Builder", "Ready"],
            ["Automations", "0"],
            ["AI Chats", "0"],
          ].map(([name, value]) => (
            <div
              key={name}
              className="rounded-xl border border-slate-700 bg-slate-900 p-6"
            >
              <h3 className="text-lg font-semibold text-blue-400">{name}</h3>

              <p className="mt-4 text-3xl font-bold">{value}</p>
            </div>
          ))}
        </div>

        {/* Workspace */}
        <section className="mt-10 rounded-xl border border-slate-700 bg-slate-900 p-6">
          <h2 className="text-xl font-bold">My AI Workspace</h2>

          <p className="mt-3 text-slate-400">
            Your personal AI assistant platform is ready for development.
          </p>
        </section>
      </main>
    </div>
  );
}
