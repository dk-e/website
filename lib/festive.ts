/**
 * Christmas on the site: snow, a tree, lights on the trains and the buildings. It runs from
 * 1 December until Twelfth Night (6 January), going by the date in
 * Manchester, and comes back by itself every year.
 */
const LAST_DAY_OF_JANUARY = 6;

const londonDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  month: "numeric",
  day: "numeric",
});

export function isFestive(date = new Date()) {
  const parts = londonDate.formatToParts(date);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  return month === 12 || (month === 1 && day <= LAST_DAY_OF_JANUARY);
}
