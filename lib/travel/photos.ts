import photos from "../../data/travel-photos.json";

/**
 * A photo shown through a country's stamp on the travel ribbon, keyed by country
 * code in data/travel-photos.json. src is a path under public/, e.g.
 * "/travel-photos/pt.jpg". A country without one shows its landmark drawing.
 */
export type TravelPhoto = {
  src: string;
  alt: string;
  /** Caption's first line, e.g. "First snow". Defaults to the country's name. */
  title?: string;
  /** Caption's second line, e.g. "Sapporo". Defaults to the latest visit's date, if any. */
  place?: string;
};

export const travelPhotos: Partial<Record<string, TravelPhoto>> = photos;
