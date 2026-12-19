import React, { useState, useEffect, useRef } from 'react'
import { KubaiIcon } from '../../src/KubaiIcon'
import './ledger.css'

// 15 条真实门店场景口语快输（与 .local/restaurant/fixtures/voice_cases_15.json 同源）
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
    const isExp = /进了|进货|买了|采购|补货|花了|支出|付了|交了|买菜|房租|水电|燃气|打包盒|筷子/.test(clause)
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
        out.push({ id: Date.now() + Math.random(), entry_type: 'income', category: '堂食外卖营收', item_name: hitMenu[0], quantity: qty, unit, amount_yuan: money, amount_cents: Math.round(money * 100) })
      } else if (money !== null) {
        out.push({ id: Date.now() + Math.random(), entry_type: 'income', category: clause.includes('外卖') ? '外卖平台营收' : '堂食外卖营收', item_name: clause.includes('外卖') ? '外卖汇总营收' : '堂食汇总营收', quantity: qty, unit, amount_yuan: money, amount_cents: Math.round(money * 100) })
      }
    } else if (money !== null) {
      const category = /房租|水电|燃气|电费/.test(clause) ? '门店杂费' : /打包盒|包装|筷子/.test(clause) ? '包材耗材' : '原料进货'
      const itemMatch = clause.match(/(水电费?|燃气费?|打包盒|一次性筷子|手工面|五花肉|淡水鱼籽|黄瓜豆芽|香菇豆干|葱蒜|面粉)/)
      out.push({ id: Date.now() + Math.random(), entry_type: 'expense', category, item_name: itemMatch ? itemMatch[1] : '门店进货支出', quantity: qty, unit, amount_yuan: money, amount_cents: Math.round(money * 100) })
    }
  }
  return out
}

