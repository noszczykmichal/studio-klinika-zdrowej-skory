import { describe, it, expect } from "vitest";

import aboutMeSchema from "@/schemaTypes/aboutMe";
import { getValidator } from "@/utils/testUtils";

describe("About Me Schema Validation", () => {
  describe("altForMainImage field", () => {
    const validateAlt = getValidator(aboutMeSchema, "altForMainImage");

    it("should return an error if the value is empty or only whitespace", () => {
      expect(validateAlt(undefined)).toBe("Proszę uzupełnić pole.");
      expect(validateAlt("")).toBe("Proszę uzupełnić pole.");
      expect(validateAlt("   ")).toBe("Proszę uzupełnić pole.");
    });

    it("should return an error if the description does not end with a period", () => {
      expect(validateAlt("Portret w gabinecie")).toBe(
        "Opis powinien kończyć się kropką.",
      );
    });

    it("should return true if the description ends with a period", () => {
      expect(validateAlt("Portret w gabinecie.")).toBe(true);
    });
  });
});
