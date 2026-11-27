import type { Locale } from "@/lib/i18n/config";
import type {
  DescriptionBlock,
  Money,
  ProductDetail,
  ProductImage,
  ProductOption,
  ProductSpecification,
  ProductSummary,
  ProductVariant,
} from "@/lib/shop/product";

// Example products, so the shop sections can be judged before the catalogue
// exists (spec 005, decision 5). Names and prices are invented working data,
// not the client's catalogue: every item is flagged and its card says so.
// Shown only while the store is not connected.

type Translated = Record<Locale, string>;

// The sections of the example shop, in order; their titles are in the
// dictionaries (`shop.sections`).
export const exampleSections = ["racks", "tyres", "merchandise"] as const;

type ExampleSection = (typeof exampleSections)[number];

// A version of an example product, for one value of its choice.
type ExampleVariant = {
  value: Translated;
  priceCents: number;
  /** Not for sale when false; for sale by default. */
  availableForSale?: boolean;
  /** For sale, but out of stock. */
  onOrder?: boolean;
};

// The one choice of an example product, such as the size.
type ExampleChoice = {
  name: Translated;
  variants: readonly ExampleVariant[];
};

type ExampleSpecification = { label: Translated; value: Translated };

// The card's price and availability are written by hand; a test keeps them
// in line with the variants.
type ExampleProduct = Omit<
  ProductSummary,
  "title" | "productType" | "image" | "price" | "compareAtPrice" | "isExample"
> & {
  title: Translated;
  productType: Translated;
  /** The section of the shop it is listed in. */
  section: ExampleSection;
  /** Shown in the carousel of the home page. */
  featured: boolean;
  priceCents: number;
  compareAtCents?: number;
  /** Left out for a product with no choice: one variant, as Shopify gives it. */
  choice?: ExampleChoice;
  /** For sale, but out of stock (a product with no choice). */
  onOrder?: boolean;
  madeToMeasure?: boolean;
  /** The neutral example photos; the card shows the first. */
  images?: readonly ProductImage[];
  /** Left out for the description every example shares. */
  description?: Record<Locale, DescriptionBlock[]>;
  highlights?: readonly Translated[];
  specifications?: readonly ExampleSpecification[];
};

const MODULAR_SYSTEM: Translated = { pt: "Sistema modular", en: "Modular system" };
const TYRES: Translated = { pt: "Pneus", en: "Tyres" };
const MERCHANDISE: Translated = { pt: "Merchandise", en: "Merchandise" };

const RACK = { productType: MODULAR_SYSTEM, section: "racks", featured: true } as const;
const TYRE = { productType: TYRES, section: "tyres", featured: true } as const;
const MERCH = { productType: MERCHANDISE, section: "merchandise", featured: false } as const;

const plain = (text: string) => ({ kind: "text", text }) as const;
const bold = (text: string) => ({ kind: "text", text, bold: true }) as const;
const paragraph = (text: string): DescriptionBlock => ({ kind: "paragraph", content: [plain(text)] });

const DESCRIPTION: Record<Locale, DescriptionBlock[]> = {
  pt: [paragraph("Produto de exemplo, para ver a página antes do catálogo. A descrição de cada produto vem da loja.")],
  en: [paragraph("Example product, to see the page before the catalogue. Each product's description comes from the store.")],
};

// A description with the formatting a merchant can give it.
const HELMET_SUPPORT_DESCRIPTION: Record<Locale, DescriptionBlock[]> = {
  pt: [
    { kind: "paragraph", content: [bold("Suporte de exemplo"), plain(" para guardar dois capacetes na carrinha.")] },
    paragraph("Encaixa nos perfis do sistema modular, ao lado dos outros suportes."),
    { kind: "list", ordered: false, items: [[plain("Dois capacetes")], [plain("Fixação sem ferramentas")]] },
  ],
  en: [
    { kind: "paragraph", content: [bold("Example support"), plain(" to keep two helmets in the van.")] },
    paragraph("It fits the rails of the modular system, beside the other supports."),
    { kind: "list", ordered: false, items: [[plain("Two helmets")], [plain("Fitted without tools")]] },
  ],
};

