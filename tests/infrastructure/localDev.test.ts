import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { connectToLocalBlobStorage } from "@infrastructure/storage/localDev";
import { NetlifyBlobStore } from "@infrastructure/storage/NetlifyBlobStore";

// A project folder holding the .netlify/state.json `netlify dev` writes. The
// Blobs servers run locally, on files in it.
let projectDir: string;

beforeEach(async () => {
  projectDir = await fs.mkdtemp(path.join(os.tmpdir(), "poster-trace-blobs-"));
  await fs.mkdir(path.join(projectDir, ".netlify"));
  await fs.writeFile(
    path.join(projectDir, ".netlify", "state.json"),
    JSON.stringify({ siteId: "local-site" }),
  );
  vi.spyOn(process, "cwd").mockReturnValue(projectDir);
  // connectToLocalBlobStorage sets the Blobs environment, restored after.
  vi.stubEnv("NETLIFY_BLOBS_CONTEXT", undefined);
});

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await fs.rm(projectDir, { recursive: true, force: true });
});

describe("connectToLocalBlobStorage", () => {
  it("keeps blobs in the project's local store, across connections", async () => {
    const store = new NetlifyBlobStore("poster-designs", true);

    const disconnect = await connectToLocalBlobStorage();
    await store.set("design", new Blob(["bytes"]), "application/pdf");
    await disconnect();

    const disconnectAgain = await connectToLocalBlobStorage();
    const blob = await store.getStream("design");
    const text = await new Response(blob?.data).text();
    await disconnectAgain();

    expect(blob?.contentType).toBe("application/pdf");
    expect(text).toBe("bytes");
  });

  it("stores blobs under the site's id, where `netlify dev` reads them", async () => {
    const disconnect = await connectToLocalBlobStorage();
    await new NetlifyBlobStore("poster-designs", true).set(
      "design",
      new Blob(["bytes"]),
      "application/pdf",
    );
    await disconnect();

    const entries = path.join(projectDir, ".netlify", "blobs-serve", "entries");
    expect(
      await fs.readdir(path.join(entries, "local-site", "site:poster-designs")),
    ).toEqual(["design"]);
  });
});
