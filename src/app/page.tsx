'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp, TrendingDown, Activity, BarChart3, Bell, User, Zap, Target,
  AlertTriangle, RefreshCw, ChevronUp, ChevronDown, Search, Star, StarOff,
  LineChart, Brain, Wallet, Crown, Menu, X, Globe, PieChart, Flame,
  ArrowUpRight, ArrowDownRight, Clock, DollarSign, Percent, Layers,
  Shield, AlertCircle, Info, ExternalLink, Copy, Check
} from 'lucide-react';
import {
  fetchTopCryptos, fetchGlobalData, fetchTrendingCoins, fetchFearGreedIndex,
  fetchPriceHistory, formatNumber, formatPrice, formatPercent,
  calculateRSI, calculateEMA, calculateMACD, generateSignal,
  type CryptoCoin, type GlobalMarketData, type TrendingCoin, type FearGreedIndex
} from '@/lib/crypto-api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

// Time constants
const REFRESH_INTERVAL = 30000; // 30 seconds

// Watchlist storage key
const WATCHLIST_KEY = 'crypto_watchlist';

// Coin Card Component
function CoinCard({ coin, onClick, isWatched, onToggleWatch }: {
  coin: CryptoCoin;
  onClick: () => void;
  isWatched: boolean;
  onToggleWatch: () => void;
}) {
  const isPositive = coin.price_change_percentage_24h >= 0;

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4 cursor-pointer hover:border-slate-600/50 transition-all"
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <img src={coin.image} alt={coin.name} className="w-10 h-10 rounded-full" />
          <div>
            <h3 className="font-bold text-white">{coin.name}</h3>
            <p className="text-xs text-slate-400 uppercase">{coin.symbol}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">#{coin.market_cap_rank}</Badge>
          <button
            onClick={(e) => { e.stopPropagation(); onToggleWatch(); }}
            className="p-1 hover:bg-slate-700 rounded"
          >
            {isWatched ? (
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
            ) : (
              <StarOff className="w-4 h-4 text-slate-500" />
            )}
          </button>
        </div>
      </div>

      <div className="flex items-end justify-between">
        <div>
          <p className="text-2xl font-bold font-mono text-white">${formatPrice(coin.current_price)}</p>
          <div className={cn('flex items-center gap-1 text-sm', isPositive ? 'text-emerald-400' : 'text-red-400')}>
            {isPositive ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {formatPercent(coin.price_change_percentage_24h)}
          </div>
        </div>
        <div className="text-left">
          <p className="text-xs text-slate-400">Market Cap</p>
          <p className="text-sm font-mono">${formatNumber(coin.market_cap)}</p>
        </div>
      </div>

      {/* Mini Sparkline */}
      {coin.sparkline_in_7d?.price && (
        <div className="mt-3 h-10">
          <Sparkline
            data={coin.sparkline_in_7d.price}
            color={isPositive ? '#10b981' : '#ef4444'}
          />
        </div>
      )}
    </motion.div>
  );
}

