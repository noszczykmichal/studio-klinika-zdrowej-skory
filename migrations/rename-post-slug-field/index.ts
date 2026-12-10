import { defineMigration, at, setIfMissing, unset } from "sanity/migrate";

// Renames post.slug -> post.postSlug (matching treatmentSlug / trainingSlug).
// The whole slug object is moved, so every post keeps its URL.
//
// Dry run:  npx sanity migration run rename-post-slug-field
// Apply:    npx sanity migration run rename-post-slug-field --no-dry-run
const from = "slug";
const to = "postSlug";

export default defineMigration({
  title: "rename-post-slug-field",
  documentTypes: ["post"],

  migrate: {
    document(doc) {
      if (!(from in doc)) return;

      return [at(to, setIfMissing(doc[from])), at(from, unset())];
    },
  },
});
