import { describe, expect, it } from "vite-plus/test";
import type { EnvironmentProject } from "@heiwa/client-runtime/state/models";
import type { EnvironmentConnectionPhase } from "@heiwa/client-runtime/connection";
import { EnvironmentId } from "@heiwa/contracts";
import { pullRequestFallbackEnvironment } from "./pullRequestEnvironmentFallback";

const project = (environmentId: string, id: string, canonicalKey: string) =>
  ({
    environmentId,
    id,
    repositoryIdentity: { canonicalKey },
  }) as unknown as EnvironmentProject;

const projects = [
  project("laptop", "heiwa", "github.com/Heiwa-Limited/heiwa-universe"),
  project("desktop", "other", "github.com/pingdotgg/other"),
  project("server", "heiwa-copy", "github.com/Heiwa-Limited/heiwa-universe"),
];
const target = {
  environmentId: "laptop",
  projectId: "heiwa",
  repository: "Heiwa-Limited/heiwa-universe",
  host: "github.com",
};
const environment = (
  environmentId: string,
  connectionState: EnvironmentConnectionPhase = "connected",
  isEnabled = true,
) => ({ environmentId: EnvironmentId.make(environmentId), connectionState, isEnabled });

describe("pullRequestFallbackEnvironment", () => {
  it("moves to a connected copy of the repository when the original is down", () => {
    expect(
      pullRequestFallbackEnvironment(target, projects, [
        environment("desktop"),
        environment("server"),
      ]),
    ).toEqual({ environmentId: "server", projectId: "heiwa-copy" });
  });

  it("stays put while the original is connected or nothing else holds the repository", () => {
    expect(
      pullRequestFallbackEnvironment(target, projects, [
        environment("laptop"),
        environment("server"),
      ]),
    ).toBe(null);
    expect(pullRequestFallbackEnvironment(target, projects, [environment("desktop")])).toBe(null);
  });

  it("derives the host from the original project when the route has none", () => {
    const { host: _host, ...hostless } = target;
    expect(pullRequestFallbackEnvironment(hostless, projects, [environment("server")])).toEqual({
      environmentId: "server",
      projectId: "heiwa-copy",
    });
  });
});
