// Cryptocurrency Market API Service

export interface CryptoCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  fully_diluted_valuation: number | null;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d: number;
  price_change_percentage_30d: number;
  circulating_supply: number;
  total_supply: number | null;
  max_supply: number | null;
  ath: number;
  ath_change_percentage: number;
  atl: number;
  atl_change_percentage: number;
  last_updated: string;
  sparkline_in_7d?: { price: number[] };
}

export interface GlobalMarketData {
  total_market_cap: { [key: string]: number };
  total_volume: { [key: string]: number };
  market_cap_percentage: { [key: string]: number };
  market_cap_change_percentage_24h_usd: number;
  active_cryptocurrencies: number;
  markets: number;
}

export interface TrendingCoin {
  item: {
    id: string;
    coin_id: number;
    name: string;
    symbol: string;
    market_cap_rank: number;
    thumb: string;
    small: string;
    large: string;
    slug: string;
    price_btc: number;
    score: number;
    data: {
      price: number;
      price_btc: string;
      price_change_percentage_24h: { usd: number };
      market_cap: string;
      market_cap_btc: string;
      total_volume: string;
      total_volume_btc: string;
      sparkline: string;
    };
  };
}

export interface FearGreedIndex {
  value: string;
  value_classification: string;
  timestamp: string;
  time_until_update: string;
}

export interface Exchange {
  id: string;
  name: string;
  year_established: number;
  country: string;
  description: string;
  url: string;
  image: string;
  trust_score: number;
  trust_score_rank: number;
  trade_volume_24h_btc: number;
  trade_volume_24h_btc_normalized: number;
}

// Fetch top cryptocurrencies
export async function fetchTopCryptos(limit: number = 50): Promise<CryptoCoin[]> {
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=true&price_change_percentage=24h,7d,30d`
    );
    if (!res.ok) throw new Error('Failed to fetch data');
    return await res.json();
  } catch (error) {
    console.error('Error fetching top cryptos:', error);
    return [];
  }
}

// Fetch single coin data
export async function fetchCoinData(coinId: string): Promise<CryptoCoin | null> {
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=true`
    );
    if (!res.ok) throw new Error('Failed to fetch coin data');
    const data = await res.json();
    return {
      id: data.id,
      symbol: data.symbol,
      name: data.name,
      image: data.image?.large || '',
      current_price: data.market_data?.current_price?.usd || 0,
      market_cap: data.market_data?.market_cap?.usd || 0,
      market_cap_rank: data.market_cap_rank || 0,
      fully_diluted_valuation: data.market_data?.fully_diluted_valuation?.usd || null,
      total_volume: data.market_data?.total_volume?.usd || 0,
      high_24h: data.market_data?.high_24h?.usd || 0,
      low_24h: data.market_data?.low_24h?.usd || 0,
      price_change_24h: data.market_data?.price_change_24h || 0,
      price_change_percentage_24h: data.market_data?.price_change_percentage_24h || 0,
      price_change_percentage_7d: data.market_data?.price_change_percentage_7d || 0,
      price_change_percentage_30d: data.market_data?.price_change_percentage_30d || 0,
      circulating_supply: data.market_data?.circulating_supply || 0,
      total_supply: data.market_data?.total_supply || null,
      max_supply: data.market_data?.max_supply || null,
      ath: data.market_data?.ath?.usd || 0,
      ath_change_percentage: data.market_data?.ath_change_percentage?.usd || 0,
      atl: data.market_data?.atl?.usd || 0,
      atl_change_percentage: data.market_data?.atl_change_percentage?.usd || 0,
      last_updated: data.last_updated || '',
      sparkline_in_7d: data.sparkline_in_7d
    };
  } catch (error) {
    console.error('Error fetching coin data:', error);
    return null;
  }
}

// Fetch global market data
export async function fetchGlobalData(): Promise<GlobalMarketData | null> {
  try {
    const res = await fetch('https://api.coingecko.com/api/v3/global');
    if (!res.ok) throw new Error('Failed to fetch global data');
    const data = await res.json();
    return data.data;
  } catch (error) {
    console.error('Error fetching global data:', error);
    return null;
  }
}

