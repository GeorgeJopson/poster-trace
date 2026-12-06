// Stands in for @netlify/blobs where the scan target store is used, through
// scanTargetStore: a test mocks the module with `fakeScanTargetBlobs().module`.

/** Production's scan target store: site-wide, in its region. */
export const PRODUCTION_STORE = "site:eu-central-1/scan-targets-production";
/** Every other deploy's scan target store. */
export const DEPLOY_STORE = "deploy:scan-targets";

/**
 * A fake Netlify Blobs. `stores` holds each store's entries, keyed by
 * PRODUCTION_STORE or DEPLOY_STORE: a site-wide store by its region and name,
 * a deploy store by its name. `reads` counts reads, and `failReads` and
 * `failWrites` make every read or write throw.
 */
export function fakeScanTargetBlobs() {
  const blobs = {
    stores: new Map<string, Map<string, string>>(),
    reads: 0,
    failReads: false,
    failWrites: false,
    /** Empties every store and clears the counts and failures. */
    reset() {
      blobs.stores.clear();
      blobs.reads = 0;
      blobs.failReads = false;
      blobs.failWrites = false;
    },
    module: {
      getStore: ({ name, region }: { name: string; region?: string }) =>
        store(`site:${region ?? "us-east-2"}/${name}`),
      getDeployStore: ({ name }: { name: string }) => store(`deploy:${name}`),
    },
  };

  function entriesOf(id: string) {
    const entries = blobs.stores.get(id) ?? new Map<string, string>();
    blobs.stores.set(id, entries);
    return entries;
  }

  function store(id: string) {
    return {
      async get(key: string, { type }: { type: string }) {
        blobs.reads += 1;
        if (blobs.failReads) throw new Error("Blobs is down");
        if (type !== "text") throw new Error(`Unexpected type ${type}`);
        return blobs.stores.get(id)?.get(key) ?? null;
      },
      async set(
        key: string,
        value: string,
        { onlyIfNew }: { onlyIfNew?: boolean } = {},
      ) {
        if (blobs.failWrites) throw new Error("Blobs is down");
        const entries = entriesOf(id);
        if (onlyIfNew && entries.has(key)) return { modified: false };
        entries.set(key, value);
        return { modified: true };
      },
      async *list() {
        const keys = [...(blobs.stores.get(id)?.keys() ?? [])];
        yield { blobs: keys.map((key) => ({ key })) };
      },
      async delete(key: string) {
        blobs.stores.get(id)?.delete(key);
      },
    };
  }

  return blobs;
}
