type Region = { city: string; lat: number; lon: number };

/** Vercel's regions, from https://vercel.com/docs/regions. */
export const regions: Partial<Record<string, Region>> = {
  arn1: { city: "Stockholm", lat: 59.3, lon: 18.1 },
  bom1: { city: "Mumbai", lat: 19.1, lon: 72.9 },
  cdg1: { city: "Paris", lat: 48.9, lon: 2.4 },
  cle1: { city: "Cleveland", lat: 41.5, lon: -81.7 },
  cpt1: { city: "Cape Town", lat: -33.9, lon: 18.4 },
  dub1: { city: "Dublin", lat: 53.3, lon: -6.3 },
  fra1: { city: "Frankfurt", lat: 50.1, lon: 8.7 },
  gru1: { city: "São Paulo", lat: -23.6, lon: -46.6 },
  hkg1: { city: "Hong Kong", lat: 22.3, lon: 114.2 },
  hnd1: { city: "Tokyo", lat: 35.7, lon: 139.7 },
  iad1: { city: "Washington, D.C.", lat: 38.9, lon: -77 },
  icn1: { city: "Seoul", lat: 37.6, lon: 127 },
  kix1: { city: "Osaka", lat: 34.7, lon: 135.5 },
  lhr1: { city: "London", lat: 51.5, lon: -0.1 },
  pdx1: { city: "Portland", lat: 45.5, lon: -122.7 },
  sfo1: { city: "San Francisco", lat: 37.8, lon: -122.4 },
  sin1: { city: "Singapore", lat: 1.4, lon: 103.8 },
  syd1: { city: "Sydney", lat: -33.9, lon: 151.2 },
  yul1: { city: "Montréal", lat: 45.5, lon: -73.6 },
};

/** Where a place falls on LAND's grid: a dot every 3°, from 180°W and 84°N. */
export const onMap = ({ lat, lon }: Region) => ({
  cx: (lon + 180) / 3,
  cy: (84 - lat) / 3,
});

/** Natural Earth's land, as one line per run of dots. A "0 1" dash with round caps draws the dots. */
export const LAND =
  "M29 1h.1M31 1h6.1M39 1h16.1M92 1h.1M23 2h.1M32 2h2.1M36 2h17.1M65 2h1.1M23 3h1.1M27 3h1.1M30 3h3.1M41 3h12.1M79 3h1.1M89 3h8.1M106 3h4.1M19 4h.1M21 4h2.1M25 4h.1M27 4h.1M30 4h5.1M42 4h10.1M78 4h.1M83 4h3.1M88 4h14.1M107 4h2.1M6 5h6.1M21 5h1.1M25 5h2.1M30 5h1.1M33 5h1.1M38 5h4.1M52 5h13.1M73 5h7.1M82 5h.1M4 6h.1M32 6h3.1M40 6h2.1M48 6h5.1M56 6h8.1M72 6h1.1M6 7h23.1M37 7h1.1M44 7h1.1M63 7h3.1M68 7h51.1M6 8h4.1M12 8h16.1M35 8h1.1M62 8h4.1M68 8h.1M70 8h41.1M114 8h1.1M16 9h14.1M35 9h4.1M58 9h1.1M63 9h.1M65 9h.1M68 9h38.1M113 9h1.1M16 10h16.1M34 10h6.1M57 10h.1M63 10h42.1M112 10h1.1M18 11h23.1M59 11h47.1M20 12h18.1M41 12h1.1M59 12h47.1M19 13h18.1M39 13h.1M60 13h9.1M73 13h2.1M78 13h27.1M19 14h17.1M57 14h4.1M63 14h2.1M67 14h2.1M74 14h2.1M78 14h25.1M107 14h.1M19 15h15.1M57 15h2.1M67 15h.1M69 15h7.1M78 15h21.1M102 15h.1M107 15h.1M20 16h14.1M61 16h2.1M72 16h28.1M103 16h.1M106 16h.1M21 17h12.1M58 17h5.1M72 17h28.1M23 18h7.1M57 18h43.1M22 19h.1M24 19h3.1M33 19h.1M56 19h20.1M78 19h22.1M25 20h2.1M55 20h16.1M73 20h6.1M83 20h16.1M25 21h2.1M30 21h1.1M34 21h.1M55 21h17.1M74 21h5.1M85 21h4.1M91 21h4.1M26 22h4.1M34 22h.1M38 22h.1M55 22h17.1M74 22h4.1M85 22h2.1M92 22h3.1M30 23h2.1M55 23h18.1M75 23h1.1M85 23h1.1M93 23h3.1M32 24h.1M36 24h.1M55 24h19.1M77 24h.1M86 24h.1M93 24h.1M95 24h1.1M34 25h5.1M56 25h20.1M86 25h1.1M93 25h.1M95 25h.1M102 25h.1M35 26h5.1M57 26h3.1M62 26h14.1M94 26h.1M99 26h.1M35 27h8.1M64 27h11.1M93 27h1.1M98 27h1.1M34 28h9.1M64 28h10.1M94 28h.1M97 28h3.1M34 29h12.1M64 29h9.1M94 29h1.1M97 29h1.1M100 29h.1M103 29h.1M106 29h1.1M33 30h15.1M65 30h7.1M107 30h3.1M34 31h14.1M65 31h8.1M99 31h.1M102 31h.1M107 31h.1M109 31h.1M35 32h12.1M65 32h8.1M35 33h12.1M65 33h8.1M76 33h.1M102 33h3.1M108 33h.1M37 34h9.1M64 34h8.1M75 34h1.1M101 34h7.1M37 35h9.1M65 35h6.1M75 35h1.1M99 35h10.1M115 35h.1M37 36h7.1M65 36h6.1M75 36h.1M98 36h12.1M37 37h6.1M66 37h4.1M98 37h13.1M37 38h6.1M66 38h4.1M99 38h12.1M37 39h5.1M67 39h2.1M99 39h2.1M105 39h5.1M36 40h4.1M107 40h3.1M118 40h.1M36 41h3.1M119 41h.1M36 42h2.1M109 42h.1M118 42h.1M36 43h2.1M116 43h1.1M35 44h3.1M35 45h1.1M36 46h1.1";