// Shopify's single option of a product with no choice.
const NO_CHOICE = { name: "Title", value: "Default Title" };

const same = (text: string): Translated => ({ pt: text, en: text });

// Neutral photos in `public/examples`, so the photo viewer can be seen before
// the catalogue (spec 007, T5). Without alternative text: the page names them.
const EXAMPLE_PHOTOS: readonly ProductImage[] = [1, 2, 3, 4].map((index) => ({
  url: `/examples/photo-${index}.svg`,
  width: 1200,
  height: 900,
}));

const EXAMPLES: readonly ExampleProduct[] = [
  {
    id: "example-1",
    handle: "example-helmet-support",
    title: { pt: "Suporte de exemplo para capacetes", en: "Example helmet support" },
    ...RACK,
    priceCents: 8900,
    priceVaries: false,
    availableForSale: true,
    images: EXAMPLE_PHOTOS,
    description: HELMET_SUPPORT_DESCRIPTION,
    highlights: [
      { pt: "Encaixa no sistema modular", en: "Fits the modular system" },
      { pt: "Montagem sem ferramentas", en: "Fitted without tools" },
    ],
    specifications: [
      { label: { pt: "Peso", en: "Weight" }, value: same("1,2 kg") },
      { label: { pt: "Material", en: "Material" }, value: { pt: "Alumínio", en: "Aluminium" } },
    ],
  },
  {
    id: "example-2",
    handle: "example-rear-tyre",
    title: { pt: "Pneu traseiro de exemplo", en: "Example rear tyre" },
    ...TYRE,
    priceCents: 8990,
    compareAtCents: 10990,
    priceVaries: false,
    availableForSale: true,
  },
  {
    id: "example-3",
    handle: "example-boot-support",
    title: { pt: "Suporte de exemplo para botas", en: "Example boot support" },
    ...RACK,
    priceCents: 7900,
    priceVaries: false,
    availableForSale: true,
    madeToMeasure: true,
    choice: {
      name: { pt: "Viatura", en: "Vehicle" },
      variants: [
        { value: { pt: "Carrinha de exemplo A", en: "Example van A" }, priceCents: 7900 },
        { value: { pt: "Carrinha de exemplo B", en: "Example van B" }, priceCents: 7900 },
        { value: { pt: "Carrinha de exemplo C", en: "Example van C" }, priceCents: 7900 },
      ],
    },
  },
  {
    id: "example-4",
    handle: "example-front-tyre",
    title: { pt: "Pneu dianteiro de exemplo", en: "Example front tyre" },
    ...TYRE,
    priceCents: 7450,
    priceVaries: true,
    availableForSale: true,
    choice: {
      name: { pt: "Medida", en: "Size" },
      variants: [
        { value: same("90/100-21"), priceCents: 7450 },
        { value: same("80/100-21"), priceCents: 7990, onOrder: true },
      ],
    },
  },
  {
    id: "example-5",
    handle: "example-modular-shelf",
    title: { pt: "Prateleira modular de exemplo", en: "Example modular shelf" },
    ...RACK,
    priceCents: 12900,
    priceVaries: false,
    availableForSale: false,
  },
  {
    id: "example-6",
    handle: "example-hanger",
    title: { pt: "Cabide de exemplo", en: "Example hanger" },
    ...RACK,
    priceCents: 4900,
    priceVaries: false,
    availableForSale: true,
    onOrder: true,
  },
  {
    id: "example-7",
    handle: "example-t-shirt",
    title: { pt: "T-shirt de exemplo", en: "Example T-shirt" },
    ...MERCH,
    priceCents: 2500,
    priceVaries: true,
    availableForSale: true,
    choice: {
      name: { pt: "Tamanho", en: "Size" },
      variants: [
        { value: same("S"), priceCents: 2500 },
        { value: same("M"), priceCents: 2500 },
        { value: same("L"), priceCents: 2500 },
        { value: same("XL"), priceCents: 2800, availableForSale: false },
      ],
    },
  },
  {
    id: "example-8",
    handle: "example-cap",
    title: { pt: "Boné de exemplo", en: "Example cap" },
    ...MERCH,
    priceCents: 1990,
    priceVaries: false,
    availableForSale: true,
  },
  {
    id: "example-9",
    handle: "example-stickers",
    title: { pt: "Autocolantes de exemplo", en: "Example stickers" },
    ...MERCH,
    priceCents: 500,
    priceVaries: false,
    availableForSale: false,
  },
];

