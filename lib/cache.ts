export function cdnCache(ms: number) {
  const seconds = Math.max(1, Math.round(ms / 1000));
  return {
    "Cache-Control": `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=${seconds}`,
  };
}
