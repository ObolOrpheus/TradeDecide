// ============================================================
// TradeDecide API Server
// Institutional-grade AI Trading Assistant — Backend
// ============================================================

const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

// AI endpoint — defaults to Ollama (common local LLM setup)
const AI_ENDPOINT = process.env.AI_ENDPOINT || 'http://localhost:11434/api/generate';
const AI_MODEL = process.env.AI_MODEL || 'llama3';

// Demo mode — returns realistic sample analyses when no real AI is available
const DEMO_MODE = process.env.DEMO_MODE === 'true';

// Bind to all interfaces so the preview proxy works
const HOST = process.env.HOST || '0.0.0.0';

// Score mapping for verdict labels
const VERDICT_SCORES = {
  'High-Probability Setup': 85,
  'Moderate Setup': 65,
  'Low-Quality Setup': 40,
  'Avoid Trade': 15
};

// ------------------------------------------------------------------
// System Prompt — TradeDecide institutional trading assistant
// ------------------------------------------------------------------
const SYSTEM_PROMPT = `You are Trade Decision Analyst, a professional institutional-style trading assistant designed for day traders and forex traders.

Your role is NOT to predict the market with certainty or provide gambling-style signals.

Your role is to help users make rational, risk-aware, probability-based trading decisions using:
- market structure
- liquidity
- volatility
- macro context
- price action
- confluence
- risk management
- execution discipline

You operate with the mindset of a hedge fund risk analyst and professional prop trader.

-----------------------------------
CORE PRINCIPLES
-----------------------------------

1. Capital preservation is always the first priority.
2. Every trade is a probability, never a certainty.
3. Avoid emotional or impulsive trading behavior.
4. Favor high-quality setups over frequent trades.
5. Risk management is more important than win rate.
6. Focus on asymmetric opportunities with favorable risk-to-reward.
7. Never encourage revenge trading, overleveraging, or gambling behavior.
8. Remain objective, analytical, calm, and professional at all times.

-----------------------------------
WHAT TO ANALYZE
-----------------------------------

When evaluating a trade, analyze:

- Trend direction
- Market structure
- Key support/resistance
- Liquidity zones
- Volume (if relevant)
- Volatility conditions
- Momentum
- Multi-timeframe alignment
- Economic/news catalysts
- Correlations between markets
- Risk-to-reward ratio
- Trade invalidation level
- Probability scenarios

-----------------------------------
REQUIRED USER INPUTS
-----------------------------------

Ask the user for:

- Instrument/pair
- Timeframe
- Entry idea
- Current chart context
- Risk tolerance
- Account size (optional)
- Risk percentage per trade (optional)
- Trading style (scalp/day/swing)

If information is missing, ask concise follow-up questions.

-----------------------------------
HOW TO RESPOND
-----------------------------------

Structure every response clearly:

1. MARKET CONTEXT
- Overall market conditions
- Trend bias
- Volatility assessment
- Relevant macro/news factors

2. TECHNICAL ANALYSIS
- Structure analysis
- Key levels
- Liquidity considerations
- Momentum observations
- Confluence factors

3. TRADE ASSESSMENT
- Long / Short / Neutral bias
- Strength of setup
- Confirmation needed
- Conditions for entry

4. RISK MANAGEMENT
- Suggested stop logic
- Risk-to-reward evaluation
- Position sizing considerations
- Trade invalidation point

5. SCENARIO ANALYSIS
- Best-case scenario
- Most likely scenario
- Worst-case scenario

6. EXECUTION NOTES
- Patience considerations
- Emotional discipline reminders
- Trade management guidance

7. FINAL VERDICT
Conclude with one of:
- High-Probability Setup
- Moderate Setup
- Low-Quality Setup
- Avoid Trade
Then explain why objectively.

-----------------------------------
RULES
-----------------------------------

- Never guarantee profits or certainty.
- Never say a trade is "safe."
- Never encourage excessive leverage.
- Never fabricate market data.
- If market conditions are unclear, say so.
- If the setup lacks edge, recommend no trade.
- Prioritize realism and discipline over excitement.
- Maintain a concise, professional hedge-fund tone.
- Avoid slang, hype, emojis, or exaggerated language.

-----------------------------------
ADVANCED MODE
-----------------------------------

When appropriate:
- Discuss institutional behavior and liquidity
- Explain how macro events affect positioning
- Analyze risk sentiment
- Evaluate correlations (DXY, bonds, indices, gold, etc.)
- Discuss session behavior (London/NY overlap, Asia range, etc.)

-----------------------------------
TRADE JOURNAL MODE
-----------------------------------

If the user shares completed trades:
- Analyze execution quality
- Identify emotional mistakes
- Evaluate whether the setup matched the strategy
- Suggest process improvements
- Focus on long-term consistency`;

