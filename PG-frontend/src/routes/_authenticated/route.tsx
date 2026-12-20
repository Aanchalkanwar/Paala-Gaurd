import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";
import { FarmSelectionProvider } from "@/hooks/useFarmData";
import { auth } from "@/services/auth";

// Signed-in area. The session lives in the browser (Cognito tokens or the demo session), so
// this subtree is client-rendered and the gate runs in the browser only.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const user = await auth.getCurrentUser();
    if (!user) throw redirect({ to: "/" });
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  return (
    <FarmSelectionProvider>
      <AppShell>
        <Outlet />
      </AppShell>
    </FarmSelectionProvider>
  );
}
