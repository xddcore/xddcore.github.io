import { readFile, rename, writeFile } from "node:fs/promises";

const snapshotFile = new URL("./snapshot.json", import.meta.url);
const api = "https://xddcore-visitor-counter.xddcore.workers.dev/stats";
const response = await fetch(api, {
  headers: { Accept: "application/json" },
  redirect: "error",
  signal: AbortSignal.timeout(15000),
});
if (!response.ok) throw new Error(`GET /stats returned HTTP ${response.status}`);

const { visits, footprints, ordinal } = await response.json();
const validCount = value => Number.isSafeInteger(value) && value >= 0;
if (!validCount(visits) || !validCount(footprints) || ordinal !== null) {
  throw new Error("Invalid public counter response");
}

let previous;
try {
  previous = JSON.parse(await readFile(snapshotFile, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (previous) {
  if (!validCount(previous.visits) || !validCount(previous.footprints)) {
    throw new Error("Invalid stored counter snapshot");
  }
  if (visits < previous.visits || footprints < previous.footprints) {
    throw new Error("Lifetime counters decreased, keeping the previous snapshot");
  }
  if (visits === previous.visits && footprints === previous.footprints) process.exit(0);
}

const snapshot = { visits, footprints, updatedAt: new Date().toISOString() };
const temporary = new URL("./snapshot.json.tmp", snapshotFile);
await writeFile(temporary, JSON.stringify(snapshot, null, 2) + "\n");
await rename(temporary, snapshotFile);
