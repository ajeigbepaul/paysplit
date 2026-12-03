"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight2, Notification as BellIcon } from "iconsax-reactjs";

import { notificationKeys } from "@/features/notifications/keys";
import { notificationPageSchema, type Notification } from "@/features/notifications/schemas";
import { endpoints } from "@/lib/api/endpoints";
import { bffFetch } from "@/lib/query/browser-fetch";
import { cn } from "@/lib/utils/cn";

/** Figma draws three cards and three dots: the latest three notifications. */
const LIMIT = 3;
/** No realtime channel upstream: poll the feed (API-FINDINGS A22). */
const POLL_MS = 60_000;
/** How long a card stays in front before it is swiped away. */
const ADVANCE_MS = 6_000;
/** Length of the swipe-out animation. */
const EXIT_MS = 450;
/** Horizontal drag (px) that counts as a swipe. */
const SWIPE_PX = 40;

const EMPTY = "You’re all caught up. New splits and account updates will show here.";

/**
 * Where each card sits and how it is filled, from the Figma layers. Cards rotate about
 * their top-left corner and fade into the hero through layer opacity:
 * - front: 23 % glow on black, opacity 1
 * - second (3.1°): 55 % glow on black, opacity 0.35
 * - third (4.21°): 23 % glow on 24 % black. Figma's 0.15 vanishes over our hero, so it
 *   is 0.4 with a faint edge (owner feedback, FIGMA-GAPS G-54).
 * Back cards show their "View" header at the card's opacity; only the front shows text.
 */
const DEPTH = [
  { transform: "translate(0px, 0px) rotate(0deg)", z: 30, base: 1, glow: 0.23, opacity: 1 },
  {
    transform: "translate(51.99px, 47.33px) rotate(3.1deg)",
    z: 20,
    base: 1,
    glow: 0.55,
    opacity: 0.35,
  },
  {
    transform: "translate(95.56px, 128.27px) rotate(4.21deg)",
    z: 10,
    base: 0.24,
    glow: 0.23,
    opacity: 0.4,
  },
] as const;

/**
 * The card fill as Figma draws it: black (or 24 % black) under a Primary 500 radial
 * glow whose ellipse is rotated 31.5° (CSS gradients can't rotate, so it's an SVG with
 * Figma's exact gradient transform, relative to the 329 × 323 card).
 */
function CardFill({ base, glow }: { base: number; glow: number }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 329 323"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full"
    >
      <defs>
        <radialGradient
          id={id}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(79.5 260.5) rotate(31.5123) scale(197.061 661.533)"
        >
          <stop stopColor="#33A7F5" />
          <stop offset="0.45" stopColor="#33A7F5" stopOpacity="0.74902" />
          <stop offset="1" stopColor="#33A7F5" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="329" height="323" fill="#000" fillOpacity={base} />
      <rect width="329" height="323" fill={`url(#${id})`} fillOpacity={glow} />
    </svg>
  );
}

const EXIT = "translate(-115%, -6px) rotate(-8deg)";

function body(n: Notification | undefined) {
  return n?.body ?? n?.message ?? n?.title ?? EMPTY;
}

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function CardHeader({ interactive }: { interactive: boolean }) {
  const view = (
    <>
      View
      <ArrowRight2 size={14} aria-hidden="true" />
    </>
  );
  return (
    <div className="flex items-center justify-between text-sm leading-[17px]">
      <p className="flex items-center gap-2 text-white">
        <BellIcon size={14} aria-hidden="true" />
        Notification
      </p>
      {interactive ? (
        <Link
          href={"/notifications" as Route}
          className="flex items-center gap-1 text-text-link hover:underline"
        >
          {view}
        </Link>
      ) : (
        <span className="flex items-center gap-1 text-text-link">{view}</span>
      )}
    </div>
  );
}

type Card = { key: string; notification: Notification | undefined };

/**
 * Figma hero "Notification" deck (329 × 323 cards, clipped by the hero band). The front
 * card shows the newest notification; every few seconds it is swiped off to the left and
 * the card behind comes forward, then it rejoins the back of the deck. Users can swipe
 * the front card themselves (drag left = next, right = previous) or use the dots.
 * Auto-advance pauses on hover/focus and for reduced motion. The feed is polled every
 * minute, so a new notification arrives at the front. Hidden below `xl` (1280), where it would run under the greeting.
 */
