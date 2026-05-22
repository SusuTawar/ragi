import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { SqliteAdapter } from "../sqlite.js";

test("SqliteAdapter can add and search documents with node:sqlite", async () => {
  const tempDir = await mkdtemp(join(tmpdir(), "ragi-sqlite-test-"));
  const dbPath = join(tempDir, "index.db");
  const adapter = new SqliteAdapter("test-project", dbPath, 3);

  try {
    await adapter.init();
    await adapter.add(
      ["doc-1"],
      [[1, 0, 0]],
      ["release smoke test content"],
      [{ filePath: "sample.txt", fileName: "sample.txt", fileType: "text" }]
    );

    const results = await adapter.search([1, 0, 0], 1);

    expect(results).toHaveLength(1);
    expect(results[0]?.id).toBe("doc-1");
    expect(results[0]?.document).toContain("release smoke test content");
    expect(results[0]?.metadata.filePath).toBe("sample.txt");
  } finally {
    adapter.close();
    await rm(tempDir, { recursive: true, force: true });
  }
});

test("SqliteAdapter migrates project_id from old to new on init", async () => {
  const tempDir = await mkdtemp(join(tmpdir(), "ragi-sqlite-migrate-"));
  const dbPath = join(tempDir, "index.db");
  const oldProjectId = "old-path-based-id";
  const newProjectId = "new-identifier-id";

  const seedAdapter = new SqliteAdapter(oldProjectId, dbPath, 3);
  try {
    await seedAdapter.init();
    await seedAdapter.add(
      ["doc-migrate-1"],
      [[1, 0, 0]],
      ["migration test content"],
      [{ filePath: "migrate.txt", fileName: "migrate.txt", fileType: "text" }]
    );
    await seedAdapter.upsertIndexedFile({
      filePath: "migrate.txt",
      fileHash: "abc123",
      fileSize: 100,
      modifiedTime: Date.now(),
      fileType: "text",
    });
    seedAdapter.close();
  } catch (e) {
    seedAdapter.close();
    await rm(tempDir, { recursive: true, force: true });
    throw e;
  }

  const migrateAdapter = new SqliteAdapter(newProjectId, dbPath, 3);
  try {
    await migrateAdapter.init();

    const results = await migrateAdapter.search([1, 0, 0], 1);
    expect(results).toHaveLength(1);
    expect(results[0]?.document).toContain("migration test content");

    const indexedFile = await migrateAdapter.getIndexedFile("migrate.txt");
    expect(indexedFile).not.toBeNull();
    expect(indexedFile!.fileHash).toBe("abc123");
  } finally {
    migrateAdapter.close();
    await rm(tempDir, { recursive: true, force: true });
  }
});