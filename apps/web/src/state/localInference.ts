import { WS_METHODS } from "@heiwa/contracts";
import { createEnvironmentRpcCommand } from "@heiwa/client-runtime/state/runtime";
import { connectionAtomRuntime } from "../connection/runtime";
export const connectLocalInference = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "heiwa:local:connect",
  tag: WS_METHODS.localConnect,
});
