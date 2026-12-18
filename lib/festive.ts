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

function monthAndDay(date: Date) {
  const parts = londonDate.formatToParts(date);
  return {
    month: Number(parts.find((part) => part.type === "month")?.value),
    day: Number(parts.find((part) => part.type === "day")?.value),
  };
}

export function isFestive(date = new Date()) {
  const { month, day } = monthAndDay(date);
  return month === 12 || (month === 1 && day <= LAST_DAY_OF_JANUARY);
}

/** What the plane's banner over the skyline says today, if it's a day for one. */
export function bannerFor(date = new Date()) {
  const { month, day } = monthAndDay(date);
  if (month === 12 && day === 25) return "Merry Christmas!";
  if (month === 1 && day === 1) return "Happy New Year!";
  return null;
}
