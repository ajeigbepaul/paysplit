import type { ActionResult } from "@/lib/api/action";

export type AuthActionState<T = void> = ActionResult<T> | null;
