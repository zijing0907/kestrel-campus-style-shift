import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BookOpen, KeyRound, Mail } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Mode = "signin" | "signup" | "forgot";
const DEMO_PASSWORD = "KestrelLibrary!26";

function GoogleLogo() {
  return (
    <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24">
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
  );
}

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("ameera.nordin@student.kestrel.example");
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/library", replace: true });
    });
  }, [navigate]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setMessage(null);
    setError(null);
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    if (mode === "signin") {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) setError(signInError.message);
      else navigate({ to: "/library" });
    } else if (mode === "signup") {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/auth`,
        },
      });
      if (signUpError) setError(signUpError.message);
      else if (!data.session)
        setMessage("Check your email to confirm your account, then return here to sign in.");
      else navigate({ to: "/library" });
    } else {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) setError(resetError.message);
      else setMessage("If that account exists, a password reset link is on its way.");
    }
    setBusy(false);
  }

  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setError(null);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      setError(result.error.message);
      setBusy(false);
    } else if (!result.redirected) navigate({ to: "/library" });
  }

  const sample = (sampleEmail: string) => {
    switchMode("signin");
    setEmail(sampleEmail);
    setPassword(DEMO_PASSWORD);
  };

  return (
    <div className="min-h-screen bg-secondary/50 lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="hidden bg-navy p-12 text-navy-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-lg bg-background/10">
            <BookOpen />
          </span>
          <span className="font-display text-2xl uppercase tracking-wide">Kestrel Library</span>
        </div>
        <div className="max-w-xl">
          <p className="text-sm font-medium uppercase tracking-[0.25em] text-background/70">
            Your reading, in one place
          </p>
          <h1 className="mt-5 font-display text-6xl font-medium uppercase leading-[1.05]">
            Find your next
            <br />
            good idea.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-background/75">
            Reserve a copy, follow the queue and keep track of due dates. Library staff use the same
            live records at the counter.
          </p>
        </div>
        <p className="text-xs text-background/60">
          Kestrel Bay University · fictional demonstration library
        </p>
      </section>
      <main className="flex items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-10 place-items-center rounded-lg bg-navy text-navy-foreground">
              <BookOpen />
            </span>
            <span className="font-display text-2xl uppercase text-navy">Kestrel Library</span>
          </div>
          <p className="text-sm font-medium text-brand">
            {mode === "forgot" ? "Account recovery" : "Welcome to the library"}
          </p>
          <h2 className="mt-1 font-display text-4xl uppercase tracking-tight text-navy">
            {mode === "signin"
              ? "Sign in"
              : mode === "signup"
                ? "Create your account"
                : "Reset your password"}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {mode === "signin"
              ? "Use your student or library staff account."
              : mode === "signup"
                ? "New accounts are student accounts with a unique Student ID."
                : "We’ll send a secure reset link to your email."}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Full name</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  minLength={2}
                  autoComplete="name"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  className="pl-9"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </div>
            {mode !== "forgot" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-xs font-medium text-brand hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    className="pl-9"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  />
                </div>
              </div>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </p>
            )}
            {message && (
              <p role="status" className="rounded-md bg-primary/10 px-3 py-2 text-sm text-primary">
                {message}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy
                ? "Please wait…"
                : mode === "signin"
                  ? "Sign in"
                  : mode === "signup"
                    ? "Create student account"
                    : "Send reset link"}
            </Button>
          </form>

          {mode !== "forgot" && (
            <>
              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">or continue with</span>
                <span className="h-px flex-1 bg-border" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  className="border-google-border bg-google text-google-foreground hover:bg-google/90"
                  disabled={busy}
                  onClick={() => social("google")}
                >
                  <GoogleLogo />
                  Continue with Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => social("lovable")}
                >
                  <LovableMark />
                  Continue with Lovable
                </Button>
              </div>
            </>
          )}

          <p className="mt-5 text-center text-sm text-muted-foreground">
            {mode === "signin"
              ? "New to Kestrel?"
              : mode === "signup"
                ? "Already registered?"
                : "Remembered your password?"}{" "}
            <button
              className="font-medium text-brand hover:underline"
              onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
            >
              {mode === "signin" ? "Create a student account" : "Sign in"}
            </button>
          </p>

          {mode === "signin" && (
            <div className="mt-8 rounded-xl border bg-card p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-navy">
                Try a sample account
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Password for every sample:{" "}
                <code className="font-semibold text-foreground">{DEMO_PASSWORD}</code>
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => sample("ameera.nordin@student.kestrel.example")}
                >
                  Student · Ameera
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => sample("siti.rahman@library.kestrel.example")}
                >
                  Staff · Siti
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
