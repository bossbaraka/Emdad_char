export type ImageCredit = {
  src: string;
  title: { en: string; ar: string };
  author: string;
  date?: string;
  source: string;
  license: "CC BY-SA 4.0";
  licenseUrl: string;
  changes: { en: string; ar: string };
};

/** Only cleared, freely licensed photographs may be published by the site. */
export const imageCredits: ImageCredit[] = [
  {
    src: "/media/gaza/displacement-khan-younis.jpg",
    title: {
      en: "Father from Gaza and his children with some belongings for displacement",
      ar: "أب من غزة وأطفاله مع بعض متعلقات النزوح",
    },
    author: "Jaber Jehad Badwan",
    date: "2025-01-25",
    source:
      "https://commons.wikimedia.org/wiki/File:Father_from_Gaza_and_his_children_with_some_belongings_for_displacement.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    changes: {
      en: "Resized, metadata removed, and JPEG quality optimized; no compositional changes.",
      ar: "تغيير الحجم وإزالة البيانات الوصفية وتحسين جودة JPEG دون تغيير تركيب الصورة.",
    },
  },
  {
    src: "/media/gaza/food-access-rubble.jpg",
    title: {
      en: "Images of war 23-25 from Gaza, by Jaber Badwen, IMG 5903",
      ar: "صور من حرب غزة 2023–2025، لجابر بدوان، IMG 5903",
    },
    author: "Jaber Jehad Badwan",
    date: "2025-02-22",
    source: "https://commons.wikimedia.org/wiki/File:Images_of_war_23-25_from_Gaza,_by_Jaber_Badwen,_IMG_5903.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    changes: {
      en: "Converted from PNG to JPEG, resized, metadata removed, and JPEG quality optimized.",
      ar: "التحويل من PNG إلى JPEG وتغيير الحجم وإزالة البيانات الوصفية وتحسين جودة JPEG.",
    },
  },
];
