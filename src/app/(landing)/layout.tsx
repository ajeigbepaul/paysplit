import { LandingScene } from "@/features/auth/components/landing-scene";

/**
 * One landing scene for `/` and every auth route (`/login`, `/signup`, `/signup/verify`,
 * `/forgot-password`). Layouts persist across navigations, so moving between the auth
 * modals swaps only the modal: the hero and its image are not re-mounted (no flicker).
 */
export default function LandingLayout({ children }: LayoutProps<"/">) {
  return <LandingScene>{children}</LandingScene>;
}
