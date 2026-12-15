import photos from "../../data/travel-photos.json";

/**
 * A photo shown through a country's stamp on the travel ribbon, keyed by country
 * code in data/travel-photos.json. src is a path under public/, e.g.
 * "/travel-photos/pt.jpg". A country without one shows its landmark drawing.
 */
export type TravelPhoto = { src: string; alt: string };

export const travelPhotos: Partial<Record<string, TravelPhoto>> = photos;