// Fetch trending coins
export async function fetchTrendingCoins(): Promise<TrendingCoin[]> {
  try {
    const res = await fetch('https://api.coingecko.com/api/v3/search/trending');
    if (!res.ok) throw new Error('Failed to fetch trending');
    const data = await res.json();
    return data.coins || [];
  } catch (error) {
    console.error('Error fetching trending coins:', error);
    return [];
  }
}

// Fetch Fear & Greed Index (alternative API)
export async function fetchFearGreedIndex(): Promise<FearGreedIndex | null> {
  try {
    const res = await fetch('https://api.alternative.me/fng/');
    if (!res.ok) throw new Error('Failed to fetch F&G index');
    const data = await res.json();
    return data.data[0];
  } catch (error) {
    console.error('Error fetching Fear & Greed Index:', error);
    return null;
  }
}

// Fetch OHLC data for charts
export async function fetchOHLCData(coinId: string, days: number = 30): Promise<number[][]> {
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}/ohlc?vs_currency=usd&days=${days}`
    );
    if (!res.ok) throw new Error('Failed to fetch OHLC');
    return await res.json();
  } catch (error) {
    console.error('Error fetching OHLC data:', error);
    return [];
  }
}

// Fetch price history
export async function fetchPriceHistory(coinId: string, days: number = 30): Promise<{ prices: number[][], total_volumes: number[][], market_caps: number[][] } | null> {
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`
    );
    if (!res.ok) throw new Error('Failed to fetch price history');
    return await res.json();
  } catch (error) {
    console.error('Error fetching price history:', error);
    return null;
  }
}

// Fetch exchanges
export async function fetchExchanges(limit: number = 20): Promise<Exchange[]> {
  try {
    const res = await fetch(
      `https://api.coingecko.com/api/v3/exchanges?per_page=${limit}&page=1`
    );
    if (!res.ok) throw new Error('Failed to fetch exchanges');
    return await res.json();
  } catch (error) {
    console.error('Error fetching exchanges:', error);
    return [];
  }
}

