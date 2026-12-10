import { defineMigration, at, setIfMissing, unset } from "sanity/migrate";

// Step 1 of 2. Run BEFORE delete-author-documents: Sanity refuses to delete
// documents that are still referenced, so the author references must go first.
//
// Dry run:  npx sanity migration run rename-post-category-field-remove-author
// Apply:    npx sanity migration run rename-post-category-field-remove-author --no-dry-run
const from = "category";
const to = "postCategory";

export default defineMigration({
  title: "rename-post-category-field-remove-author",
  documentTypes: ["post"],

  migrate: {
    document(doc) {
      const mutations = [];

      if (from in doc) {
        mutations.push(at(to, setIfMissing(doc[from])), at(from, unset()));
      }
      if ("author" in doc) {
        mutations.push(at("author", unset()));
      }

      return mutations;
    },
  },
});
