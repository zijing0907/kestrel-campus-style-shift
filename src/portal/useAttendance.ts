import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import type { AttendanceRecord } from "./timetable";
export function useAttendance() {
  const [user, setUser] = useState<User | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (live) {
        setUser(data.session?.user ?? null);
        setLoading(false);
        if (error) setError(error.message);
      }
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => {
      live = false;
      data.subscription.unsubscribe();
    };
  }, []);
  const reload = useCallback(async () => {
    if (!user) {
      setRecords([]);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("attendance_records")
      .select("session_id,week,status")
      .eq("user_id", user.id)
      .eq("term", "2026-27-1");
    if (error) setError(error.message);
    else {
      setRecords(data ?? []);
      setError("");
    }
    setLoading(false);
  }, [user]);
  useEffect(() => {
    void reload();
  }, [reload]);
  async function mark(sessionId: string, week: number, status: string) {
    if (!user || saving) return;
    setSaving(true);
    setError("");
    try {
      const base = supabase.from("attendance_records");
      const { error } =
        status === "unmarked"
          ? await base
              .delete()
              .eq("user_id", user.id)
              .eq("term", "2026-27-1")
              .eq("session_id", sessionId)
              .eq("week", week)
          : await base.upsert({
              user_id: user.id,
              term: "2026-27-1",
              session_id: sessionId,
              week,
              status,
            });
      if (error) setError(error.message);
      else await reload();
    } catch {
      setError("Attendance could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }
  return { user, records, loading, saving, error, mark, reload };
}
