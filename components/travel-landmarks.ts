type Landmark = {
  title: string;
  palette: readonly [sky: string, horizon: string, ridge: string, ink: string];
  silhouette?: string;
  landscape?: "coast" | "alpine" | "desert" | "city" | "forest";
};

const peaks = "0 85%, 16% 67%, 36% 24%, 44% 35%, 57% 0, 81% 55%, 100% 83%, 100% 100%, 0 100%";
const gate = "0 100%, 0 68%, 8% 68%, 8% 57%, 18% 57%, 18% 38%, 12% 38%, 12% 30%, 30% 30%, 30% 21%, 43% 21%, 50% 1%, 57% 21%, 70% 21%, 70% 30%, 88% 30%, 88% 38%, 82% 38%, 82% 57%, 92% 57%, 92% 68%, 100% 68%, 100% 100%";
const domes = "0 100%, 0 53%, 6% 53%, 6% 33%, 8% 33%, 10% 0, 12% 33%, 14% 33%, 14% 68%, 24% 68%, 24% 44%, 27% 34%, 34% 27%, 40% 19%, 46% 4%, 51% 19%, 60% 29%, 66% 44%, 66% 68%, 77% 68%, 77% 50%, 83% 40%, 91% 50%, 91% 77%, 100% 77%, 100% 100%";
const roofs = "0 100%, 0 61%, 10% 61%, 10% 47%, 18% 47%, 18% 40%, 25% 32%, 25% 24%, 34% 10%, 43% 24%, 43% 34%, 48% 34%, 48% 68%, 62% 68%, 62% 53%, 71% 53%, 71% 37%, 76% 37%, 76% 24%, 80% 24%, 82% 1%, 84% 24%, 88% 24%, 88% 37%, 93% 37%, 93% 69%, 100% 69%, 100% 100%";
const canyon = "0 80%, 9% 80%, 14% 68%, 32% 66%, 44% 35%, 49% 33%, 62% 10%, 76% 8%, 83% 17%, 94% 20%, 100% 47%, 100% 100%, 0 100%";
const pinnacles = "0 100%, 0 66%, 10% 66%, 10% 56%, 19% 53%, 22% 41%, 26% 54%, 31% 59%, 38% 58%, 38% 49%, 42% 45%, 42% 33%, 46% 27%, 50% 1%, 53% 29%, 57% 34%, 57% 45%, 61% 49%, 61% 62%, 70% 62%, 76% 48%, 80% 35%, 84% 49%, 89% 56%, 89% 67%, 100% 67%, 100% 100%";
const rainforest = "0 70%, 8% 61%, 15% 66%, 24% 46%, 30% 51%, 35% 32%, 41% 39%, 48% 31%, 54% 13%, 60% 30%, 65% 35%, 73% 18%, 81% 27%, 89% 18%, 100% 31%, 100% 100%, 0 100%";
const broadMountain = "0 90%, 16% 80%, 26% 62%, 33% 58%, 39% 48%, 45% 28%, 62% 27%, 69% 51%, 78% 66%, 100% 90%, 100% 100%, 0 100%";

const desert = ["#ead0a8", "#c58353", "#a96547", "#472a26"] as const;
const alpine = ["#e4e3d8", "#b5baad", "#7b8a7d", "#263b32"] as const;
const coast = ["#ead1ad", "#bf9c79", "#867461", "#34372c"] as const;
const city = ["#e9d9c6", "#c39a83", "#947063", "#362e32"] as const;
const forest = ["#dadfc0", "#aab984", "#717d53", "#253827"] as const;

