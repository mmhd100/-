// data.js - محسّن للبيانات الحقيقية فقط
class BinanceData {
    constructor() {
        this.baseUrl = 'https://api.binance.com/api/v3';
        this.cache = new Map();
        this.cacheTimeout = 30000; // 30 ثانية فقط للتخزين المؤقت
    }

    // جلب بيانات الشموع من Binance API - محسّن
    async getKlines(symbol, interval, limit = 500) {
        const cacheKey = `${symbol}-${interval}-${limit}`;
        const cached = this.cache.get(cacheKey);
        
        // التحقق من التخزين المؤقت
        if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
            return cached.data;
        }
        
        try {
            const url = `${this.baseUrl}/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
            console.log(`جلب البيانات الحقيقية من: ${url}`);
            
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`خطأ في الشبكة: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (!data || data.length === 0) {
                throw new Error('لا توجد بيانات متاحة من Binance');
            }
            
            // تحويل البيانات إلى تنسيق مناسب
            const formattedData = data.map(candle => ({
                timestamp: candle[0],
                open: parseFloat(candle[1]),
                high: parseFloat(candle[2]),
                low: parseFloat(candle[3]),
                close: parseFloat(candle[4]),
                volume: parseFloat(candle[5]),
                closeTime: candle[6],
                quoteVolume: parseFloat(candle[7]),
                trades: candle[8]
            }));
            
            // تخزين في الذاكرة المؤقتة
            this.cache.set(cacheKey, {
                timestamp: Date.now(),
                data: formattedData
            });
            
            console.log(`تم جلب ${formattedData.length} شمعة حقيقية لـ ${symbol} ${interval}`);
            return formattedData;
            
        } catch (error) {
            console.error(`خطأ في جلب البيانات الحقيقية لـ ${symbol}:`, error);
            throw new Error(`فشل في جلب البيانات: ${error.message}`);
        }
    }

    // جلب سعر السوق الحالي - محسّن
    async getCurrentPrice(symbol) {
        try {
            const url = `${this.baseUrl}/ticker/price?symbol=${symbol}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`خطأ في جلب السعر: ${response.status}`);
            }
            
            const data = await response.json();
            return parseFloat(data.price);
            
        } catch (error) {
            console.error(`خطأ في جلب السعر الحقيقي لـ ${symbol}:`, error);
            throw error; // نعيد الخطأ بدلاً من استخدام بيانات وهمية
        }
    }

    // جلب معلومات 24h ticker - محسّن
    async get24hrTicker(symbol) {
        try {
            const url = `${this.baseUrl}/ticker/24hr?symbol=${symbol}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`خطأ في جلب بيانات 24h: ${response.status}`);
            }
            
            const data = await response.json();
            return {
                priceChange: parseFloat(data.priceChange),
                priceChangePercent: parseFloat(data.priceChangePercent),
                volume: parseFloat(data.volume),
                quoteVolume: parseFloat(data.quoteVolume)
            };
            
        } catch (error) {
            console.error(`خطأ في جلب بيانات 24h لـ ${symbol}:`, error);
            throw error;
        }
    }

    // تنظيف الذاكرة المؤقتة
    clearCache() {
        this.cache.clear();
        console.log('تم تنظيف الذاكرة المؤقتة');
    }
}

// إنشاء نسخة عامة للاستخدام
const binanceData = new BinanceData();