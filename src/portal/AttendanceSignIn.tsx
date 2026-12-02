import { useState } from "react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
export function AttendanceSignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signup, setSignup] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setMessage("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/timetable`,
      });
      if (result.error) setMessage(result.error.message);
    } catch {
      setMessage("Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="border-y border-border py-5">
      <h2 className="font-display text-xl text-navy">Save your attendance</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Sign in to keep your attendance private. No attendance has been recorded yet.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button disabled={busy} variant="outline" onClick={() => void social("google")}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          Continue with Google
        </Button>
        <Button disabled={busy} variant="outline" onClick={() => void social("lovable")}>
          <LovableMark />
          Continue with Lovable
        </Button>
      </div>
      <form
        className="mt-4 flex max-w-xl flex-wrap items-end gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage("");
          try {
            const result = signup
              ? await supabase.auth.signUp({
                  email,
                  password,
                  options: { emailRedirectTo: `${window.location.origin}/timetable` },
                })
              : await supabase.auth.signInWithPassword({ email, password });
            if (result.error) setMessage(result.error.message);
            else if (signup && !result.data.session)
              setMessage("Check your email to confirm your account, then sign in.");
          } catch {
            setMessage("Sign-in failed. Please try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="text-xs">
          Email
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 block h-9 rounded-md border border-input bg-background px-3 text-sm"
          />
        </label>
        <label className="text-xs">
          Password
          <input
            required
            minLength={8}
            type="password"
            autoComplete={signup ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 block h-9 rounded-md border border-input bg-background px-3 text-sm"
          />
        </label>
        <Button disabled={busy} type="submit">
          {signup ? "Create account" : "Sign in"}
        </Button>
      </form>
      <Button variant="link" size="sm" onClick={() => setSignup(!signup)}>
        {signup ? "Already have an account? Sign in" : "Create an account"}
      </Button>
      {message && (
        <p role="status" className="mt-2 text-sm text-brand">
          {message}
        </p>
      )}
    </section>
  );
}
