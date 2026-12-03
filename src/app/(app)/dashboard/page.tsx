import { Suspense } from "react";

import { SignOutControl } from "@/features/auth/components/sign-out-control";
import { getCurrentUser } from "@/features/auth/get-current-user";
import { setupChecklistSchema } from "@/features/onboarding/schemas";
import { SetupChecklistLauncher } from "@/features/setup/components/setup-checklist-launcher";
import { getSetupData } from "@/features/setup/get-setup-data";

export default function DashboardPage() {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-4xl flex-col justify-center px-5 py-12 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-tight text-text sm:text-h1">Your dashboard</h1>
      <p className="mt-3 max-w-xl text-text-muted">
        Your account is ready. The full dashboard is coming next.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Suspense fallback={null}>
          <SetupChecklist />
        </Suspense>
        <SignOutControl />
      </div>
    </main>
  );
}

/** The "Configure your Salary Partitions" modal, open until setup is complete. */
async function SetupChecklist() {
  const me = await getCurrentUser("/dashboard");
  const checklist = me.onboarding?.setupChecklist ?? setupChecklistSchema.parse({});
  const data = await getSetupData(checklist);
  return <SetupChecklistLauncher data={data} />;
}
