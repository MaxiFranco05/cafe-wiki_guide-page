import { z } from 'zod';

export const GrindPhotoLevelSchema = z.enum(['fine', 'medium', 'medium-coarse', 'coarse']);

export const GrindPhotoSchema = z.object({
  src: z.string().regex(/^\/images\/grind\/[a-z-]+\.jpg$/),
  author: z.string().min(1),
  license: z.string().min(1),
  sourceUrl: z.string().url(),
});

export const GrindMethodReferenceSchema = z
  .object({
    minMicrons: z.number().int().min(0).max(1400),
    maxMicrons: z.number().int().min(0).max(1400),
    photoLevel: GrindPhotoLevelSchema,
  })
  .refine((ref) => ref.minMicrons < ref.maxMicrons, { message: 'minMicrons must be below maxMicrons' });

export const GrindReferenceCatalogSchema = z.object({
  source: z.object({
    name: z.string().min(1),
    url: z.string().url(),
    accessedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  methods: z.object({
    v60: GrindMethodReferenceSchema,
    chemex: GrindMethodReferenceSchema,
    melitta: GrindMethodReferenceSchema,
    aeropress: GrindMethodReferenceSchema,
    'french-press': GrindMethodReferenceSchema,
    espresso: GrindMethodReferenceSchema,
  }),
  photos: z.object({
    fine: GrindPhotoSchema,
    medium: GrindPhotoSchema,
    'medium-coarse': GrindPhotoSchema,
    coarse: GrindPhotoSchema,
  }),
});

export type GrindPhotoLevel = z.infer<typeof GrindPhotoLevelSchema>;
export type GrindPhoto = z.infer<typeof GrindPhotoSchema>;
export type GrindMethodReference = z.infer<typeof GrindMethodReferenceSchema>;
export type GrindReferenceCatalog = z.infer<typeof GrindReferenceCatalogSchema>;
