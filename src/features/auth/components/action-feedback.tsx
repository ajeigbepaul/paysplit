import { Alert } from "@/components/ui/alert";
import type { AuthActionState } from "@/features/auth/types";

export function AuthActionError({ state }: { state: AuthActionState<unknown> }) {
  if (!state || state.ok) return null;
  return (
    <Alert variant="error" live>
      {state.error.message}
    </Alert>
  );
}

export function authFieldError(state: AuthActionState<unknown>, name: string) {
  if (!state || state.ok) return undefined;
  return state.error.fieldErrors?.[name]?.[0];
}
