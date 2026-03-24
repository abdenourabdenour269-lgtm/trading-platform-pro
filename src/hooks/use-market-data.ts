'use client';

import { useEffect, useCallback, useRef, useState } from 'react';
import { useTradingStore, type MarketData, type Symbol, type Candle, type Indicators } from '@/store/trading-store';
import { calculateEMA, calculateRSI, calculateMACD, calculateATR, detectSupportResistance } from '@/lib/indicators';

// Fetch candles from Binance API
const fetchCandles = async (symbol: string = 'BTCUSDT', interval: string = '1m', limit: number = 500): Promise<Candle[]> => {
  try {
    const res = await fetch(
      `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`
    );
    const data = await res.json();

    if (!Array.isArray(data)) {
      throw new Error('Invalid response from Binance');
    }

    return data.map((candle) => ({
      time: candle[0],
      open: parseFloat(candle[1]),
      high: parseFloat(candle[2]),
      low: parseFloat(candle[3]),
      close: parseFloat(candle[4]),
      volume: parseFloat(candle[5]),
    }));
  } catch (error) {
    console.error('Error fetching candles:', error);
    return [];
  }
};

// Fetch 24h ticker data from Binance
const fetchTicker24h = async (symbol: string) => {
  try {
    const res = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`);
    const data = await res.json();
    return {
      currentPrice: parseFloat(data.lastPrice),
      change24h: parseFloat(data.priceChangePercent),
      high24h: parseFloat(data.highPrice),
      low24h: parseFloat(data.lowPrice),
      volume24h: parseFloat(data.volume),
    };
  } catch (error) {
    console.error('Error fetching ticker:', error);
    return null;
  }
};

// Calculate all indicators
const calculateAllIndicators = (candles: Candle[]): Indicators => {
  const closes = candles.map(c => c.close);
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);

  const ema20 = calculateEMA(closes, 20);
  const ema50 = calculateEMA(closes, 50);
  const ema200 = calculateEMA(closes, 200);
  const rsi = calculateRSI(closes, 14);
  const macd = calculateMACD(closes, 12, 26, 9);
  const atr = calculateATR(highs, lows, closes, 14);
  const supportResistance = detectSupportResistance(candles, 10);

  // Detect BOS (Break of Structure)
  const lastHigh = Math.max(...highs.slice(-20));
  const lastLow = Math.min(...lows.slice(-20));
  const currentPrice = closes[closes.length - 1];
  const prevHigh = Math.max(...highs.slice(-40, -20));
  const prevLow = Math.min(...lows.slice(-40, -20));

  const bullish = currentPrice > prevHigh;
  const bearish = currentPrice < prevLow;

  // Liquidity zones
  const sortedHighs = [...highs].sort((a, b) => b - a);
  const sortedLows = [...lows].sort((a, b) => a - b);
  const buySide = sortedLows.slice(0, 3);
  const sellSide = sortedHighs.slice(0, 3);

  return {
    ema20,
    ema50,
    ema200,
    rsi,
    macd,
    bollingerBands: {
      upper: [],
      middle: [],
      lower: [],
    },
    atr,
    supportResistance,
    bos: {
      bullish,
      bearish,
      level: bullish ? prevHigh : bearish ? prevLow : null,
    },
    liquidityZones: {
      buySide,
      sellSide,
    },
  };
};

// Generate trading signal
const generateSignal = (candles: Candle[], indicators: Indicators) => {
  const lastClose = candles[candles.length - 1].close;
  const rsiValue = indicators.rsi[indicators.rsi.length - 1] || 50;
  const macdValue = indicators.macd.macd[indicators.macd.macd.length - 1] || 0;
  const macdSignal = indicators.macd.signal[indicators.macd.signal.length - 1] || 0;
  const ema20Value = indicators.ema20[indicators.ema20.length - 1] || lastClose;
  const ema50Value = indicators.ema50[indicators.ema50.length - 1] || lastClose;
  const atrValue = indicators.atr[indicators.atr.length - 1] || 0;

  let signalType: 'BUY' | 'SELL' | null = null;
  let confidence = 0;
  const reasons: string[] = [];

  // RSI conditions
  if (rsiValue < 30) {
    confidence += 25;
    reasons.push('RSI في منطقة التشبع البيعي');
  } else if (rsiValue > 70) {
    confidence += 25;
    reasons.push('RSI في منطقة التشبع الشرائي');
  }

  // MACD crossover
  if (macdValue > macdSignal && macdValue > 0) {
    confidence += 25;
    reasons.push('MACD صعودي فوق الصفر');
    signalType = 'BUY';
  } else if (macdValue < macdSignal && macdValue < 0) {
    confidence += 25;
    reasons.push('MACD هبوطي تحت الصفر');
    signalType = 'SELL';
  }

  // EMA trend
  if (ema20Value > ema50Value) {
    confidence += 20;
    reasons.push('EMA 20 فوق EMA 50');
    if (!signalType) signalType = 'BUY';
  } else {
    confidence += 20;
    reasons.push('EMA 50 فوق EMA 20');
    if (!signalType) signalType = 'SELL';
  }

  // BOS confirmation
  if (indicators.bos.bullish && signalType === 'BUY') {
    confidence += 15;
    reasons.push('BOS صعودي مؤكد');
  } else if (indicators.bos.bearish && signalType === 'SELL') {
    confidence += 15;
    reasons.push('BOS هبوطي مؤكد');
  }

  // Determine strength
  let strength: 'WEAK' | 'MODERATE' | 'STRONG' = 'WEAK';
  if (confidence >= 70) strength = 'STRONG';
  else if (confidence >= 50) strength = 'MODERATE';

  if (confidence < 40) {
    return null;
  }

  const stopLoss = signalType === 'BUY'
    ? lastClose - (atrValue * 2)
    : lastClose + (atrValue * 2);

  return {
    type: signalType,
    strength,
    price: lastClose,
    stopLoss,
    takeProfit1: signalType === 'BUY' ? lastClose + (atrValue * 1.5) : lastClose - (atrValue * 1.5),
    takeProfit2: signalType === 'BUY' ? lastClose + (atrValue * 3) : lastClose - (atrValue * 3),
    takeProfit3: signalType === 'BUY' ? lastClose + (atrValue * 4.5) : lastClose - (atrValue * 4.5),
    reason: reasons.join(' | '),
    confidence: Math.min(confidence, 95),
    indicators: {
      rsi: rsiValue,
      macd: macdValue,
      ema20: ema20Value,
      ema50: ema50Value,
    },
  };
};

// Available symbols
const DEFAULT_SYMBOLS: Symbol[] = [
  { symbol: 'BTCUSDT', name: 'Bitcoin', type: 'crypto' },
  { symbol: 'ETHUSDT', name: 'Ethereum', type: 'crypto' },
  { symbol: 'BNBUSDT', name: 'BNB', type: 'crypto' },
  { symbol: 'SOLUSDT', name: 'Solana', type: 'crypto' },
  { symbol: 'XRPUSDT', name: 'Ripple', type: 'crypto' },
  { symbol: 'DOGEUSDT', name: 'Dogecoin', type: 'crypto' },
  { symbol: 'ADAUSDT', name: 'Cardano', type: 'crypto' },
  { symbol: 'MATICUSDT', name: 'Polygon', type: 'crypto' },
];

export function useMarketData() {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const {
    selectedSymbol,
    selectedTimeframe,
    setMarketData,
    setSymbols,
    setLoading,
    setError,
  } = useTradingStore();

  // Fetch all market data
  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch candles and ticker in parallel
      const [candles, ticker] = await Promise.all([
        fetchCandles(selectedSymbol, selectedTimeframe, 500),
        fetchTicker24h(selectedSymbol),
      ]);

      if (candles.length === 0) {
        throw new Error('No candles data received');
      }

      // Calculate indicators
      const indicators = calculateAllIndicators(candles);

      // Generate signal
      const signal = generateSignal(candles, indicators);

      // Build market data
      const marketData: MarketData = {
        symbol: selectedSymbol,
        timeframe: selectedTimeframe,
        candles,
        currentPrice: ticker?.currentPrice || candles[candles.length - 1].close,
        change24h: ticker?.change24h || 0,
        high24h: ticker?.high24h || Math.max(...candles.map(c => c.high)),
        low24h: ticker?.low24h || Math.min(...candles.map(c => c.low)),
        volume24h: ticker?.volume24h || 0,
        indicators,
        signal,
      };

      setMarketData(marketData);
    } catch (err) {
      setError('خطأ في جلب البيانات من Binance');
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedSymbol, selectedTimeframe, setMarketData, setLoading, setError]);

  // Initialize
  useEffect(() => {
    setSymbols(DEFAULT_SYMBOLS);
    fetchAllData();

    // Live update every 5 seconds
    intervalRef.current = setInterval(() => {
      fetchAllData();
    }, 5000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchAllData, setSymbols]);

  // Refresh data manually
  const refresh = useCallback(() => {
    fetchAllData();
  }, [fetchAllData]);

  return { refresh };
}

export function useAIPrediction() {
  const { marketData, setAIPrediction } = useTradingStore();

  const generatePrediction = useCallback(async () => {
    if (!marketData || marketData.candles.length < 50) return;

    try {
      // Simple AI prediction based on technical analysis
      const closes = marketData.candles.slice(-50).map(c => c.close);
      const lastClose = closes[closes.length - 1];
      const avgClose = closes.reduce((a, b) => a + b, 0) / closes.length;
      
      const rsi = marketData.indicators?.rsi[marketData.indicators.rsi.length - 1] || 50;
      const macd = marketData.indicators?.macd.macd[marketData.indicators.macd.macd.length - 1] || 0;
      const macdSignal = marketData.indicators?.macd.signal[marketData.indicators.macd.signal.length - 1] || 0;

      // Calculate trend direction
      let bullishScore = 0;
      let bearishScore = 0;

      if (lastClose > avgClose) bullishScore += 20;
      else bearishScore += 20;

      if (rsi < 40) bullishScore += 30;
      else if (rsi > 60) bearishScore += 30;

      if (macd > macdSignal) bullishScore += 25;
      else bearishScore += 25;

      if (marketData.indicators?.bos.bullish) bullishScore += 25;
      if (marketData.indicators?.bos.bearish) bearishScore += 25;

      let direction: 'bullish' | 'bearish' | 'neutral' = 'neutral';
      let confidence = 50;

      if (bullishScore > bearishScore + 20) {
        direction = 'bullish';
        confidence = Math.min(bullishScore, 90);
      } else if (bearishScore > bullishScore + 20) {
        direction = 'bearish';
        confidence = Math.min(bearishScore, 90);
      }

      const priceChange = direction === 'bullish' ? lastClose * 0.01 : direction === 'bearish' ? -lastClose * 0.01 : 0;

      setAIPrediction({
        direction,
        confidence,
        nextPrice: lastClose + priceChange,
      });
    } catch (err) {
      console.error('AI prediction error:', err);
    }
  }, [marketData, setAIPrediction]);

  return { generatePrediction };
}
