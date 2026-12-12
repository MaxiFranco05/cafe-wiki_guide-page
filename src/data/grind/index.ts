import type { BrewMethod, GrindMethodReference, GrindPhoto, GrindPhotoLevel, GrindReferenceCatalog } from '../../domain/schemas';
import { GrindReferenceCatalogSchema } from '../../domain/schemas';
import { GRIND_REFERENCE_DATA } from './grind-reference';

/** Validated once at module load; a malformed catalog fails fast instead of rendering wrong data. */
export const GRIND_REFERENCE: GrindReferenceCatalog = Object.freeze(
  GrindReferenceCatalogSchema.parse(GRIND_REFERENCE_DATA)
);

export const GRIND_PHOTOS: Readonly<Record<GrindPhotoLevel, GrindPhoto>> = GRIND_REFERENCE.photos;

export function getGrindReference(methodId: BrewMethod['id']): GrindMethodReference {
  return GRIND_REFERENCE.methods[methodId];
}
