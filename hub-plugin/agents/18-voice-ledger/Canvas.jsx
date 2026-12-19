import React, { useState, useEffect, useRef, useMemo } from 'react'
import { KubaiIcon } from '../../src/KubaiIcon'
import './ledger.css'

// 15 条真实门店场景口语快输（点击立即解析入账，绝不只填框）
export const VOICE_CASES_15 = [
  { id: 'V01', label: '卖42碗招牌面', text: '今天卖了42碗招牌鱼籽炸酱面' },
  { id: 'V02', label: '卖15碗素炸酱面', text: '上午卖了15碗家常素炸酱面' },
  { id: 'V03', label: '卖20碗双倍鱼籽', text: '中午卖出20碗双倍鱼籽面' },
  { id: 'V04', label: '卤蛋+糊米酒连说', text: '卖了30颗五香卤蛋和12杯桂花糊米酒' },
  { id: 'V05', label: '外卖一千二百八', text: '今天外卖平台收款一千二百八十元' },
  { id: 'V06', label: '堂食两千五百六', text: '下午堂食收入两千五百六十块' },
  { id: 'V07', label: '进货30斤手工面', text: '早上进货买了30斤手工面花了180块' },
  { id: 'V08', label: '买五花肉两百五', text: '买五花肉花了两百五' },
  { id: 'V09', label: '买淡水鱼籽320', text: '买淡水鱼籽花了三百二十元' },
  { id: 'V10', label: '黄瓜豆芽68.5元', text: '早上买黄瓜豆芽花了68.5元' },
  { id: 'V11', label: '采购打包盒九十五', text: '采购打包盒花了九十五块钱' },
  { id: 'V12', label: '交水电费三百八', text: '交了这个月水电费三百八十元' },
  { id: 'V13', label: '补两箱筷子120', text: '补货两箱一次性筷子付了120元' },
  { id: 'V14', label: '牛肉面+卤干子', text: '今天卖了10碗牛肉热干面、8份卤干子' },
  { id: 'V15', label: '香菇豆干+葱蒜连说', text: '买香菇豆干花了四十五块，买葱蒜花了十八块五' },
]

const SEED_ENTRIES = [
  { id: 901, entry_type: 'income', category: '堂食外卖营收', item_name: '招牌鱼籽炸酱面', quantity: 58, unit: '碗', amount_cents: 104400 },
  { id: 902, entry_type: 'income', category: '堂食外卖营收', item_name: '牛肉热干拌面', quantity: 18, unit: '碗', amount_cents: 39600 },
  { id: 903, entry_type: 'expense', category: '原料进货', item_name: '淡水鱼籽', quantity: 7.4, unit: '斤', amount_cents: 23680 },
  { id: 904, entry_type: 'expense', category: '原料进货', item_name: '手工碱面', quantity: 33.6, unit: '斤', amount_cents: 18480 },
  { id: 905, entry_type: 'expense', category: '包材耗材', item_name: '打包盒', quantity: 2, unit: '箱', amount_cents: 9500 },
]

const CN_DIGIT = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 俩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
const CN_UNIT = { 十: 10, 百: 100, 千: 1000, 万: 10000 }
const MENU_PRICES = [
  [['双倍鱼籽炸酱面', '双倍鱼籽面', '大碗鱼籽面'], '双倍鱼籽炸酱面', 24, '碗'],
  [['家常素炸酱面', '素炸酱面', '素面'], '家常素炸酱面', 14, '碗'],
  [['招牌鱼籽炸酱面', '鱼籽炸酱面', '鱼籽面', '炸酱面'], '招牌鱼籽炸酱面', 18, '碗'],
  [['牛肉热干拌面', '牛肉热干面', '牛肉面', '热干面'], '牛肉热干拌面', 22, '碗'],
  [['老卤五香卤蛋', '五香卤蛋', '卤蛋'], '老卤五香卤蛋', 3, '颗'],
  [['手切卤干子拼海带', '卤干子', '小菜'], '手切卤干子拼海带', 8, '份'],
  [['桂花糊米酒', '糊米酒', '米酒'], '桂花糊米酒', 6, '杯'],
  [['紫菜蛋花鲜汤', '紫菜蛋花汤', '蛋花汤'], '紫菜蛋花鲜汤', 5, '碗'],
]

export function parseCnNum(raw) {
  const s = String(raw || '').trim()
  if (!s) return null
  if (s === '半') return 0.5
  const mk = s.match(/^(\d+)[块元](\d)$/)
  if (mk) return Number(`${mk[1]}.${mk[2]}`)
  if (!Number.isNaN(Number(s))) return Number(s)
  if (/[块元]/.test(s)) {
    const [l, r = ''] = s.split(/[块元]/)
    const lv = parseCnNum(l)
    const rv = r ? parseCnNum(r) : 0
    if (lv !== null && rv !== null) return lv + (rv < 10 ? rv / 10 : rv / 100)
  }
  const ms = s.match(/^([一二两三四五六七八九])([百千万])([一二三四五六七八九])$/)
  if (ms) return CN_DIGIT[ms[1]] * CN_UNIT[ms[2]] + CN_DIGIT[ms[3]] * (CN_UNIT[ms[2]] / 10)
  let total = 0, section = 0, num = 0, hit = false
  for (const ch of s) {
    if (ch in CN_DIGIT) { num = CN_DIGIT[ch]; hit = true }
    else if (ch in CN_UNIT) {
      const u = CN_UNIT[ch]; hit = true
      if (u === 10000) { section = (section + num) * u; total += section; section = 0 }
      else { if (num === 0 && u === 10 && section === 0) num = 1; section += num * u }
      num = 0
    } else return null
  }
  return hit ? total + section + num : null
}

