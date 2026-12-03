import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export type Crumb = { label: string; href?: string };

export interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  breadcrumbs?: Crumb[];
  actions?: ReactNode;
  className?: string;
}

/** Page title + breadcrumbs + actions, as in every Figma app screen. One `h1` per page. */
export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("flex flex-wrap items-start justify-between gap-4", className)}>
      {/* Figma "Overview": title Arimo 24/32, 8 px to the breadcrumbs; "/" is Public Sans. */}
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="font-arimo text-2xl leading-8 font-normal tracking-[0.005em] text-black">
          {title}
        </h1>
        {breadcrumbs?.length ? (
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-sm tracking-[0.005em]">
              {breadcrumbs.map((crumb, index) => {
                const last = index === breadcrumbs.length - 1;
                return (
                  <li key={`${crumb.label}-${index}`} className="flex items-center gap-2">
                    {crumb.href && !last ? (
                      // Hrefs come from code, not user input; typed routes are checked at call sites.
                      <Link
                        href={crumb.href as never}
                        className="font-medium text-text-link hover:underline"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        aria-current={last ? "page" : undefined}
                        className="text-breadcrumb-current"
                      >
                        {crumb.label}
                      </span>
                    )}
                    {!last ? (
                      <span
                        aria-hidden="true"
                        className="font-public font-medium text-breadcrumb-separator"
                      >
                        /
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}
        {description ? <p className="text-sm text-text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
