/**
 * Opposition report for analysis.thereflectivefootball.com (melo-analyst project, which
 * rewrites /api/report here so the Sportmonks key stays on this project only).
 * Read only. The key is passed in and never logged.
 */
const BASE = 'https://api.sportmonks.com/v3/football'
const DONE = new Set(['FT', 'AET', 'FT_PEN', 'FTP', 'AWARDED'])

const ymd = d => d.toISOString().slice(0, 10)
const addDays = (d, n) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x }

async function sm(key, path, params = {}) {
  const url = new URL(BASE + path)
  url.searchParams.set('api_token', key)
  for (const [k, v] of Object.entries(params)) if (v != null) url.searchParams.set(k, String(v))
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`Sportmonks ${path.split('?')[0]} returned ${res.status}: ${json?.message || ''}`)
  return json
}

async function fixturesBetween(key, teamId, from, to, include) {
  const out = []
  for (let page = 1; page < 10; page++) {
    const j = await sm(key, `/fixtures/between/${ymd(from)}/${ymd(to)}/${teamId}`, { include, per_page: 50, page })
    out.push(...(j.data || []))
    if (!j.pagination?.has_more) break
  }
  return out.sort((a, b) => a.starting_at.localeCompare(b.starting_at))
}

async function findTeam(key, name) {
  const j = await sm(key, `/teams/search/${encodeURIComponent(name)}`)
  const list = j.data || []
  const exact = list.find(t => t.name.toLowerCase() === name.toLowerCase())
  const t = exact || list.find(t => !t.gender || t.gender === 'male') || list[0]
  if (!t) throw new Error(`No team found for "${name}"`)
  return t
}

const stateOf = f => f.state?.developer_name || f.state?.short_name || f.state?.state || ''
const side = (f, teamId) => f.participants?.find(p => p.id === teamId)
const other = (f, teamId) => f.participants?.find(p => p.id !== teamId)
function goals(f, pid) {
  const loc = f.participants?.find(p => p.id === pid)?.meta?.location
  const cur = (f.scores || []).filter(s => (s.description || '').toUpperCase() === 'CURRENT')
  const row = cur.find(s => s.participant_id === pid) || cur.find(s => s.score?.participant === loc)
  return row ? Number(row.score?.goals ?? 0) : null
}
const dev = x => (x?.type?.developer_name || x?.type?.code || x?.type?.name || '').toUpperCase()

function minuteWindow(m) { return Math.min(5, Math.floor((Math.max(1, m) - 1) / 15)) } // 0..5 = 1-15 ... 76-90+

function analyse(teamId, fixtures) {
  const matches = [], formations = {}, statFor = {}, statAg = {}, statN = {}
  const byWinFor = [0, 0, 0, 0, 0, 0], byWinAg = [0, 0, 0, 0, 0, 0]
  const goalTypes = {}, concededTypes = {}, scorers = {}, starts = {}, xiSlots = {}
  let firstGoalFor = 0, firstGoalAg = 0, pointsAfterBehind = 0, timesBehind = 0
  for (const f of fixtures) {
    const me = side(f, teamId), op = other(f, teamId); if (!me || !op) continue
    const gf = goals(f, teamId), ga = goals(f, op.id)
    const formation = (f.formations || []).find(x => x.participant_id === teamId)?.formation || null
    if (formation) formations[formation] = (formations[formation] || 0) + 1
    matches.push({ id: f.id, date: f.starting_at, league: f.league?.name || null, opp: op.name, oppLogo: op.image_path, venue: me.meta?.location || null,
      gf, ga, result: gf == null ? '?' : gf > ga ? 'W' : gf < ga ? 'L' : 'D', formation })
    // statistics
    for (const s of f.statistics || []) {
      const k = dev(s); if (!k) continue
      const v = Number(s.data?.value); if (!Number.isFinite(v)) continue
      const bucket = s.participant_id === teamId ? statFor : statAg
      bucket[k] = (bucket[k] || 0) + v
      if (s.participant_id === teamId) statN[k] = (statN[k] || 0) + 1
    }
    // events
    const evs = (f.events || []).slice().sort((a, b) => (a.minute + (a.extra_minute || 0) / 100) - (b.minute + (b.extra_minute || 0) / 100))
    let first = null, behind = false
    for (const e of evs) {
      const k = dev(e)
      if (!['GOAL', 'PENALTY', 'OWNGOAL'].includes(k)) continue
      // an own goal's participant_id is the team credited with the goal in Sportmonks v3
      const forUs = e.participant_id === teamId
      const w = minuteWindow(Number(e.minute) || 1)
      const how = k === 'PENALTY' ? 'Penalty' : k === 'OWNGOAL' ? 'Own goal' : (e.info || 'Open play / other')
      if (forUs) { byWinFor[w]++; goalTypes[how] = (goalTypes[how] || 0) + 1; if (k !== 'OWNGOAL' && e.player_name) scorers[e.player_name] = (scorers[e.player_name] || 0) + 1 }
      else { byWinAg[w]++; concededTypes[how] = (concededTypes[how] || 0) + 1 }
      if (!first) { first = forUs ? 'for' : 'ag'; if (!forUs) behind = true }
    }
    if (first === 'for') firstGoalFor++; if (first === 'ag') firstGoalAg++
    if (behind) { timesBehind++; if (gf != null && gf >= ga) pointsAfterBehind += gf > ga ? 3 : 1 }
    // lineups: starting XI with pitch slots
    for (const l of f.lineups || []) {
      if (l.team_id !== teamId || l.type_id !== 11) continue
      const n = l.player_name || l.player?.display_name || l.player?.name; if (!n) continue
      starts[n] = (starts[n] || 0) + 1
      if (formation && l.formation_field) {
        const key = `${formation}|${l.formation_field}`
        xiSlots[key] = xiSlots[key] || {}; xiSlots[key][n] = (xiSlots[key][n] || 0) + 1
      }
    }
  }
  const n = matches.length || 1
  const avg = (b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, +(v / (statN[k] || n)).toFixed(1)]))
  const mainFormation = Object.entries(formations).sort((a, b) => b[1] - a[1])[0]?.[0] || null
  // Usual XI: fill each slot of the main shape with its most frequent starter, one slot per player.
  const xi = []
  if (mainFormation) {
    const cands = []
    for (const [k, names] of Object.entries(xiSlots)) {
      if (!k.startsWith(mainFormation + '|')) continue
      for (const [name, c] of Object.entries(names)) cands.push({ field: k.split('|')[1], name, starts: c })
    }
    cands.sort((x, y) => y.starts - x.starts)
    const usedSlot = new Set(), usedName = new Set()
    for (const c of cands) {
      if (usedSlot.has(c.field) || usedName.has(c.name)) continue
      usedSlot.add(c.field); usedName.add(c.name); xi.push(c)
    }
  }
  return {
    matches, formations, mainFormation, xi,
    statsFor: avg(statFor), statsAgainst: avg(statAg),
    goalsByWindow: { for: byWinFor, against: byWinAg },
    goalTypes, concededTypes,
    scorers: Object.entries(scorers).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, goals]) => ({ name, goals })),
    starters: Object.entries(starts).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([name, starts]) => ({ name, starts })),
    firstGoal: { for: firstGoalFor, against: firstGoalAg }, comeback: { timesBehind, pointsAfterBehind },
  }
}

