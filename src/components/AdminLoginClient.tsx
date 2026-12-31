"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Lock, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function AdminLoginClient({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!configured) {
      setError("Supabase credentials are not configured yet. Add them to .env.local.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Unable to reach authentication service.");
      setLoading(false);
    }
  };

  const handleEnterDemo = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/demo-session", { method: "POST" });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Demo admin mode is unavailable.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Unable to start demo admin session.");
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16">
      <div className="w-full border hairline bg-[#13161D] p-8">
        <div className="flex items-center gap-2 text-[#D4AF37]">
          <Lock className="h-4 w-4" />
          <span className="text-[11px] uppercase tracking-[0.26em]">
            Authorized Access Only
          </span>
        </div>
        <h1 className="mt-3 font-display text-3xl text-[#E5E7EB]">
          Max Jewels Admin
        </h1>
        <p className="mt-2 text-xs text-[#9CA3AF]">
          Sign in with your Supabase administrator account to manage catalog,
          CSV imports, orders, and analytics.
        </p>

        {!configured ? (
          <div className="mt-5 space-y-3">
            <div className="flex items-start gap-2 border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>MVP Demo Mode:</strong> Supabase keys are not set in{" "}
                <code>.env.local</code> yet. Preview the full admin portal below.
              </span>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleEnterDemo()}
              className="btn-gold w-full py-3 text-xs font-semibold uppercase tracking-[0.22em]"
            >
              {loading ? "Opening Demo Portal..." : "Enter Demo Admin Portal"}
            </button>
          </div>
        ) : null}

        {error ? (
          <div className="mt-5 border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
            >
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="mt-1.5 w-full border hairline bg-[#0B0C10] px-3.5 py-2.5 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF]"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="mt-1.5 w-full border hairline bg-[#0B0C10] px-3.5 py-2.5 text-sm text-[#E5E7EB] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-gold mt-2 w-full py-3 text-xs font-semibold uppercase tracking-[0.22em]"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
