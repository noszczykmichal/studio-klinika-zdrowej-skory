import { defineType, defineField } from "sanity";

import { altValidator } from "@/utils/validators";

export default defineType({
  name: "aboutMe",
  title: "O mnie",
  type: "document",
  fields: [
    defineField({
      name: "metaDescription",
      title: "Meta opis (SEO)",
      type: "text",
      rows: 3,
      description:
        "Opis wyświetlany w wynikach wyszukiwania Google pod tytułem strony. Zalecana długość: 120–160 znaków.",
      validation: (Rule) => [
        Rule.required().error("Proszę uzupełnić pole."),
        Rule.max(160).warning(
          "Meta opis przekracza 160 znaków — Google może obciąć dodatkowy tekst w wynikach wyszukiwania.",
        ),
        Rule.min(50).warning(
          "Meta opis jest bardzo krótki — warto rozwinąć go do co najmniej 50 znaków, aby lepiej wykorzystać przestrzeń w wynikach wyszukiwania.",
        ),
      ],
    }),
    defineField({
      name: "mainImage",
      title: "Główny obraz",
      type: "image",
      options: {
        hotspot: true,
      },
      validation: (Rule) => Rule.required().error("Proszę wybrać plik."),
    }),
    defineField({
      name: "altForMainImage",
      title: "Opis głównej grafiki",
      type: "string",
      validation: (Rule) => Rule.custom(altValidator),
    }),
    defineField({
      name: "header",
      title: "Nagłówek",
      type: "string",
      validation: (Rule) => Rule.required().error("Proszę uzupełnić pole."),
    }),
    defineField({
      name: "subHeader",
      title: "Podtytuł",
      type: "string",
      validation: (Rule) => Rule.required().error("Proszę uzupełnić pole."),
    }),
    defineField({
      name: "aboutMeContent",
      title: "Treść strony",
      type: "blockContent",
      validation: (Rule) => Rule.required().error("Proszę uzupełnić pole."),
    }),
  ],
  // The document has no title field, so the preview title is fixed.
  preview: {
    select: {
      media: "mainImage",
    },
    prepare: ({ media }) => ({ title: "O mnie", media }),
  },
});
