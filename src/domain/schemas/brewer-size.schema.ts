import { z } from 'zod';

/**
 * Commercial size of a brewer and its physical capacity (C-20 D-01).
 * - `separate`: cones; coffee stays in the filter and only liquid reaches the server.
 * - `volume`: immersion; coffee and water share the vessel (`totalVolumeMl`).
 * - `coffee`: espresso baskets; dose range only.
 */
const SizeBaseFields = {
  id: z.string().min(1),
  tier: z.enum(['S', 'M', 'L', 'XL']),
  labelKey: z.string().min(1),
  detailKey: z.string().min(1).optional(),
  isDefault: z.boolean().optional(),
};

/**
 * Space taken by one gram of freshly wetted ground coffee in the vessel, in ml (C-20 D-02).
 * From the particle density of ground roasted coffee, 0.91–0.92 g/cm³ (Nakilcioğlu-Taş and
 * Ötleş, 2019, liquid pycnometer): 1 / 0.91 ≈ 1.1. Fully soaked grounds take less (true density
 * 1.09–1.36 g/cm³, Singh et al., 1997), so this keeps a small margin for gas in the pores.
 */
export const BED_ML_PER_G = 1.1;

export const BrewerSizeSchema = z
  .discriminatedUnion('kind', [
    z.object({
      ...SizeBaseFields,
      kind: z.literal('separate'),
      minCoffeeGrams: z.number().positive(),
      maxCoffeeGrams: z.number().positive(),
      minWaterMl: z.number().positive(),
      maxWaterMl: z.number().positive(),
    }),
    z.object({
      ...SizeBaseFields,
      kind: z.literal('volume'),
      minCoffeeGrams: z.number().positive(),
      minWaterMl: z.number().positive(),
      totalVolumeMl: z.number().positive(),
    }),
    z.object({
      ...SizeBaseFields,
      kind: z.literal('coffee'),
      minCoffeeGrams: z.number().positive(),
      maxCoffeeGrams: z.number().positive(),
    }),
  ])
  .superRefine((size, ctx) => {
    if (size.kind !== 'volume' && size.maxCoffeeGrams < size.minCoffeeGrams) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['maxCoffeeGrams'], message: 'maxCoffeeGrams < minCoffeeGrams' });
    }
    if (size.kind === 'separate' && size.maxWaterMl < size.minWaterMl) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['maxWaterMl'], message: 'maxWaterMl < minWaterMl' });
    }
    if (size.kind === 'volume' && size.minCoffeeGrams * BED_ML_PER_G + size.minWaterMl > size.totalVolumeMl) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['totalVolumeMl'], message: 'minimums do not fit in the volume' });
    }
  });

export type BrewerSize = z.infer<typeof BrewerSizeSchema>;

/** Largest capacity of a size: total volume, water maximum, or coffee maximum for baskets. */
export function brewerSizeTop(size: BrewerSize): number {
  if (size.kind === 'volume') return size.totalVolumeMl;
  if (size.kind === 'separate') return size.maxWaterMl;
  return size.maxCoffeeGrams;
}

export const BrewerSizeListSchema = z
  .array(BrewerSizeSchema)
  .min(1)
  .superRefine((sizes, ctx) => {
    const defaults = sizes.filter((size) => size.isDefault === true).length;
    if (defaults !== 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `expected exactly one default size, got ${defaults}` });
    }
    if (new Set(sizes.map((size) => size.id)).size !== sizes.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'duplicated size id' });
    }
    if (new Set(sizes.map((size) => size.kind)).size !== 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'every size of a brewer uses the same limit kind' });
    }
    sizes.forEach((size, index) => {
      const previous = sizes[index - 1];
      if (previous && brewerSizeTop(size) <= brewerSizeTop(previous)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [index], message: 'sizes must grow in capacity' });
      }
    });
  });

export const BrewerSizeCatalogSchema = z.object({
  v60: BrewerSizeListSchema,
  chemex: BrewerSizeListSchema,
  melitta: BrewerSizeListSchema,
  aeropress: BrewerSizeListSchema,
  'french-press': BrewerSizeListSchema,
  espresso: BrewerSizeListSchema,
});

export type BrewerSizeCatalog = z.infer<typeof BrewerSizeCatalogSchema>;
