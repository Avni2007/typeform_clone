"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { login } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("creator@typeform.local");
  const [password, setPassword] = useState("typeform123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF9F7] text-[#191919] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-[#E5E3DF] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-8 h-8 rounded-lg bg-[#6B4EFF] flex items-center justify-center text-white font-semibold text-sm">
            T
          </div>
          <span className="font-semibold tracking-tight text-lg text-[#191919]">
            Typeform
          </span>
        </div>

        <h1 className="text-xl font-semibold text-[#191919] mb-1">
          Creator Sign In
        </h1>
        <p className="text-sm text-[#6B6B6B] mb-6">
          Sign in to manage your forms and view responses.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5A5A5A] mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DF] rounded-xl focus:outline-none focus:border-[#6B4EFF]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A5A5A] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E3DF] rounded-xl focus:outline-none focus:border-[#6B4EFF]"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#6B4EFF] hover:bg-[#583CE6] disabled:opacity-60 text-white text-sm font-medium py-2.5 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign in</span>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
