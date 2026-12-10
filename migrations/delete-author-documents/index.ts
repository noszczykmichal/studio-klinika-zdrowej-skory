import { defineMigration, delete_ } from "sanity/migrate";

// Step 2 of 2. Run AFTER rename-post-category-field-remove-author, which
// removes the post -> author references that would otherwise block deletion.
//
// Dry run:  npx sanity migration run delete-author-documents
// Apply:    npx sanity migration run delete-author-documents --no-dry-run
export default defineMigration({
  title: "delete-author-documents",
  documentTypes: ["author"],

  migrate: {
    document(doc) {
      return delete_(doc._id);
    },
  },
});
