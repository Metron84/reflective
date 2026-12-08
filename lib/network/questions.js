/**
 * The game within the game. Server-only: answers live here and in
 * network_questions. Pages strip `answer` before anything reaches the browser.
 *
 * Every fact comes from the film's own title or playlist. No invented facts.
 * `at` is a share of the film's length. Predictions lock at `at` and reveal at `revealAt`.
 */
import "server-only";
import { POINTS } from "@/lib/network/points";

const Q = (id, kind, at, prompt, options, answer = null, extra = {}) => ({
  id,
  kind,
  at,
  prompt,
  options,
  answer,
  ...extra,
});

export const NETWORK_QUESTIONS = {
  "we-filmed-them-at-the-game-then-they-invited-us-home": [
    Q("home-p", "prediction", 0.12, "We met this family at the game. Where does the story end up?", ["Back at the bar", "In their home"], 1, { revealAt: 0.92 }),
    Q("home-k", "knowledge", 0.3, "Which nation do this family support?", ["Portugal", "Spain", "Mexico"], 1),
    Q("home-r", "reaction", 0.55, "A family you just met invites you home after the match. You:", ["Go straight away", "Bring dessert", "Politely decline"]),
    Q("home-s", "sponsored", 0.78, "Which World Cup were they watching?", ["2018", "2022", "2026"], 2),
  ],
  "tartan-army-triumph-scotland-s-historic-1-0-victory-over-haiti-fifa-worl": [
    Q("sco-p", "prediction", 0.12, "Scotland v Haiti. Do the Tartan Army leave happy?", ["Yes, Scotland win", "No"], 0, { revealAt: 0.92 }),
    Q("sco-k", "knowledge", 0.3, "What was the final score?", ["1-0", "2-1", "0-0"], 0),
    Q("sco-r", "reaction", 0.55, "Scotland fans: rain or shine, you are:", ["Singing", "Dancing", "Both, obviously"]),
    Q("sco-s", "sponsored", 0.78, "Where in Dubai did the Tartan Army watch this one?", ["Garden on 8", "Nelson's", "Belgian Beer Café"], 0),
  ],
  "it-s-coming-home-england-fans-react-to-4-2-win-vs-croatia-world-cup-2026": [
    Q("eng-p", "prediction", 0.12, "England v Croatia. Who wins it?", ["England", "Croatia"], 0, { revealAt: 0.92 }),
    Q("eng-k", "knowledge", 0.3, "How many goals did England score?", ["2", "3", "4"], 2),
    Q("eng-r", "reaction", 0.55, "Six goals in one game. Your heart rate:", ["Fine", "Concerning", "Call a doctor"]),
    Q("eng-s", "sponsored", 0.78, "Which venue hosted these England fans?", ["Bla Bla by McGettigan's", "Garden on 8", "Brooklyn Bar"], 0),
  ],
  "norway-fans-in-dubai-erupt-as-they-beat-ivory-coast-world-cup-2026": [
    Q("nor-p", "prediction", 0.12, "Norway v Ivory Coast. Do the Norway fans erupt?", ["They erupt", "They go silent"], 0, { revealAt: 0.92 }),
    Q("nor-k", "knowledge", 0.3, "Who were Norway playing?", ["Ghana", "Ivory Coast", "Senegal"], 1),
    Q("nor-r", "reaction", 0.55, "Best place to watch your nation at a World Cup:", ["A packed bar", "At home", "The stadium or nothing"]),
  ],
  "ro-or-die-norway-fans-celebrate-brazil-will-be-missed-world-cup-2026-dub": [
    Q("ro-p", "prediction", 0.12, "By the end, are the Norway fans celebrating?", ["Celebrating", "Commiserating"], 0, { revealAt: 0.92 }),
    Q("ro-k", "knowledge", 0.3, "Which giant will be missed at this World Cup?", ["Brazil", "Argentina", "Germany"], 0),
    Q("ro-r", "reaction", 0.55, "A tournament without Brazil feels:", ["Wrong", "Exciting", "Like a new era"]),
  ],
  "the-real-story-behind-norway-s-row-row-chant": [
    Q("row-k", "knowledge", 0.3, "Which chant is this film about?", ["Row Row", "Skol", "Ole Ole"], 0),
    Q("row-r", "reaction", 0.55, "Would you join in the Row Row in a Dubai bar?", ["Front row", "If they ask nicely", "I'm filming it"]),
    Q("row-s", "sponsored", 0.78, "Which nation's fans sing Row Row?", ["Sweden", "Denmark", "Norway"], 2),
  ],
  "el-tri-takeover-mexican-fans-in-dubai-at-bla-bla-by-mcgettigan-s": [
    Q("tri-k", "knowledge", 0.3, "\"El Tri\" is the nickname of which national team?", ["Mexico", "Colombia", "Chile"], 0),
    Q("tri-r", "reaction", 0.55, "The loudest fans at a World Cup are:", ["Mexico", "Brazil", "Scotland"]),
    Q("tri-s", "sponsored", 0.78, "Where did El Tri's fans take over?", ["Bla Bla by McGettigan's", "Garden on 8", "McGettigan's Factory"], 0),
  ],
  "shosholoza-bafana-bafana-fans-in-dubai-at-bla-bla-by-mcgettigan-s": [
    Q("baf-k", "knowledge", 0.3, "Bafana Bafana is the nickname of which team?", ["Ghana", "South Africa", "Nigeria"], 1),
    Q("baf-r", "reaction", 0.55, "Shosholoza starts up in the bar. You:", ["Sing along", "Clap along", "Learn the words tonight"]),
    Q("baf-s", "sponsored", 0.78, "Which song gives this film its name?", ["Shosholoza", "Waka Waka", "Seven Nation Army"], 0),
  ],
  "the-belgian-wall-a-father-his-goalkeeper-son-the-red-devils-belgium-fans": [
    Q("wall-k", "knowledge", 0.3, "What position does the son play?", ["Striker", "Goalkeeper", "Centre back"], 1),
    Q("wall-r", "reaction", 0.55, "Watching your own child in goal would be:", ["Pure pride", "Pure stress", "Both at once"]),
    Q("wall-s", "sponsored", 0.78, "Which national team are \"the Red Devils\" here?", ["Belgium", "Spain", "Portugal"], 0),
  ],
  "the-club-president-the-lucky-socks-the-85th-minute-rule-belgian-club-dub": [
    Q("socks-k", "knowledge", 0.3, "What is the club president's lucky charm?", ["A scarf", "Socks", "A coin"], 1),
    Q("socks-r", "reaction", 0.55, "Your matchday superstition is:", ["Same seat", "Same shirt", "I don't have one, honest"]),
    Q("socks-s", "sponsored", 0.78, "The rule in the title kicks in at which minute?", ["The 75th", "The 85th", "The 90th"], 1),
  ],
  "the-atmosphere-gooners-in-dubai-champions-league-final-night-2026-garden": [
    Q("ucl-k", "knowledge", 0.3, "Which final were the Gooners watching?", ["The FA Cup final", "The Champions League final", "The Europa League final"], 1),
    Q("ucl-r", "reaction", 0.55, "Final night nerves. How do you cope?", ["Can't sit down", "Can't look", "Can't stop singing"]),
    Q("ucl-s", "sponsored", 0.78, "Where in Dubai did the Gooners gather?", ["Garden on 8", "Bla Bla by McGettigan's", "Belgian Beer Café"], 0),
  ],
  "22-years-of-heartbreak-why-arsenal-fans-still-believe-the-dubai-diaspora": [
    Q("heart-k", "knowledge", 0.3, "How many years of heartbreak does the title count?", ["12", "19", "22"], 2),
    Q("heart-r", "reaction", 0.55, "Years of heartbreak make a fan:", ["Stronger", "Wiser", "Louder"]),
    Q("heart-s", "sponsored", 0.78, "Which club do these Dubai fans support?", ["Arsenal", "Tottenham", "Chelsea"], 0),
  ],
  "the-signs-were-there-spanish-fans-on-winning-the-world-cup-viva-espana": [
    Q("esp-p", "prediction", 0.12, "World Cup 2026. Who lifts the trophy?", ["Spain", "Someone else"], 0, { revealAt: 0.92 }),
    Q("esp-r", "reaction", 0.55, "Your nation wins the World Cup. First call goes to:", ["Mum", "The group chat", "Nobody, I'm singing"]),
    Q("esp-s", "sponsored", 0.78, "What do these fans say about the win?", ["It came from nowhere", "The signs were there"], 1),
  ],
  "the-pharaohs-legacy-the-most-passionate-fans-in-the-world-egypt-world-cu": [
    Q("egy-k", "knowledge", 0.3, "\"The Pharaohs\" is the nickname of which team?", ["Morocco", "Egypt", "Tunisia"], 1),
    Q("egy-r", "reaction", 0.55, "The most passionate fans in the world are:", ["Egypt", "Argentina", "Mine, obviously"]),
    Q("egy-s", "sponsored", 0.78, "Which Dubai venue were the Egypt fans at?", ["Garden on 8", "Nelson's", "Brooklyn Bar"], 0),
  ],
  "west-ham-fan-jay-in-dubai-the-dubai-hammers-extra-footage-football-docum": [
    Q("jay-k", "knowledge", 0.3, "The Dubai Hammers support which club?", ["West Ham", "Aston Villa", "Arsenal"], 0),
    Q("jay-r", "reaction", 0.55, "Supporting your club from 5,000km away is:", ["Easy", "Harder than it looks", "Worth every minute"]),
    Q("jay-s", "sponsored", 0.78, "What's the name of the fan this film follows?", ["Jay", "Dave", "Darren"], 0),
  ],
  "west-ham-arsenal-fans-debate-is-it-coming-home-uncut-session": [
    Q("debate-r", "reaction", 0.4, "Is it coming home?", ["Yes", "No", "Ask me after the semi"]),
    Q("debate-k", "knowledge", 0.65, "Which two clubs' fans are debating here?", ["West Ham and Arsenal", "Chelsea and Spurs", "Villa and West Ham"], 0),
  ],
  "chef-mariano-uncut-spain-vs-cape-verde-world-cup-2026-at-garden-on-8": [
    Q("mar-k", "knowledge", 0.3, "What does Mariano do for a living?", ["Chef", "Coach", "DJ"], 0),
    Q("mar-r", "reaction", 0.55, "Best matchday food:", ["Paella", "Burgers", "Whatever the chef says"]),
    Q("mar-s", "sponsored", 0.78, "Who were Spain playing in this one?", ["Austria", "Cape Verde", "Morocco"], 1),
  ],
  "is-harry-kane-actually-england-s-greatest-ever": [
    Q("kane-r", "reaction", 0.35, "Harry Kane: England's greatest ever?", ["Yes", "No", "Not until he wins one"]),
    Q("kane-k", "knowledge", 0.65, "Which player is this debate about?", ["Wayne Rooney", "Harry Kane", "Bukayo Saka"], 1),
  ],
};

