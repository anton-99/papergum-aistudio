export const ALLOWED_DOMAINS = [
  "tagesschau.de",
  "zeit.de",
  "spiegel.de",
  "faz.net",
  "sueddeutsche.de",
  "handelsblatt.com",
  "welt.de",
  "ntv.de",
  "rnd.de",
  "stern.de",
  "t-online.de",
  "heise.de",
  "golem.de",
  "t3n.de",
  "swr.de",
  "wdr.de",
  "ndr.de",
  "br.de",
  "mdr.de",
  "hr.de",
  "deutschlandfunk.de",
  "bpb.de",
  "idw-online.de"
];

// Combine into a search query string part
export const DOMAIN_QUERY_STRING = ALLOWED_DOMAINS.map(d => `site:${d}`).join(" OR ");
