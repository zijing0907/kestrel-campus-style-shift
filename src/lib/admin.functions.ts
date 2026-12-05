import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { APP_ROLES, isAppRole, type AppRole } from "@/lib/account";

export type ManagedAccount = {
  userId: string;
  fullName: string;
  email: string;
  studentId: string | null;
  staffId: string | null;
  programme: string | null;
  yearOfStudy: number | null;
  roles: AppRole[];
};

const uuid = z.string().regex(/^[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$/);

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

/** Every account with its roles. Admins only; the database refuses the same request from anyone else. */
export const listAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ManagedAccount[]> => {
    const admin = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    fail(admin.error);
    if (admin.data !== true) throw new Error("Administrator access is required.");
    const [profiles, roles] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("id,full_name,email,student_id,staff_id,programme,year_of_study")
        .order("full_name"),
      context.supabase.from("user_roles").select("user_id,role"),
    ]);
    fail(profiles.error);
    fail(roles.error);
    return (profiles.data ?? []).map((profile) => ({
      userId: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      studentId: profile.student_id,
      staffId: profile.staff_id,
      programme: profile.programme,
      yearOfStudy: profile.year_of_study,
      roles: (roles.data ?? [])
        .filter((row) => row.user_id === profile.id)
        .map((row) => row.role)
        .filter(isAppRole),
    }));
  });

/** Gives or removes one role. The database function checks the caller is an admin. */
export const setAccountRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ userId: uuid, role: z.enum(APP_ROLES), enabled: z.boolean() }))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("admin_set_user_role", {
      p_user_id: data.userId,
      p_role: data.role,
      p_enabled: data.enabled,
    });
    fail(result.error);
    return { success: true };
  });

/** Sets a person's programme and year of study. Admins only. */
export const updateAccountStudy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      userId: uuid,
      programme: z.string().trim().max(120),
      yearOfStudy: z.number().int().min(1).max(8).nullable(),
    }),
  )
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("admin_update_profile", {
      p_user_id: data.userId,
      p_programme: data.programme,
      // The generated type marks this as a number; the database accepts no year as well.
      p_year_of_study: data.yearOfStudy as number,
    });
    fail(result.error);
    return { success: true };
  });