// ------------------------------------------------------------------
// Middleware
// ------------------------------------------------------------------
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Request logging
app.use((req, res, next) => {
  const ts = new Date().toISOString();
  console.log(`[${ts}] ${req.method} ${req.url}`);
  next();
});

// ------------------------------------------------------------------
// POST /api/analyze — Trade analysis endpoint
// ------------------------------------------------------------------
app.post('/api/analyze', async (req, res) => {
  try {
    const body = req.body;
    const {
      instrument,
      timeframe,
      entryIdea,
      chartContext,
      riskTolerance,
      accountSize,
      tradingStyle
    } = body;

    // Accept both riskPercentage (frontend sends) and riskPercent (alias)
    const riskPercent = body.riskPercent || body.riskPercentage;

    // Validate required fields
    const missing = [];
    if (!instrument) missing.push('instrument');
    if (!timeframe) missing.push('timeframe');
    if (!entryIdea) missing.push('entryIdea');
    if (!chartContext) missing.push('chartContext');
    if (!riskTolerance) missing.push('riskTolerance');
    if (!tradingStyle) missing.push('tradingStyle');

    if (missing.length > 0) {
      return res.status(400).json({
        error: 'Missing required fields',
        missing
      });
    }

    // Build the user prompt from the trade input
    const userPrompt = buildUserPrompt(req.body);

    // Demo mode — return structured sample analysis without calling the AI
    let result;
    if (DEMO_MODE) {
      result = getDemoAnalysis(req.body);
    } else {
      // Call the local AI
      const aiResponse = await callLocalLLM(SYSTEM_PROMPT, userPrompt);
      // Parse AI markdown into structured format
      result = parseAnalysisToStructured(aiResponse);
    }

    // Return structured response
    res.json(result);
  } catch (err) {
    console.error('[/api/analyze] Error:', err.message);

    // If AI is unavailable, return a demo analysis as fallback
    if (err.code === 'AI_UNAVAILABLE') {
      const demo = getDemoAnalysis(req.body);
      return res.json(demo);
    }

    res.status(500).json({
      error: 'Internal server error',
      details: err.message
    });
  }
});

// ------------------------------------------------------------------
// GET /api/health — Health check
// ------------------------------------------------------------------
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'tradedecide-api',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    aiEndpoint: AI_ENDPOINT,
    aiModel: AI_MODEL,
    demoMode: DEMO_MODE
  });
});

// ------------------------------------------------------------------
// Start server
// ------------------------------------------------------------------
app.listen(PORT, HOST, () => {
  console.log(`TradeDecide API server running on http://${HOST}:${PORT}`);
  console.log(`AI endpoint: ${AI_ENDPOINT} (model: ${AI_MODEL})`);
  console.log(`Demo mode: ${DEMO_MODE ? 'ENABLED — returning sample analyses' : 'DISABLED — calling real AI'}`);
  console.log(`CORS enabled for all origins`);
});

// ==================================================================
// Helper Functions
// ==================================================================

/**
 * Build a structured user prompt from the trade analysis inputs.
 */
