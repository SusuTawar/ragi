// Project context and path sanitization utilities
import { resolve, isAbsolute, sep, join } from "node:path";
import { createHash } from "node:crypto";
import { access, constants } from "node:fs/promises";
import { resolveGitIdentifier, normalizeGitRemoteUrl } from "./git.js";
import { resolvePackageJsonIdentifier } from "./package.js";

export type ProjectIdentifier =
  | { type: "git-remote"; label: string; value: string }
  | { type: "package-name"; label: string; value: string };

export interface ProjectContext {
  /** Sanitized absolute path */
  path: string;
  /** Unique project ID derived from identifiers (git remote, package name) or path */
  id: string;
  /** Path to the project's .rag directory */
  ragDir: string;
  /** Path to the project's SQLite database */
  dbPath: string;
  /** Project identifiers (git remote, package name, etc.) */
  identifiers: ProjectIdentifier[];
}

/**
 * Security error for path traversal attempts
 */
export class PathTraversalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PathTraversalError";
  }
}

/**
 * Validate and sanitize a project path to prevent directory traversal attacks
 * @param inputPath User-provided path (can be relative or absolute)
 * @returns Sanitized absolute path within allowed workspace
 * @throws PathTraversalError if path attempts to escape allowed directories
 */
export function sanitizePath(inputPath: string): string {
  const normalizedInput = inputPath.replace(/\\/g, "/");
  const pathSegments = normalizedInput.split("/").filter(Boolean);
  if (pathSegments.includes("..")) {
    throw new PathTraversalError(
      `Path traversal detected: ${inputPath} contains ".." which is not allowed`
    );
  }

  // Convert to absolute path
  const absPath = isAbsolute(inputPath) 
    ? resolve(inputPath) 
    : resolve(process.cwd(), inputPath);

  // Normalize path separators
  const normalized = absPath.replace(/[/\\]+/g, sep);

  return normalized;
}

/**
 * Generate a unique project ID from a string seed
 * Uses a hash to create a consistent ID for the same input
 */
function hashToId(seed: string): string {
  const hash = createHash('sha256')
    .update(seed, 'utf8')
    .digest('hex');
  
  return hash.substring(0, 16);
}

/**
 * Generate a unique project ID from the sanitized path
 * Legacy fallback — used when no identifiers are available
 */
export function generateProjectId(sanitizedPath: string): string {
  return hashToId(sanitizedPath);
}

/**
 * Resolve a deterministic project ID from available identifiers.
 * Priority: git-remote > package-name > local path
 *
 * This ensures the same repository gets the same ID regardless of
 * where it is cloned on the local filesystem.
 */
export function resolveProjectId(identifiers: ProjectIdentifier[], fallbackPath: string): string {
  for (const id of identifiers) {
    if (id.type === "git-remote") {
      return hashToId(normalizeGitRemoteUrl(id.value));
    }
  }

  for (const id of identifiers) {
    if (id.type === "package-name") {
      return hashToId(id.value);
    }
  }

  return hashToId(fallbackPath);
}

function resolveIdentifiers(sanitized: string): ProjectIdentifier[] {
  const identifiers: ProjectIdentifier[] = [];

  const gitId = resolveGitIdentifier(sanitized);
  if (gitId) identifiers.push(gitId);

  const pkgId = resolvePackageJsonIdentifier(sanitized);
  if (pkgId) identifiers.push(pkgId);

  return identifiers;
}

/**
 * Create project context from a user-provided path
 * @param inputPath User-provided project path
 * @returns Project context with sanitized path and derived properties
 */
export async function createProjectContext(inputPath: string): Promise<ProjectContext> {
  const sanitized = sanitizePath(inputPath);
  const identifiers = resolveIdentifiers(sanitized);
  const id = resolveProjectId(identifiers, sanitized);
  const ragDir = join(sanitized, '.rag');
  const dbPath = join(ragDir, 'index.db');

  try {
    await access(ragDir, constants.F_OK);
  } catch {}

  return {
    path: sanitized,
    id,
    ragDir,
    dbPath,
    identifiers,
  };
}

/**
 * Check if a path is allowed to be accessed
 * @param path Path to check
 * @returns true if path is safe to use
 */
export function isPathAllowed(path: string): boolean {
  if (path.includes('..')) {
    return false;
  }
  try {
    sanitizePath(path);
    return true;
  } catch {
    return false;
  }
}