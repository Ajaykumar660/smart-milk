import { dbGetAll, dbAdd, dbClear } from '../db/database'
import { settingsQueries } from '../db/queries'
import { STORES } from '../db/schema'
import type { AIMessage } from '../types'
import { reportService } from './reportService'
import { customerService } from './customerService'
import { attendanceService } from './attendanceService'
import { getCurrentDate } from '../utils/calculations'

function detectTelugu(text: string): boolean {
  if (/[\u0C00-\u0C7F]/.test(text)) return true
  const romanized = /\b(paalu|palu|eeroju|eroju|nela|bakayi|baki|dabbulu|laabham|labham|karchu|vyaparam|ela|enta|entha|evaru|kavalante|cheppandi|rythu|vyavasayam)\b/i
  return romanized.test(text)
}

// ─── Business Data Answers (Real Database Queries) ────────────────────────────
async function answerBusinessQuery(q: string, isTe: boolean): Promise<string | null> {
  const lower = q.toLowerCase()

  // 1. Today's milk delivered
  if (
    (lower.includes('today') && (lower.includes('milk') || lower.includes('deliver') || lower.includes('litre'))) ||
    /ఈ\s*రోజు.*పాలు|eeroju.*paalu|eroju.*palu|ఎంత\s*పాలు/i.test(q)
  ) {
    const stats = await reportService.getDashboardStats()
    if (isTe) {
      return `🥛 **ఈ రోజు పాలు డెలివరీ వివరాలు:**\n• పోసిన పాలు: **${stats.todayMilkDelivered} లీటర్లు**\n• హాజరైన కస్టమర్లు: **${stats.todayPresent}**\n• గైర్హాజరైన కస్టమర్లు: **${stats.todayAbsent}**\n• ఈ రోజు ఆదాయం: **₹${stats.todayIncome.toFixed(2)}**`
    }
    return `🥛 **Today's Milk Delivery Summary:**\n• Milk delivered: **${stats.todayMilkDelivered} litres**\n• Present customers: **${stats.todayPresent}**\n• Absent customers: **${stats.todayAbsent}**\n• Today's income: **₹${stats.todayIncome.toFixed(2)}**`
  }

  // 2. Absent customers today
  if (
    lower.includes('absent') ||
    /గైర్హాజరు|రాలేదు|ఎంత\s*మంది.*లేరు|పాలు\s*తీసుకోలేదు/i.test(q)
  ) {
    const today = getCurrentDate()
    const [stats, deliveries, customers] = await Promise.all([
      reportService.getDashboardStats(),
      attendanceService.getByDate(today),
      customerService.getAll(),
    ])
    const customerMap = new Map(customers.map(c => [c.id, c.name]))
    const absentNames = deliveries
      .filter(d => !d.isPresent)
      .map(d => customerMap.get(d.customerId) || 'Unknown')
    if (isTe) {
      return absentNames.length > 0
        ? `ఈ రోజు **${stats.todayAbsent} మంది కస్టమర్లు** గైర్హాజరు (Absent):\n${absentNames.map(n => `• ${n}`).join('\n')}`
        : `ఈ రోజు గైర్హాజరైన కస్టమర్లు ఎవరూ లేరు (0 absent).`
    }
    return absentNames.length > 0
      ? `**${stats.todayAbsent} customers** were absent today:\n${absentNames.map(n => `• ${n}`).join('\n')}`
      : `**0 customers** are marked absent today.`
  }

  // 3. Pending payments / who owes money
  if (
    lower.includes('pending') ||
    lower.includes('owe') ||
    (lower.includes('due') && !lower.includes('today')) ||
    lower.includes('should customers pay') ||
    /బకాయి|బాకీ|కట్టాలి|ఇవ్వాలి|పెండింగ్/i.test(q)
  ) {
    const pending = await reportService.getPendingCustomers()
    if (pending.length === 0) {
      return isTe
        ? '✅ శుభవార్త! కస్టమర్ల వద్ద ఎలాంటి బకాయిలు లేవు. అందరూ చెల్లించారు.'
        : '✅ Great news! All customers have cleared their payments. No pending dues.'
    }
    const total = pending.reduce((s: number, p: any) => s + p.pendingBalance, 0)
    const lines = pending.slice(0, 8).map((p: any) => `• ${p.customer.name}: **₹${p.pendingBalance.toFixed(2)}**`)
    if (isTe) {
      return `💰 **${pending.length} మంది కస్టమర్ల వద్ద మొత్తం ₹${total.toFixed(2)} బకాయి ఉంది:**\n${lines.join('\n')}${pending.length > 8 ? `\n...మరియు ${pending.length - 8} మంది.` : ''}`
    }
    return `💰 **${pending.length} customers** have pending payments totalling **₹${total.toFixed(2)}**:\n${lines.join('\n')}${pending.length > 8 ? `\n...and ${pending.length - 8} more.` : ''}`
  }

  // 4. This month's total delivery amount / income
  if (
    lower.includes('monthly') ||
    (lower.includes('month') && (lower.includes('income') || lower.includes('delivery') || lower.includes('amount') || lower.includes('pay') || lower.includes('total'))) ||
    /ఈ\s*నెల|నెల\s*ఆదాయం|నెల\s*మొత్తం|nela/i.test(q)
  ) {
    const stats = await reportService.getDashboardStats()
    if (isTe) {
      return `📊 **ఈ నెల వ్యాపార వివరాలు:**\n• ఈ నెల మొత్తం డెలివరీ మొత్తం: **₹${stats.monthlyIncome.toFixed(2)}**\n• ఇప్పటివరకు వసూలైన చెల్లింపులు: **₹${stats.totalPaymentsReceived.toFixed(2)}**\n• ఇంకా రావలసిన బకాయి: **₹${stats.pendingPayments.toFixed(2)}**`
    }
    return `📊 **Monthly Business Summary:**\n• This month's total delivery amount: **₹${stats.monthlyIncome.toFixed(2)}**\n• Total payments received: **₹${stats.totalPaymentsReceived.toFixed(2)}**\n• Total pending balance: **₹${stats.pendingPayments.toFixed(2)}**`
  }

  // 5. Customer count / list
  if (
    (lower.includes('customer') && (lower.includes('how many') || lower.includes('total') || lower.includes('count') || lower.includes('list'))) ||
    /ఎంత\s*మంది\s*కస్టమర్|కస్టమర్లు\s*ఎంత/i.test(q)
  ) {
    const stats = await reportService.getDashboardStats()
    if (isTe) {
      return `👥 మీ వద్ద మొత్తం **${stats.totalCustomers} మంది కస్టమర్లు** ఉన్నారు. అందులో **${stats.activeCustomers} మంది** ప్రస్తుతం యాక్టివ్‌గా ఉన్నారు.`
    }
    return `👥 You have **${stats.totalCustomers} customers** in total. **${stats.activeCustomers}** are currently active.`
  }

  // 6. General business income / revenue
  if (
    lower.includes('income') || lower.includes('earnings') || lower.includes('revenue') ||
    /ఆదాయం|డబ్బులు/i.test(q)
  ) {
    const stats = await reportService.getDashboardStats()
    if (isTe) {
      return `💰 **వ్యాపార ఆదాయ వివరాలు:**\n• ఈ రోజు ఆదాయం: **₹${stats.todayIncome.toFixed(2)}**\n• ఈ నెల డెలివరీ మొత్తం: **₹${stats.monthlyIncome.toFixed(2)}**\n• వసూలైన మొత్తం: **₹${stats.totalPaymentsReceived.toFixed(2)}**\n• రావలసిన బకాయి: **₹${stats.pendingPayments.toFixed(2)}**`
    }
    return `💰 **Business Summary:**\n• Today's income: **₹${stats.todayIncome.toFixed(2)}**\n• This month's delivery amount: **₹${stats.monthlyIncome.toFixed(2)}**\n• Total payments received: **₹${stats.totalPaymentsReceived.toFixed(2)}**\n• Pending balance: **₹${stats.pendingPayments.toFixed(2)}**`
  }

  // 7. Customer-specific lookup by name
  const customers = await customerService.getAll()
  const matched = customers.find(c => c.name.trim().length >= 3 && lower.includes(c.name.toLowerCase()))
  if (matched) {
    const summary = await reportService.getCustomerSummary(matched.id)
    if (isTe) {
      return `👤 **${matched.name}** వివరాలు:\n• రోజువారీ పాలు: **${matched.dailyQuantity}L** (₹${matched.pricePerLitre}/L = ₹${matched.dailyCost}/రోజు)\n• ఈ నెల హాజరు: **${summary.totalDeliveryDays} రోజులు** (${summary.totalLitres}L)\n• ఈ నెల బిల్లు: **₹${summary.totalDeliveryAmount.toFixed(2)}**\n• మొత్తం బకాయి: **₹${summary.overallPending.toFixed(2)}**`
    }
    return `👤 **${matched.name}** Summary:\n• Daily Milk: **${matched.dailyQuantity}L** @ ₹${matched.pricePerLitre}/L = ₹${matched.dailyCost}/day\n• This month present: **${summary.totalDeliveryDays} days** (${summary.totalLitres}L)\n• This month amount: **₹${summary.totalDeliveryAmount.toFixed(2)}**\n• Overall pending balance: **₹${summary.overallPending.toFixed(2)}**`
  }

  return null
}

