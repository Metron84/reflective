/** Panel R17: titles read like titles. Hashtags stay on Instagram. */
export function cleanTitle(title = "") {
  const out = String(title)
    .replace(/(^|\s)#[\p{L}\p{N}_]+/gu, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  return out || String(title).trim();
}
