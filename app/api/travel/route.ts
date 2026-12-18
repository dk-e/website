import { cdnCache } from "../../../lib/cache";
import { INITIAL_PASSPORT } from "../../../lib/travel/model";
import { readPassport, storageConfigured } from "../../../lib/travel/store";

export async function GET() {
  try {
    const { visits, latestCountry } = storageConfigured()
      ? await readPassport()
      : INITIAL_PASSPORT;
    return Response.json(
      { visits, latestCountry },
      { headers: cdnCache(60_000) },
    );
  } catch {
    return Response.json(
      { error: "Travel details are temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
