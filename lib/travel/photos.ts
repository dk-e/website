import photos from "../../data/travel-photos.json";

/**
 * A photo shown through a country's stamp on the travel ribbon, keyed by country
 * code in data/travel-photos.json. src is a path under public/, e.g.
 * "/travel-photos/pt.jpg". A country without one shows its landmark drawing.
 */
export type TravelPhoto = {
  src: string;
  alt: string;
  landscape?: boolean;
  /** The card's heading, e.g. "First snow". Defaults to the country's name. */
  title?: string;
  /** The small line above it, e.g. "Sapporo, Japan". */
  place?: string;
  /** A line or two about the trip. */
  description?: string;
};

export const travelPhotos: Partial<Record<string, TravelPhoto>> = photos;
