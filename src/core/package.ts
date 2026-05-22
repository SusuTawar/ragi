import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { ProjectIdentifier } from "./project.js";

export function resolvePackageJsonIdentifier(projectPath: string): ProjectIdentifier | null {
  try {
    const pkgPath = join(projectPath, "package.json");
    if (!existsSync(pkgPath)) return null;

    const content = readFileSync(pkgPath, "utf8");
    const pkg = JSON.parse(content);
    if (!pkg.name) return null;

    return {
      type: "package-name",
      label: pkg.name,
      value: pkg.name,
    };
  } catch {
    return null;
  }
}