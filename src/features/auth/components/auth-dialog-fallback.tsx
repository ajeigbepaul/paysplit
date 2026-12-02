import { AuthDialog } from "./auth-dialog";

export function AuthDialogFallback({ title, description }: { title: string; description: string }) {
  return (
    <AuthDialog title={title} description={description}>
      <div role="status" aria-label="Loading form" className="flex flex-col gap-4">
        <div className="h-12 animate-pulse rounded-input bg-ink-100" />
        <div className="h-12 animate-pulse rounded-input bg-ink-100" />
        <div className="h-12 animate-pulse rounded-lg bg-ink-100" />
      </div>
    </AuthDialog>
  );
}