// ─── Offline Bilingual Knowledge Base (English + Telugu) ───────────────────────
interface KBEntry {
  q: RegExp[]
  en: string
  te: string
}

const KB: KBEntry[] = [
  {
    q: [/profit|లాభం|laabham/i],
    en: `**What is Profit?**\n\nProfit is the money you keep after paying all your costs.\n\n**Formula:**\nProfit = Total Income - Total Expenses\n\n**Step-by-Step Example:**\n1. You sell milk for ₹12,000 in a month.\n2. You spend ₹8,000 on buying milk and ₹1,000 on fuel/travel (Total expense = ₹9,000).\n3. Profit = ₹12,000 - ₹9,000 = **₹3,000**.`,
    te: `**లాభం (Profit) అంటే ఏమిటి?**\n\nమీ మొత్తం ఆదాయం నుండి ఖర్చులు తీసివేసిన తర్వాత మిగిలే డబ్బును లాభం అంటారు.\n\n**సూత్రం:**\nలాభం = మొత్తం ఆదాయం - మొత్తం ఖర్చులు\n\n**ఉదాహరణ:**\n1. మీరు నెలలో ₹12,000 విలువైన పాలు అమ్మారు.\n2. పాలు కొనుగోలుకు ₹8,000, పెట్రోల్ ఖర్చు ₹1,000 అయింది (మొత్తం ఖర్చు = ₹9,000).\n3. మీ లాభం = ₹12,000 - ₹9,000 = **₹3,000**.`,
  },
  {
    q: [/percentage|శాతం|percent/i],
    en: `**How to Calculate Percentage (%)**\n\nPercentage means "out of 100".\n\n**Formula:**\nPercentage = (Part ÷ Total) × 100\n\n**Step-by-Step Example:**\n1. Suppose you have 20 customers and 18 took milk today.\n2. Divide 18 by 20 = 0.9\n3. Multiply by 100 = **90%** attendance!`,
    te: `**శాతం (Percentage) ఎలా లెక్కించాలి?**\n\nశాతం అంటే 100కి ఎంత అని అర్థం.\n\n**సూత్రం:**\nశాతం = (భాగం ÷ మొత్తం) × 100\n\n**ఉదాహరణ:**\n1. మీ వద్ద 20 మంది కస్టమర్లు ఉన్నారు, ఈ రోజు 18 మంది పాలు తీసుకున్నారు.\n2. 18 ÷ 20 = 0.9\n3. 0.9 × 100 = **90%** హాజరు!`,
  },
  {
    q: [/save money|money saving|పొదుపు|ఆదా|savings/i],
    en: `**How to Save Money Step-by-Step 💰**\n\n1. **Write down every expense** — Small daily expenses add up fast.\n2. **Save first, spend later** — Keep aside 10–20% of daily income immediately.\n3. **Collect customer dues on time** — Don't let unpaid bills pile up.\n4. **Avoid wastage** — Track exact daily milk quantities.\n5. **Keep emergency fund** — Save at least 3 months of expenses in a bank account.`,
    te: `**డబ్బు ఎలా పొదుపు చేయాలి? 💰**\n\n1. **ప్రతి ఖర్చు రాయండి** — చిన్న ఖర్చులు కూడా నెల చివరికి పెద్ద మొత్తమవుతాయి.\n2. **ముందు పొదుపు చేయండి** — రోజూ వచ్చిన ఆదాయంలో కనీసం 10–20% పక్కన పెట్టండి.\n3. **బకాయిలు సమయానికి వసూలు చేయండి** — నెలవారీ బిల్లులు ఆలస్యం చేయవద్దు.\n4. **వృధా తగ్గించండి** — కస్టమర్ల సంఖ్యకు తగినట్లే పాలు తీసుకోండి.\n5. **అత్యవసర నిధి** — కనీసం 3 నెలల ఖర్చులకు సరిపడా డబ్బు బ్యాంకులో ఉంచండి.`,
  },
  {
    q: [/start.*business|business.*start|వ్యాపారం.*ప్రారంభ|small business/i],
    en: `**How to Start a Small Business 🚀**\n\n1. **Pick what people need daily** (milk, groceries, vegetables, tailoring).\n2. **Start small** with your existing savings — avoid heavy loans early.\n3. **Check costs and selling price** before starting.\n4. **Serve 5–10 regular customers first** and focus on quality and punctuality.\n5. **Maintain daily records** using this app so you never lose track of money.`,
    te: `**చిన్న వ్యాపారం ఎలా ప్రారంభించాలి? 🚀**\n\n1. **రోజువారీ అవసరం ఉన్న పనిని ఎంచుకోండి** (పాలు, కూరగాయలు, కిరాణా).\n2. **తక్కువ పెట్టుబడితో మొదలుపెట్టండి** — ప్రారంభంలో పెద్ద అప్పులు చేయకండి.\n3. **ఖర్చు మరియు అమ్మకపు ధర** ముందుగానే లెక్కించండి.\n4. **మొదట 5–10 మంది కస్టమర్లకు** మంచి నాణ్యతతో సమయానికి సేవ అందించండి.\n5. **రోజువారీ లెక్కలు** ఈ యాప్‌లో క్రమం తప్పకుండా రాయండి.`,
  },
  {
    q: [/improve.*milk|milk business|పాల వ్యాపారం/i],
    en: `**How to Improve Your Milk Business 🥛**\n\n1. **Fixed delivery time** — Deliver before 7 AM consistently.\n2. **Pure quality** — Fresh, clean milk brings word-of-mouth referrals.\n3. **Digital attendance & billing** — Mark Present/Absent daily in this app.\n4. **Monthly bill reminders** — Share clear totals (Present days × Cost) on the 1st of every month.\n5. **Add side products** — Offer curd, buttermilk, ghee, or paneer to existing customers.`,
    te: `**పాల వ్యాపారాన్ని ఎలా అభివృద్ధి చేయాలి? 🥛**\n\n1. **సమయపాలన** — ప్రతి రోజు ఉదయం ఒకే సమయానికి పాలు అందించండి.\n2. **నాణ్యత** — స్వచ్ఛమైన పాలు అందిస్తే కస్టమర్లు ఇతరులకు కూడా చెప్తారు.\n3. **డిజిటల్ లెక్కలు** — ఈ యాప్‌లో రోజూ హాజరు మరియు చెల్లింపులు నమోదు చేయండి.\n4. **నెలవారీ బిల్లు** — ప్రతి నెల 1వ తేదీన ఖచ్చితమైన బిల్లు చెప్పండి.\n5. **అదనపు ఉత్పత్తులు** — పెరుగు, మజ్జిగ, నెయ్యి కూడా అమ్మితే ఆదాయం పెరుగుతుంది.`,
  },
  {
    q: [/daily accounts|account.*maintain|ledger|రోజువారీ లెక్కలు|ఖాతా/i],
    en: `**How to Maintain Daily Accounts 📒**\n\n1. **Morning:** Mark every customer Present or Absent in the Attendance screen.\n2. **Evening:** Record any cash/UPI payments received in the Payments screen.\n3. **Weekly:** Check the Pending Payments list.\n4. **Month-End:** Export the Excel Report and take a JSON Backup in Settings.`,
    te: `**రోజువారీ లెక్కలు ఎలా నిర్వహించాలి? 📒**\n\n1. **ఉదయం:** Attendance పేజీలో ప్రతి కస్టమర్‌కు Present లేదా Absent గుర్తించండి.\n2. **సాయంత్రం:** వచ్చిన నగదు లేదా UPI చెల్లింపులను Payments పేజీలో నమోదు చేయండి.\n3. **వారానికోసారి:** Pending జాబితాను పరిశీలించండి.\n4. **నెల చివరలో:** Excel ఎక్స్‌పోర్ట్ చేసి, Settings లో బ్యాకప్ తీసుకోండి.`,
  },
  {
    q: [/computer|కంప్యూటర్|tech basics/i],
    en: `**Basic Computer Knowledge 💻**\n\n1. **Hardware vs Software:** Monitor/keyboard are hardware; apps like Browser or this Milk App are software.\n2. **Files & Folders:** Documents, Excel sheets, and backups are saved as files inside folders (like Downloads).\n3. **Browser:** Chrome or Edge opens websites and web apps (PWAs).\n4. **Backup:** Always keep a copy of important files safely so data is never lost.`,
    te: `**కంప్యూటర్ ప్రాథమిక జ్ఞానం 💻**\n\n1. **హార్డ్‌వేర్ & సాఫ్ట్‌వేర్:** మనం తాకగలిగే భాగాలు (కీబోర్డ్, స్క్రీన్) హార్డ్‌వేర్; యాప్స్ మరియు ప్రోగ్రామ్స్ సాఫ్ట్‌వేర్.\n2. **ఫైల్స్ & ఫోల్డర్లు:** ఎక్సెల్ షీట్లు, బ్యాకప్ ఫైల్స్ అన్నీ Downloads వంటి ఫోల్డర్లలో సేవ్ అవుతాయి.\n3. **బ్రౌజర్:** Chrome ద్వారా వెబ్‌సైట్లు మరియు ఈ యాప్‌ను వాడవచ్చు.\n4. **బ్యాకప్:** ముఖ్యమైన డేటా ఎప్పటికప్పుడు బ్యాకప్ తీసుకోవాలి.`,
  },
  {
    q: [/farming|agriculture|వ్యవసాయం|పంట|crop|dairy/i],
    en: `**Farming & Dairy Suggestions 🌾**\n\n1. **Test soil every 2 years** to save money on unnecessary fertilizers.\n2. **Grow green fodder** (Napier grass / maize) to improve cow/buffalo milk yield naturally.\n3. **Provide clean drinking water** to cattle 3–4 times a day for better milk production.\n4. **Use drip irrigation** to save water and increase crop yield.`,
    te: `**వ్యవసాయం & పాడి సూచనలు 🌾**\n\n1. **భూసార పరీక్ష** చేయించడం ద్వారా అనవసరపు ఎరువుల ఖర్చు తగ్గుతుంది.\n2. **పచ్చి మేత** (నేపియర్ గడ్డి, మొక్కజొన్న) వేస్తే పాల దిగుబడి పెరుగుతుంది.\n3. పశువులకు **శుభ్రమైన తాగునీరు** రోజుకు 3–4 సార్లు ఇవ్వండి.\n4. **బిందు సేద్యం (Drip irrigation)** ద్వారా తక్కువ నీటితో ఎక్కువ దిగుబడి సాధించవచ్చు.`,
  },
  {
    q: [/government scheme|yojana|పథకం|subsidy|loan/i],
    en: `**Useful Government Schemes 🏛️**\n\n1. **PM Mudra Yojana:** Loans up to ₹10 lakh without collateral for small businesses.\n2. **PM-KISAN:** ₹6,000 per year support for eligible farmers.\n3. **Kisan Credit Card (KCC):** Low-interest loans for agriculture and dairy farmers.\n4. **NABARD Dairy Entrepreneurship Scheme:** Financial support for dairy units.\n\n*Tip:* Visit your nearest bank or Gram Sachivalayam / MeeSeva for official application forms.`,
    te: `**ఉపయోగకరమైన ప్రభుత్వ పథకాలు 🏛️**\n\n1. **పీఎం ముద్రా యోజన:** చిన్న వ్యాపారాలకు గ్యారంటీ లేకుండా ₹10 లక్షల వరకు రుణం.\n2. **పీఎం-కిసాన్:** అర్హులైన రైతులకు ఏడాదికి ₹6,000 ఆర్థిక సహాయం.\n3. **కిసాన్ క్రెడిట్ కార్డ్ (KCC):** వ్యవసాయం మరియు పాడి రైతులకు తక్కువ వడ్డీ రుణాలు.\n4. **నాబార్డ్ డైరీ పథకం:** పాడి పరిశ్రమకు సబ్సిడీ సహాయం.\n\n*సూచన:* పూర్తి వివరాల కోసం మీ దగ్గరలోని బ్యాంక్ లేదా గ్రామ సచివాలయాన్ని సంప్రదించండి.`,
  },
  {
    q: [/interest|వడ్డీ/i],
    en: `**How to Calculate Simple Interest 🧮**\n\n**Formula:** Interest = (Principal × Rate × Time) ÷ 100\n\n**Example:** ₹10,000 borrowed at 12% per year for 1 year:\n= (10,000 × 12 × 1) ÷ 100 = **₹1,200** interest.`,
    te: `**వడ్డీ ఎలా లెక్కించాలి? 🧮**\n\n**సూత్రం:** వడ్డీ = (అసలు × వడ్డీ రేటు × సమయం) ÷ 100\n\n**ఉదాహరణ:** ₹10,000 అప్పుకు ఏడాదికి 12% వడ్డీ చొప్పున 1 ఏడాదికి:\n= (10,000 × 12 × 1) ÷ 100 = **₹1,200** వడ్డీ.`,
  },
]

