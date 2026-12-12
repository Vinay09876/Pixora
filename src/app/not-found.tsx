import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { ROUTES } from "@/lib/constants";

// Next.js adds <meta name="robots" content="noindex"> and the 404 status for this page automatically.
export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="font-display text-sm font-medium text-violet-300">404</p>
      <h1 className="font-display text-2xl font-semibold">Page not found</h1>
      <p className="max-w-sm text-muted">The page you are looking for does not exist or has moved.</p>
      <ButtonLink href={ROUTES.home} variant="secondary">
        Back to home
      </ButtonLink>
    </main>
  );
}