const WEATHER_META = {
  晴: [1.0, '晴天客流平稳，按近30天基准销量备料'],
  多云: [1.02, '多云体感舒适，堂食略增 +2%'],
  降温: [1.12, '降温天气热面与桂花糊米酒需求上升，上调 +12%'],
  小雨: [0.9, '小雨街区堂食客流略降，下调 -10% 防湿碱面损耗'],
  大雨: [0.78, '大雨到店减少、以外卖为主，下调 -22%'],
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
  if (isolated) return { weather_reason: '当前隔离测试账号无历史经营流水', shopping_list_text: '', suggestions: [] }
  const [wf, wReason] = WEATHER_META[weather] || WEATHER_META['晴']
  const wkf = weekend ? 1.18 : 1.0
  const mult = wf * wkf * 1.05
  const lines = [`【陶仙居明日菜场采购单】天气：${weather}${weekend ? ' · 周末' : ' · 工作日'}`]
  const suggestions = BASE_INGREDIENTS.map((b) => {
    const rec = b.unit === '颗' ? Math.round(b.base * mult) : Number((b.base * mult).toFixed(1))
    const stock = b.unit === '颗' ? Math.round(b.base * b.stockRatio) : Number((b.base * b.stockRatio).toFixed(1))
    const short = Math.max(0, b.unit === '颗' ? rec - stock : Number((rec - stock).toFixed(1)))
    const cov = rec > 0 ? stock / rec : 1
    const light = cov < 0.45 ? 'red' : cov < 0.85 ? 'amber' : 'green'
    const label = cov < 0.45 ? '急需补货' : cov < 0.85 ? '建议顺补' : '库存充足'
    if (short > 0) lines.push(`- ${b.ingredient}：需补 ${short}${b.unit}（明日总需 ${rec}${b.unit}，冰柜余 ${stock}${b.unit}）`)
    return {
      ingredient: b.ingredient,
      unit: b.unit,
      recommended_qty: rec,
      current_stock_qty: stock,
      shortage_qty: short,
      traffic_light: light,
      light_label: label,
      reason: `近30天${b.src}基准需 ${b.base}${b.unit}；${wReason}${weekend ? '；周末客流高峰再加 +18%' : ''}；含 5% 备货余量。`,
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
  { date: '2026-12-18', income_yuan: 1440, expense_yuan: 421.6 },
]

async function txjFetch(subpath, init = {}) {
  const host = (typeof window !== 'undefined' && window.location?.hostname) || '127.0.0.1'
  const candidates = [
    ...new Set([
      `/api/taoxianju${subpath}`,
      `http://${host}:4191/api/taoxianju${subpath}`,
      `http://127.0.0.1:4191/api/taoxianju${subpath}`,
    ]),
  ]
  let lastErr = null
  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
        signal: AbortSignal.timeout(1600),
      })
      if (res.status === 404 && url.startsWith('/api/')) continue
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw Object.assign(new Error(data.detail || `HTTP ${res.status}`), { status: res.status })
      return data
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr || new Error('offline')
}

export default function VoiceLedgerCanvas({ c, change }) {
  const [tab, setTab] = useState('ledger')
  const [ownerUser, setOwnerUser] = useState('owner_tao')
  const [token, setToken] = useState('')
  const [online, setOnline] = useState(false)
  const [sandboxZero, setSandboxZero] = useState(false)
  const [utterance, setUtterance] = useState('')
  const [waving, setWaving] = useState(false)
  const [weather, setWeather] = useState('降温')
  const [weekend, setWeekend] = useState(true)
  const [flyIds, setFlyIds] = useState([])
  const [copiedList, setCopiedList] = useState(false)
  const [showAllVoice, setShowAllVoice] = useState(false)
  const [hoveredDay, setHoveredDay] = useState(null)
  const [toast, setToast] = useState('')

  const [entries, setEntries] = useState(SEED_ENTRIES)
  const [series, setSeries] = useState(FALLBACK_SERIES)
  const [prep, setPrep] = useState(() => buildLocalPrep('降温', true, false))
  const appliedRef = useRef('')
  const lastSyncSigRef = useRef('')
  const toastTimerRef = useRef(null)

  const isolated = ownerUser !== 'owner_tao'

  function pushToast(msg) {
    if (!msg) return
    clearTimeout(toastTimerRef.current)
    setToast(msg)
    toastTimerRef.current = setTimeout(() => setToast(''), 2600)
  }

  useEffect(() => () => clearTimeout(toastTimerRef.current), [])

  const loginAndRefresh = async (targetUser, w = weather, wk = weekend, forceLive = false) => {
    if (sandboxZero && !forceLive) {
      setPrep(buildLocalPrep(w, wk, targetUser !== 'owner_tao'))
      return
    }
    const pass = targetUser === 'owner_tao' ? 'taoxianju2026' : 'other2026'
    try {
      const auth = await txjFetch('/auth/owner-login', {
        method: 'POST',
        body: JSON.stringify({ username: targetUser, password: pass }),
      })
      const tk = auth.token
      setToken(tk)
      setOnline(true)
      const [rep, pr] = await Promise.all([
        txjFetch('/bookkeeping/reports', { headers: { 'X-Owner-Token': tk } }),
        txjFetch(`/bookkeeping/prep-suggestions?weather=${encodeURIComponent(w)}&weekend=${wk}`, {
          headers: { 'X-Owner-Token': tk },
        }),
      ])
      setEntries(rep.daily.entries || [])
      setSeries(rep.weekly.daily_series || [])
      setPrep(pr)
    } catch {
      setOnline(false)
      if (targetUser !== 'owner_tao') {
        setEntries([])
        setSeries(FALLBACK_SERIES.map((d) => ({ ...d, income_yuan: 0, expense_yuan: 0 })))
        setPrep(buildLocalPrep(w, wk, true))
      } else {
        setEntries(SEED_ENTRIES)
        setSeries(FALLBACK_SERIES)
        setPrep(buildLocalPrep(w, wk, false))
      }
    }
  }

  useEffect(() => {
    loginAndRefresh(ownerUser, weather, weekend)
  }, [ownerUser, weather, weekend])

  function syncLocalSeriesToday(nextEntries) {
    const inc =
      nextEntries
        .filter((e) => e.entry_type === 'income')
        .reduce((s, e) => s + e.amount_cents, 0) / 100
    const exp =
      nextEntries
        .filter((e) => e.entry_type === 'expense')
        .reduce((s, e) => s + e.amount_cents, 0) / 100
    setSeries((prev) =>
      prev.length
        ? [...prev.slice(0, -1), { ...prev[prev.length - 1], income_yuan: inc, expense_yuan: exp }]
        : prev,
    )
  }

  function handleClearTodaySandbox() {
    setSandboxZero(true)
    setEntries([])
    syncLocalSeriesToday([])
    setFlyIds([])
    setTab('ledger')
    pushToast('已清空今日沙盒（0 笔起始），请口述或点芯片从零验证记账核平')
  }

  function handleRestoreLedger() {
    setSandboxZero(false)
    loginAndRefresh(ownerUser, weather, weekend, true)
    pushToast('已恢复门店当日账本流水')
  }

  // 响应 AI 工具调用 update_canvas 写入的语音拆笔或天气切换
  useEffect(() => {
    if (!c?.action || !c?.summaryNote) return
    const sig = JSON.stringify({
      action: c.action,
      summaryNote: c.summaryNote,
      utterance: c.utterance,
      parsedEntries: c.parsedEntries,
      tomorrowWeather: c.tomorrowWeather,
      tomorrowWeekend: c.tomorrowWeekend,
    })
    if (appliedRef.current === sig) return
    appliedRef.current = sig
    pushToast(c.summaryNote)

    if (c.tomorrowWeather) setWeather(c.tomorrowWeather)
    if (typeof c.tomorrowWeekend === 'boolean') setWeekend(c.tomorrowWeekend)

    if (c.action === 'record_entries') {
      if (c.utterance) {
        submitVoiceText(c.utterance)
      } else if (Array.isArray(c.parsedEntries) && c.parsedEntries.length) {
        const added = c.parsedEntries.map((e, idx) => ({
          id: Date.now() + idx,
          ...e,
          amount_cents: Math.round(e.amount_yuan * 100),
        }))
        setFlyIds(added.map((a) => a.id))
        setEntries((prev) => {
          const next = [...added, ...prev]
          if (sandboxZero || !online) syncLocalSeriesToday(next)
          return next
        })
        setTab('ledger')
      }
    } else if (c.action === 'update_prep') {
      setTab('prep')
    }
  }, [c?.action, c?.summaryNote, c?.utterance, c?.tomorrowWeather, c?.tomorrowWeekend])

  async function submitVoiceText(rawText) {
    const txt = String(rawText ?? utterance).trim()
    if (!txt) return
    setWaving(true)
    try {
      if (online && token && !sandboxZero) {
        const res = await txjFetch('/bookkeeping/voice', {
          method: 'POST',
          headers: { 'X-Owner-Token': token },
          body: JSON.stringify({ text: txt, weather }),
        })
        const ids = (res.entries || []).map((e) => e.id)
        setFlyIds(ids)
        await loginAndRefresh(ownerUser, weather, weekend)
        pushToast(`已记入本人私有账本 ${res.parsed_count} 笔流水`)
      } else {
        const parsed = localParseVoice(txt)
        if (!parsed.length) {
          pushToast('未识别出有效金额或菜品碗数，请补充品名或金额')
          return
        }
        setFlyIds(parsed.map((p) => p.id))
        setEntries((prev) => {
          const next = [...parsed, ...prev]
          syncLocalSeriesToday(next)
          return next
        })
        pushToast(`本机口语引擎已拆解入账 ${parsed.length} 笔流水`)
      }
      setUtterance('')
      setTab('ledger')
    } catch (e) {
      pushToast(e.message || '口语解析未完成')
    } finally {
      setTimeout(() => setWaving(false), 520)
    }
  }

  async function handleUndo(entryId) {
    if (online && token && !sandboxZero) {
      try {
        await txjFetch(`/bookkeeping/entries/${entryId}`, {
          method: 'DELETE',
          headers: { 'X-Owner-Token': token },
        })
        await loginAndRefresh(ownerUser, weather, weekend)
        pushToast('已从本人账本撤回该笔分录并实时核平报表')
        return
      } catch {}
    }
    setEntries((prev) => {
      const next = prev.filter((e) => e.id !== entryId)
      syncLocalSeriesToday(next)
      return next
    })
    pushToast('已撤回该笔语音分录')
  }

  function startBrowserMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      pushToast('当前浏览器未开启麦克风听写，请点击下方 15 条场景口语芯片一键快输')
      return
    }
    const rec = new SR()
    rec.lang = 'zh-CN'
    setWaving(true)
    rec.onresult = (ev) => {
      const t = ev.results[0][0].transcript
      setUtterance(t)
      submitVoiceText(t)
    }
    rec.onerror = () => setWaving(false)
    rec.onend = () => setWaving(false)
    rec.start()
  }

  const visibleEntries = isolated && !online ? [] : entries
  const entryCount = visibleEntries.length
  const dayInc =
    visibleEntries
      .filter((e) => e.entry_type === 'income')
      .reduce((s, e) => s + e.amount_cents, 0) / 100
  const dayExp =
    visibleEntries
      .filter((e) => e.entry_type === 'expense')
      .reduce((s, e) => s + e.amount_cents, 0) / 100
  const dayNet = dayInc - dayExp
  const weekInc = series.reduce((s, d) => s + (d.income_yuan || 0), 0)
  const weekExp = series.reduce((s, d) => s + (d.expense_yuan || 0), 0)
  const maxWeekVal = Math.max(
    100,
    ...series.map((d) => Math.max(d.income_yuan || 0, d.expense_yuan || 0)),
  )
  const maxPrepQty = Math.max(
    1,
    ...(prep.suggestions || []).map((s) => Number(s.recommended_qty || 0)),
  )

  // 同步 entryCount 与日周报摘要到 canvasContext（供侧栏角标与对话上下文读取）
  useEffect(() => {
    const payload = {
      currentOwner: ownerUser,
      entryCount,
      dailySummary: { incomeYuan: dayInc, expenseYuan: dayExp, netYuan: dayNet },
      tomorrowWeather: weather,
      tomorrowWeekend: weekend,
    }
    const sig = JSON.stringify(payload)
    if (lastSyncSigRef.current !== sig) {
      lastSyncSigRef.current = sig
      change(payload)
    }
  }, [ownerUser, entryCount, dayInc, dayExp, dayNet, weather, weekend])

  return (
    <div className="txj18-desk">
      {/* 顶部 44px 轻量门店店招实拍横条 + 彩色图标 */}
      <div className="txj18-store-strip">
        <div className="txj18-store-thumb">
          <img src="/photos/txj-storefront.webp" alt="陶仙居黎黄陂路店招" width={56} height={30} />
          <span className="txj18-store-ai">AI辅助示意</span>
        </div>
        <span className="txj18-store-title">
          <KubaiIcon name="store" size={15} tone="coral" />
          <span>陶仙居 · 黎黄陂路直营店</span>
        </span>
        <span className="txj18-store-sub">口语流水拆笔 · 私有账本隔离</span>
        <span className="stretch" />
        <span className={`txj18-owner-pill ${isolated ? 'is-isolated' : ''}`}>
          {isolated ? '隔离测试账户（0越权）' : '陶老板私有账本'}
        </span>
        <button
          type="button"
          className="txj18-btn-line"
          style={{ height: 26, fontSize: 11.5 }}
          onClick={() => {
            setSandboxZero(false)
            setOwnerUser((u) => (u === 'owner_tao' ? 'owner_other' : 'owner_tao'))
          }}
        >
          {isolated ? '切回陶老板账本' : '验跨账号隔离'}
        </button>
      </div>

      {/* 单行紧凑模块切换与 0 起始沙盒重记工具栏 */}
      <div className="txj18-topbar">
        <div className="txj18-tabs" role="tablist" aria-label="语音记账与备料模块">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ledger'}
            className={`txj18-tab ${tab === 'ledger' ? 'is-active' : ''}`}
            onClick={() => setTab('ledger')}
          >
            <KubaiIcon name="clock" size={14} tone="amber" />
            <span>口语流水与日周报 ({entryCount})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'prep'}
            className={`txj18-tab ${tab === 'prep' ? 'is-active' : ''}`}
            onClick={() => setTab('prep')}
          >
            <KubaiIcon name="flame" size={14} tone="emerald" />
            <span>
              明日备料红黄绿灯 (
              {prep.suggestions?.filter((s) => s.traffic_light === 'red').length || 0} 急补)
            </span>
          </button>
        </div>
        <span className="stretch" />
        {sandboxZero ? (
          <button
            type="button"
            className="txj18-btn-line"
            style={{ height: 26, fontSize: 11.5 }}
            onClick={handleRestoreLedger}
          >
            <KubaiIcon name="rotate-ccw" size={12} tone="emerald" />
            <span>恢复默认账本</span>
          </button>
        ) : (
          <button
            type="button"
            className="txj18-btn-line"
            style={{ height: 26, fontSize: 11.5 }}
            title="将今日沙盒归零，自证 0 起始口语入账与报表核平闭环"
            onClick={handleClearTodaySandbox}
          >
            <KubaiIcon name="rotate-ccw" size={12} tone="neutral" />
            <span>清空今日沙盒重记</span>
          </button>
        )}
      </div>

      <div className="txj18-metrics">
        <div className="txj18-metric">
          <span>当日营收</span>
          <strong className="inc">¥{dayInc.toFixed(2)}</strong>
        </div>
        <div className="txj18-metric">
          <span>当日支出</span>
          <strong className="exp">¥{dayExp.toFixed(2)}</strong>
        </div>
        <div className="txj18-metric">
          <span>当日净收支</span>
          <strong className="net">¥{dayNet.toFixed(2)}</strong>
        </div>
        <div className="txj18-metric">
          <span>近7日总营收</span>
          <strong>¥{weekInc.toFixed(0)}</strong>
        </div>
        <div className="txj18-metric">
          <span>近7日净结余</span>
          <strong className="inc">¥{(weekInc - weekExp).toFixed(0)}</strong>
        </div>
      </div>

      <div className="txj18-voice-strip">
        <div className="txj18-voice-row">
          <button
            type="button"
            className="txj18-btn-line"
            style={{ height: 32 }}
            title="开启浏览器语音口述记账"
            onClick={startBrowserMic}
          >
            <KubaiIcon name="volume-1" size={14} tone="coral" />
            <span>语音口述</span>
          </button>
          {waving && (
            <div className="txj18-waveform" aria-label="语音声波解析中">
              {Array.from({ length: 20 }).map((_, i) => (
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
            placeholder="口语连说营收与进货：如「卖了42碗招牌鱼籽炸酱面，买五花肉花了两百五」"
          />
          <button
            type="button"
            className="txj18-btn-brand"
            style={{ height: 32 }}
            onClick={() => submitVoiceText()}
          >
            <span>拆笔入账 →</span>
          </button>
        </div>

        <div className="txj18-chip-scroll" aria-label="15条场景口语快输">
          {(showAllVoice ? VOICE_CASES_15 : VOICE_CASES_15.slice(0, 5)).map((vc) => (
            <button
              key={vc.id}
              type="button"
              className="txj18-sample-chip"
              title={vc.text}
              onClick={() => {
                setUtterance(vc.text)
                submitVoiceText(vc.text)
              }}
            >
              {vc.id} · {vc.label}
            </button>
          ))}
          <button
            type="button"
            className="txj18-sample-chip"
            aria-expanded={showAllVoice}
            onClick={() => setShowAllVoice((v) => !v)}
          >
            {showAllVoice ? '收起示例 ▴' : `展开全部 ${VOICE_CASES_15.length} 条 ▾`}
          </button>
        </div>
      </div>

      <div className="txj18-body">
        {tab === 'ledger' ? (
          <>
            <div className="txj18-subhead">
              <span>近 7 日营收（绿）与进货支出（红）逐日核平走势（悬停看当日净额）</span>
              <span>分项之和 === 报表总额</span>
            </div>
            <div className="txj18-week-bars">
              {series.slice(-7).map((d, idx, arr) => {
                const inc = Number(d.income_yuan || 0)
                const exp = Number(d.expense_yuan || 0)
                const net = inc - exp
                const ih = Math.max(3, Math.round((inc / maxWeekVal) * 72))
                const eh = Math.max(3, Math.round((exp / maxWeekVal) * 72))
                const edgeCls =
                  idx === 0 ? 'is-edge-left' : idx === arr.length - 1 ? 'is-edge-right' : ''
                return (
                  <div
                    key={d.date}
                    tabIndex={0}
                    className={`txj18-day-col ${edgeCls}`}
                    onMouseEnter={() => setHoveredDay(d.date)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onFocus={() => setHoveredDay(d.date)}
                    onBlur={() => setHoveredDay(null)}
                    onClick={() => setHoveredDay(hoveredDay === d.date ? null : d.date)}
                  >
                    {hoveredDay === d.date && (
                      <div className="txj18-day-popover" role="tooltip">
                        <div>
                          <b>{d.date.slice(5)}</b> · 净额{' '}
                          <b style={{ color: net >= 0 ? '#15803d' : '#a50d26' }}>
                            {net >= 0 ? '+' : ''}¥{net.toFixed(0)}
                          </b>
                        </div>
                        <div style={{ color: '#6e6e77' }}>
                          收 ¥{inc.toFixed(0)} / 支 ¥{exp.toFixed(0)}
                        </div>
                      </div>
                    )}
                    <div className="txj18-pair">
                      <div className="txj18-bar-inc" style={{ height: inc ? ih : 2 }} />
                      <div className="txj18-bar-exp" style={{ height: exp ? eh : 2 }} />
                    </div>
                    <small>{d.date.slice(5)}</small>
                  </div>
                )
              })}
            </div>

            <div className="txj18-subhead">
              <span>当日账本分录明细（{entryCount} 笔，支持单笔误记撤回）</span>
              <span>
                {sandboxZero ? '0 起始沙盒验证态' : online ? 'SQLite WAL 落盘' : '本机沙盒账本'}
              </span>
            </div>
            {entryCount === 0 ? (
              <div style={{ padding: '24px 14px', textAlign: 'center', color: '#6e6e77' }}>
                {isolated
                  ? `当前账户（${ownerUser}）名下为 0 笔账目 —— 陶老板私有账目已被 HMAC 账户门禁严格隔离。`
                  : '当前沙盒为 0 笔起始空态，点击上方任一场景口语芯片或输入语句即可实时拆笔核平。'}
              </div>
            ) : (
              <table className="txj18-table">
                <thead>
                  <tr>
                    <th>收支</th>
                    <th>分类</th>
                    <th>项目</th>
                    <th className="num">数量</th>
                    <th className="num">金额(元)</th>
                    <th className="num">纠错</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleEntries.slice(0, 16).map((e) => (
                    <tr key={e.id} className={flyIds.includes(e.id) ? 'txj18-fly-row' : ''}>
                      <td
                        style={{
                          color: e.entry_type === 'income' ? '#15803d' : '#a50d26',
                          fontWeight: 600,
                        }}
                      >
                        {e.entry_type === 'income' ? '营收' : '支出'}
                      </td>
                      <td>
                        <small>{e.category}</small>
                      </td>
                      <td>
                        <strong>{e.item_name}</strong>
                      </td>
                      <td className="num">
                        {e.quantity}
                        {e.unit}
                      </td>
                      <td className="num" style={{ fontWeight: 600 }}>
                        {e.entry_type === 'income' ? '+' : '-'}¥{(e.amount_cents / 100).toFixed(2)}
                      </td>
                      <td className="num">
                        <button
                          type="button"
                          className="txj18-btn-line"
                          style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
                          onClick={() => handleUndo(e.id)}
                        >
                          撤回
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        ) : (
          <>
            <div className="txj18-subhead">
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'nowrap' }}>
                <span>明日天气：</span>
                {['晴', '多云', '降温', '小雨', '大雨'].map((w) => (
                  <button
                    key={w}
                    type="button"
                    className={`txj18-btn-line ${weather === w ? 'is-picked' : ''}`}
                    style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
                    onClick={() => setWeather(w)}
                  >
                    {w}
                  </button>
                ))}
                <button
                  type="button"
                  className={`txj18-btn-line ${weekend ? 'is-picked' : ''}`}
                  style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
                  onClick={() => setWeekend((v) => !v)}
                >
                  {weekend ? '✓ 周末 (+18%)' : '工作日'}
                </button>
              </div>
              <button
                type="button"
                className="txj18-btn-brand"
                style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                disabled={!prep.shopping_list_text}
                onClick={async () => {
                  await navigator.clipboard.writeText(prep.shopping_list_text)
                  setCopiedList(true)
                  pushToast('已复制明日菜场采购清单')
                  setTimeout(() => setCopiedList(false), 1800)
                }}
              >
                {copiedList ? '✓ 已复制' : '复制采购单'}
              </button>
            </div>

            <div
              style={{
                padding: '8px 14px',
                borderBottom: '1px solid var(--line)',
                color: '#52525b',
                fontSize: 12,
              }}
            >
              测算依据：{prep.weather_reason}
              {weekend
                ? '；叠加周末街区客流系数 ×1.18 与 5% 安全余量。'
                : '；按工作日系数 ×1.00 与 5% 安全余量。'}
            </div>

            {(prep.suggestions || []).length === 0 ? (
              <div style={{ padding: '24px 14px', textAlign: 'center', color: '#6e6e77' }}>
                隔离测试账户无历史销量数据，无法跨账户推算陶老板备料清单。
              </div>
            ) : (
              (prep.suggestions || []).map((s) => {
                const light = s.traffic_light || 'amber'
                const label = s.light_label || '建议备货'
                return (
                  <div key={s.ingredient} className="txj18-prep-row">
                    <div className="txj18-prep-top">
                      <div>
                        <strong>{s.ingredient}</strong>
                        <small style={{ marginLeft: 8 }}>
                          明日总需 <b>{s.recommended_qty}</b> {s.unit} · 冰柜现余{' '}
                          {s.current_stock_qty} {s.unit}
                        </small>
                      </div>
                      <span className={`txj18-light ${light}`}>
                        {label}
                        {s.shortage_qty > 0 ? ` · 需补 ${s.shortage_qty}${s.unit}` : ' · 免采'}
                      </span>
                    </div>
                    <div className="txj18-track">
                      <div
                        className={`txj18-fill ${light}`}
                        style={{
                          width: `${Math.min(100, Math.round((s.recommended_qty / maxPrepQty) * 100))}%`,
                        }}
                      />
                    </div>
                    <small>{s.reason}</small>
                  </div>
                )
              })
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
