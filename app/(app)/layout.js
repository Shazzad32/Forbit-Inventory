import { Suspense } from "react";
import AppShell from "@/components/AppShell";
import Toast from "@/components/Toast";
import { assertAuth } from "@/lib/session";

// Shared frame for every page except /login. Also signs out accounts that were deleted or disabled.
export default async function AppLayout({ children }) {
  const user = await assertAuth();
  return (
    <AppShell user={{ username: user.username, name: user.name, role: user.role }}>
      {children}
      <Suspense fallback={null}>
        <Toast />
      </Suspense>
    </AppShell>
  );
}