// Sparkline Component
function Sparkline({ data, color, height = 40 }: { data: number[]; color: string; height?: number }) {
  if (!data || data.length === 0) return null;

  const min = Math.min(...data.filter(v => v > 0));
  const max = Math.max(...data.filter(v => v > 0));
  const range = max - min || 1;

  const points = data
    .filter(v => v > 0)
    .map((value, index, arr) => {
      const x = (index / (arr.length - 1)) * 100;
      const y = height - ((value - min) / range) * height;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg width="100%" height={height} preserveAspectRatio="none">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Fear & Greed Gauge
function FearGreedGauge({ value }: { value: number }) {
  const getColor = (val: number) => {
    if (val <= 25) return '#ef4444';
    if (val <= 45) return '#f97316';
    if (val <= 55) return '#eab308';
    if (val <= 75) return '#22c55e';
    return '#10b981';
  };

  const getLabel = (val: number) => {
    if (val <= 25) return 'خوف شديد';
    if (val <= 45) return 'خوف';
    if (val <= 55) return 'محايد';
    if (val <= 75) return 'طمع';
    return 'طمع شديد';
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-32 h-16">
        <svg viewBox="0 0 100 50" className="w-full h-full">
          <path
            d="M 10 45 A 40 40 0 0 1 90 45"
            fill="none"
            stroke="#334155"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M 10 45 A 40 40 0 0 1 90 45"
            fill="none"
            stroke={getColor(value)}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${(value / 100) * 125.6} 125.6`}
          />
        </svg>
        <div className="absolute inset-0 flex items-end justify-center pb-1">
          <span className="text-2xl font-bold" style={{ color: getColor(value) }}>
            {value}
          </span>
        </div>
      </div>
      <p className="text-sm font-medium mt-2" style={{ color: getColor(value) }}>
        {getLabel(value)}
      </p>
    </div>
  );
}

// Signal Badge
function SignalBadge({ type, strength }: { type: 'BUY' | 'SELL' | 'HOLD'; strength: 'STRONG' | 'MODERATE' | 'WEAK' }) {
  const colors = {
    BUY: 'bg-emerald-500',
    SELL: 'bg-red-500',
    HOLD: 'bg-slate-500'
  };

  const strengthColors = {
    STRONG: 'ring-2 ring-offset-2 ring-offset-slate-900',
    MODERATE: '',
    WEAK: 'opacity-70'
  };

  return (
    <Badge className={cn(colors[type], strengthColors[strength], 'text-white font-bold')}>
      {type === 'BUY' ? 'شراء' : type === 'SELL' ? 'بيع' : 'انتظار'}
      {strength !== 'WEAK' && <Zap className="w-3 h-3 ml-1" />}
    </Badge>
  );
}

// Coin Detail Modal
function CoinDetailModal({ coin, onClose }: { coin: CryptoCoin | null; onClose: () => void }) {
  const [priceHistory, setPriceHistory] = useState<{ prices: number[][], total_volumes: number[][] } | null>(null);
  const [timeframe, setTimeframe] = useState(7);
  const [signal, setSignal] = useState<{ type: 'BUY' | 'SELL' | 'HOLD'; strength: 'STRONG' | 'MODERATE' | 'WEAK'; confidence: number; reasons: string[] } | null>(null);
  const [indicators, setIndicators] = useState<{ rsi: number | null; ema20: number | null; ema50: number | null; ema200: number | null }>({ rsi: null, ema20: null, ema50: null, ema200: null });

  useEffect(() => {
    if (coin) {
      fetchPriceHistory(coin.id, timeframe).then(data => {
        if (data) {
          setPriceHistory(data);
          const prices = data.prices.map(p => p[1]);
          
          const rsi = calculateRSI(prices);
          const ema20 = calculateEMA(prices, 20);
          const ema50 = calculateEMA(prices, 50);
          const ema200 = prices.length >= 200 ? calculateEMA(prices, 200) : null;
          const macd = calculateMACD(prices);
          
          setIndicators({ rsi, ema20, ema50, ema200 });
          
          if (rsi !== null && macd !== null) {
            const sig = generateSignal(
              coin.current_price,
              rsi,
              macd,
              ema20,
              ema50,
              ema200,
              coin.price_change_percentage_24h
            );
            setSignal(sig);
          }
        }
      });
    }
  }, [coin, timeframe]);

  if (!coin) return null;

  const priceData = priceHistory?.prices.map((p, i) => ({
    time: p[0],
    price: p[1],
    volume: priceHistory?.total_volumes[i]?.[1] || 0
  })) || [];

  const minPrice = Math.min(...priceData.map(d => d.price));
  const maxPrice = Math.max(...priceData.map(d => d.price));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <img src={coin.image} alt={coin.name} className="w-12 h-12 rounded-full" />
              <div>
                <h2 className="text-2xl font-bold text-white">{coin.name}</h2>
                <p className="text-slate-400 uppercase">{coin.symbol}</p>
              </div>
              <Badge variant="outline">#{coin.market_cap_rank}</Badge>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-6 h-6" />
            </Button>
          </div>

          <div className="flex items-center gap-6 mt-4">
            <div>
              <p className="text-3xl font-bold font-mono text-white">${formatPrice(coin.current_price)}</p>
              <div className={cn(
                'flex items-center gap-1 text-sm',
                coin.price_change_percentage_24h >= 0 ? 'text-emerald-400' : 'text-red-400'
              )}>
                {coin.price_change_percentage_24h >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                {formatPercent(coin.price_change_percentage_24h)} (24h)
              </div>
            </div>

            {signal && (
              <div className="flex flex-col items-center gap-1">
                <SignalBadge type={signal.type} strength={signal.strength} />
                <span className="text-xs text-slate-400">الثقة: {signal.confidence}%</span>
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <ScrollArea className="h-[60vh]">
          <div className="p-6 space-y-6">
            {/* Timeframe Tabs */}
            <Tabs value={timeframe.toString()} onValueChange={(v) => setTimeframe(parseInt(v))}>
              <TabsList className="bg-slate-800">
                <TabsTrigger value="1">1D</TabsTrigger>
                <TabsTrigger value="7">7D</TabsTrigger>
                <TabsTrigger value="30">30D</TabsTrigger>
                <TabsTrigger value="90">90D</TabsTrigger>
                <TabsTrigger value="365">1Y</TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Price Chart */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-sm">الرسم البياني للسعر</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 relative">
                  {priceData.length > 0 && (
                    <svg width="100%" height="100%" preserveAspectRatio="none">
                      {/* Price line */}
                      <polyline
                        points={priceData.map((d, i) => {
                          const x = (i / (priceData.length - 1)) * 100;
                          const y = 256 - ((d.price - minPrice) / (maxPrice - minPrice)) * 240;
                          return `${x}%,${y}`;
                        }).join(' ')}
                        fill="none"
                        stroke={coin.price_change_percentage_24h >= 0 ? '#10b981' : '#ef4444'}
                        strokeWidth="2"
                      />
                    </svg>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Technical Indicators */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs text-slate-400">RSI (14)</span>
                  </div>
                  <p className={cn(
                    'text-xl font-bold font-mono',
                    (indicators.rsi ?? 50) < 30 ? 'text-emerald-400' : (indicators.rsi ?? 50) > 70 ? 'text-red-400' : 'text-white'
                  )}>
                    {indicators.rsi?.toFixed(1) || '-'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {(indicators.rsi ?? 50) < 30 ? 'تشبع بيعي' : (indicators.rsi ?? 50) > 70 ? 'تشبع شرائي' : 'محايد'}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <LineChart className="w-4 h-4 text-amber-400" />
                    <span className="text-xs text-slate-400">EMA 20</span>
                  </div>
                  <p className="text-xl font-bold font-mono text-white">
                    ${indicators.ema20?.toFixed(2) || '-'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {coin.current_price > (indicators.ema20 || 0) ? 'فوق EMA' : 'تحت EMA'}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <LineChart className="w-4 h-4 text-purple-400" />
                    <span className="text-xs text-slate-400">EMA 50</span>
                  </div>
                  <p className="text-xl font-bold font-mono text-white">
                    ${indicators.ema50?.toFixed(2) || '-'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {indicators.ema20 && indicators.ema50 && indicators.ema20 > indicators.ema50 ? 'صعودي' : 'هبوطي'}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-4 h-4 text-rose-400" />
                    <span className="text-xs text-slate-400">التغير 7D</span>
                  </div>
                  <p className={cn(
                    'text-xl font-bold font-mono',
                    coin.price_change_percentage_7d >= 0 ? 'text-emerald-400' : 'text-red-400'
                  )}>
                    {formatPercent(coin.price_change_percentage_7d)}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Signal Reasons */}
            {signal && signal.reasons.length > 0 && (
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Brain className="w-4 h-4 text-purple-400" />
                    أسباب الإشارة
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {signal.reasons.map((reason, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Info className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-800/50 rounded-xl">
                <p className="text-xs text-slate-400 mb-1">Market Cap</p>
                <p className="text-lg font-bold font-mono">${formatNumber(coin.market_cap)}</p>
              </div>
              <div className="p-4 bg-slate-800/50 rounded-xl">
                <p className="text-xs text-slate-400 mb-1">Volume 24h</p>
                <p className="text-lg font-bold font-mono">${formatNumber(coin.total_volume)}</p>
              </div>
              <div className="p-4 bg-slate-800/50 rounded-xl">
                <p className="text-xs text-slate-400 mb-1">أعلى 24h</p>
                <p className="text-lg font-bold font-mono text-emerald-400">${formatPrice(coin.high_24h)}</p>
              </div>
              <div className="p-4 bg-slate-800/50 rounded-xl">
                <p className="text-xs text-slate-400 mb-1">أدنى 24h</p>
                <p className="text-lg font-bold font-mono text-red-400">${formatPrice(coin.low_24h)}</p>
              </div>
              <div className="p-4 bg-slate-800/50 rounded-xl">
                <p className="text-xs text-slate-400 mb-1">ATH</p>
                <p className="text-lg font-bold font-mono">${formatPrice(coin.ath)}</p>
                <p className="text-xs text-red-400">{formatPercent(coin.ath_change_percentage)} من ATH</p>
              </div>
              <div className="p-4 bg-slate-800/50 rounded-xl">
                <p className="text-xs text-slate-400 mb-1">ATL</p>
                <p className="text-lg font-bold font-mono">${formatPrice(coin.atl)}</p>
                <p className="text-xs text-emerald-400">+{Math.abs(coin.atl_change_percentage).toFixed(0)}% من ATL</p>
              </div>
            </div>

            {/* Supply Info */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-sm">العرض</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-slate-400">العرض المتداول</span>
                    <span className="font-mono">{formatNumber(coin.circulating_supply)} {coin.symbol.toUpperCase()}</span>
                  </div>
                  {coin.total_supply && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">العرض الكلي</span>
                      <span className="font-mono">{formatNumber(coin.total_supply)} {coin.symbol.toUpperCase()}</span>
                    </div>
                  )}
                  {coin.max_supply && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">العرض الأقصى</span>
                      <span className="font-mono">{formatNumber(coin.max_supply)} {coin.symbol.toUpperCase()}</span>
                    </div>
                  )}
                  {coin.total_supply && (
                    <Progress value={(coin.circulating_supply / coin.total_supply) * 100} className="h-2" />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </ScrollArea>
      </motion.div>
    </motion.div>
  );
}

// Main Platform Component
export default function CryptoPlatform() {
  const [coins, setCoins] = useState<CryptoCoin[]>([]);
  const [globalData, setGlobalData] = useState<GlobalMarketData | null>(null);
  const [trending, setTrending] = useState<TrendingCoin[]>([]);
  const [fearGreed, setFearGreed] = useState<FearGreedIndex | null>(null);
  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [selectedCoin, setSelectedCoin] = useState<CryptoCoin | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('market');
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  // Load watchlist from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(WATCHLIST_KEY);
    if (saved) {
      setWatchlist(JSON.parse(saved));
    }
  }, []);

  // Save watchlist to localStorage
  useEffect(() => {
    localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
  }, [watchlist]);

  // Fetch all data
  const fetchAllData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [coinsData, global, trendingData, fgData] = await Promise.all([
        fetchTopCryptos(50),
        fetchGlobalData(),
        fetchTrendingCoins(),
        fetchFearGreedIndex()
      ]);
      setCoins(coinsData);
      setGlobalData(global);
      setTrending(trendingData);
      setFearGreed(fgData);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial fetch and interval
  useEffect(() => {
    fetchAllData();
    const interval = setInterval(fetchAllData, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchAllData]);

  // Toggle watchlist
  const toggleWatchlist = (coinId: string) => {
    setWatchlist(prev =>
      prev.includes(coinId)
        ? prev.filter(id => id !== coinId)
        : [...prev, coinId]
    );
  };

  // Filter coins by search
  const filteredCoins = coins.filter(coin =>
    coin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    coin.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Get watchlist coins
  const watchlistCoins = coins.filter(coin => watchlist.includes(coin.id));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-800/50 backdrop-blur-sm bg-slate-950/80 sticky top-0 z-40">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <motion.div
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.5 }}
                className="p-2 bg-gradient-to-br from-cyan-500 to-emerald-500 rounded-xl"
              >
                <BarChart3 className="w-6 h-6 text-white" />
              </motion.div>
              <div>
                <h1 className="text-lg font-bold">CryptoAnalyzer</h1>
                <p className="text-xs text-slate-400">تحليل سوق الكريبتو</p>
              </div>
            </div>

            {/* Global Stats */}
            {globalData && (
              <div className="hidden md:flex items-center gap-6">
                <div className="text-center">
                  <p className="text-xs text-slate-400">Market Cap</p>
                  <p className="font-bold font-mono">${formatNumber(globalData.total_market_cap.usd)}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-400">Volume 24h</p>
                  <p className="font-bold font-mono">${formatNumber(globalData.total_volume.usd)}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-400">BTC Dominance</p>
                  <p className="font-bold font-mono text-amber-400">{globalData.market_cap_percentage.btc?.toFixed(1)}%</p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 hidden sm:block">
                آخر تحديث: {lastUpdate.toLocaleTimeString('ar')}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={fetchAllData}
                disabled={isLoading}
                className="border-slate-700"
              >
                <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-4">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {/* Market Cap Change */}
          <Card className="bg-slate-800/30 border-slate-700/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-cyan-400" />
                <span className="text-xs text-slate-400">تغير Market Cap</span>
              </div>
              <p className={cn(
                'text-xl font-bold font-mono mt-2',
                (globalData?.market_cap_change_percentage_24h_usd || 0) >= 0 ? 'text-emerald-400' : 'text-red-400'
              )}>
                {formatPercent(globalData?.market_cap_change_percentage_24h_usd || 0)}
              </p>
            </CardContent>
          </Card>

          {/* Active Cryptos */}
          <Card className="bg-slate-800/30 border-slate-700/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-purple-400" />
                <span className="text-xs text-slate-400">العملات النشطة</span>
              </div>
              <p className="text-xl font-bold font-mono mt-2 text-white">
                {formatNumber(globalData?.active_cryptocurrencies || 0, 0)}
              </p>
            </CardContent>
          </Card>

          {/* Fear & Greed */}
          <Card className="bg-slate-800/30 border-slate-700/50">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-orange-400" />
                    <span className="text-xs text-slate-400">Fear & Greed</span>
                  </div>
                  <p className="text-sm mt-1" style={{ color: fearGreed ? undefined : '#94a3b8' }}>
                    {fearGreed?.value_classification || 'جاري التحميل...'}
                  </p>
                </div>
                {fearGreed && <FearGreedGauge value={parseInt(fearGreed.value)} />}
              </div>
            </CardContent>
          </Card>

          {/* Markets */}
          <Card className="bg-slate-800/30 border-slate-700/50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <PieChart className="w-5 h-5 text-emerald-400" />
                <span className="text-xs text-slate-400">الأسواق</span>
              </div>
              <p className="text-xl font-bold font-mono mt-2 text-white">
                {formatNumber(globalData?.markets || 0, 0)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="ابحث عن عملة..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-slate-800/50 border-slate-700 pr-10"
            />
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-800/50 border border-slate-700 mb-6">
            <TabsTrigger value="market" className="data-[state=active]:bg-slate-700">
              <BarChart3 className="w-4 h-4 ml-2" />
              السوق
            </TabsTrigger>
            <TabsTrigger value="trending" className="data-[state=active]:bg-slate-700">
              <Flame className="w-4 h-4 ml-2" />
              الرائجة
            </TabsTrigger>
            <TabsTrigger value="watchlist" className="data-[state=active]:bg-slate-700">
              <Star className="w-4 h-4 ml-2" />
              المفضلة ({watchlist.length})
            </TabsTrigger>
          </TabsList>

          {/* Market Tab */}
          <TabsContent value="market">
            {isLoading && coins.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(12)].map((_, i) => (
                  <div key={i} className="bg-slate-800/30 rounded-xl p-4 animate-pulse">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-slate-700 rounded-full" />
                      <div className="flex-1">
                        <div className="h-4 bg-slate-700 rounded w-20 mb-2" />
                        <div className="h-3 bg-slate-700 rounded w-12" />
                      </div>
                    </div>
                    <div className="h-6 bg-slate-700 rounded w-24 mb-2" />
                    <div className="h-10 bg-slate-700 rounded" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence mode="popLayout">
                  {filteredCoins.map((coin) => (
                    <motion.div
                      key={coin.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                    >
                      <CoinCard
                        coin={coin}
                        onClick={() => setSelectedCoin(coin)}
                        isWatched={watchlist.includes(coin.id)}
                        onToggleWatch={() => toggleWatchlist(coin.id)}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </TabsContent>

          {/* Trending Tab */}
          <TabsContent value="trending">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {trending.map((t, i) => (
                <motion.div
                  key={t.item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <img src={t.item.large} alt={t.item.name} className="w-10 h-10 rounded-full" />
                    <div>
                      <h3 className="font-bold">{t.item.name}</h3>
                      <p className="text-xs text-slate-400 uppercase">{t.item.symbol}</p>
                    </div>
                    <Badge className="mr-auto bg-amber-500">
                      <Flame className="w-3 h-3 ml-1" />
                      #{i + 1}
                    </Badge>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Market Cap Rank</span>
                    <span className="font-mono">#{t.item.market_cap_rank || 'N/A'}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* Watchlist Tab */}
          <TabsContent value="watchlist">
            {watchlistCoins.length === 0 ? (
              <div className="text-center py-16">
                <Star className="w-16 h-16 mx-auto text-slate-600 mb-4" />
                <h3 className="text-xl font-bold mb-2">قائمة المفضلة فارغة</h3>
                <p className="text-slate-400">أضف العملات للمتابعة بالنقر على نجمة العملة</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {watchlistCoins.map((coin) => (
                  <CoinCard
                    key={coin.id}
                    coin={coin}
                    onClick={() => setSelectedCoin(coin)}
                    isWatched={true}
                    onToggleWatch={() => toggleWatchlist(coin.id)}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Coin Detail Modal */}
      <AnimatePresence>
        {selectedCoin && (
          <CoinDetailModal coin={selectedCoin} onClose={() => setSelectedCoin(null)} />
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="border-t border-slate-800/50 mt-8 py-4 px-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <p className="text-xs text-slate-500">
            ⚠️ هذه المنصة للأغراض التعليمية فقط. البيانات من CoinGecko. استشر مستشاراً مالياً قبل التداول.
          </p>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              <Clock className="w-3 h-3 ml-1" />
              تحديث كل 30 ثانية
            </Badge>
          </div>
        </div>
      </footer>
    </div>
  );
}
