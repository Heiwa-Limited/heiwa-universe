import { WS_METHODS } from "@t3tools/contracts";
import { createEnvironmentRpcSubscriptionAtomFamily } from "@t3tools/client-runtime/state/runtime";

import { connectionAtomRuntime } from "../connection/runtime";

/**
 * The owner's Home sections from one environment. Opened only while Home is on screen; the
 * server emits only when a section changes, and narrows what a paired device receives.
 */
export const homeLive = createEnvironmentRpcSubscriptionAtomFamily(connectionAtomRuntime, {
  label: "heiwa:home:live",
  tag: WS_METHODS.homeSubscribe,
  // Closing Home closes the stream soon after; reopening within the window reuses it.
  idleTtlMs: 15_000,
});