/** Questions for a film with answers removed, plus timings in seconds. */
export function publicQuestions(slug, durationSeconds) {
  const list = NETWORK_QUESTIONS[slug] ?? [];
  const length = Math.max(60, durationSeconds || 0);
  return list.map(({ answer: _answer, at, revealAt, ...rest }) => ({
    ...rest,
    at: Math.round(at * length),
    revealAt: revealAt ? Math.round(revealAt * length) : null,
  }));
}

export function hasQuestions(slug) {
  return Boolean(NETWORK_QUESTIONS[slug]?.length);
}

/**
 * A guest's answer, checked without recording anything. The guest sees the
 * result straight away; the database scores it only once they sign in and
 * the Player claims it through network_answer.
 */
export function checkGuestAnswer(slug, questionId, choice) {
  const q = (NETWORK_QUESTIONS[slug] ?? []).find((x) => x.id === questionId);
  if (!q || !Number.isInteger(choice) || choice < 0 || choice >= q.options.length) return null;
  if (q.kind === "prediction") return { kind: q.kind, correct: null, answer: null, points: 0 };
  if (q.kind === "reaction") return { kind: q.kind, correct: null, answer: null, points: POINTS.reaction };
  const correct = choice === q.answer;
  return { kind: q.kind, correct, answer: q.answer, points: correct ? POINTS[q.kind] : 0 };
}
