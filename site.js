// The domain that "this site" means: "mail.yahoo.com" -> "yahoo.com" and
// "uk.news.yahoo.co.uk" -> "yahoo.co.uk". This is a rule of thumb: the last two
// labels, or three when a country code follows a common second-level name.
// IP addresses and single-label hosts such as localhost are returned unchanged.
const SECOND_LEVEL = new Set(["ac", "co", "com", "edu", "go", "gob", "gov", "ltd", "me", "mil", "ne", "net", "or", "org", "plc", "sch"]);

function siteDomain(host) {
  if (/^\[|^\d+(\.\d+){3}$/.test(host)) return host;
  const labels = host.split(".");
  const [second, top] = labels.slice(-2);
  const count = top?.length === 2 && SECOND_LEVEL.has(second) ? 3 : 2;
  return labels.slice(-count).join(".");
}