function euros(amountCents: number): Money {
  return { amountCents, currencyCode: "EUR" };
}

function summaryOf(example: ExampleProduct, locale: Locale): ProductSummary {
  return {
    id: example.id,
    handle: example.handle,
    title: example.title[locale],
    productType: example.productType[locale],
    ...(example.images?.[0] && { image: example.images[0] }),
    price: euros(example.priceCents),
    priceVaries: example.priceVaries,
    ...(example.compareAtCents !== undefined && {
      compareAtPrice: euros(example.compareAtCents),
    }),
    availableForSale: example.availableForSale,
    isExample: true,
  };
}

export function exampleFeaturedProducts(locale: Locale): ProductSummary[] {
  return EXAMPLES.filter((example) => example.featured).map((example) =>
    summaryOf(example, locale),
  );
}

// Every example, or the ones of one section of the shop.
export function exampleProducts(locale: Locale, section?: string): ProductSummary[] {
  return EXAMPLES.filter((example) => section === undefined || example.section === section).map(
    (example) => summaryOf(example, locale),
  );
}

function variantsOf(example: ExampleProduct, locale: Locale): ProductVariant[] {
  if (!example.choice) {
    return [
      {
        id: `${example.id}-variant-1`,
        title: NO_CHOICE.value,
        selectedOptions: [NO_CHOICE],
        price: euros(example.priceCents),
        ...(example.compareAtCents !== undefined && { compareAtPrice: euros(example.compareAtCents) }),
        availableForSale: example.availableForSale,
        currentlyNotInStock: example.onOrder ?? false,
      },
    ];
  }

  const name = example.choice.name[locale];
  return example.choice.variants.map((variant, index) => ({
    id: `${example.id}-variant-${index + 1}`,
    title: variant.value[locale],
    selectedOptions: [{ name, value: variant.value[locale] }],
    price: euros(variant.priceCents),
    availableForSale: variant.availableForSale ?? true,
    currentlyNotInStock: variant.onOrder ?? false,
  }));
}

function optionsOf(example: ExampleProduct, locale: Locale): ProductOption[] {
  if (!example.choice) return [{ name: NO_CHOICE.name, values: [NO_CHOICE.value] }];
  return [
    {
      name: example.choice.name[locale],
      values: example.choice.variants.map((variant) => variant.value[locale]),
    },
  ];
}

function specificationsOf(example: ExampleProduct, locale: Locale): ProductSpecification[] {
  return (example.specifications ?? []).map(({ label, value }) => ({
    label: label[locale],
    value: value[locale],
  }));
}

// The page of an example product. Without photos, the page shows the
// neutral placeholder.
export function exampleProduct(locale: Locale, handle: string): ProductDetail | undefined {
  const example = EXAMPLES.find((each) => each.handle === handle);
  if (!example) return undefined;

  return {
    ...summaryOf(example, locale),
    images: [...(example.images ?? [])],
    description: (example.description ?? DESCRIPTION)[locale],
    options: optionsOf(example, locale),
    variants: variantsOf(example, locale),
    seo: {},
    madeToMeasure: example.madeToMeasure ?? false,
    highlights: (example.highlights ?? []).map((highlight) => highlight[locale]),
    specifications: specificationsOf(example, locale),
  };
}

// The example variant of that id and its product, for the example cart
// (spec 007, T7), which reads its prices here and never from the browser.
export function exampleVariant(
  locale: Locale,
  variantId: string,
): { product: ProductDetail; variant: ProductVariant } | undefined {
  for (const example of EXAMPLES) {
    const variant = variantsOf(example, locale).find((each) => each.id === variantId);
    if (variant) return { product: exampleProduct(locale, example.handle)!, variant };
  }
  return undefined;
}
