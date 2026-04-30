export default function Home() {
  return (
    <main className="app-shell">
      <section className="card overflow-hidden">
        <div className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white">
          <p className="text-sm font-medium uppercase tracking-wide text-blue-100">CreditSea Assignment</p>
          <h1 className="mt-2 text-3xl font-bold md:text-4xl">Loan Management System</h1>
          <p className="mt-3 max-w-2xl text-blue-100">
            Borrowers apply for loans and internal teams process sanction, disbursement, and collections through a
            role-based dashboard.
          </p>
        </div>

        <div className="grid gap-4 p-6 md:grid-cols-3">
          <a href="/login" className="card hover:border-blue-300">
            <p className="card-title">Login / Register</p>
            <p className="muted mt-1">Authenticate as borrower or operations user.</p>
          </a>
          <a href="/borrower" className="card hover:border-blue-300">
            <p className="card-title">Borrower Portal</p>
            <p className="muted mt-1">Submit details, upload salary slip, and apply.</p>
          </a>
          <a href="/dashboard" className="card hover:border-blue-300">
            <p className="card-title">Operations Dashboard</p>
            <p className="muted mt-1">Manage loan lifecycle by role.</p>
          </a>
        </div>
      </section>
    </main>
  );
}
