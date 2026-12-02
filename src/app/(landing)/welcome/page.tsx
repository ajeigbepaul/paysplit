import type { Metadata } from "next";
import { Suspense } from "react";

import { WelcomeDialog } from "@/features/auth/components/welcome-dialog";
import { displayFirstName, getCurrentUser } from "@/features/auth/get-current-user";

export const metadata: Metadata = { title: "Welcome" };

/**
 * `/welcome`: the end of signup. The welcome modal sits on the shared landing scene
 * (`(landing)/layout.tsx`), so the hero stays put as the password modal hands over.
 * `proxy.ts` only lets signed-in users reach this route.
 */
export default function WelcomePage() {
  return (
    <Suspense fallback={null}>
      <Welcome />
    </Suspense>
  );
}

async function Welcome() {
  const me = await getCurrentUser("/welcome");
  return <WelcomeDialog firstName={displayFirstName(me)} />;
}
