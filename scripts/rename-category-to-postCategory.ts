// scripts/rename-category-to-postCategory.ts
//
// Migrates all `category` documents to `postCategory`.
//
// Sanity can't change a document's `_type` in place, so for every category this
// creates a copy under a new ID, repoints every referencing document (posts) to
// it and deletes the old document. Published and draft versions are handled
// together, and each category is migrated in a single transaction, so a failure
// leaves that category untouched and the script can simply be re-run.
//
// Dry run (default, writes nothing):  npx tsx scripts/rename-category-to-postCategory.ts
// Apply to production:                npx tsx scripts/rename-category-to-postCategory.ts --commit
import "dotenv/config";
import { createClient, type SanityDocument } from "@sanity/client";
import { randomUUID } from "crypto";

const COMMIT = process.argv.includes("--commit");

if (!process.env.SANITY_WRITE_TOKEN) {
  console.error("Missing SANITY_WRITE_TOKEN in .env");
  process.exit(1);
}

const client = createClient({
  projectId: "ddh0mvo4",
  dataset: "production",
  apiVersion: "2025-08-15",
  token: process.env.SANITY_WRITE_TOKEN,
  useCdn: false,
  // Since API v2025-02-19 the default perspective is "published", which would
  // hide drafts (both draft categories and draft posts referencing them).
  perspective: "raw",
});

const oldType = "category";
const newType = "postCategory";
// The only field in the schema that references `category` (post.category).
const referenceField = "category";

const DRAFTS_PREFIX = "drafts.";

const baseIdOf = (id: string) =>
  id.startsWith(DRAFTS_PREFIX) ? id.slice(DRAFTS_PREFIX.length) : id;

async function run() {
  console.log(COMMIT ? "MODE: COMMIT (writing to production)" : "MODE: DRY RUN (nothing will be written)");

  const docs = await client.fetch<SanityDocument[]>(`*[_type == $oldType]`, { oldType });

  // Release versions (versions.<release>.<id>) are not handled by this script.
  const unsupported = docs.filter(
    (doc) => doc._id.includes(".") && !doc._id.startsWith(DRAFTS_PREFIX),
  );
  if (unsupported.length > 0) {
    throw new Error(
      `Found documents in releases, resolve them first: ${unsupported.map((d) => d._id).join(", ")}`,
    );
  }

  // Group published + draft versions of the same category.
  const groups = new Map<string, SanityDocument[]>();
  for (const doc of docs) {
    const baseId = baseIdOf(doc._id);
    groups.set(baseId, [...(groups.get(baseId) ?? []), doc]);
  }
  console.log(`Found ${docs.length} document(s) in ${groups.size} category group(s) to migrate`);

  for (const [oldId, versions] of groups) {
    const newId = randomUUID();
    const label = versions[0].title ?? "(no title)";
    console.log(`\nMigrating ${oldId} (${label}) -> ${newId}`);

    const tx = client.transaction();

    // 1. Create the new document(s), keeping the draft/published split.
    for (const doc of versions) {
      const { _rev, ...rest } = doc;
      const targetId = doc._id.startsWith(DRAFTS_PREFIX) ? `${DRAFTS_PREFIX}${newId}` : newId;
      tx.create({ ...rest, _id: targetId, _type: newType });
      console.log(`  create ${targetId} (${newType})`);
    }

    // 2. Repoint every referencing document, drafts included.
    const referencingDocs = await client.fetch<SanityDocument[]>(`*[references($oldId)]`, {
      oldId,
    });
    for (const refDoc of referencingDocs) {
      const ref = refDoc[referenceField] as
        | { _ref?: string; _strengthenOnPublish?: { type?: string } }
        | undefined;
      if (ref?._ref !== oldId) {
        throw new Error(
          `${refDoc._id} (${refDoc._type}) references ${oldId} outside of "${referenceField}", aborting`,
        );
      }

      const set: Record<string, string> = { [`${referenceField}._ref`]: newId };
      // A draft referencing a not-yet-published category stores the target
      // type, so it must be updated too.
      if (ref._strengthenOnPublish) {
        set[`${referenceField}._strengthenOnPublish.type`] = newType;
      }
      // ifRevisionId: fail instead of overwriting an edit made meanwhile.
      tx.patch(refDoc._id, (p) => p.ifRevisionId(refDoc._rev).set(set));
      console.log(`  repoint ${refDoc._id} (${refDoc._type})`);
    }

    // 3. Delete the old document(s).
    for (const doc of versions) {
      tx.delete(doc._id);
      console.log(`  delete ${doc._id}`);
    }

    // All of the above succeeds or fails together.
    if (COMMIT) {
      await tx.commit();
      console.log("  committed");
    }
  }

  console.log(COMMIT ? "\nDone." : "\nDry run finished. Re-run with --commit to apply.");
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