function localAnswer(query: string, isTe: boolean): string | null {
  for (const entry of KB) {
    if (entry.q.some(r => r.test(query))) {
      return isTe ? entry.te : entry.en
    }
  }
  return null
}

// ─── Ollama API call (Local LLM) ──────────────────────────────────────────────
async function callOllama(url: string, model: string, messages: { role: string; content: string }[]): Promise<string> {
  const cleanUrl = url.replace(/\/+$/, '')
  const resp = await fetch(`${cleanUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: false }),
  })
  if (!resp.ok) throw new Error(`Ollama error (${resp.status}): ${resp.statusText}`)
  const data = await resp.json()
  return data.message?.content || 'No response from local Ollama model.'
}

// ─── OpenAI-compatible API call (Online) ──────────────────────────────────────
async function callOpenAI(endpoint: string, apiKey: string, model: string, messages: { role: string; content: string }[]): Promise<string> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Device is offline. Online AI APIs require an active internet connection.')
  }
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages }),
  })
  if (!resp.ok) throw new Error(`API error ${resp.status}: ${resp.statusText}`)
  const data = await resp.json()
  return data.choices?.[0]?.message?.content || 'No response.'
}

export const aiService = {
  async getHistory(): Promise<AIMessage[]> {
    const msgs = await dbGetAll<AIMessage>(STORES.AI_MESSAGES)
    return msgs.sort((a, b) => a.timestamp.localeCompare(b.timestamp)).slice(-50)
  },

  async saveMessage(msg: AIMessage): Promise<void> {
    await dbAdd(STORES.AI_MESSAGES, msg)
  },

  async clearHistory(): Promise<void> {
    await dbClear(STORES.AI_MESSAGES)
  },

  async getSettings(): Promise<Record<string, string>> {
    const all = await settingsQueries.getAll()
    const map: Record<string, string> = {}
    all.forEach(s => { map[s.key] = s.value })
    return map
  },

  async chat(userMessage: string, history: AIMessage[]): Promise<string> {
    const isTe = detectTelugu(userMessage)

    // 1. Real database business queries (always works 100% offline)
    const businessAnswer = await answerBusinessQuery(userMessage, isTe)
    if (businessAnswer) return businessAnswer

    // 2. Built-in bilingual offline knowledge base
    const kbAnswer = localAnswer(userMessage, isTe)
    if (kbAnswer) return kbAnswer

    // 3. Optional local LLM (Ollama) or online AI API
    const settings = await this.getSettings()
    const aiMode = settings.aiMode || 'none'

    const systemPrompt = `You are a friendly, helpful AI assistant for a small milk delivery business in India. Respond in ${isTe ? 'simple Telugu' : 'simple English'} (matching the user's language). Give simple, step-by-step explanations.`
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.slice(-6).map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: userMessage },
    ]

    if (aiMode === 'ollama') {
      const ollamaUrl = settings.ollamaUrl || 'http://localhost:11434'
      const model = settings.aiModel || 'llama3'
      return callOllama(ollamaUrl, model, messages)
    }

    if (aiMode === 'openai' && settings.apiKey) {
      return callOpenAI('https://api.openai.com/v1/chat/completions', settings.apiKey, settings.aiModel || 'gpt-4o-mini', messages)
    }

    if (aiMode === 'gemini' && settings.apiKey) {
      return callOpenAI('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', settings.apiKey, settings.aiModel || 'gemini-2.0-flash', messages)
    }

    if (aiMode === 'custom' && settings.apiKey && settings.ollamaUrl) {
      return callOpenAI(settings.ollamaUrl, settings.apiKey, settings.aiModel || 'mistral', messages)
    }

    // 4. Honest offline / unconfigured explanation
    if (isTe) {
      return `మీరు అడిగిన ప్రశ్నకు సమాధానం ఇవ్వడానికి **లోకల్ AI మోడల్ (Ollama)** లేదా **ఇంటర్నెట్ ఆధారిత AI API** అవసరం.\n\n**ఇంటర్నెట్ లేకుండా నేను చేయగలిగేవి:**\n• ఈ రోజు పాలు ఎంత పోసాము? / ఎవరు రాలేదు?\n• ఈ నెల ఆదాయం ఎంత? / ఎవరు బకాయి ఉన్నారు?\n• లాభం, శాతం, వడ్డీ, డబ్బు పొదుపు, వ్యవసాయం, ప్రభుత్వ పథకాల గురించి చెప్పగలను.\n\n⚙️ **Settings → AI** లో Ollama (ఉచిత లోకల్ మోడల్) లేదా API కీని సెట్ చేసుకోవచ్చు.`
    }

    return `Advanced open-ended AI answers require either a **downloaded local model (Ollama)** on your computer or an **internet-connected AI service** configured in Settings.\n\n**What always works 100% offline right now:**\n• Real database questions: *"How much milk was delivered today?"*, *"Who has pending payments?"*, *"How many customers were absent?"*, *"What is this month's total delivery amount?"*\n• Built-in guides: *Profit, Percentage, Saving Money, Starting a Business, Daily Accounts, Farming, Government Schemes, Basic Computer Knowledge*.\n\nGo to **Settings → AI** to connect Ollama (free offline local LLM) or an optional online API key.`
  },
}
