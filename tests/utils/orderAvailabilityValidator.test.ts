import { describe, it, expect, vi } from "vitest";

import trainingCategorySchema from "@/schemaTypes/trainingCategory";
import treatmentCategorySchema from "@/schemaTypes/treatmentCategory";
import { getValidator } from "@/utils/testUtils";

const createContext = (documentId: string | undefined, duplicateCount = 0) => {
  const fetch = vi.fn().mockResolvedValue(duplicateCount);
  const getClient = vi.fn().mockReturnValue({ fetch });
  const document = documentId === undefined ? undefined : { _id: documentId };
  return { context: { document, getClient }, fetch, getClient };
};

describe.each([
  ["trainingCategory", trainingCategorySchema],
  ["treatmentCategory", treatmentCategorySchema],
] as const)("%s order field", (categoryName, schema) => {
  const validateOrder = getValidator(schema, "order") as unknown as (
    value: number | undefined,
    context: unknown,
  ) => Promise<true | string>;

  it("should return an error if the value is empty", async () => {
    const { context, fetch } = createContext("abc");
    expect(await validateOrder(undefined, context)).toBe(
      "Proszę uzupełnić pole.",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("should return an error if the value is not an integer", async () => {
    const { context, fetch } = createContext("abc");
    expect(await validateOrder(1.5, context)).toBe(
      "Liczba musi być całkowita.",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("should return an error if the value is zero or negative", async () => {
    const { context, fetch } = createContext("abc");
    expect(await validateOrder(0, context)).toBe(
      "Liczba musi być większa od zera.",
    );
    expect(await validateOrder(-3, context)).toBe(
      "Liczba musi być większa od zera.",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("should return an error if another category already uses this position", async () => {
    const { context } = createContext("abc", 1);
    expect(await validateOrder(2, context)).toBe(
      "Ta pozycja jest już zajęta przez inną kategorię.",
    );
  });

  it("should return true if the position is free", async () => {
    const { context } = createContext("abc", 0);
    expect(await validateOrder(2, context)).toBe(true);
  });

  it(`should query only ${categoryName} documents with the given order`, async () => {
    const { context, fetch, getClient } = createContext("abc");
    await validateOrder(4, context);

    expect(getClient).toHaveBeenCalledWith({ apiVersion: "2024-01-01" });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][1]).toEqual({
      categoryName,
      order: 4,
      id: "abc",
    });
  });

  it("should strip the drafts. prefix so the document does not conflict with itself", async () => {
    const { context, fetch } = createContext("drafts.abc");
    await validateOrder(4, context);

    expect(fetch.mock.calls[0][1]).toMatchObject({ id: "abc" });
    expect(fetch.mock.calls[0][0]).toContain(
      '!(_id in [$id, "drafts." + $id])',
    );
  });
});