export function localParseVoice(text) {
  const clauses = String(text || '')
    .split(/[，,。；;、\n]|以及|另外|还有|然后|和(?=[0-9一二两俩三四五六七八九十百千万半])/)
    .map((x) => x.trim())
    .filter(Boolean)
  const out = []
  let prevType = null
  for (const clause of clauses) {
    const isExp = /进了|进货|进料|拿货|买(?!单)|采购|补货|花了|支出|付了|交了|房租|水电|燃气|打包盒|筷子/.test(clause)
    const isInc = /卖了|卖出|堂食|外卖|收款|营业额|收入|入账/.test(clause)
    const etype = isExp && !isInc ? 'expense' : isInc && !isExp ? 'income' : prevType || 'income'
    prevType = etype

    const qm = clause.match(/([0-9]+(?:\.[0-9]+)?|[一二两俩三四五六七八九十百千万半]+)\s*(碗|份|杯|颗|个|斤|公斤|箱|袋|瓶|包|次)/)
    let qty = qm ? parseCnNum(qm[1]) || 1 : 1
    let unit = qm ? qm[2] : '笔'

    let money = null
    for (const pat of [
      /(?:花了|用了|付了|交了|共|合计|收了|收入|卖了|进了)?\s*([0-9]+[块元][0-9]|[一二两三四五六七八九十百千万〇零]+[块元][一二三四五六七八九])/,
      /(?:花了|用了|付了|交了|共|合计|收了|收入|卖了|进了)?\s*([0-9]+(?:\.[0-9]+)?|[一二两三四五六七八九十百千万〇零]+)\s*(?:块钱|块|元)/,
      /(?:花了|付了|交了|收了|收入|入账)\s*([0-9]+(?:\.[0-9]+)?|[一二两三四五六七八九十百千万〇零]+)/,
    ]) {
      const mm = clause.match(pat)
      if (mm) {
        const v = parseCnNum(mm[1])
        if (v && v > 0) { money = Number(v.toFixed(2)); break }
      }
    }

    let hitMenu = null
    for (const [aliases, std, price, u] of MENU_PRICES) {
      if (aliases.some((a) => clause.includes(a))) { hitMenu = [std, price, u]; break }
    }

    if (etype === 'income') {
      if (hitMenu) {
        if (unit === '笔') unit = hitMenu[2]
        if (money === null) money = Number((qty * hitMenu[1]).toFixed(2))
        out.push({ id: Math.floor(Date.now() + Math.random() * 1000), entry_type: 'income', category: '堂食外卖营收', item_name: hitMenu[0], quantity: qty, unit, amount_yuan: money, amount_cents: Math.round(money * 100) })
      } else if (money !== null) {
        out.push({ id: Math.floor(Date.now() + Math.random() * 1000), entry_type: 'income', category: clause.includes('外卖') ? '外卖平台营收' : '堂食外卖营收', item_name: clause.includes('外卖') ? '外卖汇总营收' : '堂食汇总营收', quantity: qty, unit, amount_yuan: money, amount_cents: Math.round(money * 100) })
      }
    } else if (money !== null) {
      const category = /房租|水电|燃气|电费/.test(clause) ? '门店杂费' : /打包盒|包装|筷子/.test(clause) ? '包材耗材' : '原料进货'
      const itemMatch = clause.match(/(水电费?|燃气费?|打包盒|一次性筷子|手工碱?面|五花肉|淡水鱼籽|鱼籽|黄瓜豆芽|香菇豆干|葱蒜|面粉)/)
      out.push({ id: Math.floor(Date.now() + Math.random() * 1000), entry_type: 'expense', category, item_name: itemMatch ? itemMatch[1] : '门店进货支出', quantity: qty, unit, amount_yuan: money, amount_cents: Math.round(money * 100) })
    }
  }
  return out
}

const WEATHER_META = {
  晴: [1.0, '晴 ×1.00'],
  多云: [1.02, '多云 ×1.02'],
  降温: [1.12, '降温 ×1.12'],
  小雨: [0.9, '小雨 ×0.90'],
  大雨: [0.78, '大雨 ×0.78'],
}

const BASE_INGREDIENTS = [
  { ingredient: '鲜鸡蛋', unit: '颗', base: 47, stockRatio: 0.92, src: '老卤五香卤蛋日均47颗' },
  { ingredient: '手工碱面', unit: '斤', base: 35.1, stockRatio: 0.35, src: '招牌鱼籽炸酱面日均60份、家常素炸酱面日均25份' },
  { ingredient: '黄瓜与豆芽', unit: '斤', base: 10.0, stockRatio: 0.52, src: '招牌鱼籽炸酱面日均60份、双倍鱼籽炸酱面日均21份' },
  { ingredient: '五花肉末', unit: '斤', base: 9.1, stockRatio: 0.42, src: '招牌鱼籽炸酱面日均60份、双倍鱼籽炸酱面日均21份' },
  { ingredient: '淡水鱼籽', unit: '斤', base: 7.7, stockRatio: 0.28, src: '招牌鱼籽炸酱面日均60份、双倍鱼籽炸酱面日均21份' },
  { ingredient: '酒酿米酒', unit: '斤', base: 7.2, stockRatio: 0.95, src: '桂花糊米酒日均29份' },
  { ingredient: '香菇豆干丁', unit: '斤', base: 3.0, stockRatio: 0.88, src: '家常素炸酱面日均25份' },
  { ingredient: '老卤牛肉', unit: '斤', base: 1.9, stockRatio: 0.68, src: '牛肉热干拌面日均19份' },
]

function buildLocalPrep(weather, weekend, isolated) {
  if (isolated) return { weather_reason: '隔离账户无经营流水', shopping_list_text: '', suggestions: [] }
  const [wf, wReason] = WEATHER_META[weather] || WEATHER_META['晴']
  const wkf = weekend ? 1.18 : 1.0
  const mult = wf * wkf * 1.05
  const lines = [`【陶仙居明日采购单】天气：${weather}${weekend ? ' · 周末' : ' · 工作日'}`]
  const suggestions = BASE_INGREDIENTS.map((b) => {
    const rec = b.unit === '颗' ? Math.round(b.base * mult) : Number((b.base * mult).toFixed(1))
    const stock = b.unit === '颗' ? Math.round(b.base * b.stockRatio) : Number((b.base * b.stockRatio).toFixed(1))
    const short = Math.max(0, b.unit === '颗' ? rec - stock : Number((rec - stock).toFixed(1)))
    const cov = rec > 0 ? stock / rec : 1
    const light = cov < 0.45 ? 'red' : cov < 0.85 ? 'amber' : 'green'
    const label = cov < 0.45 ? '急需补货' : cov < 0.85 ? '建议顺补' : '库存充足'
    if (short > 0) lines.push(`- ${b.ingredient}：需补 ${short}${b.unit}（总需 ${rec}${b.unit}，现余 ${stock}${b.unit}）`)
    return {
      ingredient: b.ingredient,
      unit: b.unit,
      base_qty: b.base,
      recommended_qty: rec,
      current_stock_qty: stock,
      shortage_qty: short,
      traffic_light: light,
      light_label: label,
      src: b.src,
    }
  })
  return { weather_reason: wReason, shopping_list_text: lines.join('\n'), suggestions }
}

const FALLBACK_SERIES = [
  { date: '2026-12-12', income_yuan: 3012, expense_yuan: 742 },
  { date: '2026-12-13', income_yuan: 3186, expense_yuan: 785 },
  { date: '2026-12-14', income_yuan: 2340, expense_yuan: 582 },
  { date: '2026-12-15', income_yuan: 2568, expense_yuan: 635 },
  { date: '2026-12-16', income_yuan: 2610, expense_yuan: 648 },
  { date: '2026-12-17', income_yuan: 2844, expense_yuan: 701 },
  { date: '2026-12-18', income_yuan: 1440, expense_yuan: 516.6 },
]