function findings(a, oppName) {
  const out = [], m = a.matches, n = m.length
  const sum = arr => arr.reduce((x, y) => x + y, 0)
  const gf = sum(m.map(x => x.gf || 0)), ga = sum(m.map(x => x.ga || 0))
  const rec = ['W', 'D', 'L'].map(r => m.filter(x => x.result === r).length)
  out.push(`${oppName} come in at ${rec[0]}W ${rec[1]}D ${rec[2]}L from their last ${n}, scoring ${gf} and conceding ${ga}.`)
  if (a.mainFormation) out.push(`Main shape is ${a.mainFormation}, used in ${a.formations[a.mainFormation]} of ${n} matches.`)
  const ag = a.goalsByWindow.against, late = ag[4] + ag[5], totAg = sum(ag)
  if (totAg >= 3 && late / totAg >= 0.4) out.push(`${Math.round(late / totAg * 100)}% of goals conceded come after the hour: their legs and focus drop late.`)
  const early = ag[0] + ag[1]
  if (totAg >= 3 && early / totAg >= 0.4) out.push(`${Math.round(early / totAg * 100)}% of goals conceded come in the first 30 minutes: they start slowly.`)
  const fo = a.goalsByWindow.for, lateFor = fo[4] + fo[5], totFor = sum(fo)
  if (totFor >= 3 && lateFor / totFor >= 0.4) out.push(`${Math.round(lateFor / totFor * 100)}% of their goals come after the hour: the game is not safe until the end.`)
  const pens = (a.goalTypes['Penalty'] || 0); if (pens >= 2) out.push(`${pens} of their goals are penalties: avoid contact in the box.`)
  if (a.comeback.timesBehind) out.push(`When they concede first (${a.comeback.timesBehind}x), they recover ${a.comeback.pointsAfterBehind} ${a.comeback.pointsAfterBehind === 1 ? "point" : "points"}.`)
  const top = a.scorers[0]; if (top && totFor && top.goals / totFor >= 0.3) out.push(`${top.name} has ${top.goals} of their ${totFor} goals: the main threat to stop.`)
  const pos = a.statsFor.BALL_POSSESSION; if (pos != null) out.push(pos >= 55 ? `They average ${pos}% possession: expect them to build patiently.` : pos <= 45 ? `They average ${pos}% possession: they are comfortable without the ball and look to counter.` : `They average ${pos}% possession: a balanced side, not built around the ball.`)
  return out
}


export async function buildReport(key, q = {}) {
  const team = await findTeam(key, q.team || 'Arsenal')
  const now = new Date()
  let opp, next = null
  if (q.opp) opp = await findTeam(key, q.opp)
  else {
    const up = await fixturesBetween(key, team.id, now, addDays(now, 60), 'participants;league;venue;state')
    next = up.find(f => !DONE.has(stateOf(f))) || null
    if (!next) throw new Error(`No upcoming fixture found for ${team.name} in the next 60 days.`)
    opp = other(next, team.id)
  }
  const inc = 'participants;scores;state;league;statistics.type;events.type;lineups;formations'
  const past = (await fixturesBetween(key, opp.id, addDays(now, -100), now, inc)).filter(f => DONE.has(stateOf(f)))
  const last = past.slice(-Number(q.n || 6))
  const a = analyse(opp.id, last)
  const body = {
    generatedAt: now.toISOString(),
    team: { id: team.id, name: team.name, logo: team.image_path },
    opponent: { id: opp.id, name: opp.name, logo: opp.image_path },
    nextFixture: next ? { id: next.id, date: next.starting_at, league: next.league?.name || null, venue: next.venue?.name || null,
      home: next.participants?.find(p => p.meta?.location === 'home')?.name || null } : null,
    ...a, findings: findings(a, opp.name),
  }
  if (q.debug) body.debug = { rawSample: last[last.length - 1] || null, pastCount: past.length }
  return body
}
