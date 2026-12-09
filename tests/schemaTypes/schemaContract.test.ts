import { describe, it, expect } from "vitest";

import { schemaTypes } from "@/schemaTypes";

/*
 * Field names and `_type` names are a contract with the Next.js frontend
 * (noszczykmichal/nextjs-klinika-zdrowej-skory), which queries them via GROQ.
 * If this test fails, you have renamed, removed or retyped something the
 * frontend may depend on. Before updating the snapshot
 * (`npx vitest run tests/schemaTypes/schemaContract.test.ts -u`):
 *   - update the frontend queries, and
 *   - add a data migration for existing documents if needed.
 * Adding a new field also changes the snapshot; that is safe to accept.
 */

type Member = {
  type: string;
  name?: string;
  fields?: Member[];
  of?: Member[];
  to?: { type: string } | { type: string }[];
};

const describeMember = (member: Member): unknown => {
  if (member.type === "reference" && member.to) {
    const targets = Array.isArray(member.to) ? member.to : [member.to];
    return { type: "reference", to: targets.map((target) => target.type) };
  }
  if (member.of) {
    return { type: member.type, of: member.of.map(describeMember) };
  }
  if (member.fields) {
    return { type: member.type, fields: describeFields(member.fields) };
  }
  return member.type;
};

const describeFields = (fields: Member[]): Record<string, unknown> =>
  Object.fromEntries(
    fields.map((field) => [field.name, describeMember(field)]),
  );

describe("Schema contract with the frontend", () => {
  it("should keep type names, field names, field types and reference targets stable", () => {
    const contract = Object.fromEntries(
      (schemaTypes as unknown as (Member & { name: string })[]).map(
        (schema) => [schema.name, describeMember(schema)],
      ),
    );

    expect(contract).toMatchInlineSnapshot(`
      {
        "author": {
          "fields": {
            "bio": {
              "of": [
                "block",
              ],
              "type": "array",
            },
            "image": "image",
            "name": "string",
            "slug": "slug",
          },
          "type": "document",
        },
        "blockContent": {
          "of": [
            "block",
            "blockContentImage",
            "gallery",
            "tableWithCaption",
          ],
          "type": "array",
        },
        "blockContentImage": {
          "fields": {
            "alt": "string",
            "size": "string",
          },
          "type": "image",
        },
        "gallery": {
          "fields": {
            "images": {
              "of": [
                {
                  "fields": {
                    "alt": "string",
                  },
                  "type": "image",
                },
              ],
              "type": "array",
            },
          },
          "type": "object",
        },
        "post": {
          "fields": {
            "altForMainImage": "string",
            "author": {
              "to": [
                "author",
              ],
              "type": "reference",
            },
            "category": {
              "to": [
                "postCategory",
              ],
              "type": "reference",
            },
            "mainImage": "image",
            "postContent": "blockContent",
            "publishedAt": "datetime",
            "slug": "slug",
            "summary": "string",
            "title": "string",
            "treatment": {
              "to": [
                "treatment",
              ],
              "type": "reference",
            },
            "treatmentCategory": {
              "to": [
                "treatmentCategory",
              ],
              "type": "reference",
            },
          },
          "type": "document",
        },
        "postCategory": {
          "fields": {
            "categorySlug": "slug",
            "description": "text",
            "title": "string",
          },
          "type": "document",
        },
        "privacyPolicy": {
          "fields": {
            "policyContent": "blockContent",
            "title": "string",
          },
          "type": "document",
        },
        "tableWithCaption": {
          "fields": {
            "caption": "string",
            "table": "table",
          },
          "type": "object",
        },
        "training": {
          "fields": {
            "altForMainImage": "string",
            "description": "blockContent",
            "mainImage": "image",
            "metaDescription": "text",
            "summary": "string",
            "title": "string",
            "trainingCategory": {
              "to": [
                "trainingCategory",
              ],
              "type": "reference",
            },
            "trainingSlug": "slug",
          },
          "type": "document",
        },
        "trainingCategory": {
          "fields": {
            "altForMainImage": "string",
            "categorySlug": "slug",
            "description": "blockContent",
            "mainImage": "image",
            "order": "number",
            "summary": "string",
            "title": "string",
          },
          "type": "document",
        },
        "treatment": {
          "fields": {
            "altForMainImage": "string",
            "description": "blockContent",
            "mainImage": "image",
            "metaDescription": "text",
            "summary": "string",
            "title": "string",
            "treatmentCategory": {
              "to": [
                "treatmentCategory",
              ],
              "type": "reference",
            },
            "treatmentSlug": "slug",
          },
          "type": "document",
        },
        "treatmentCategory": {
          "fields": {
            "altForMainImage": "string",
            "categorySlug": "slug",
            "description": "blockContent",
            "mainImage": "image",
            "order": "number",
            "summary": "string",
            "title": "string",
          },
          "type": "document",
        },
      }
    `);
  });
});