// Search coins
export async function searchCoins(query: string): Promise<{ coins: { id: string; name: string; symbol: string; market_cap_rank: number; thumb: string; large: string }[] }> {
  try {
    const res = await fetch(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('Failed to search');
    return await res.json();
  } catch (error) {
    console.error('Error searching coins:', error);
    return { coins: [] };
  }
}

// Format numbers
export function formatNumber(num: number, decimals: number = 2): string {
  if (num >= 1e12) return (num / 1e12).toFixed(decimals) + 'T';
  if (num >= 1e9) return (num / 1e9).toFixed(decimals) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(decimals) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(decimals) + 'K';
  return num.toFixed(decimals);
}

export function formatPrice(price: number): string {
  if (price >= 1000) return price.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (price >= 1) return price.toFixed(2);
  if (price >= 0.01) return price.toFixed(4);
  return price.toFixed(6);
}

export function formatPercent(percent: number): string {
  const sign = percent >= 0 ? '+' : '';
  return `${sign}${percent.toFixed(2)}%`;
}

// Calculate technical indicators
export function calculateRSI(prices: number[], period: number = 14): number | null {
  if (prices.length < period + 1) return null;
  
  let gains = 0;
  let losses = 0;
  
  for (let i = prices.length - period; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    if (change > 0) gains += change;
    else losses -= change;
  }
  
  const avgGain = gains / period;
  const avgLoss = losses / period;
  
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

export function calculateEMA(prices: number[], period: number): number | null {
  if (prices.length < period) return null;
  
  const multiplier = 2 / (period + 1);
  let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  
  for (let i = period; i < prices.length; i++) {
    ema = (prices[i] - ema) * multiplier + ema;
  }
  
  return ema;
}

export function calculateMACD(prices: number[]): { macd: number; signal: number; histogram: number } | null {
  if (prices.length < 26) return null;
  
  const ema12 = calculateEMA(prices, 12);
  const ema26 = calculateEMA(prices, 26);
  
  if (!ema12 || !ema26) return null;
  
  const macd = ema12 - ema26;
  
  // Calculate signal line (EMA 9 of MACD)
  const macdValues: number[] = [];
  for (let i = 26; i <= prices.length; i++) {
    const slice = prices.slice(0, i);
    const e12 = calculateEMA(slice, 12);
    const e26 = calculateEMA(slice, 26);
    if (e12 && e26) macdValues.push(e12 - e26);
  }
  
  const signal = macdValues.length >= 9 ? calculateEMA(macdValues, 9) : macd / 2;
  const histogram = macd - (signal || 0);
  
  return { macd, signal: signal || 0, histogram };
}

// Generate trading signal based on indicators
export function generateSignal(
  currentPrice: number,
  rsi: number | null,
  macd: { macd: number; signal: number; histogram: number } | null,
  ema20: number | null,
  ema50: number | null,
  ema200: number | null,
  priceChange24h: number
): { type: 'BUY' | 'SELL' | 'HOLD'; strength: 'STRONG' | 'MODERATE' | 'WEAK'; confidence: number; reasons: string[] } {
  let buyScore = 0;
  let sellScore = 0;
  const reasons: string[] = [];
  
  // RSI Analysis
  if (rsi !== null) {
    if (rsi < 30) {
      buyScore += 20;
      reasons.push('RSI في منطقة التشبع البيعي (فرصة شراء)');
    } else if (rsi < 40) {
      buyScore += 10;
      reasons.push('RSI قريب من منطقة التشبع البيعي');
    } else if (rsi > 70) {
      sellScore += 20;
      reasons.push('RSI في منطقة التشبع الشرائي (فرصة بيع)');
    } else if (rsi > 60) {
      sellScore += 10;
      reasons.push('RSI قريب من منطقة التشبع الشرائي');
    }
  }
  
  // MACD Analysis
  if (macd) {
    if (macd.histogram > 0 && macd.macd > macd.signal) {
      buyScore += 20;
      reasons.push('MACD صعودي (تقاطع إيجابي)');
    } else if (macd.histogram < 0 && macd.macd < macd.signal) {
      sellScore += 20;
      reasons.push('MACD هبوطي (تقاطع سلبي)');
    }
  }
  
  // EMA Analysis
  if (ema20 && ema50 && ema200) {
    if (currentPrice > ema20 && currentPrice > ema50 && currentPrice > ema200) {
      buyScore += 15;
      reasons.push('السعر فوق جميع EMAs (اتجاه صعودي)');
    } else if (currentPrice < ema20 && currentPrice < ema50 && currentPrice < ema200) {
      sellScore += 15;
      reasons.push('السعر تحت جميع EMAs (اتجاه هبوطي)');
    }
    
    if (ema20 > ema50) {
      buyScore += 10;
      reasons.push('EMA 20 فوق EMA 50');
    } else {
      sellScore += 10;
      reasons.push('EMA 50 فوق EMA 20');
    }
  }
  
  // Price change analysis
  if (priceChange24h < -10) {
    buyScore += 15;
    reasons.push('انخفاض حاد في 24 ساعة (ارتداد محتمل)');
  } else if (priceChange24h > 10) {
    sellScore += 15;
    reasons.push('ارتفاع حاد في 24 ساعة (تصحيح محتمل)');
  }
  
  // Determine signal
  const totalScore = Math.max(buyScore, sellScore);
  const type = buyScore > sellScore ? 'BUY' : sellScore > buyScore ? 'SELL' : 'HOLD';
  const strength = totalScore >= 50 ? 'STRONG' : totalScore >= 30 ? 'MODERATE' : 'WEAK';
  const confidence = Math.min(95, totalScore + 30);
  
  return { type, strength, confidence, reasons };
}