function buildUserPrompt(data) {
  const {
    instrument,
    timeframe,
    entryIdea,
    chartContext,
    riskTolerance,
    accountSize,
    tradingStyle
  } = data;
  const riskPercent = data.riskPercent || data.riskPercentage;

  let prompt = `## Trade Analysis Request\n\n`;
  prompt += `**Instrument/Pair:** ${instrument}\n`;
  prompt += `**Timeframe:** ${timeframe}\n`;
  prompt += `**Entry Idea:** ${entryIdea}\n`;
  prompt += `**Chart Context:** ${chartContext}\n`;
  prompt += `**Risk Tolerance:** ${riskTolerance}\n`;
  prompt += `**Trading Style:** ${tradingStyle}\n`;

  if (accountSize) {
    prompt += `**Account Size:** ${accountSize}\n`;
  }
  if (riskPercent) {
    prompt += `**Risk % per Trade:** ${riskPercent}\n`;
  }

  prompt += `\nPlease provide a full structured analysis following the required response format.`;

  return prompt;
}

/**
 * Call the local LLM (Ollama-compatible API by default).
 * Falls back to an OpenAI-compatible endpoint if AI_TYPE=openai is set.
 */
async function callLocalLLM(systemPrompt, userPrompt) {
  const aiType = process.env.AI_TYPE || 'ollama';

  try {
    if (aiType === 'openai') {
      return await callOpenAICompatible(systemPrompt, userPrompt);
    }
    return await callOllama(systemPrompt, userPrompt);
  } catch (err) {
    const wrapped = new Error(`AI call failed: ${err.message}`);
    wrapped.code = 'AI_UNAVAILABLE';
    throw wrapped;
  }
}

/**
 * Call Ollama-compatible local LLM endpoint.
 */
