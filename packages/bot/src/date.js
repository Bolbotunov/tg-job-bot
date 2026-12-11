const MS_IN_SECOND = 1000;
const SECONDS_IN_HOUR = 3600;

export function hoursAgoToISO(hours) {
  return new Date(Date.now() - hours * SECONDS_IN_HOUR * MS_IN_SECOND).toISOString();
}
