import { describe, expect, it } from "vite-plus/test";

import { createCoalescer, type FrameScheduler } from "./homeUpdates";

function fakeScheduler() {
  let hidden = false;
  let nextHandle = 1;
  const frames = new Map<number, () => void>();
  const visibility = new Set<() => void>();
  const scheduler: FrameScheduler = {
    isHidden: () => hidden,
    requestFrame: (callback) => {
      const handle = nextHandle++;
      frames.set(handle, callback);
      return handle;
    },
    cancelFrame: (handle) => void frames.delete(handle),
    onVisibilityChange: (callback) => {
      visibility.add(callback);
      return () => visibility.delete(callback);
    },
  };
  return {
    scheduler,
    frames,
    runFrames: () => {
      const pending = [...frames.values()];
      frames.clear();
      for (const frame of pending) frame();
    },
    setHidden: (value: boolean) => {
      hidden = value;
      for (const callback of visibility) callback();
    },
    listeners: () => visibility.size,
  };
}

describe("createCoalescer", () => {
  it("applies only the newest value, once per frame, while visible", () => {
    const fake = fakeScheduler();
    const applied: number[] = [];
    const coalescer = createCoalescer((value: number) => applied.push(value), fake.scheduler);
    coalescer.push(1);
    coalescer.push(2);
    coalescer.push(3);
    expect(fake.frames.size).toBe(1);
    fake.runFrames();
    expect(applied).toEqual([3]);
    fake.runFrames();
    expect(applied).toEqual([3]);
  });

  it("does no work while hidden and applies the newest value once visible again", () => {
    const fake = fakeScheduler();
    const applied: string[] = [];
    const coalescer = createCoalescer((value: string) => applied.push(value), fake.scheduler);
    fake.setHidden(true);
    coalescer.push("a");
    coalescer.push("b");
    expect(fake.frames.size).toBe(0);
    fake.setHidden(false);
    expect(fake.frames.size).toBe(1);
    fake.runFrames();
    expect(applied).toEqual(["b"]);
  });

  it("holds a value whose frame fires after the page was hidden", () => {
    const fake = fakeScheduler();
    const applied: number[] = [];
    const coalescer = createCoalescer((value: number) => applied.push(value), fake.scheduler);
    coalescer.push(7);
    fake.setHidden(true);
    fake.runFrames();
    expect(applied).toEqual([]);
    fake.setHidden(false);
    fake.runFrames();
    expect(applied).toEqual([7]);
  });

  it("cancels its frame and stops watching visibility when disposed", () => {
    const fake = fakeScheduler();
    const applied: number[] = [];
    const coalescer = createCoalescer((value: number) => applied.push(value), fake.scheduler);
    coalescer.push(1);
    coalescer.dispose();
    expect(fake.frames.size).toBe(0);
    expect(fake.listeners()).toBe(0);
    coalescer.push(2);
    fake.runFrames();
    expect(applied).toEqual([]);
  });
});