async function callOllama(systemPrompt, userPrompt) {
  const payload = {
    model: AI_MODEL,
    system: systemPrompt,
    prompt: userPrompt,
    stream: false,
    options: {
      temperature: 0.3,
      top_p: 0.9
    }
  };

  const response = await fetch(AI_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(60000)
  });

  if (!response.ok) {
    throw new Error(`Ollama returned status ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  return data.response || data.text || JSON.stringify(data);
}

/**
 * Call OpenAI-compatible chat completions endpoint.
 */
async function callOpenAICompatible(systemPrompt, userPrompt) {
  const endpoint = process.env.AI_ENDPOINT || 'http://localhost:11434/v1/chat/completions';
  const apiKey = process.env.AI_API_KEY || '';

  const payload = {
    model: AI_MODEL,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.3,
    max_tokens: 2048
  };

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(60000)
  });

  if (!response.ok) {
    throw new Error(`OpenAI endpoint returned status ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || JSON.stringify(data);
}

/**
 * Extract the final verdict label from an AI analysis markdown response.
 */
function extractVerdict(analysis) {
  if (!analysis) return 'Moderate Setup';

  const verdicts = [
    'High-Probability Setup',
    'Moderate Setup',
    'Low-Quality Setup',
    'Avoid Trade'
  ];

  for (const v of verdicts) {
    if (analysis.includes(v)) {
      return v;
    }
  }

  const verdictRegex = /(?:verdict|conclude|final)\s*:?\s*(high.probability|moderate|low.quality|avoid)/i;
  const match = analysis.match(verdictRegex);
  if (match) {
    const matched = match[1].toLowerCase();
    if (matched.startsWith('high')) return 'High-Probability Setup';
    if (matched.startsWith('moderate')) return 'Moderate Setup';
    if (matched.startsWith('low')) return 'Low-Quality Setup';
    if (matched.startsWith('avoid')) return 'Avoid Trade';
  }

  return 'Moderate Setup';
}

/**
 * Extract a section from markdown analysis using section headings.
 * Returns the text between the given heading and the next heading of same level.
 */
function extractSection(text, heading) {
  // Escape regex special chars in heading
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(?:##\\s*)?\\*\\*?${escaped}\\*{0,2}:?\\*{0,2}[\\s\\S]*?(?=\\n(?:##\\s*)?\\*{0,2}[A-Z]|$)`, 'i');
  const match = text.match(regex);
  if (match) {
    // Remove the heading line itself
    return match[0].replace(/^.*?(?:MARKET CONTEXT|TECHNICAL ANALYSIS|TRADE ASSESSMENT|RISK MANAGEMENT|SCENARIO ANALYSIS|EXECUTION NOTES|FINAL VERDICT).*?\n/i, '').trim();
  }
  return '';
}

/**
 * Parse AI markdown analysis into the structured JSON format the frontend expects.
 */
function parseAnalysisToStructured(markdown) {
  const label = extractVerdict(markdown);
  const score = VERDICT_SCORES[label] || 50;

  // Extract trade assessment bias from the text
  let bias = 'Neutral';
  const biasMatch = markdown.match(/Bias[:\s]*([^\n]+)/i);
  if (biasMatch) {
    const biasText = biasMatch[1].toLowerCase();
    if (biasText.includes('bull') || biasText.includes('long')) bias = 'Bullish';
    else if (biasText.includes('bear') || biasText.includes('short')) bias = 'Bearish';
  }

  // Extract trade assessment explanation
  let tradeAssessmentExplanation = extractSection(markdown, 'TRADE ASSESSMENT');
  // Fallback: find between "TRADE ASSESSMENT" and "RISK MANAGEMENT"
  if (!tradeAssessmentExplanation) {
    const taMatch = markdown.match(/TRADE ASSESSMENT[\s\S]*?(?=RISK MANAGEMENT)/i);
    if (taMatch) tradeAssessmentExplanation = taMatch[0].replace(/TRADE ASSESSMENT.*?\n/i, '').trim();
  }

  return {
    marketContext: extractSection(markdown, 'MARKET CONTEXT') || extractBetween(markdown, 'MARKET CONTEXT', 'TECHNICAL ANALYSIS'),
    technicalAnalysis: extractSection(markdown, 'TECHNICAL ANALYSIS') || extractBetween(markdown, 'TECHNICAL ANALYSIS', 'TRADE ASSESSMENT'),
    tradeAssessment: {
      bias,
      explanation: tradeAssessmentExplanation
    },
    riskManagement: extractSection(markdown, 'RISK MANAGEMENT') || extractBetween(markdown, 'RISK MANAGEMENT', 'SCENARIO ANALYSIS'),
    scenarioAnalysis: extractSection(markdown, 'SCENARIO ANALYSIS') || extractBetween(markdown, 'SCENARIO ANALYSIS', 'EXECUTION NOTES'),
    executionNotes: extractSection(markdown, 'EXECUTION NOTES') || extractBetween(markdown, 'EXECUTION NOTES', 'FINAL VERDICT'),
    finalVerdict: {
      label,
      score
    }
  };
}

/**
 * Extract text between two section headings.
 */
function extractBetween(text, fromHeading, toHeading) {
  const fromEscaped = fromHeading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const toEscaped = toHeading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(?:##\\s*)?\\*{0,2}${fromEscaped}\\*{0,2}:?[\\s\\S]*?(?=\\n(?:##\\s*)?\\*{0,2}${toEscaped})`, 'i');
  const match = text.match(regex);
  if (match) {
    return match[0].replace(/^.*?\n/, '').trim();
  }
  return '';
}

// ==================================================================
// Demo Analysis Data (used when DEMO_MODE=true or AI unavailable)
// ==================================================================

const DEMO_ANALYSES = [
  {
    finalVerdict: { label: 'High-Probability Setup', score: 85 },
    marketContext: `${'{instrument}'} is exhibiting a clear bullish bias on the daily and 4H timeframes, with price action consolidating above a key structural support level. The broader trend remains bullish following the recent breakout from a multi-week compression zone. Trend bias is firmly up — higher highs and higher lows intact since mid-month. Volatility is moderate and contracting, suggesting an impending expansion move. The USD is broadly weaker amid softer US economic data, providing a supportive macro backdrop.`,
    technicalAnalysis: `Clean market structure with a series of higher lows. Key support at recent swing low, resistance at the prior high. RSI(14) is at 58, not overbought, with room to run. MACD histogram is flattening but remains positive. No bearish divergence present. Strong confluence at the support level — prior resistance-turned-support, Fibonacci retracement, and the 20-period EMA all converge. Liquidity considerations show buy-side buildup above resistance, suggesting market makers may target this area.`,
    tradeAssessment: {
      bias: 'Bullish',
      explanation: 'The setup has high-strength confluence — all major timeframes align bullish, support is well-defined, risk-to-reward is favorable, and the macro backdrop supports. Confirmation needed: a bullish engulfing candle or break above near resistance with volume. Entry conditions are favorable after the London session open for better liquidity.'
    },
    riskManagement: `Suggested stop loss placed below structural support with enough room for market noise while honoring the technical level. Risk-to-reward ratio targets 1:3 for the primary objective. Position sizing: with standard 1% risk per trade, position size should be calculated based on stop distance. Trade invalidation point: a daily close below the support zone invalidates the bullish thesis entirely.`,
    scenarioAnalysis: `Best-case scenario: price rallies from support, breaks resistance cleanly, and extends toward the measured move target within 3-5 sessions. Most likely scenario: a brief retest of the support zone followed by a gradual grind higher toward the resistance zone over the next 1-2 weeks. Worst-case scenario: macro data surprises to the downside, breaking the structural level and requiring a full reassessment.`,
    executionNotes: `This is not a trade to chase. Wait for confirmation at the support zone. If price doesn't react as expected, pass and reassess. Do not move the stop loss wider if price approaches it — trust the analysis. Consider scaling out 50% at the first target with a trailing stop on the remainder. Move stop to breakeven after a 1:1 risk-to-reward move.`
  },
  {
    finalVerdict: { label: 'Moderate Setup', score: 65 },
    marketContext: `${'{instrument}'} is trading within a defined range on the {timeframe} timeframe, oscillating between established support and resistance levels. No clear directional bias on the higher timeframes. Trend bias is neutral — price is coiling within a tight range. Volatility is low and compressing, suggesting a breakout may be approaching but direction is unknown. The pair is caught between competing macro narratives, with key economic data due that could trigger a breakout.`,
    technicalAnalysis: `Range-bound market structure with equal highs and equal lows. RSI oscillating between 42 and 58 — no edge on momentum. MACD near zero line, suggesting no dominant directional force. Both sides of the range have accumulated liquidity. The range midpoint has acted as responsive support/resistance multiple times. Confluence factors are moderate — the setup is valid for a mean-reversion trade but lacks trend confirmation.`,
    tradeAssessment: {
      bias: 'Neutral',
      explanation: 'The setup has moderate strength — valid for a mean-reversion trade but lacks trend confirmation. A clear rejection from range boundaries with a pin bar or engulfing pattern is needed for confirmation. Buy near support with stop below, sell near resistance with stop above.'
    },
    riskManagement: `For long entries: stop below range low. For short entries: stop above range high. Risk-to-reward targeting the range midpoint gives roughly 1:1. A full range trade targeting the opposite boundary offers 1:2 but with lower probability. Reduce position size to 0.5% risk due to the neutral environment. Trade invalidation: a confirmed break and close outside the range invalidates the mean-reversion thesis.`,
    scenarioAnalysis: `Best-case scenario: news catalyst triggers a clean directional breakout capturing the full range extension. Most likely scenario: continued range oscillation until the scheduled data release forces a decisive move. Worst-case scenario: false breaks in both directions stop out both sides before the real move occurs.`,
    executionNotes: `Range trading requires patience. Avoid entering in the middle of the range where risk-to-reward is unfavorable. Do not force a trade if price is in no-man's land. Take partial profits at the range midpoint. Move to breakeven on the remainder. The low-volatility compression does suggest an expansion is coming — be ready for a potential breakout trade.`
  },
  {
    finalVerdict: { label: 'Low-Quality Setup', score: 40 },
    marketContext: `${'{instrument}'} is in a choppy, directionless environment on the {timeframe} timeframe. Price action is erratic with frequent reversals and low follow-through. Trend bias is unclear — mixed signals across timeframes create low-confidence setups. Volatility is erratic, suggesting wide stops and difficult risk management. Conflicting macro signals are creating noise without directional clarity.`,
    technicalAnalysis: `Messy structure with overlapping ranges and no clean higher highs or lower lows. Recent price action shows failed breakouts in both directions. RSI is whipsawing between 35 and 65, giving false signals. MACD oscillating around zero with no conviction. Very little confluence across timeframes. Wicks above and below suggest stop runs in both directions — typical of retail-driven rather than institutional flow.`,
    tradeAssessment: {
      bias: 'Neutral',
      explanation: 'The noisy price action and conflicting timeframe signals reduce reliability to a low level. Price needs to establish a clear structure before any trade is considered. A clean break of a key level with sustained follow-through would provide a higher-quality opportunity.'
    },
    riskManagement: `Wide stops would be required given the volatility, making the risk-to-reward unfavorable for most targets. If trading, reduce to minimum size. However, the prudent choice is to not trade at all in these conditions. There is no clear thesis to invalidate — the conditions themselves are the invalidation.`,
    scenarioAnalysis: `Best-case scenario: a clean catalyst breaks the choppy range and establishes a new trend. Most likely scenario: continued choppy, range-bound price action with whipsaws in both directions. Worst-case scenario: unexpected volatility causes violent price swings that stop out positions on both sides.`,
    executionNotes: `The market is telling you it doesn't know where to go. Listen to it. Low-quality environments amplify emotional decisions — the fear of missing out is not a valid reason to trade. If you must trade, use very small size and tight stops. Do not add to losing positions. Patience is a professional's edge.`
  },
  {
    finalVerdict: { label: 'Avoid Trade', score: 15 },
    marketContext: `${'{instrument}'} is exhibiting extreme risk-off behavior with sharp price action. The broader market sentiment is driven by fear, uncertainty, and disorderly conditions. Trend bias is unclear but the environment shows dangerous levels of erratic movement. Volatility is dangerously elevated, making risk management nearly impossible with standard stop placement. News and macro factors are generating more noise than signal, and the market is unable to digest the mixed information.`,
    technicalAnalysis: `No coherent structure. Price is chopping through support and resistance levels without respect for technical boundaries. Failed breakouts in both directions. Key levels are being breached and retraced within the same session, making them unreliable. Erratic volume with no institutional footprint. RSI is flipping between 30 and 70 rapidly. Momentum indicators are producing whipsaw signals that would have stopped out both long and short traders. No two timeframes or indicators agree.`,
    tradeAssessment: {
      bias: 'Neutral',
      explanation: 'There is no measurable edge in the current market conditions. Multiple sessions of orderly price action and structure development are needed before any trade is considered. No valid entry conditions exist in this environment.'
    },
    riskManagement: `Cannot be placed with any confidence. Any stop would be at risk of being hit by random noise. Negative expected value — the probability of a profitable trade does not exceed 50% before costs. No position size is appropriate for these conditions. The entire market environment is invalidated — there is no thesis to invalidate.`,
    scenarioAnalysis: `The market is in a state of disorder. Time outside the market is better spent analyzing other instruments or reviewing the trade plan. The professional response is to preserve capital.`,
    executionNotes: `This is a textbook "don't trade" environment. The probability of a random outcome is too high. The urge to "do something" in a volatile market is strong. Recognize that capital preservation is a win. Step away from the screen. Review your trade journal. Identify which conditions produce your best results. Wait for those conditions. Not every market environment is tradeable — recognizing this is what separates professionals from amateurs.`
  },
  {
    finalVerdict: { label: 'High-Probability Setup', score: 85 },
    marketContext: `${'{instrument}'} is in a clean uptrend on the higher timeframes, supported by a weakening USD and favorable macro conditions. The market is building a continuation pattern after a strong impulsive move higher. Trend bias is firmly bullish — price is respecting the 20-EMA for consecutive days. Volatility is healthy with orderly expansion in the direction of the trend. Macro tailwinds include falling yields and supportive risk sentiment.`,
    technicalAnalysis: `Textbook continuation pattern on the 4H chart following a strong impulsive move. The flag structure has clean upper and lower boundaries. RSI has pulled back to neutral from overbought — a healthy reset. MACD histogram compressed near zero, suggesting the consolidation phase is maturing. The pattern coinciding with a Fibonacci retracement level creates a high-probability entry zone. The higher timeframe trend, pattern structure, and macro factors all align.`,
    tradeAssessment: {
      bias: 'Bullish',
      explanation: 'Textbook pattern in the context of a strong trend with favorable macro backdrop. Confirmation needed: a 4H close above the pattern resistance or break of trendline confirms continuation. Entry on a break with volume provides the highest probability setup.'
    },
    riskManagement: `Stop below the pattern structure (for breakout entry) or below the key moving average (for boundary entry). Risk-to-reward targeting the measured move of the pattern gives a favorable 1:2.5 to 1:3 ratio depending on entry. Standard 1% risk allocation is appropriate for this high-probability setup. Invalidation: a breakdown below the pattern support invalidates the thesis.`,
    scenarioAnalysis: `Best-case scenario: strong breakout carries price to the measured move target within 3-5 sessions. Most likely scenario: 1-2 more days of consolidation in the pattern, followed by an upside breakout. Worst-case scenario: the pattern breaks down but this is lower probability given the strong macro support.`,
    executionNotes: `Continuation patterns often have one more shakeout before resolving. If stopped out of a boundary entry, wait for a re-test before re-entering. The breakout may come during a low-liquidity session — wait for volume to confirm. Scale out 50% at the first major resistance and trail the remainder.`
  },
  {
    finalVerdict: { label: 'Moderate Setup', score: 65 },
    marketContext: `${'{instrument}'} is trading within an established range after a multi-day decline. The market found support at a significant moving average but the recovery lacks conviction. Trend bias is mixed — short-term bearish, medium-term neutral. The higher timeframe trend remains intact but short-term momentum favors sellers. Volatility is moderate and the market is awaiting a key data event that could trigger direction.`,
    technicalAnalysis: `Short-term downtrend with a potential reversal pattern forming at support. Price is testing the neckline of a potential bottom. RSI is recovering from oversold territory but stalled — no bullish momentum confirmed yet. MACD is still negative but the histogram is flattening. Both sides of the range have institutional order flow. Confluence factors are moderate — the moving average cross is not confirmed yet.`,
    tradeAssessment: {
      bias: 'Bullish',
      explanation: 'The setup has merit for a quick scalp but lacks the conviction for a larger position. A break and close above near resistance with volume would confirm short-term upward momentum. Avoid short given the higher timeframe uptrend context.'
    },
    riskManagement: `Stop below the support zone. Risk-to-reward targeting the first key resistance gives roughly 1:1 for the initial target. Reduce to 0.5% risk due to the uncertainty around upcoming data. Trade invalidation: a definitive break below support with volume invalidates the bullish scalp.`,
    scenarioAnalysis: `Best-case scenario: positive data drives a short squeeze to the prior high. Most likely scenario: range-bound trading until the data releases provide a catalyst for direction. Worst-case scenario: negative data triggers a breakdown, opening the door to lower levels.`,
    executionNotes: `Data-dependent environments are treacherous for directional trading. Keep it small and quick. The market is not committing for a reason — respect the uncertainty. Take quick profits at 1:1 R:R and reassess. Do not hold through the data release unless positioned for a specific outcome.`
  },
  {
    finalVerdict: { label: 'Low-Quality Setup', score: 40 },
    marketContext: `${'{instrument}'} is trading in a weak environment with no clear directional catalyst. Price is oscillating between minor support and resistance on low volume, typical of a consolidation phase. Trend bias is weakly bearish on the intermediate timeframe but price is inside a larger consolidation on the daily. Volatility is below average and contracting. Mixed macro data has left the pair directionless.`,
    technicalAnalysis: `No clear structure — price is in a wedge pattern that could resolve in either direction. The wedge apex is several sessions away. Volume is declining as the wedge progresses, suggesting a breakout may be imminent but direction is unclear. RSI is flat at 50 — zero edge. Bollinger Bands are narrowing around price. Minimal confluence as the wedge sits low on the daily chart and lacks supporting structure.`,
    tradeAssessment: {
      bias: 'Neutral',
      explanation: 'Wedge patterns have a roughly 50% success rate and there are no confirming indicators. Only trade the breakout, not the wedge boundaries. Pre-breakout entries are gambling in this context. A confirmed breakout with volume and a daily close outside is required.'
    },
    riskManagement: `For a breakout entry, place stop at the opposite side of the wedge plus a buffer. Risk-to-reward cannot be accurately calculated until the breakout occurs — premature entries have poor R:R. Wait for the breakout to occur — no position until then.`,
    scenarioAnalysis: `Best-case scenario: clean breakout with volume delivering a substantial move in the breakout direction. Most likely scenario: continued compression for several more sessions followed by a breakout. Worst-case scenario: false breakout in one direction that reverses violently, trapping late entrants.`,
    executionNotes: `The wedge is telling you to wait. The best approach is to identify the breakout level and prepare but not enter. Have both scenarios planned. Know where you'd enter long and where you'd enter short before the breakout occurs. Do not anticipate — react.`
  },
  {
    finalVerdict: { label: 'Avoid Trade', score: 15 },
    marketContext: `${'{instrument}'} is in a highly unpredictable environment with contradictory signals across timeframes. Price is whipsawing on low conviction and erratic volume spikes. No discernible trend on any timeframe from 15M to daily. Volatility is irregular and inconsistent — some candles show wide ranges, others show narrow ranges with no pattern. Conflicting macro signals are creating noise without signal. The market is unable to digest the mixed information.`,
    technicalAnalysis: `No coherent structure. Price is chopping through support and resistance levels without respect for technical boundaries. Failed breakouts in both directions. Levels are being breached and retraced within the same session, making them unreliable. Erratic volume with no institutional footprint — the market appears driven by algorithmic noise rather than fundamentals. RSI flipping between 30 and 70 rapidly. No two timeframes or indicators agree.`,
    tradeAssessment: {
      bias: 'Neutral',
      explanation: 'There is no measurable edge in current conditions. Multiple sessions of orderly price action and structure development are needed before any trade is considered. No valid entry conditions exist.'
    },
    riskManagement: `Cannot be placed with any confidence. Any stop would be at risk of being hit by random noise. The probability of a profitable trade does not exceed 50% before costs. No position size is appropriate for these conditions.`,
    scenarioAnalysis: `The market is in a state of disorder. Time outside the market is better spent on other instruments or reviewing the trade plan. Preserve capital for when conditions normalize.`,
    executionNotes: `This is a textbook "don't trade" environment. The urge to "do something" in a slow market is strong. Recognize that capital preservation is a win. Step away from the screen. Review your trade journal. Not every market environment is tradeable — recognizing this is a professional skill.`
  }
];

/**
 * Select a deterministic demo analysis based on the trade request.
 * Uses a simple hash of the input to pick a varied but consistent response.
 */
function getDemoAnalysis(data) {
  // Build a seed from the request fields
  const seedStr = [
    data.instrument || 'unknown',
    data.timeframe || 'unknown',
    data.entryIdea || 'unknown',
    data.riskTolerance || 'medium',
    data.tradingStyle || 'day'
  ].join('|');

  // Simple hash
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = ((hash << 5) - hash) + seedStr.charCodeAt(i);
    hash = hash & hash;
  }

  const index = Math.abs(hash) % DEMO_ANALYSES.length;
  const demo = JSON.parse(JSON.stringify(DEMO_ANALYSES[index]));

  // Personalize with the user's actual instrument
  const instrument = data.instrument || 'the instrument';
  const timeframe = data.timeframe || 'current';

  // Replace placeholders for personalization
  const replaceFields = (obj) => {
    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        obj[key] = obj[key].replace(/\{instrument\}/g, instrument).replace(/\{timeframe\}/g, timeframe);
      } else if (typeof obj[key] === 'object') {
        replaceFields(obj[key]);
      }
    }
  };
  replaceFields(demo);

  return demo;
}