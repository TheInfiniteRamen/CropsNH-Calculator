// CropsNH growth & harvest math — mirrors com.gtnewhorizon.cropsnh.tileentity.TileEntityCropSticks
// (CropsNH 2.0.96). Integer arithmetic is reproduced with Math.trunc to match Java's int division exactly.

export const TICK_RATE = 256 // game ticks per growth cycle
export const SEC_PER_TICK = 0.05 // 20 tps
export const CYCLE_SECONDS = TICK_RATE * SEC_PER_TICK // 12.8 s

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const idiv = (a, b) => Math.trunc(a / b) // Java int division (truncates toward zero)

// ---- Nutrients ---------------------------------------------------------------
// getNutrientsPerCycle(...): 5 + ceil(min(100,water)/10) + ceil(min(100,fert)/10)
//   + (sky?2:0) + max( trunc(clamp((humidity-0.5)/0.3,0,1)*14), min(2,likedTags)*14 )
export function nutrientScore({ water, fertilizer, sky, likedTags, humidity }) {
  const w = clamp(Math.round(water), 0, 100)
  const f = clamp(Math.round(fertilizer), 0, 100)
  const humTerm = Math.trunc(clamp((humidity - 0.5) / (0.8 - 0.5), 0, 1) * 14)
  const tagTerm = Math.min(2, likedTags) * 14
  let n = 5
  n += idiv(w + 9, 10)
  n += idiv(f + 9, 10)
  n += sky ? 2 : 0
  n += Math.max(humTerm, tagTerm)
  return {
    score: n,
    waterBonus: idiv(w + 9, 10),
    fertBonus: idiv(f + 9, 10),
    skyBonus: sky ? 2 : 0,
    biomeBonus: Math.max(humTerm, tagTerm),
    humidityTerm: humTerm,
    tagTerm,
  }
}

// ---- Growth rate per cycle ---------------------------------------------------
// getGrowthRate: nutrientPoints = score*5; need = tier*10; baseSpeed = 6 + growth
//   supply>=need: baseSpeed*(100 + (supply-need))/100
//   supply< need: max(baseSpeed*(100 - (need-supply)*4)/100, 0)
export function growthRate({ score, tier, growth }) {
  const supply = score * 5
  const need = tier * 10
  const baseSpeed = 6 + growth
  let rate
  let multiplierPct // the % growth-speed multiplier for display (can be <=0)
  if (supply >= need) {
    multiplierPct = 100 + (supply - need)
    rate = idiv(baseSpeed * multiplierPct, 100)
  } else {
    multiplierPct = 100 - (need - supply) * 4
    rate = Math.max(idiv(baseSpeed * multiplierPct, 100), 0)
  }
  return { rate, baseSpeed, supply, need, multiplierPct }
}

// ---- Full growth-time result -------------------------------------------------
export function growthResult(crop, params) {
  const nut = nutrientScore(params)
  const gr = growthRate({ score: nut.score, tier: crop.tier, growth: params.growth })
  const perCycle = gr.rate * params.growthMultiplier // doGrowth: progress += growthRate * growthMultiplier
  const willGrow = perCycle > 0
  const cycles = willGrow ? Math.ceil(crop.growthPoints / perCycle) : Infinity
  const gameTicks = cycles * TICK_RATE
  const realSeconds = willGrow ? (cycles * CYCLE_SECONDS) / params.accel : Infinity
  return { nut, gr, perCycle, willGrow, cycles, gameTicks, realSeconds }
}

// ---- Harvest yield (expected) ------------------------------------------------
// avgDropRounds = baseDropChance * 1.03^gain.  Per drop entry, expected items =
//   avgDropRounds * (chance/100) * (stackSize + (gain+1)/100)
export function harvestResult(crop, params) {
  const gain = params.gain
  const avgDropRounds = crop.baseDropChance * Math.pow(1.03, gain)
  const bonusPerSuccess = (gain + 1) / 100
  const items = crop.drops.map((d) => {
    const successPerHarvest = avgDropRounds * (d.chance / 100)
    const perHarvest = successPerHarvest * (d.count + bonusPerSuccess)
    return { item: d.item, count: d.count, chance: d.chance, perHarvest }
  })
  const totalPerHarvest = items.reduce((s, i) => s + i.perHarvest, 0)
  return { avgDropRounds, bonusPerSuccess, items, totalPerHarvest }
}

// ---- Combined per-hour / per-day rates ---------------------------------------
export function fullResult(crop, params) {
  const growth = growthResult(crop, params)
  const harvest = harvestResult(crop, params)
  const harvestsPerHour = growth.willGrow ? 3600 / growth.realSeconds : 0
  const harvestsPerDay = harvestsPerHour * 24
  const items = harvest.items.map((i) => ({
    ...i,
    perHour: i.perHarvest * harvestsPerHour,
    perDay: i.perHarvest * harvestsPerHour * 24,
  }))
  return { ...growth, harvest, harvestsPerHour, harvestsPerDay, items }
}

// ---- Formatting helpers ------------------------------------------------------
export function formatDuration(seconds) {
  if (!isFinite(seconds)) return '∞ (will not grow)'
  if (seconds < 60) return `${seconds.toFixed(1)} s`
  const m = seconds / 60
  if (m < 60) return `${m.toFixed(1)} min`
  const h = m / 60
  if (h < 48) return `${h.toFixed(2)} h`
  const d = h / 24
  return `${d.toFixed(2)} days`
}

export function fmt(n, dp = 2) {
  if (!isFinite(n)) return '∞'
  if (n === 0) return '0'
  if (n >= 1000) return n.toLocaleString(undefined, { maximumFractionDigits: 0 })
  return n.toLocaleString(undefined, { maximumFractionDigits: dp })
}