export const travelLandmarks: Partial<Record<string, Landmark>> = {
  CH: { title: "The Swiss Alps", palette: alpine, landscape: "alpine" },
  FR: { title: "Paris · Eiffel Tower", palette: ["#eddbbd", "#cf927a", "#97716c", "#392c33"], landscape: "city" },
  US: { title: "New York Harbor", palette: ["#ead9bc", "#bd896b", "#836762", "#2d3432"], landscape: "city" },
  GB: { title: "Westminster · London", palette: ["#e5ddd2", "#bea297", "#877373", "#322f35"], silhouette: "0 100%,0 79%,10% 79%,10% 63%,13% 63%,16% 52%,19% 63%,23% 63%,23% 71%,38% 71%,38% 62%,44% 62%,48% 50%,53% 62%,57% 62%,57% 73%,67% 73%,67% 33%,64% 33%,64% 27%,68% 27%,68% 20%,74% 2%,80% 20%,80% 27%,84% 27%,84% 33%,81% 33%,81% 72%,90% 72%,94% 66%,99% 72%,100% 100%", landscape: "city" },
  DE: { title: "Berlin · Brandenburg Gate", palette: alpine, silhouette: "0 100%,0 51%,9% 51%,9% 42%,42% 42%,43% 34%,46% 34%,46% 25%,50% 20%,54% 25%,57% 34%,58% 42%,91% 42%,91% 51%,100% 51%,100% 100%,88% 100%,88% 61%,78% 61%,78% 100%,67% 100%,67% 61%,56% 61%,56% 100%,44% 100%,44% 61%,33% 61%,33% 100%,22% 100%,22% 61%,12% 61%,12% 100%", landscape: "city" },
  IT: { title: "Rome · Colosseum", palette: desert, landscape: "city" },
  ES: { title: "Barcelona · Sagrada Família", palette: desert, silhouette: pinnacles, landscape: "city" },
  PT: { title: "Atlantic coast", palette: coast, silhouette: "0 100%,0 56%,16% 51%,29% 42%,45% 44%,51% 36%,61% 37%,75% 22%,88% 24%,100% 13%,100% 100%", landscape: "coast" },
  NO: { title: "Northern lights over the fjords", palette: ["#cbd8c4", "#8da898", "#5e8077", "#1e3b35"], landscape: "alpine" },
  BE: { title: "Bruges · Gabled rooftops", palette: city, silhouette: roofs, landscape: "city" },
  AT: { title: "Tyrol · Alpine ridges", palette: alpine, silhouette: peaks, landscape: "alpine" },
  PL: { title: "Kraków · Old Town", palette: city, silhouette: roofs, landscape: "city" },
  CY: { title: "Mediterranean coastline", palette: coast, silhouette: canyon, landscape: "coast" },
  TH: { title: "Bangkok · Temple roofs", palette: ["#efdbad", "#d8a66a", "#a37250", "#4a3027"], silhouette: pinnacles, landscape: "city" },
  SA: { title: "AlUla · Sandstone desert", palette: desert, silhouette: canyon, landscape: "desert" },
  AE: { title: "Dubai · Burj Khalifa", palette: desert, silhouette: "0 100%,0 80%,28% 80%,28% 62%,39% 62%,39% 45%,44% 45%,44% 27%,48% 27%,50% 0,54% 27%,57% 27%,57% 53%,63% 53%,63% 76%,72% 76%,72% 89%,100% 89%,100% 100%", landscape: "city" },
  CA: { title: "Rocky Mountains", palette: alpine, silhouette: peaks, landscape: "alpine" },
  MX: { title: "Yucatán · Chichén Itzá", palette: desert, silhouette: "0 100%,10% 86%,17% 86%,17% 74%,26% 74%,26% 61%,34% 61%,34% 50%,42% 50%,42% 30%,59% 30%,59% 50%,66% 50%,66% 61%,74% 61%,74% 74%,83% 74%,83% 86%,90% 86%,100% 100%", landscape: "forest" },
  BR: { title: "Rio de Janeiro · Corcovado", palette: forest, landscape: "coast" },
  AR: { title: "Patagonia · Fitz Roy", palette: alpine, silhouette: peaks, landscape: "alpine" },
  CL: { title: "Atacama Desert", palette: desert, silhouette: canyon, landscape: "desert" },
  PE: { title: "Andean valleys", palette: forest, silhouette: peaks, landscape: "alpine" },
  CO: { title: "The Andes", palette: forest, silhouette: peaks, landscape: "forest" },
  CN: { title: "The Great Wall", palette: forest, silhouette: "0 100%,0 59%,12% 64%,12% 51%,22% 51%,22% 60%,26% 60%,26% 42%,34% 42%,34% 62%,49% 69%,65% 46%,65% 25%,72% 25%,72% 17%,78% 17%,78% 25%,85% 25%,85% 50%,100% 57%,100% 100%", landscape: "alpine" },
  JP: { title: "Mount Fuji", palette: ["#f0d8ce", "#cca8ac", "#8d7f95", "#3f394d"], landscape: "alpine" },
  KR: { title: "Seoul · Palace rooftops", palette: city, silhouette: gate, landscape: "city" },
  IN: { title: "Agra · Taj Mahal", palette: ["#e9dec6", "#d0aa94", "#a28278", "#493438"], silhouette: domes, landscape: "city" },
  ID: { title: "Java · Volcanic ridgeline", palette: forest, silhouette: broadMountain, landscape: "forest" },
  AU: { title: "Sydney Harbour", palette: coast, landscape: "coast" },
  NZ: { title: "Aoraki · Southern Alps", palette: alpine, silhouette: peaks, landscape: "alpine" },
  RU: { title: "Moscow · Cathedral domes", palette: city, silhouette: domes, landscape: "city" },
  KZ: { title: "The Kazakh steppe", palette: desert, silhouette: broadMountain, landscape: "desert" },
  TR: { title: "Istanbul · The Bosphorus", palette: city, silhouette: domes, landscape: "coast" },
  EG: { title: "Giza · Pyramids", palette: desert, silhouette: "0 100%,28% 22%,48% 75%,62% 15%,91% 91%,95% 75%,100% 90%,100% 100%", landscape: "desert" },
  ZA: { title: "Cape Town · Table Mountain", palette: coast, silhouette: broadMountain, landscape: "coast" },
  NG: { title: "Lagos Lagoon", palette: coast, silhouette: roofs, landscape: "coast" },
  DZ: { title: "Saharan sandstone", palette: desert, silhouette: canyon, landscape: "desert" },
  CD: { title: "Congo Basin", palette: forest, silhouette: rainforest, landscape: "forest" },
  SD: { title: "The Nubian desert", palette: desert, silhouette: canyon, landscape: "desert" },
  LY: { title: "The Libyan Sahara", palette: desert, silhouette: canyon, landscape: "desert" },
  IR: { title: "The Alborz Mountains", palette: alpine, silhouette: peaks, landscape: "alpine" },
  MN: { title: "Mongolian steppe", palette: desert, silhouette: broadMountain, landscape: "desert" },
  PK: { title: "Karakoram", palette: alpine, silhouette: peaks, landscape: "alpine" },
  UA: { title: "Kyiv · Cathedral domes", palette: city, silhouette: domes, landscape: "city" },
  VN: { title: "Hạ Long Bay", palette: forest, silhouette: peaks, landscape: "coast" },
  GR: { title: "Aegean coast", palette: coast, silhouette: canyon, landscape: "coast" },
  NL: { title: "Lowland waterways", palette: forest, silhouette: roofs, landscape: "coast" },
  SE: { title: "Stockholm · Waterfront", palette: city, silhouette: roofs, landscape: "coast" },
  MA: { title: "Atlas Mountains", palette: desert, silhouette: peaks, landscape: "desert" },
};
