"use client";

export function FirstRunSetupForm({
  action,
}: {
  action: (formData: FormData) => void;
}) {
  return (
    <div className="bg-paper rounded-sm shadow-xl border-t-4 border-gold-500 p-8">
      <div className="mb-5 rounded-sm border border-gold-600/30 bg-gold-100/60 px-4 py-3 text-sm text-ink">
        <p className="font-medium mb-0.5">No account exists yet.</p>
        <p>Create the first administrator account to get started. This setup
        screen will not appear again once an account exists.</p>
      </div>

      <h2 className="font-display text-xl text-maroon-800 mb-1">Create administrator account</h2>
      <p className="text-sm text-ink-soft mb-6">
        This account will have full access to the system.
      </p>

      <form action={action} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-ink mb-1">
            Full name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            className="w-full rounded-sm border border-line bg-white px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-gold-600"
            placeholder="Your name"
          />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-ink mb-1">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="w-full rounded-sm border border-line bg-white px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-gold-600"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-ink mb-1">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="w-full rounded-sm border border-line bg-white px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-gold-600"
            placeholder="At least 8 characters"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-sm bg-maroon-700 hover:bg-maroon-800 text-white font-medium py-2.5 transition-colors"
        >
          Create account & sign in
        </button>
      </form>
    </div>
  );
}
