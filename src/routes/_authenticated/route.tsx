import { Fragment } from "react";
import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AccountProvider, accountQueryOptions } from "@/hooks/use-account";
import { PortalAccountBar } from "@/portal/PortalAccountBar";

// Every Kestrel Campus page except /auth and /reset-password sits under this gate.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context, location }) => {
    const { data } = await supabase.auth.getUser();
    // Signed-out visitors go to the one sign-in page and come back to this page afterwards.
    if (!data.user) throw redirect({ to: "/auth", search: { redirect: location.href } });
    const account = await context.queryClient.fetchQuery(accountQueryOptions(data.user.id));
    return { account };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { account } = Route.useRouteContext();
  return (
    <AccountProvider account={account}>
      <PortalAccountBar />
      {/* Remount pages when the account changes so no saved state carries over. */}
      <Fragment key={account.userId}>
        <Outlet />
      </Fragment>
    </AccountProvider>
  );
}
