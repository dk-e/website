import landmarks from "../../data/travel-landmarks.json";

type Landmark = {
  title: string;
  portrait?: boolean;
  credit?: {
    source: string;
    author: string;
    license: string;
    licenseUrl?: string;
  };
};

export const travelLandmarks: Partial<Record<string, Landmark>> = landmarks;
