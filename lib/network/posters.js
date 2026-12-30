/**
 * TRF Network film posters: one 2:3 one-sheet per film, keyed by YouTube video ID.
 *
 * Files: public/posters/<youtubeId>-480.webp and -960.webp.
 * `line` is the tagline lettered on the poster, repeated as text on the film's page
 * (empty for the podcast series, whose covers carry no tagline).
 * A film without an entry here keeps its YouTube still, framed to the same shape.
 */
const POSTERS = {
  RyvKEf5OFdk: "One match ago, we were strangers.",
  "8wqgpatCxsA": "You can miss someone you hate.",
  UwLYUJRIYMc: "Every goalkeeper has someone behind him.",
  JXDaFcskkqQ: "Mexico waited 40 years for this night.",
  "1JebGnBDdp4": "Brazil came to dance. Norway came to row.",
  "1TNQs-ERtds": "92 years. Four penalties.",
  X9kwKLe_29k: "You don't need to know the words.",
  lrRfE5PHSZI: "Someone knew before kick-off.",
  Amn_9SKggYE: "What his parents told him at fifteen.",
  dP8_U1RgNNU: "Retired at 27. Now what?",
  Vi1dg8jQxU8: "At 17, cancer. At 22, his own club.",
  XdZwHz9pIE4: "His mum didn't recognise him.",
  Tss1e9O5TuE: "Far from Ibrox. Never away.",
  "6pcK8yhkSpQ": "One goal to rule them all.",
  ViD5W8WsH1w: "Who is football for?",
  Uo4AtZnZHMs: "Some scores are never settled.",
  nGJQebANqj4: "Sixty years waiting. Enter a German.",
  "Iqh1-AKQ6FM": "28 years away. No excuses.",
  bzGZ1gkKOHM: "The kitchen can wait.",
  "3RGs6-Wli9g": "Somebody had to row first.",
  XogzKHXrWCE: "England's record scorer. Still on trial.",
  "7UFWTZ6Qa3k": "They came back anyway.",
  LV84AQf2jo0: "Tactics are for other people.",
  C8wF_IYaz58: "Goalless. Not faithless.",
  "9KE_DfepN3w": "We asked. They didn't hold back.",
  UX56p4YAIR4: "Say it like they can hear you.",
  H6rhtaK4FJE: "Eleven on the pitch. One in the stands.",
  iZqUA_V0HnM: "Who lost it best?",
  n9mGK3IRCxc: "Scored past Courtois. Walked away.",
  vqDfM_M6HQw: "Belgium's twelfth player lives in Dubai.",
  BjioSR06IZY: "The ticket doesn't make the fan.",
  "NgdMsIvL-Kk": "Every fan picks a better team.",
  "AtTRhdM-HaA": "Some weapons start on the bench.",
  VKvzVJI3FNo: "Norway had never won one of these.",
  cDi2IoPg6IQ: "Four goals. One dangerous idea.",
  "9R9KgpdBY_Y": "Rivals in August. Brothers in June.",
  ysl7RLF7m4s: "36 years for this.",
  _QEeMUWexB4: "You had to be in the room.",
  H1lLwhRszkc: "Nobody chooses West Ham. It chooses you.",
  NcAuR7kKy78: "One question. Two captains. No peace.",
  "6InSQDQAzZM": "Every defeat has a culprit.",
  "6XKHQW2Ja0U": "Their Christmas came early.",
  "9-8phtvbZQk": "The boss needs to track back.",
  qM9GBnVOsFc: "The cup went to Glasgow. The party didn't.",
  jisCafG4m08: "Ask him about the cheeseburgers.",
  KP3R7OxnkHc: "The thin years count double.",
  ty2D79QWqqQ: "They will never stop telling you.",
  Otui28UnfOU: "Dubai was not warned.",
  ifbfjnBe5S4: "Never alone. Not even here.",
  "4Fs_UtrZn2c": "Everyone has an opinion. They have to play.",
  evkgcyuAhrU: "Say it before they need it.",
  lq46YlKIVnA: "Ninety minutes. No goals. One fix.",
  Q7yAEPYC4KI: "41 years old. One more argument.",
  OUjkvv2AINg: "Scotland is bigger than Scotland.",
  "0J3UDY-Z4_A": "Maroon on Saturday. Tartan always.",
  "hT8bce-C43g": "Blue on Saturday. Blue all summer.",
  "5torxGqjcAw": "Two clubs. One table. No filter.",
  "pRMgzj3-9js": "They brought the noise. We kept rolling.",
  // Podcast clips and games: one shared series look, no tagline.
  sA0jT0cM_pw: "",
  bknUfBERquk: "",
  vfggEXSP8OQ: "",
  "5TgiNo6-9tU": "",
  MJPtosD48lM: "",
  "53ee0jhxwCo": "",
  nwzbtVJRPwg: "",
  N92Xu_MOIOY: "",
  wKbtZXFfICY: "",
  vDEnD2Sd3aY: "",
  "SI0EgU9-XJc": "",
  O9ptwzNOvzU: "",
  piDMoYbJxrY: "",
  Gh_M_bSIe1g: "",
};

/** { src, srcSet, line } for a film with a poster, otherwise null. */
export function posterFor(youtubeId) {
  if (!youtubeId || !Object.hasOwn(POSTERS, youtubeId)) return null;
  const base = `/posters/${youtubeId}`;
  return {
    src: `${base}-960.webp`,
    srcSet: `${base}-480.webp 480w, ${base}-960.webp 960w`,
    line: POSTERS[youtubeId],
  };
}
