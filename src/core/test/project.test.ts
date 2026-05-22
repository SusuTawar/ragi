import { sanitizePath, generateProjectId, isPathAllowed, PathTraversalError, createProjectContext, resolveProjectId } from "../project.js";
import { normalizeGitRemoteUrl } from "../git.js";
import { join, resolve, sep } from "node:path";
import { createHash } from "node:crypto";

test("sanitizes absolute paths correctly", () => {
  const input = resolve(process.cwd(), "tmp/test");
  const expected = resolve(process.cwd(), "tmp/test");
  expect(sanitizePath(input)).toBe(expected);
});

test("prevents directory traversal with explicit ..", () => {
  expect(() => sanitizePath("../../../etc/passwd")).toThrow(PathTraversalError);
});

test("allows any absolute path without ..", () => {
  const projectOne = resolve(sep, "usr", "local", "project");
  const projectTwo = resolve(sep, "home", "user", "my-project");
  expect(sanitizePath(projectOne)).toBe(projectOne);
  expect(sanitizePath(projectTwo)).toBe(projectTwo);
});

test("allows paths within workspace", () => {
  const workspaceFile = join(process.cwd(), "test.txt");
  expect(isPathAllowed(workspaceFile)).toBe(true);
  expect(isPathAllowed("./subdir/file.ts")).toBe(true);
});

test("blocks paths with explicit ..", () => {
  expect(isPathAllowed("../outside")).toBe(false);
  expect(isPathAllowed("./subdir/../../etc")).toBe(false);
});

test("generates consistent project IDs", () => {
  const path1 = "/test/path";
  const path2 = "/test/path";
  const path3 = "/test/different";
  
  const id1 = generateProjectId(path1);
  const id2 = generateProjectId(path2);
  const id3 = generateProjectId(path3);
  
  expect(id1).toBe(id2);
  expect(id1).not.toBe(id3);
});

test("resolveProjectId prefers git-remote over path", () => {
  const gitId = { type: "git-remote" as const, label: "owner/repo", value: "https://github.com/owner/repo.git" };
  const pathId = resolveProjectId([gitId], "/some/local/path");
  const pathOnlyId = resolveProjectId([], "/some/local/path");
  expect(pathId).not.toBe(pathOnlyId);
  expect(pathId).toBe(createHash("sha256").update(normalizeGitRemoteUrl(gitId.value), "utf8").digest("hex").substring(0, 16));
});

test("resolveProjectId falls back to package-name when no git-remote", () => {
  const pkgId = { type: "package-name" as const, label: "@scope/pkg", value: "@scope/pkg" };
  const id = resolveProjectId([pkgId], "/some/local/path");
  expect(id).toBe(createHash("sha256").update("@scope/pkg", "utf8").digest("hex").substring(0, 16));
});

test("resolveProjectId falls back to path when no identifiers", () => {
  const id = resolveProjectId([], "/some/local/path");
  expect(id).toBe(generateProjectId("/some/local/path"));
});

test("resolveProjectId: git-remote takes priority over package-name", () => {
  const gitId = { type: "git-remote" as const, label: "owner/repo", value: "https://github.com/owner/repo.git" };
  const pkgId = { type: "package-name" as const, label: "@scope/pkg", value: "@scope/pkg" };
  const idWithBoth = resolveProjectId([gitId, pkgId], "/some/local/path");
  const idWithGitOnly = resolveProjectId([gitId], "/some/local/path");
  expect(idWithBoth).toBe(idWithGitOnly);
});

test("normalizeGitRemoteUrl produces consistent IDs across URL formats", () => {
  const sshUrl = "git@github.com:owner/repo.git";
  const httpsUrl = "https://github.com/owner/repo.git";
  expect(normalizeGitRemoteUrl(sshUrl)).toBe(normalizeGitRemoteUrl(httpsUrl));
});

test("seeProjectContext uses identifier-based ID in git repo", async () => {
  const context = await createProjectContext(process.cwd());
  const gitIdentifier = context.identifiers.find(id => id.type === "git-remote");
  if (gitIdentifier && gitIdentifier.type === "git-remote") {
    const expectedId = createHash("sha256").update(normalizeGitRemoteUrl(gitIdentifier.value), "utf8").digest("hex").substring(0, 16);
    expect(context.id).toBe(expectedId);
  }
});

test("createProjectContext returns identifiers array", async () => {
  const context = await createProjectContext(process.cwd());
  expect(Array.isArray(context.identifiers)).toBe(true);
});

test("createProjectContext includes git-remote identifier in git repo", async () => {
  const context = await createProjectContext(process.cwd());
  const gitIdentifier = context.identifiers.find(id => id.type === "git-remote");
  expect(gitIdentifier).toBeDefined();
  if (gitIdentifier && gitIdentifier.type === "git-remote") {
    expect(gitIdentifier.label).toBeTruthy();
    expect(gitIdentifier.value).toBeTruthy();
  }
});

test("createProjectContext includes package-name identifier when package.json exists", async () => {
  const context = await createProjectContext(process.cwd());
  const pkgIdentifier = context.identifiers.find(id => id.type === "package-name");
  expect(pkgIdentifier).toBeDefined();
  if (pkgIdentifier && pkgIdentifier.type === "package-name") {
    expect(pkgIdentifier.label).toBe("@susutawar/ragi");
    expect(pkgIdentifier.value).toBe("@susutawar/ragi");
  }
});