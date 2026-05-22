import { execSync } from "node:child_process";
import type { ProjectIdentifier } from "./project.js";

export function getGitRemoteUrl(projectPath: string): string | null {
  try {
    const gitExe = process.platform === "win32" ? "git.exe" : "git";
    const result = execSync(`${gitExe} remote get-url origin`, {
      cwd: projectPath,
      encoding: "utf8",
      timeout: 5000,
      stdio: ["pipe", "pipe", "pipe"],
    });
    return result.trim() || null;
  } catch {
    return null;
  }
}

export function parseGitRemoteName(remoteUrl: string): string {
  let cleaned = remoteUrl.trim();

  cleaned = cleaned.replace(/\.git$/, "");

  const sshMatch = cleaned.match(/^git@[^:]+:(.+)$/);
  if (sshMatch?.[1]) {
    return sshMatch[1];
  }

  const sshProtocolMatch = cleaned.match(/^ssh:\/\/git@[^/]+\/(.+)$/);
  if (sshProtocolMatch?.[1]) {
    return sshProtocolMatch[1];
  }

  const httpsMatch = cleaned.match(/^https?:\/\/[^/]+\/(.+)$/);
  if (httpsMatch?.[1]) {
    return httpsMatch[1];
  }

  return remoteUrl;
}

export function normalizeGitRemoteUrl(remoteUrl: string): string {
  let cleaned = remoteUrl.trim();

  cleaned = cleaned.replace(/\.git$/, "");

  const sshMatch = cleaned.match(/^git@([^:]+):(.+)$/);
  if (sshMatch?.[1] && sshMatch?.[2]) {
    cleaned = `${sshMatch[1]}/${sshMatch[2]}`;
  }

  const sshProtocolMatch = cleaned.match(/^ssh:\/\/git@([^/]+)\/(.+)$/);
  if (sshProtocolMatch?.[1] && sshProtocolMatch?.[2]) {
    cleaned = `${sshProtocolMatch[1]}/${sshProtocolMatch[2]}`;
  }

  cleaned = cleaned.replace(/^https?:\/\//, "");

  cleaned = cleaned.toLowerCase();

  return cleaned;
}

export function resolveGitIdentifier(projectPath: string): ProjectIdentifier | null {
  const url = getGitRemoteUrl(projectPath);
  if (!url) return null;

  const name = parseGitRemoteName(url);
  return {
    type: "git-remote",
    label: name,
    value: url,
  };
}