const CAT_TONE = {
  堂食外卖营收: 'emerald',
  外卖平台营收: 'sky',
  原料进货: 'amber',
  包材耗材: 'coral',
  门店杂费: 'neutral',
}
const LIGHT_RANK = { red: 1, amber: 2, green: 3 }
const ENTRY_PAGE_SIZE = 10

function cycleSort(prev, key) {
  if (prev.key !== key || prev.dir === 'none') return { key, dir: 'asc' }
  if (prev.dir === 'asc') return { key, dir: 'desc' }
  return { key: null, dir: 'none' }
}

function stableSort(list, sort, cols) {
  if (!sort.key || sort.dir === 'none') return list
  const spec = cols[sort.key]
  if (!spec) return list
  const sign = sort.dir === 'asc' ? 1 : -1
  return list
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const va = spec.get(a.item)
      const vb = spec.get(b.item)
      let cmp = 0
      if (spec.type === 'number') {
        const na = Number(va)
        const nb = Number(vb)
        if (Number.isNaN(na) && Number.isNaN(nb)) cmp = 0
        else if (Number.isNaN(na)) return 1
        else if (Number.isNaN(nb)) return -1
        else cmp = na - nb
      } else {
        cmp = String(va ?? '').localeCompare(String(vb ?? ''), 'zh-CN', { numeric: true })
      }
      return cmp !== 0 ? cmp * sign : a.idx - b.idx
    })
    .map((x) => x.item)
}

function SortTh({ label, colKey, sort, onSort, align = 'left' }) {
  const active = sort.key === colKey && sort.dir !== 'none'
  const ariaSort = active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'
  const arrow = active ? (sort.dir === 'asc' ? '↑' : '↓') : '↕'
  return (
    <th
      scope="col"
      tabIndex={0}
      aria-sort={ariaSort}
      className={`txj18-th-sort ${align === 'right' ? 'num' : ''} ${active ? 'is-sorted' : ''}`}
      onClick={() => onSort(colKey)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSort(colKey)
        }
      }}
    >
      <span className="txj18-th-inner">
        <span>{label}</span>
        <span className="txj18-sort-arrow" aria-hidden="true">
          {arrow}
        </span>
      </span>
    </th>
  )
}

const SUMMARY_COLS = {
  category: { type: 'text', get: (r) => r.category },
  entry_type: { type: 'text', get: (r) => (r.entry_type === 'income' ? '营收' : '支出') },
  count: { type: 'number', get: (r) => r.count },
  total_cents: { type: 'number', get: (r) => r.total_cents },
  share: { type: 'number', get: (r) => r.share },
}

const ENTRY_COLS = {
  entry_type: { type: 'text', get: (e) => (e.entry_type === 'income' ? '营收' : '支出') },
  category: { type: 'text', get: (e) => e.category },
  item_name: { type: 'text', get: (e) => e.item_name },
  quantity: { type: 'number', get: (e) => Number(e.quantity) || 0 },
  amount_cents: { type: 'number', get: (e) => Number(e.amount_cents) || 0 },
  id: { type: 'number', get: (e) => Number(e.id) || 0 },
}

const PREP_COLS = {
  ingredient: { type: 'text', get: (s) => s.ingredient },
  base_qty: { type: 'number', get: (s) => Number(s.base_qty) || 0 },
  recommended_qty: { type: 'number', get: (s) => Number(s.recommended_qty) || 0 },
  current_stock_qty: { type: 'number', get: (s) => Number(s.current_stock_qty) || 0 },
  shortage_qty: { type: 'number', get: (s) => Number(s.shortage_qty) || 0 },
  status: { type: 'number', get: (s) => LIGHT_RANK[s.traffic_light] ?? 9 },
}

// 纯前端原生 SVG 7 日收支双柱 + 净额趋势折线小图
function WeeklyTrendSvg({ series, hoveredDay, onHoverDay }) {
  const days = (series || []).slice(-7)
  if (!days.length) return null
  const W = 640
  const H = 138
  const padL = 42
  const padR = 16
  const padT = 16
  const padB = 24
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const maxVal = Math.max(
    500,
    ...days.map((d) => Math.max(Number(d.income_yuan) || 0, Number(d.expense_yuan) || 0)),
  )
  const colW = plotW / days.length
  const yOf = (val) => padT + plotH - Math.min(1, Math.max(0, val / maxVal)) * plotH

  const netPoints = days.map((d, i) => {
    const inc = Number(d.income_yuan) || 0
    const exp = Number(d.expense_yuan) || 0
    const net = Math.max(0, inc - exp)
    const cx = padL + colW * i + colW / 2
    const cy = yOf(net)
    return { cx, cy, inc, exp, net: inc - exp, date: d.date }
  })
  const polylinePoints = netPoints.map((p) => `${p.cx.toFixed(1)},${p.cy.toFixed(1)}`).join(' ')
  const activePt = netPoints.find((p) => p.date === hoveredDay) || netPoints[netPoints.length - 1]

  return (
    <div className="txj18-svg-wrap">
      <div className="txj18-svg-head">
        <span className="txj18-svg-title">近 7 日收支与净额走势</span>
        {activePt && (
          <span className="txj18-svg-readout">
            <b>{activePt.date.slice(5)}</b>
            <span className="txj18-amt-inc">收 ¥{activePt.inc.toFixed(0)}</span>
            <span className="txj18-amt-exp">支 ¥{activePt.exp.toFixed(0)}</span>
            <strong>
              净 {activePt.net >= 0 ? '+' : ''}¥{activePt.net.toFixed(0)}
            </strong>
          </span>
        )}
      </div>
      <svg
        className="txj18-svg-chart"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="近7日收支双柱与净额趋势图"
      >
        {[0, 0.5, 1].map((ratio, idx) => {
          const y = padT + plotH * (1 - ratio)
          const label = Math.round(maxVal * ratio)
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                className="txj18-svg-grid"
                strokeDasharray={idx === 0 ? undefined : '3 3'}
              />
              <text x={padL - 6} y={y + 3.5} textAnchor="end" className="txj18-svg-axis">
                {label}
              </text>
            </g>
          )
        })}

        {days.map((d, i) => {
          const inc = Number(d.income_yuan) || 0
          const exp = Number(d.expense_yuan) || 0
          const cx = padL + colW * i + colW / 2
          const barW = Math.min(14, colW * 0.22)
          const incY = yOf(inc)
          const expY = yOf(exp)
          const incH = Math.max(2, padT + plotH - incY)
          const expH = Math.max(2, padT + plotH - expY)
          const isHover = hoveredDay === d.date
          return (
            <g
              key={d.date}
              className={`txj18-svg-day ${isHover ? 'is-active' : ''}`}
              tabIndex={0}
              onMouseEnter={() => onHoverDay(d.date)}
              onMouseLeave={() => onHoverDay(null)}
              onFocus={() => onHoverDay(d.date)}
              onBlur={() => onHoverDay(null)}
              onClick={() => onHoverDay(isHover ? null : d.date)}
            >
              <rect
                x={padL + colW * i + 2}
                y={padT}
                width={Math.max(10, colW - 4)}
                height={plotH + 18}
                rx="4"
                className="txj18-svg-hit"
              />
              <rect
                x={cx - barW - 1.5}
                y={incY}
                width={barW}
                height={incH}
                rx="2"
                className="txj18-svg-bar-inc"
              />
              <rect
                x={cx + 1.5}
                y={expY}
                width={barW}
                height={expH}
                rx="2"
                className="txj18-svg-bar-exp"
              />
              <text x={cx} y={H - 7} textAnchor="middle" className="txj18-svg-date">
                {d.date.slice(5)}
              </text>
            </g>
          )
        })}

        <polyline points={polylinePoints} fill="none" className="txj18-svg-line" />
        {netPoints.map((p) => (
          <circle
            key={p.date}
            cx={p.cx}
            cy={p.cy}
            r={hoveredDay === p.date ? 4 : 2.8}
            className="txj18-svg-dot"
          />
        ))}
      </svg>
    </div>
  )
}

