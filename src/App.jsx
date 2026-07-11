import { useMemo, useState } from 'react'
import cropsData from './data/crops.json'
import { fullResult, formatDuration, fmt } from './calc.js'
import iconUrl from '../branding/icon-256.png'

const crops = [...cropsData].sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name))

const DEFAULTS = {
  growth: 1,
  gain: 1,
  resistance: 1,
  water: 100,
  fertilizer: 100,
  sky: true,
  likedTags: 2,
  humidity: 0.5,
  growthMultiplier: 1.0,
  accel: 1,
}

function Stat({ label, value, hint }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  )
}

function Slider({ label, value, min, max, step = 1, onChange, suffix }) {
  return (
    <label className="ctl">
      <span className="ctl-label">
        {label} <b>{typeof value === 'number' ? (step < 1 ? value.toFixed(2) : value) : value}{suffix}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  )
}

export default function App() {
  const [query, setQuery] = useState('')
  const [selName, setSelName] = useState('Wheat')
  const [p, setP] = useState(DEFAULTS)

  const set = (k) => (v) => setP((prev) => ({ ...prev, [k]: v }))

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return crops
    return crops.filter(
      (c) => c.name.toLowerCase().includes(q) || String(c.tier) === q || c.drops.some((d) => d.item.toLowerCase().includes(q)),
    )
  }, [query])

  const crop = crops.find((c) => c.name === selName) || crops[0]
  const r = useMemo(() => fullResult(crop, p), [crop, p])

  const nutColor = r.gr.supply >= r.gr.need ? 'good' : r.willGrow ? 'warn' : 'bad'

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <img className="app-icon" src={iconUrl} alt="" width="52" height="52" />
          <div>
            <h1>CropsNH Calculator</h1>
            <p className="sub">GT: New Horizons · growth time &amp; harvest yield · 177 crops</p>
          </div>
        </div>
        <a className="ghost" href="https://gtnh.miraheze.org/wiki/CropsNH" target="_blank" rel="noreferrer">
          wiki ↗
        </a>
      </header>

      <div className="grid">
        {/* ---- Crop picker ---- */}
        <section className="panel picker">
          <h2>1 · Crop</h2>
          <input
            className="search"
            placeholder="Search crop or product…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="croplist">
            {filtered.map((c) => (
              <button
                key={c.name}
                className={'crop-row' + (c.name === selName ? ' active' : '')}
                onClick={() => setSelName(c.name)}
              >
                <span className="tier-badge">T{c.tier}</span>
                <span className="crop-name">{c.name}</span>
                <span className="crop-gp">{c.growthPoints.toLocaleString()} gp</span>
              </button>
            ))}
            {filtered.length === 0 && <div className="empty">No crops match “{query}”.</div>}
          </div>
        </section>

        {/* ---- Parameters ---- */}
        <section className="panel params">
          <h2>2 · Parameters</h2>

          <div className="group-title">Seed stats (1–31)</div>
          <Slider label="Growth" value={p.growth} min={1} max={31} onChange={set('growth')} />
          <Slider label="Gain" value={p.gain} min={1} max={31} onChange={set('gain')} />

          <div className="group-title">Environment</div>
          <Slider label="Water storage" value={p.water} min={0} max={100} onChange={set('water')} />
          <Slider label="Fertilizer storage" value={p.fertilizer} min={0} max={100} onChange={set('fertilizer')} />
          <label className="ctl toggle">
            <span className="ctl-label">Can see sky (+2)</span>
            <input type="checkbox" checked={p.sky} onChange={(e) => set('sky')(e.target.checked)} />
          </label>

          <div className="group-title">
            Biome bonus <span className="tiny">— best of matched tags or humidity</span>
          </div>
          <div className="pref-tags">
            {crop.preferences.length ? (
              <>Liked tags: {crop.preferences.map((t) => <span key={t} className="tag">{t}</span>)}</>
            ) : (
              <span className="tiny">This crop has no preferred biome tags.</span>
            )}
          </div>
          <Slider label="Matching liked tags" value={p.likedTags} min={0} max={2} onChange={set('likedTags')} />
          <Slider label="Biome humidity" value={p.humidity} min={0} max={1} step={0.05} onChange={set('humidity')} />

          <div className="group-title">Advanced</div>
          <Slider
            label="Growth multiplier (server cfg)"
            value={p.growthMultiplier}
            min={0}
            max={2}
            step={0.1}
            onChange={set('growthMultiplier')}
            suffix="×"
          />
          <Slider label="Tick acceleration (World Accel.)" value={p.accel} min={1} max={100} onChange={set('accel')} suffix="×" />
          <button className="reset" onClick={() => setP(DEFAULTS)}>
            Reset to defaults
          </button>
        </section>

        {/* ---- Results ---- */}
        <section className="panel results">
          <h2>3 · Results — {crop.name}</h2>

          {!r.willGrow && (
            <div className="alert bad">
              ⚠ This crop <b>will not grow</b> with these settings — the nutrient deficit drives growth rate to 0, and it
              risks becoming <b>sick</b>. Raise water/fertilizer, get sky access, or use a preferred biome.
            </div>
          )}

          <div className="stat-row big">
            <Stat label="Time to mature" value={formatDuration(r.realSeconds)} hint={`${r.cycles === Infinity ? '∞' : r.cycles.toLocaleString()} cycles`} />
            <Stat label="Harvests / hour" value={fmt(r.harvestsPerHour)} />
            <Stat label="Harvests / day" value={fmt(r.harvestsPerDay)} />
          </div>

          <div className={'nutrient-bar ' + nutColor}>
            <div className="nb-head">
              <span>Nutrient supply <b>{r.gr.supply}</b> vs demand <b>{r.gr.need}</b> (tier {crop.tier})</span>
              <span className="mult">growth ×{(r.gr.multiplierPct / 100).toFixed(2)}</span>
            </div>
            <div className="nb-track">
              <div className="nb-need" style={{ left: `${Math.min(100, (r.gr.need / 275) * 100)}%` }} title="demand" />
              <div className="nb-fill" style={{ width: `${Math.min(100, (r.gr.supply / 275) * 100)}%` }} />
            </div>
            <div className="nb-legend tiny">
              score {r.nut.score} = 5 base + {r.nut.waterBonus} water + {r.nut.fertBonus} fert + {r.nut.skyBonus} sky +{' '}
              {r.nut.biomeBonus} biome &nbsp;→ ×5 = {r.gr.supply}
            </div>
          </div>

          <div className="stat-row">
            <Stat label="Growth rate / cycle" value={r.gr.rate} hint={`base ${r.gr.baseSpeed} (6 + growth)`} />
            <Stat label="Growth points" value={crop.growthPoints.toLocaleString()} />
            <Stat label="Avg drop rounds" value={fmt(r.harvest.avgDropRounds, 2)} hint={`${crop.baseDropChance} × 1.03^${p.gain}`} />
          </div>

          <div className="group-title">Harvest output (expected)</div>
          <table className="outputs">
            <thead>
              <tr>
                <th>Item</th>
                <th className="num">/ harvest</th>
                <th className="num">/ hour</th>
                <th className="num">/ day</th>
              </tr>
            </thead>
            <tbody>
              {r.items.map((i) => (
                <tr key={i.item}>
                  <td>
                    {i.item} <span className="tiny">×{i.count} @ {i.chance}%</span>
                  </td>
                  <td className="num">{fmt(i.perHarvest, 2)}</td>
                  <td className="num strong">{fmt(i.perHour, 1)}</td>
                  <td className="num">{fmt(i.perDay, 0)}</td>
                </tr>
              ))}
              {r.items.length > 1 && (
                <tr className="total">
                  <td>All items</td>
                  <td className="num">{fmt(r.harvest.totalPerHarvest, 2)}</td>
                  <td className="num strong">{fmt(r.harvest.totalPerHarvest * r.harvestsPerHour, 1)}</td>
                  <td className="num">{fmt(r.harvest.totalPerHarvest * r.harvestsPerDay, 0)}</td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="tiny foot">
            Expected values (statistical average). Each harvest resets the crop to 0 growth, so the harvest interval
            equals the full grow time. {crop.requirements ? `Requirement: ${crop.requirements}.` : ''}
          </p>
        </section>
      </div>
    </div>
  )
}
