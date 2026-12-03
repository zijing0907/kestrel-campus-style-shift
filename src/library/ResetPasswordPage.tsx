import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    setValid(params.get("type") === "recovery");
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) setError(updateError.message);
    else {
      setDone(true);
      setTimeout(() => navigate({ to: "/auth", replace: true }), 1200);
    }
    setBusy(false);
  }

  return (
    <main className="grid min-h-screen place-items-center bg-secondary/50 px-4">
      <div className="w-full max-w-md rounded-2xl border bg-card p-7 shadow-sm">
        <span className="grid size-11 place-items-center rounded-lg bg-navy text-navy-foreground">
          <BookOpen />
        </span>
        <h1 className="mt-5 font-display text-3xl uppercase text-navy">Choose a new password</h1>
        {done ? (
          <p role="status" className="mt-4 rounded-md bg-primary/10 p-3 text-sm text-primary">
            Password updated. Returning you to sign in…
          </p>
        ) : valid ? (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newPassword">New password</Label>
              <Input
                id="newPassword"
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button className="w-full" disabled={busy}>
              {busy ? "Updating…" : "Update password"}
            </Button>
          </form>
        ) : (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">
              This reset link is missing or no longer valid. Request a fresh link from the sign-in
              page.
            </p>
            <Button className="mt-5" variant="outline" onClick={() => navigate({ to: "/auth" })}>
              Back to sign in
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