export function NotificationStack({ notifications }: { notifications: Notification[] }) {
  const { data } = useQuery({
    queryKey: notificationKeys.list({ page: 1, limit: LIMIT, unreadOnly: false }),
    queryFn: ({ signal }) =>
      bffFetch(endpoints.notifications.list(), {
        query: { limit: LIMIT },
        schema: notificationPageSchema,
        signal,
      }),
    refetchInterval: POLL_MS,
  });
  const items = (data?.items ?? notifications).slice(0, LIMIT);
  const count = items.length;

  // Always three cards, as drawn; decorative fillers when there are fewer notifications.
  const cards: Card[] = Array.from({ length: LIMIT }, (_, i) => ({
    key: items[i]?.id ?? `filler-${i}`,
    notification: items[i],
  }));

  const [front, setFront] = useState(0);
  const [exiting, setExiting] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const dragStart = useRef<number | null>(null);
  const newest = items[0]?.id;

  // A new notification arrived: it goes to the front.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the newest card
    setFront(0);
  }, [newest]);

  const cycle = Math.max(count, 1);
  const advance = (step: 1 | -1) => {
    if (cycle < 2) return;
    if (step === 1 && !reducedMotion()) {
      // Swipe the front card off, then let it rejoin the back of the deck.
      setExiting(cards[front]?.key ?? null);
      window.setTimeout(() => setExiting(null), EXIT_MS);
    }
    setFront((f) => (f + step + cycle) % cycle);
  };

  useEffect(() => {
    if (paused || cycle < 2 || reducedMotion()) return;
    const timer = window.setInterval(() => advance(1), ADVANCE_MS);
    return () => window.clearInterval(timer);
  });

  const current = Math.min(front, cycle - 1);

  return (
    // Hover/focus only pause the auto-advance; the controls inside are real buttons/links.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="absolute top-[98px] left-1/2 hidden h-[323px] w-[329px] -translate-x-1/2 xl:block"
    >
      <section
        aria-roledescription="carousel"
        aria-label="Latest notifications"
        className="size-full"
      >
        {cards.map((card, i) => {
          // Depth 0 is the front; fillers stay behind the real cards.
          const depth = i < cycle ? (i - current + cycle) % cycle : i;
          const place = DEPTH[Math.min(depth, 2)] ?? DEPTH[2];
          const isFront = depth === 0;
          const isExiting = card.key === exiting;
          const dragging = isFront && drag !== null;
          const transform = isExiting
            ? EXIT
            : dragging
              ? `translate(${drag}px, 0px) rotate(${drag / 25}deg)`
              : place.transform;

          return (
            <article
              key={card.key}
              aria-roledescription="slide"
              aria-label={card.notification ? `Notification ${depth + 1} of ${cycle}` : undefined}
              aria-hidden={!isFront}
              inert={!isFront}
              onPointerDown={
                isFront && cycle > 1
                  ? (e) => {
                      dragStart.current = e.clientX;
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }
                  : undefined
              }
              onPointerMove={
                isFront
                  ? (e) => {
                      if (dragStart.current !== null) setDrag(e.clientX - dragStart.current);
                    }
                  : undefined
              }
              onPointerUp={
                isFront
                  ? (e) => {
                      if (dragStart.current === null) return;
                      const dx = e.clientX - dragStart.current;
                      dragStart.current = null;
                      setDrag(null);
                      if (Math.abs(dx) >= SWIPE_PX) advance(dx < 0 ? 1 : -1);
                    }
                  : undefined
              }
              onPointerCancel={() => {
                dragStart.current = null;
                setDrag(null);
              }}
              style={{
                transform,
                zIndex: isExiting ? 40 : place.z,
                opacity: isExiting ? 0 : place.opacity,
              }}
              className={cn(
                "absolute inset-0 flex origin-top-left touch-pan-y flex-col overflow-hidden rounded-[20px] p-5 select-none",
                !isFront &&
                  "shadow-[0_0_1px_rgb(0_0_0/0.25),inset_0_0_0_1px_rgb(255_255_255/0.12)]",
                !dragging &&
                  "transition-[transform,opacity] duration-[450ms] ease-out motion-reduce:transition-none",
                isFront && cycle > 1 && "cursor-grab active:cursor-grabbing",
              )}
            >
              <CardFill
                base={isExiting ? DEPTH[0].base : place.base}
                glow={isExiting ? DEPTH[0].glow : place.glow}
              />
              <div className="relative">
                <CardHeader interactive={isFront} />
              </div>
              <p
                aria-live={isFront && paused ? "polite" : "off"}
                className={cn(
                  "relative mt-[42px] line-clamp-3 text-lg leading-[27px] text-white transition-opacity duration-[450ms] motion-reduce:transition-none",
                  !isFront && !isExiting && "opacity-0",
                )}
              >
                {body(card.notification)}
              </p>
            </article>
          );
        })}

        {count > 1 && (
          <div className="absolute top-[219px] left-[164.5px] z-50 flex -translate-x-1/2 gap-0.5">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Show notification ${i + 1} of ${count}`}
                aria-current={i === current}
                onClick={() => setFront(i)}
                className={cn(
                  "relative h-1 cursor-pointer rounded-full transition-[width,background-color] after:absolute after:-inset-2",
                  i === current ? "w-[30px] bg-brand" : "w-2 bg-notification-dot",
                )}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
