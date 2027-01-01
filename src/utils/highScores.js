const HIGH_SCORES_STORAGE_KEY = 'powerrunner.highScores'
const MAX_HIGH_SCORES = 10

/** Fallback when localStorage is unavailable (tests / private mode). */
let memoryHighScores = []
let highScoreEntrySeq = 0

function getStorage () {
  try {
    return globalThis.localStorage ?? null
  } catch (_) {
    return null
  }
}

function normalizeHighScoreEntry (entry) {
  if (!entry || typeof entry !== 'object') {
    return null
  }

  const score = Math.max(0, Math.floor(Number(entry.score)))
  if (!Number.isFinite(score)) {
    return null
  }

  return {
    id: entry.id ?? null,
    score,
    level: Math.max(1, Math.floor(Number(entry.level) || 1)),
    deathReason: entry.deathReason === 'lost' || entry.deathReason === 'hull'
      ? entry.deathReason
      : null,
    at: Number.isFinite(entry.at) ? entry.at : Date.now()
  }
}

function compareHighScores (a, b) {
  if (b.score !== a.score) {
    return b.score - a.score
  }

  return b.at - a.at
}

function loadHighScores () {
  const storage = getStorage()
  if (!storage) {
    return memoryHighScores
      .map(normalizeHighScoreEntry)
      .filter(Boolean)
      .sort(compareHighScores)
      .slice(0, MAX_HIGH_SCORES)
  }

  try {
    const parsed = JSON.parse(storage.getItem(HIGH_SCORES_STORAGE_KEY) ?? '[]')
    if (!Array.isArray(parsed)) {
      return []
    }

    return parsed
      .map(normalizeHighScoreEntry)
      .filter(Boolean)
      .sort(compareHighScores)
      .slice(0, MAX_HIGH_SCORES)
  } catch (_) {
    return []
  }
}

function saveHighScores (scores) {
  const next = scores
    .map(normalizeHighScoreEntry)
    .filter(Boolean)
    .sort(compareHighScores)
    .slice(0, MAX_HIGH_SCORES)

  memoryHighScores = next

  const storage = getStorage()
  if (!storage) {
    return
  }

  try {
    storage.setItem(HIGH_SCORES_STORAGE_KEY, JSON.stringify(next))
  } catch (_) {}
}

function formatOrdinal (rank) {
  const value = Math.max(1, Math.floor(rank))
  const mod100 = value % 100

  if (mod100 >= 11 && mod100 <= 13) {
    return value + 'th'
  }

  switch (value % 10) {
    case 1:
      return value + 'st'
    case 2:
      return value + 'nd'
    case 3:
      return value + 'rd'
    default:
      return value + 'th'
  }
}

function recordHighScore (run = {}) {
  highScoreEntrySeq += 1
  const entry = normalizeHighScoreEntry({
    id: `${Date.now()}-${highScoreEntrySeq}`,
    score: run.score,
    level: run.level,
    deathReason: run.deathReason,
    at: Date.now()
  })

  if (!entry) {
    return {
      entry: null,
      rank: null,
      onBoard: false,
      scores: loadHighScores()
    }
  }

  const scores = loadHighScores()
  scores.push(entry)
  scores.sort(compareHighScores)

  const rank = scores.findIndex((item) => item.id === entry.id) + 1
  const topScores = scores.slice(0, MAX_HIGH_SCORES)
  saveHighScores(topScores)

  return {
    entry,
    rank,
    onBoard: rank > 0 && rank <= MAX_HIGH_SCORES,
    scores: topScores
  }
}

export {
  HIGH_SCORES_STORAGE_KEY,
  MAX_HIGH_SCORES,
  loadHighScores,
  saveHighScores,
  recordHighScore,
  formatOrdinal,
  compareHighScores
}
