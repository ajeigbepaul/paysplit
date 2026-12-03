import { Suspense } from "react";

import { AppHeader } from "@/features/shell/components/app-header";
import { displayFirstName, getCurrentUser } from "@/features/auth/get-current-user";

/**
 * Signed-in app shell: Figma "Navigation" above every app page. `proxy.ts` already
 * keeps signed-out users out of these routes; the header loads the user's name.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col bg-app-canvas">
      <Suspense
        fallback={<div className="h-[64px] border-b border-card-border-soft bg-surface-raised" />}
      >
        <Header />
      </Suspense>
      <div className="flex-1">{children}</div>
    </div>
  );
}

async function Header() {
  const me = await getCurrentUser("/dashboard");
  const firstName = displayFirstName(me);
  const fullName = [me.user.firstName, me.user.lastName].filter(Boolean).join(" ") || firstName;
  return (
    <AppHeader firstName={firstName} fullName={fullName} avatarUrl={me.user.profileImageUrl} />
  );
}