import {ShopGate,shopRequest} from '../../src/ShopGate'
async function txjFetch(path,init){const data=await shopRequest(path,init);return data}

export default function StorePanel(props){return <ShopGate><VoiceLedgerCanvas {...props}/></ShopGate>}
function VoiceLedgerCanvas({
  c,
  change,
  patchMeta,
  standalone = false,
  authUser = null,
  onOpenAuth,
}) {
  const [tab, setTab] = useState('ledger')
  const ownerUser=sessionStorage.getItem('txj-manual-user')||''

  const [online, setOnline] = useState(false)

  const [utterance, setUtterance] = useState('')
  const [waving, setWaving] = useState(false)
  const [weather, setWeather] = useState('降温')
  const [weekend, setWeekend] = useState(true)
  const [flyIds, setFlyIds] = useState([])
  const [copiedList, setCopiedList] = useState(false)
  const [showAllVoice, setShowAllVoice] = useState(false)
  const [hoveredDay, setHoveredDay] = useState(null)
  const [toast, setToast] = useState('')

  // 凭证卡/行内编辑状态
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ item_name: '', quantity: '', amount_yuan: '' })

  const [summarySort, setSummarySort] = useState({ key: null, dir: 'none' })
  const [entrySort, setEntrySort] = useState({ key: null, dir: 'none' })
  const [entryPage, setEntryPage] = useState(1)
  const [prepSort, setPrepSort] = useState({ key: null, dir: 'none' })

  const [entries, setEntries] = useState([])
  const [series, setSeries] = useState([])
  const [prep, setPrep] = useState({suggestions:[]})
  const appliedRef = useRef('')
  const lastPatchSeqRef = useRef(0)
  const lastSyncSigRef = useRef('')
  const toastTimerRef = useRef(null)

  const isolated = ownerUser !== 'owner_tao'

  function pushToast(msg) {
    if (!msg) return
    clearTimeout(toastTimerRef.current)
    setToast(msg)
    toastTimerRef.current = setTimeout(() => setToast(''), 2400)
  }

  useEffect(() => () => clearTimeout(toastTimerRef.current), [])

  const reqSeq=useRef(0)
  async function reloadLedger(){
    const seq=++reqSeq.current
    try {
      const [rep,pr]=await Promise.all([txjFetch('/bookkeeping/reports'),txjFetch('/bookkeeping/prep-suggestions?weather='+encodeURIComponent(weather)+'&weekend='+weekend)])
      if(seq!==reqSeq.current)return false
      setEntries(rep.daily.entries||[]);setSeries(rep.weekly.daily_series||[]);setPrep(pr);setOnline(true);return true
    } catch(e){if(seq===reqSeq.current){setOnline(false);pushToast('账本未同步，请重试')}return false}
  }
  useEffect(()=>{reloadLedger()},[weather,weekend])
  const saving=useRef(false)
  async function recordRows(path,body){
    if(saving.current)return
    saving.current=true;setWaving(true)
    try{
      const result=await txjFetch(path,{method:'POST',body:JSON.stringify(body)})
      const ids=result.entries.map(e=>e.id)
      setFlyIds(ids);setUtterance('');setEntryPage(1);setTab('ledger');setEditingId(null)
      if(await reloadLedger())pushToast('已入账 '+ids.length+' 笔')
    }catch(e){pushToast(e.message||'未确认写入，请先核对流水')}
    finally{saving.current=false;setWaving(false)}
  }
  useEffect(() => {
    const applyOne = (p) => {
      if (!p?.action || !p?.summaryNote) return

      if (p.tomorrowWeather) setWeather(p.tomorrowWeather)
      if (typeof p.tomorrowWeekend === 'boolean') setWeekend(p.tomorrowWeekend)

      if (p.action === 'record_entries') {
        if (p.utterance) {
          submitVoiceText(p.utterance)
        } else if (Array.isArray(p.parsedEntries) && p.parsedEntries.length) {
          recordRows('/bookkeeping/entries',p.parsedEntries)
        }
      } else if (p.action === 'update_prep') {
        setTab('prep')
      }
    }

    const pendingQueue = Array.isArray(patchMeta?.queue)
      ? patchMeta.queue.filter((item) => item.seq > lastPatchSeqRef.current)
      : []
    if (pendingQueue.length > 0) {
      for (const item of pendingQueue) {
        lastPatchSeqRef.current = item.seq
        applyOne(item.payload)
      }
      return
    }

    // Stored canvas snapshots are not new mutation requests.
  }, [patchMeta?.seq, c?.action, c?.summaryNote, c?.utterance, c?.tomorrowWeather, c?.tomorrowWeekend])

  async function submitVoiceText(rawText) {
    const txt = String(rawText ?? utterance).trim()
    if (!txt) return
    await recordRows('/bookkeeping/voice',{text:txt,weather})
  }
  async function handleUndo(entryId){
    try{await txjFetch('/bookkeeping/entries/'+entryId,{method:'DELETE'});setEditingId(null);if(await reloadLedger())pushToast('已撤销该笔凭证')}
    catch(e){pushToast(e.message||'撤销失败')}
  }
  function beginEditEntry(entry) {
    if (!entry) return
    setEditingId(entry.id)
    setEditForm({
      item_name: entry.item_name || '',
      quantity: String(entry.quantity ?? 1),
      amount_yuan: ((Number(entry.amount_cents) || 0) / 100).toFixed(2),
    })
  }

  async function commitEditEntry() {
    if (editingId == null) return
    const nextItem = String(editForm.item_name || '').trim()
    const nextQty = Number(editForm.quantity)
    const nextYuan = Number(editForm.amount_yuan)
    if (!nextItem || !(nextQty > 0) || !(nextYuan > 0)) {
      pushToast('请填写有效品名、数量与正数金额')
      return
    }
    try{
      await txjFetch('/bookkeeping/entries/'+editingId,{method:'PATCH',body:JSON.stringify({item_name:nextItem,quantity:nextQty,amount_yuan:nextYuan})})
      setEditingId(null);if(await reloadLedger())pushToast('已修正凭证')
    }catch(e){pushToast(e.message||'未能修改')}
  }
  function startBrowserMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      pushToast('当前浏览器未开启听写，请点击右侧口语样例立即入账')
      return
    }
    const rec = new SR()
    rec.lang = 'zh-CN'
    setWaving(true)
    rec.onresult = (ev) => {
      const t = ev.results[0][0].transcript
      submitVoiceText(t)
    }
    rec.onerror = () => setWaving(false)
    rec.onend = () => setWaving(false)
    rec.start()
  }

  const visibleEntries = isolated && !online ? [] : entries
  const entryCount = visibleEntries.length
  const latestEntry = useMemo(() => {
    if (!visibleEntries.length) return null
    if (editingId != null) {
      const editingTarget = visibleEntries.find((e) => e.id === editingId)
      if (editingTarget) return editingTarget
    }
    return visibleEntries[0]
  }, [visibleEntries, editingId])

  const dayIncCents = visibleEntries
    .filter((e) => e.entry_type === 'income')
    .reduce((s, e) => s + e.amount_cents, 0)
  const dayExpCents = visibleEntries
    .filter((e) => e.entry_type === 'expense')
    .reduce((s, e) => s + e.amount_cents, 0)
  const dayInc = dayIncCents / 100
  const dayExp = dayExpCents / 100
  const dayNet = dayInc - dayExp
  const weekInc = series.reduce((s, d) => s + (d.income_yuan || 0), 0)
  const weekExp = series.reduce((s, d) => s + (d.expense_yuan || 0), 0)
  const weekNet = weekInc - weekExp

  const categorySummary = useMemo(() => {
    const map = new Map()
    for (const e of visibleEntries) {
      const key = `${e.entry_type}::${e.category}`
      const cur = map.get(key) || {
        key,
        entry_type: e.entry_type,
        category: e.category,
        count: 0,
        total_cents: 0,
      }
      cur.count += 1
      cur.total_cents += Number(e.amount_cents) || 0
      map.set(key, cur)
    }
    return [...map.values()].map((r) => {
      const denom = r.entry_type === 'income' ? dayIncCents : dayExpCents
      return {
        ...r,
        share: denom > 0 ? (r.total_cents / denom) * 100 : 0,
      }
    })
  }, [visibleEntries, dayIncCents, dayExpCents])

  const sortedSummary = useMemo(
    () => stableSort(categorySummary, summarySort, SUMMARY_COLS),
    [categorySummary, summarySort],
  )

  const sortedEntries = useMemo(
    () => stableSort(visibleEntries, entrySort, ENTRY_COLS),
    [visibleEntries, entrySort],
  )
  const totalEntryPages = Math.max(1, Math.ceil(sortedEntries.length / ENTRY_PAGE_SIZE))
  const safeEntryPage = Math.min(entryPage, totalEntryPages)
  const pagedEntries = useMemo(
    () => sortedEntries.slice((safeEntryPage - 1) * ENTRY_PAGE_SIZE, safeEntryPage * ENTRY_PAGE_SIZE),
    [sortedEntries, safeEntryPage],
  )

  const enrichedPrepRows = useMemo(() => {
    return (prep.suggestions || []).map((s) => {
      const baseItem = BASE_INGREDIENTS.find((b) => b.ingredient === s.ingredient)
      return {
        ...s,
        base_qty: s.base_qty ?? baseItem?.base ?? 0,
      }
    })
  }, [prep.suggestions])

  const sortedPrep = useMemo(
    () => stableSort(enrichedPrepRows, prepSort, PREP_COLS),
    [enrichedPrepRows, prepSort],
  )
  const urgentPrepCount = prep.suggestions?.filter((s) => s.traffic_light === 'red').length || 0

  useEffect(() => {
    const prepSuggestions = Array.isArray(prep?.suggestions) ? prep.suggestions : []
    const payload = {
      currentOwner: ownerUser,
      entryCount,
      dailySummary: { incomeYuan: dayInc, expenseYuan: dayExp, netYuan: dayNet },
      tomorrowWeather: weather,
      tomorrowWeekend: weekend,
      prepBaseline: isolated
        ? { isolated: true, note: '当前隔离测试账户无历史经营流水' }
        : {
            formula:
              '明日建议总备货 = 近30天日均基准耗量 × 天气系数(晴1.00/多云1.02/降温1.12/小雨0.90/大雨0.78) × 周末系数(周末1.18/工作日1.00) × 1.05安全余量；需补采购量 = max(0, 明日建议总备货 - 当前冰柜库存)',
            dishDailyAvg30d: {
              招牌鱼籽炸酱面: '60碗/日',
              家常素炸酱面: '25碗/日',
              双倍鱼籽炸酱面: '21碗/日',
              牛肉热干拌面: '19碗/日',
              老卤五香卤蛋: '47颗/日',
              桂花糊米酒: '29杯/日',
            },
            ingredients: BASE_INGREDIENTS.map((b) => {
              const live = prepSuggestions.find((s) => s.ingredient === b.ingredient)
              const fallbackStock =
                b.unit === '颗' ? Math.round(b.base * b.stockRatio) : Number((b.base * b.stockRatio).toFixed(1))
              return {
                ingredient: b.ingredient,
                unit: b.unit,
                base30dDailyQty: b.base,
                currentStockQty: live?.current_stock_qty ?? fallbackStock,
                recommendedTomorrowQty: live?.recommended_qty ?? null,
                shortageToBuyQty: live?.shortage_qty ?? null,
                sourceNote: b.src,
              }
            }),
          },
    }
    const sig = JSON.stringify(payload)
    if (lastSyncSigRef.current !== sig) {
      lastSyncSigRef.current = sig
      change?.(payload)
    }
  }, [ownerUser, isolated, entryCount, dayInc, dayExp, dayNet, weather, weekend, prep])

  const userName = authUser?.displayName || authUser?.username || ''

  return (
    <div className={`txj18-desk ${standalone ? 'is-standalone' : 'is-compact'}`}>
      {standalone ? (
        <header className="txj18-hero-bar">
          <div className="txj18-hero-brand">
            <div className="txj18-store-thumb">
              <img src="/photos/txj-storefront.webp" alt="陶仙居黎黄陂路店招" width={56} height={32} />
              <span className="txj18-store-ai">AI辅助示意</span>
            </div>
            <div className="txj18-brand-meta">
              <div className="txj18-store-title">
                <KubaiIcon name="store" size={15} tone="coral" />
                <span>陶仙居 · 黎黄陂路店账本</span>
                <span className={`txj18-owner-pill ${isolated ? 'is-isolated' : ''}`}>
                  {isolated ? '独立账本' : '陶老板私有账本'}
                </span>
              </div>
              <div className="txj18-tabs" role="tablist" aria-label="语音记账与备料模块">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'ledger'}
                  className={`txj18-tab ${tab === 'ledger' ? 'is-active' : ''}`}
                  onClick={() => setTab('ledger')}
                >
                  <KubaiIcon name="clock" size={13} tone="amber" />
                  <span>收支流水与走势 ({entryCount})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'prep'}
                  className={`txj18-tab ${tab === 'prep' ? 'is-active' : ''}`}
                  onClick={() => setTab('prep')}
                >
                  <KubaiIcon name="flame" size={13} tone="emerald" />
                  <span>备料 · 库存估算 ({urgentPrepCount} 急补)</span>
                </button>
              </div>
            </div>
          </div>

          <button className="txj18-btn-line" onClick={reloadLedger}>刷新账本</button>
        </header>
      ) : (
        <div className="txj18-topbar">
          <div className="txj18-tabs" role="tablist" aria-label="语音记账右栏页签">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'ledger'}
              className={`txj18-tab ${tab === 'ledger' ? 'is-active' : ''}`}
              onClick={() => setTab('ledger')}
            >
              <KubaiIcon name="clock" size={13} tone="amber" />
              <span>流水账本 ({entryCount})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'prep'}
              className={`txj18-tab ${tab === 'prep' ? 'is-active' : ''}`}
              onClick={() => setTab('prep')}
            >
              <KubaiIcon name="flame" size={13} tone="emerald" />
              <span>备料 · 库存估算 ({urgentPrepCount})</span>
            </button>
          </div>
          <span className="stretch" />
          <div className="txj18-mini-chips">
            {VOICE_CASES_15.slice(0, 2).map((vc) => (
              <button
                key={vc.id}
                type="button"
                className="txj18-quick-chip"
                title={`立即入账：${vc.text}`}
                onClick={() => submitVoiceText(vc.text)}
              >
                + {vc.label}
              </button>
            ))}
            <button className="txj18-btn-ghost" onClick={reloadLedger}>刷新</button>
          </div>
        </div>
      )}

      {/* 独立产品页专属：完整语音口述栏 + 一键直接解析入账样例芯片 */}
      {standalone && (
        <div className="txj18-voice-strip" data-patch-key="utterance">
          <div className="txj18-voice-row">
            <button
              type="button"
              className="txj18-btn-line"
              style={{ height: 32 }}
              onClick={startBrowserMic}
            >
              <KubaiIcon name="volume-1" size={14} tone="coral" />
              <span>语音口述</span>
            </button>
            {waving && (
              <div className="txj18-waveform" aria-label="语音声波解析中">
                {Array.from({ length: 16 }).map((_, i) => (
                  <i key={i} style={{ animationDelay: `${(i % 6) * 75}ms` }} />
                ))}
              </div>
            )}
            <input
              className="txj18-voice-input"
              value={utterance}
              onChange={(e) => setUtterance(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitVoiceText()
              }}
              placeholder="口述连说即拆笔：卖了42碗招牌鱼籽炸酱面，买五花肉花了两百五"
            />
            <button
              type="button"
              className="txj18-btn-brand"
              style={{ height: 32 }}
              onClick={() => submitVoiceText()}
            >
              <span>立即入账 →</span>
            </button>
          </div>

          <div className="txj18-chip-scroll" aria-label="一键快捷语音记账样例">
            {(showAllVoice ? VOICE_CASES_15 : VOICE_CASES_15.slice(0, 6)).map((vc) => (
              <button
                key={vc.id}
                type="button"
                className="txj18-sample-chip"
                title={`点击立即拆笔入账：${vc.text}`}
                onClick={() => submitVoiceText(vc.text)}
              >
                <KubaiIcon name="play" size={10} tone="coral" />
                <span>{vc.label}</span>
              </button>
            ))}
            <button
              type="button"
              className="txj18-sample-chip"
              aria-expanded={showAllVoice}
              onClick={() => setShowAllVoice((v) => !v)}
            >
              {showAllVoice ? '收起 ▴' : `全部 ${VOICE_CASES_15.length} 条样例 ▾`}
            </button>
          </div>
        </div>
      )}

      {/* 核心模块 1：最新记账单凭证卡（含一键撤销 / 内联编辑，融合右栏与独立页首屏直给） */}
      {tab === 'ledger' && (
        <section
          className={`txj18-voucher ${latestEntry?.entry_type === 'expense' ? 'is-exp' : 'is-inc'}`}
          data-patch-key="parsedEntries utterance summaryNote action"
        >
          {latestEntry ? (
            editingId === latestEntry.id ? (
              <div className="txj18-voucher-edit">
                <span className="txj18-voucher-badge">修正凭证</span>
                <input
                  className="txj18-edit-input"
                  aria-label="凭证项目名"
                  value={editForm.item_name}
                  onChange={(e) => setEditForm((f) => ({ ...f, item_name: e.target.value }))}
                  placeholder="项目名"
                />
                <input
                  className="txj18-edit-input is-num"
                  aria-label="凭证数量"
                  value={editForm.quantity}
                  onChange={(e) => setEditForm((f) => ({ ...f, quantity: e.target.value }))}
                  placeholder="数量"
                />
                <input
                  className="txj18-edit-input is-num"
                  aria-label="凭证金额元"
                  value={editForm.amount_yuan}
                  onChange={(e) => setEditForm((f) => ({ ...f, amount_yuan: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitEditEntry()
                    if (e.key === 'Escape') setEditingId(null)
                  }}
                  placeholder="金额(元)"
                />
                <div className="txj18-voucher-btns">
                  <button type="button" className="txj18-btn-brand" style={{ height: 26 }} onClick={commitEditEntry}>
                    保存核平
                  </button>
                  <button type="button" className="txj18-btn-line" style={{ height: 26 }} onClick={() => setEditingId(null)}>
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <div className="txj18-voucher-main">
                <div className="txj18-voucher-left">
                  <span className="txj18-voucher-badge">
                    {flyIds.includes(latestEntry.id) ? '新入账凭证' : '最新凭证'}
                  </span>
                  <span
                    className={`txj18-dir-pill ${latestEntry.entry_type === 'income' ? 'inc' : 'exp'}`}
                  >
                    {latestEntry.entry_type === 'income' ? '营收' : '支出'}
                  </span>
                  <strong className="txj18-voucher-item">{latestEntry.item_name}</strong>
                  <span className="txj18-voucher-qty">
                    ×{latestEntry.quantity}
                    {latestEntry.unit}
                  </span>
                </div>

                <div className="txj18-voucher-right">
                  <strong
                    className={`txj18-voucher-amt ${
                      latestEntry.entry_type === 'income' ? 'txj18-amt-inc' : 'txj18-amt-exp'
                    }`}
                  >
                    {latestEntry.entry_type === 'income' ? '+' : '−'}¥
                    {(latestEntry.amount_cents / 100).toFixed(2)}
                  </strong>
                  <button
                    type="button"
                    className="txj18-btn-line"
                    style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
                    onClick={() => beginEditEntry(latestEntry)}
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    className="txj18-btn-line is-danger"
                    style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
                    onClick={() => handleUndo(latestEntry.id)}
                  >
                    一键撤销
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="txj18-voucher-empty">
              <span>{isolated ? '当前为隔离验证账户（0 笔越权数据）' : '当日暂无流水凭证'}</span>
              {!isolated && (
                <button
                  type="button"
                  className="txj18-btn-brand"
                  style={{ height: 26 }}
                  onClick={() => submitVoiceText(VOICE_CASES_15[0].text)}
                >
                  记一笔招牌面营收 →
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {/* 核心模块 2：4 大等宽数字 KPI */}
      <div className="txj18-metrics" data-patch-key="summaryNote action">
        <div className="txj18-metric">
          <span>当日营收</span>
          <strong className="inc">¥{dayInc.toFixed(2)}</strong>
        </div>
        <div className="txj18-metric">
          <span>当日支出</span>
          <strong className="exp">¥{dayExp.toFixed(2)}</strong>
        </div>
        <div className="txj18-metric">
          <span>当日净额</span>
          <strong className="net">¥{dayNet.toFixed(2)}</strong>
        </div>
        <div className="txj18-metric">
          <span>近7日净余</span>
          <strong className="inc">¥{weekNet.toFixed(0)}</strong>
        </div>
      </div>

      <div className="txj18-body" data-patch-key="parsedEntries tomorrowWeather tomorrowWeekend action">
        {tab === 'ledger' ? (
          <>
            {/* 独立产品页专属：纯前端原生 SVG 收支走势图 + 科目核平汇总 */}
            {standalone && (
              <>
                <WeeklyTrendSvg
                  series={series}
                  hoveredDay={hoveredDay}
                  onHoverDay={setHoveredDay}
                />

                {categorySummary.length > 0 && (
                  <>
                    <div className="txj18-subhead">
                      <span>当日科目核平（{categorySummary.length} 项）</span>
                      <span>近7日总收 ¥{weekInc.toFixed(0)}</span>
                    </div>
                    <div className="txj18-table-wrap">
                      <table className="txj18-table">
                        <thead>
                          <tr>
                            <SortTh
                              label="科目分类"
                              colKey="category"
                              sort={summarySort}
                              onSort={(k) => setSummarySort((p) => cycleSort(p, k))}
                            />
                            <SortTh
                              label="方向"
                              colKey="entry_type"
                              sort={summarySort}
                              onSort={(k) => setSummarySort((p) => cycleSort(p, k))}
                            />
                            <SortTh
                              label="笔数"
                              colKey="count"
                              sort={summarySort}
                              onSort={(k) => setSummarySort((p) => cycleSort(p, k))}
                              align="right"
                            />
                            <SortTh
                              label="汇总金额(元)"
                              colKey="total_cents"
                              sort={summarySort}
                              onSort={(k) => setSummarySort((p) => cycleSort(p, k))}
                              align="right"
                            />
                            <SortTh
                              label="同向占比"
                              colKey="share"
                              sort={summarySort}
                              onSort={(k) => setSummarySort((p) => cycleSort(p, k))}
                              align="right"
                            />
                          </tr>
                        </thead>
                        <tbody>
                          {sortedSummary.map((row) => {
                            const tone = CAT_TONE[row.category] || 'neutral'
                            return (
                              <tr key={row.key}>
                                <td>
                                  <span className={`txj18-tag ${tone}`}>{row.category}</span>
                                </td>
                                <td>
                                  <span
                                    className={`txj18-dir-pill ${row.entry_type === 'income' ? 'inc' : 'exp'}`}
                                  >
                                    {row.entry_type === 'income' ? '营收' : '支出'}
                                  </span>
                                </td>
                                <td className="num">{row.count} 笔</td>
                                <td className="num">
                                  <strong>¥{(row.total_cents / 100).toFixed(2)}</strong>
                                </td>
                                <td className="num">{row.share.toFixed(1)}%</td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </>
            )}

            {/* 核心模块 3：紧凑 3 态排序流水表 */}
            <div className="txj18-subhead">
              <span>当日收支流水（{entryCount} 笔）</span>
              <span>{online ? '实时落账' : '尚未同步'}</span>
            </div>
            {entryCount === 0 ? (
              <div className="txj18-empty-note">
                {isolated
                  ? '隔离账户（0 笔）· 私有账本独立保护'
                  : '暂无流水 · 点击快捷口语样例或左侧对话即可入账'}
              </div>
            ) : (
              <>
                <div className="txj18-table-wrap">
                  <table className="txj18-table">
                    <thead>
                      <tr>
                        <SortTh
                          label="收支"
                          colKey="entry_type"
                          sort={entrySort}
                          onSort={(k) => {
                            setEntrySort((p) => cycleSort(p, k))
                            setEntryPage(1)
                          }}
                        />
                        <SortTh
                          label="分类"
                          colKey="category"
                          sort={entrySort}
                          onSort={(k) => {
                            setEntrySort((p) => cycleSort(p, k))
                            setEntryPage(1)
                          }}
                        />
                        <SortTh
                          label="项目"
                          colKey="item_name"
                          sort={entrySort}
                          onSort={(k) => {
                            setEntrySort((p) => cycleSort(p, k))
                            setEntryPage(1)
                          }}
                        />
                        <SortTh
                          label="数量"
                          colKey="quantity"
                          sort={entrySort}
                          onSort={(k) => {
                            setEntrySort((p) => cycleSort(p, k))
                            setEntryPage(1)
                          }}
                          align="right"
                        />
                        <SortTh
                          label="金额(元)"
                          colKey="amount_cents"
                          sort={entrySort}
                          onSort={(k) => {
                            setEntrySort((p) => cycleSort(p, k))
                            setEntryPage(1)
                          }}
                          align="right"
                        />
                        <SortTh
                          label="操作"
                          colKey="id"
                          sort={entrySort}
                          onSort={(k) => {
                            setEntrySort((p) => cycleSort(p, k))
                            setEntryPage(1)
                          }}
                          align="right"
                        />
                      </tr>
                    </thead>
                    <tbody>
                      {pagedEntries.map((e) => {
                        const tone = CAT_TONE[e.category] || 'neutral'
                        return (
                          <tr key={e.id} className={flyIds.includes(e.id) ? 'txj18-fly-row' : ''}>
                            <td>
                              <span
                                className={`txj18-dir-pill ${e.entry_type === 'income' ? 'inc' : 'exp'}`}
                              >
                                {e.entry_type === 'income' ? '营收' : '支出'}
                              </span>
                            </td>
                            <td>
                              <span className={`txj18-tag ${tone}`}>{e.category}</span>
                            </td>
                            <td>
                              <strong>{e.item_name}</strong>
                            </td>
                            <td className="num">
                              {e.quantity}
                              <small className="txj18-unit">{e.unit}</small>
                            </td>
                            <td
                              className={`num ${e.entry_type === 'income' ? 'txj18-amt-inc' : 'txj18-amt-exp'}`}
                              style={{ fontWeight: 600 }}
                            >
                              ¥{(e.amount_cents / 100).toFixed(2)}
                            </td>
                            <td className="num">
                              <div className="txj18-row-ops">
                                <button
                                  type="button"
                                  className="txj18-btn-ghost"
                                  onClick={() => beginEditEntry(e)}
                                >
                                  编辑
                                </button>
                                <button
                                  type="button"
                                  className="txj18-btn-line"
                                  style={{ height: 24, padding: '0 7px', fontSize: 11 }}
                                  onClick={() => handleUndo(e.id)}
                                >
                                  撤销
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {totalEntryPages > 1 && (
                  <div className="txj18-pager">
                    <span>
                      共 {sortedEntries.length} 笔 · 第 {safeEntryPage}/{totalEntryPages} 页
                    </span>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <button
                        type="button"
                        className="txj18-btn-line"
                        style={{ height: 25, padding: '0 8px', fontSize: 11.5 }}
                        disabled={safeEntryPage <= 1}
                        onClick={() => setEntryPage((p) => Math.max(1, p - 1))}
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        className="txj18-btn-line"
                        style={{ height: 25, padding: '0 8px', fontSize: 11.5 }}
                        disabled={safeEntryPage >= totalEntryPages}
                        onClick={() => setEntryPage((p) => Math.min(totalEntryPages, p + 1))}
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <div className="txj18-subhead">
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'nowrap' }}>
                {['晴', '多云', '降温', '小雨', '大雨'].map((w) => (
                  <button
                    key={w}
                    type="button"
                    className={`txj18-btn-line ${weather === w ? 'is-picked' : ''}`}
                    style={{ height: 25, padding: '0 8px', fontSize: 11.5 }}
                    onClick={() => setWeather(w)}
                  >
                    {w}
                  </button>
                ))}
                <button
                  type="button"
                  className={`txj18-btn-line ${weekend ? 'is-picked' : ''}`}
                  style={{ height: 25, padding: '0 8px', fontSize: 11.5 }}
                  onClick={() => setWeekend((v) => !v)}
                >
                  {weekend ? '周末 ×1.18' : '工作日 ×1.00'}
                </button>
              </div>
              <button
                type="button"
                className="txj18-btn-brand"
                style={{ height: 26, padding: '0 10px', fontSize: 11.5 }}
                disabled={!prep.shopping_list_text}
                onClick={async () => {
                  await navigator.clipboard.writeText(prep.shopping_list_text)
                  setCopiedList(true)
                  pushToast('已复制明日采购单')
                  setTimeout(() => setCopiedList(false), 1800)
                }}
              >
                {copiedList ? '✓ 已复制' : '复制采购单'}
              </button>
            </div>

            {sortedPrep.length === 0 ? (
              <div className="txj18-empty-note">隔离账户无历史销量，不跨账户推算备料单</div>
            ) : (
              <div className="txj18-table-wrap">
                <table className="txj18-table">
                  <thead>
                    <tr>
                      <SortTh
                        label="原料名称"
                        colKey="ingredient"
                        sort={prepSort}
                        onSort={(k) => setPrepSort((p) => cycleSort(p, k))}
                      />
                      <SortTh
                        label="30日均量"
                        colKey="base_qty"
                        sort={prepSort}
                        onSort={(k) => setPrepSort((p) => cycleSort(p, k))}
                        align="right"
                      />
                      <SortTh
                        label="明日总需"
                        colKey="recommended_qty"
                        sort={prepSort}
                        onSort={(k) => setPrepSort((p) => cycleSort(p, k))}
                        align="right"
                      />
                      <SortTh
                        label="现余"
                        colKey="current_stock_qty"
                        sort={prepSort}
                        onSort={(k) => setPrepSort((p) => cycleSort(p, k))}
                        align="right"
                      />
                      <SortTh
                        label="需补采购"
                        colKey="shortage_qty"
                        sort={prepSort}
                        onSort={(k) => setPrepSort((p) => cycleSort(p, k))}
                        align="right"
                      />
                      <SortTh
                        label="状态"
                        colKey="status"
                        sort={prepSort}
                        onSort={(k) => setPrepSort((p) => cycleSort(p, k))}
                        align="right"
                      />
                    </tr>
                  </thead>
                  <tbody>
                    {sortedPrep.map((s) => {
                      const light = s.traffic_light || 'amber'
                      const label = s.light_label || '建议备货'
                      return (
                        <tr key={s.ingredient}>
                          <td>
                            <strong>{s.ingredient}</strong>
                          </td>
                          <td className="num">
                            {s.base_qty}
                            <small className="txj18-unit">{s.unit}</small>
                          </td>
                          <td className="num">
                            <b>{s.recommended_qty}</b>
                            <small className="txj18-unit">{s.unit}</small>
                          </td>
                          <td className="num">
                            {s.current_stock_qty}
                            <small className="txj18-unit">{s.unit}</small>
                          </td>
                          <td
                            className={`num ${s.shortage_qty > 0 ? 'txj18-amt-exp' : 'txj18-amt-inc'}`}
                            style={{ fontWeight: 700 }}
                          >
                            {s.shortage_qty}
                            <small style={{ fontWeight: 400, marginLeft: 2 }}>{s.unit}</small>
                          </td>
                          <td className="num">
                            <span className={`txj18-light ${light}`}>{label}</span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {toast && (
        <div className="txj18-toast" role="status" aria-live="polite">
          <KubaiIcon name="circle-check" size={14} tone="emerald" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
