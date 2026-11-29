import { useEffect, useRef, useState } from "react";

/** The browser hooks the coalescer needs, injectable for tests. */
export interface FrameScheduler {
  readonly isHidden: () => boolean;
  readonly requestFrame: (callback: () => void) => number;
  readonly cancelFrame: (handle: number) => void;
  /** Subscribes to visibility changes; returns the unsubscribe. */
  readonly onVisibilityChange: (callback: () => void) => () => void;
}

export interface Coalescer<T> {
  readonly push: (value: T) => void;
  readonly dispose: () => void;
}

/**
 * Applies only the newest value, at most once per animation frame while the page is visible.
 * While hidden it does no work at all: the newest value waits and is applied on the first frame
 * after the page becomes visible again.
 */
export function createCoalescer<T>(
  apply: (value: T) => void,
  scheduler: FrameScheduler,
): Coalescer<T> {
  let pending: { readonly value: T } | null = null;
  let frame: number | null = null;
  let disposed = false;

  const flush = () => {
    frame = null;
    if (disposed || pending === null || scheduler.isHidden()) return;
    const { value } = pending;
    pending = null;
    apply(value);
  };
  const schedule = () => {
    if (disposed || frame !== null || pending === null || scheduler.isHidden()) return;
    frame = scheduler.requestFrame(flush);
  };
  const stopWatching = scheduler.onVisibilityChange(schedule);

  return {
    push: (value) => {
      pending = { value };
      schedule();
    },
    dispose: () => {
      disposed = true;
      stopWatching();
      if (frame !== null) scheduler.cancelFrame(frame);
      frame = null;
      pending = null;
    },
  };
}

const browserScheduler: FrameScheduler = {
  isHidden: () => typeof document !== "undefined" && document.visibilityState === "hidden",
  requestFrame: (callback) => window.requestAnimationFrame(callback),
  cancelFrame: (handle) => window.cancelAnimationFrame(handle),
  onVisibilityChange: (callback) => {
    document.addEventListener("visibilitychange", callback);
    return () => document.removeEventListener("visibilitychange", callback);
  },
};

/** `value`, as last applied by a frame-coalesced, hidden-idle coalescer. */
export function useCoalescedValue<T>(value: T, scheduler: FrameScheduler = browserScheduler): T {
  const [shown, setShown] = useState(value);
  const coalescer = useRef<Coalescer<T> | null>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- owns the frame and visibility listeners while mounted
  useEffect(() => {
    const next = createCoalescer(setShown, scheduler);
    coalescer.current = next;
    return () => {
      next.dispose();
      coalescer.current = null;
    };
  }, [scheduler]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- hands each new value to the coalescer, which decides when the render happens
  useEffect(() => {
    coalescer.current?.push(value);
  }, [value]);
  return shown;
}
