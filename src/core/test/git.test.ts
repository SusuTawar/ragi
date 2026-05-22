import { resolve } from "node:path";
import { getGitRemoteUrl, parseGitRemoteName, normalizeGitRemoteUrl, resolveGitIdentifier } from "../git.js";

test("parseGitRemoteName handles HTTPS URLs", () => {
  expect(parseGitRemoteName("https://github.com/SusuTawar/ragi.git")).toBe("SusuTawar/ragi");
  expect(parseGitRemoteName("https://github.com/org/repo-name.git")).toBe("org/repo-name");
});

test("parseGitRemoteName handles SSH URLs", () => {
  expect(parseGitRemoteName("git@github.com:SusuTawar/ragi.git")).toBe("SusuTawar/ragi");
  expect(parseGitRemoteName("git@gitlab.com:my-org/my-project.git")).toBe("my-org/my-project");
});

test("parseGitRemoteName handles URLs without .git suffix", () => {
  expect(parseGitRemoteName("https://github.com/SusuTawar/ragi")).toBe("SusuTawar/ragi");
  expect(parseGitRemoteName("git@github.com:SusuTawar/ragi")).toBe("SusuTawar/ragi");
});

test("parseGitRemoteName handles SSH with protocol", () => {
  expect(parseGitRemoteName("ssh://git@github.com/SusuTawar/ragi.git")).toBe("SusuTawar/ragi");
});

test("parseGitRemoteName falls back to raw URL for unknown formats", () => {
  expect(parseGitRemoteName("unknown://format/path")).toBe("unknown://format/path");
  expect(parseGitRemoteName("svn://example.com/repo")).toBe("svn://example.com/repo");
});

test("resolveGitIdentifier returns identifier for git repository", () => {
  const repoRoot = resolve(process.cwd());
  const identifier = resolveGitIdentifier(repoRoot);
  expect(identifier).not.toBeNull();
  expect(identifier?.type).toBe("git-remote");
  expect(identifier?.label).toBeTruthy();
  expect(identifier?.value).toBeTruthy();
});

test("resolveGitIdentifier returns null for non-git directory", () => {
  const tempDir = resolve(process.cwd(), "tmp");
  const identifier = resolveGitIdentifier(tempDir);
  expect(identifier).toBeNull();
});

test("normalizeGitRemoteUrl strips .git suffix", () => {
  expect(normalizeGitRemoteUrl("https://github.com/owner/repo.git")).toBe("github.com/owner/repo");
  expect(normalizeGitRemoteUrl("git@github.com:owner/repo.git")).toBe("github.com/owner/repo");
});

test("normalizeGitRemoteUrl normalizes SSH URLs to host/path", () => {
  expect(normalizeGitRemoteUrl("git@github.com:owner/repo")).toBe("github.com/owner/repo");
  expect(normalizeGitRemoteUrl("git@gitlab.com:my-org/my-project")).toBe("gitlab.com/my-org/my-project");
});

test("normalizeGitRemoteUrl normalizes SSH protocol URLs", () => {
  expect(normalizeGitRemoteUrl("ssh://git@github.com/owner/repo")).toBe("github.com/owner/repo");
  expect(normalizeGitRemoteUrl("ssh://git@gitlab.com/my-org/my-project")).toBe("gitlab.com/my-org/my-project");
});

test("normalizeGitRemoteUrl strips https:// prefix", () => {
  expect(normalizeGitRemoteUrl("https://github.com/owner/repo")).toBe("github.com/owner/repo");
  expect(normalizeGitRemoteUrl("http://github.com/owner/repo")).toBe("github.com/owner/repo");
});

test("normalizeGitRemoteUrl is case-insensitive", () => {
  expect(normalizeGitRemoteUrl("https://GitHub.com/Owner/Repo")).toBe("github.com/owner/repo");
});

test("normalizeGitRemoteUrl produces same ID for SSH and HTTPS variants", () => {
  const ssh = normalizeGitRemoteUrl("git@github.com:owner/repo.git");
  const https = normalizeGitRemoteUrl("https://github.com/owner/repo.git");
  expect(ssh).toBe(https);
});

test("normalizeGitRemoteUrl leaves unknown formats mostly intact", () => {
  expect(normalizeGitRemoteUrl("unknown://format/path")).toBe("unknown://format/path");
});

console.log("✓ Git tests passed");