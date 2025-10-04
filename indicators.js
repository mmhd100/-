// indicators.js - حساب المؤشرات الفنية (مُحسّن ومُصحّح)
class TechnicalIndicators {
    // حساب المتوسط المتحرك البسيط (SMA) - مُحسّن
    static calculateSMA(data, period) {
        if (!data || !Array.isArray(data) || data.length === 0) {
            console.warn('بيانات غير صالحة لحساب SMA');
            return new Array(period).fill(0);
        }
        
        if (data.length < period) {
            console.warn(`بيانات غير كافية لحساب SMA ${period}. تحتاج ${period} نقطة على الأقل، المتوفر: ${data.length}`);
            // إرجاع مصفوفة بنفس طول البيانات مع قيم أولية
            return new Array(data.length).fill(data[0] || 0);
        }
        
        const sma = new Array(data.length).fill(0);
        
        for (let i = 0; i < data.length; i++) {
            if (i < period - 1) {
                // للنقاط الأولى، حساب متوسط البيانات المتاحة
                let sum = 0;
                for (let j = 0; j <= i; j++) {
                    sum += data[j];
                }
                sma[i] = sum / (i + 1);
            } else {
                // حساب SMA كامل
                let sum = 0;
                for (let j = 0; j < period; j++) {
                    sum += data[i - j];
                }
                sma[i] = sum / period;
            }
        }
        
        return sma;
    }

    // حساب المتوسط المتحرك الأسي (EMA) - مُحسّن
    static calculateEMA(data, period) {
        if (!data || !Array.isArray(data) || data.length === 0) {
            console.warn('بيانات غير صالحة لحساب EMA');
            return new Array(period).fill(0);
        }
        
        if (data.length < period) {
            console.warn(`بيانات غير كافية لحساب EMA ${period}`);
            return new Array(data.length).fill(data[0] || 0);
        }
        
        const ema = [];
        const multiplier = 2 / (period + 1);
        
        // البدء بقيمة أولية (SMA للفترة الأولى)
        let smaSum = 0;
        for (let i = 0; i < period; i++) {
            smaSum += data[i];
        }
        ema.push(smaSum / period);
        
        // حساب EMA للبيانات المتبقية
        for (let i = period; i < data.length; i++) {
            const currentEMA = (data[i] * multiplier) + (ema[ema.length - 1] * (1 - multiplier));
            ema.push(currentEMA);
        }
        
        // دمج القيم الأولى مع EMA المحسوب
        const fullEMA = new Array(data.length).fill(0);
        for (let i = 0; i < period - 1; i++) {
            fullEMA[i] = data[i]; // استخدام القيم الفعلية للنقاط الأولى
        }
        for (let i = 0; i < ema.length; i++) {
            fullEMA[period - 1 + i] = ema[i];
        }
        
        return fullEMA;
    }

    // حساب مؤشر RSI - مُحسّن
    static calculateRSI(data, period = 14) {
        if (!data || !Array.isArray(data) || data.length < period + 1) {
            console.warn(`بيانات غير كافية لحساب RSI. تحتاج ${period + 1} نقطة على الأقل، المتوفر: ${data?.length || 0}`);
            return new Array(data?.length || period).fill(50);
        }
        
        const gains = new Array(data.length).fill(0);
        const losses = new Array(data.length).fill(0);
        
        // حساب المكاسب والخسائر
        for (let i = 1; i < data.length; i++) {
            const change = data[i] - data[i - 1];
            gains[i] = change > 0 ? change : 0;
            losses[i] = change < 0 ? Math.abs(change) : 0;
        }
        
        const rsi = new Array(data.length).fill(50);
        
        // حساب أول متوسط للمكاسب والخسائر
        let avgGain = 0;
        let avgLoss = 0;
        
        for (let i = 1; i <= period; i++) {
            avgGain += gains[i];
            avgLoss += losses[i];
        }
        
        avgGain /= period;
        avgLoss /= period;
        
        // أول قيمة RSI
        if (avgLoss === 0) {
            rsi[period] = 100;
        } else {
            const rs = avgGain / avgLoss;
            rsi[period] = 100 - (100 / (1 + rs));
        }
        
        // حساب بقية القيم
        for (let i = period + 1; i < data.length; i++) {
            avgGain = ((avgGain * (period - 1)) + gains[i]) / period;
            avgLoss = ((avgLoss * (period - 1)) + losses[i]) / period;
            
            if (avgLoss === 0) {
                rsi[i] = 100;
            } else {
                const rs = avgGain / avgLoss;
                rsi[i] = 100 - (100 / (1 + rs));
            }
        }
        
        // تعبئة القيم الأولى
        for (let i = 0; i < period; i++) {
            rsi[i] = 50;
        }
        
        return rsi;
    }

    // حساب مؤشر MACD - مُحسّن
    static calculateMACD(data, fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) {
        if (!data || !Array.isArray(data) || data.length < slowPeriod) {
            console.warn(`بيانات غير كافية لحساب MACD. تحتاج ${slowPeriod} نقطة على الأقل`);
            const emptyArray = new Array(data?.length || slowPeriod).fill(0);
            return {
                macdLine: emptyArray,
                signalLine: emptyArray,
                histogram: emptyArray
            };
        }
        
        // حساب EMA السريع والبطيء
        const fastEMA = this.calculateEMA(data, fastPeriod);
        const slowEMA = this.calculateEMA(data, slowPeriod);
        
        // حساب خط MACD
        const macdLine = new Array(data.length).fill(0);
        for (let i = 0; i < data.length; i++) {
            macdLine[i] = fastEMA[i] - slowEMA[i];
        }
        
        // حساب خط الإشارة (EMA لخط MACD)
        const signalLine = this.calculateEMA(macdLine, signalPeriod);
        
        // حساب الهيستوجرام
        const histogram = new Array(data.length).fill(0);
        for (let i = 0; i < data.length; i++) {
            histogram[i] = macdLine[i] - signalLine[i];
        }
        
        return {
            macdLine,
            signalLine,
            histogram
        };
    }

    // حساب بولينجر باندز - مُحسّن
    static calculateBollingerBands(data, period = 20, multiplier = 2) {
        if (!data || !Array.isArray(data) || data.length < period) {
            console.warn(`بيانات غير كافية لحساب Bollinger Bands. تحتاج ${period} نقطة على الأقل`);
            const emptyArray = new Array(data?.length || period).fill(data?.[0] || 0);
            return {
                middle: emptyArray,
                upper: emptyArray.map(val => val * (1 + multiplier/100)),
                lower: emptyArray.map(val => val * (1 - multiplier/100))
            };
        }
        
        const middle = this.calculateSMA(data, period);
        const upper = new Array(data.length).fill(0);
        const lower = new Array(data.length).fill(0);
        
        for (let i = period - 1; i < data.length; i++) {
            // حساب الانحراف المعياري للفترة
            let sumSquaredDiff = 0;
            const startIndex = i - period + 1;
            
            for (let j = startIndex; j <= i; j++) {
                sumSquaredDiff += Math.pow(data[j] - middle[i], 2);
            }
            
            const stdDev = Math.sqrt(sumSquaredDiff / period);
            
            upper[i] = middle[i] + (multiplier * stdDev);
            lower[i] = middle[i] - (multiplier * stdDev);
        }
        
        // تعبئة القيم الأولى
        for (let i = 0; i < period - 1; i++) {
            upper[i] = data[i] * (1 + multiplier/100);
            lower[i] = data[i] * (1 - multiplier/100);
        }
        
        return {
            middle,
            upper,
            lower
        };
    }

    // تحديد التقاطعات بين خطين - مُحسّن
    static checkCross(current, previous, referenceCurrent, referencePrevious) {
        if (previous === undefined || referencePrevious === undefined || 
            current === undefined || referenceCurrent === undefined) {
            return 'none';
        }
        
        // تقاطع صاعد: كان أقل وأصبح أعلى
        if (previous <= referencePrevious && current > referenceCurrent) {
            return 'bullish';
        }
        // تقاطع هابط: كان أعلى وأصبح أقل
        if (previous >= referencePrevious && current < referenceCurrent) {
            return 'bearish';
        }
        return 'none';
    }

    // تحديد اتجاه السوق بناءً على المتوسطات - مُحسّن
    static getTrend(emaShort, emaLong) {
        if (!emaShort || !emaLong || !Array.isArray(emaShort) || !Array.isArray(emaLong) || 
            emaShort.length === 0 || emaLong.length === 0) {
            return 'neutral';
        }
        
        const currentEmaShort = emaShort[emaShort.length - 1];
        const currentEmaLong = emaLong[emaLong.length - 1];
        const previousEmaShort = emaShort[emaShort.length - 2];
        const previousEmaLong = emaLong[emaLong.length - 2];
        
        if (currentEmaShort > currentEmaLong && previousEmaShort > previousEmaLong) {
            return 'bullish';
        } else if (currentEmaShort < currentEmaLong && previousEmaShort < previousEmaLong) {
            return 'bearish';
        } else {
            return 'neutral';
        }
    }

    // تحليل قوة الاتجاه - مُحسّن
    static getTrendStrength(emaShort, emaLong) {
        if (!emaShort || !emaLong || emaShort.length === 0 || emaLong.length === 0) {
            return 0;
        }
        
        const currentEmaShort = emaShort[emaShort.length - 1];
        const currentEmaLong = emaLong[emaLong.length - 1];
        
        if (currentEmaLong === 0) return 0;
        
        const strength = Math.abs((currentEmaShort - currentEmaLong) / currentEmaLong * 100);
        
        // تطبيع القوة بين 0 و 100
        return Math.min(strength * 2, 100);
    }

    // تحليل موقف السعر بالنسبة للمتوسط المتحرك - مُحسّن
    static analyzePricePosition(price, movingAverage) {
        if (typeof price !== 'number' || typeof movingAverage !== 'number' || 
            isNaN(price) || isNaN(movingAverage) || movingAverage === 0) {
            return { status: 'unknown', difference: 0, description: 'بيانات غير متاحة' };
        }
        
        const difference = ((price - movingAverage) / movingAverage) * 100;
        const absDifference = Math.abs(difference);
        
        if (absDifference < 0.5) {
            return { 
                status: 'at_level', 
                difference: difference, 
                description: `عند مستوى المتوسط المتحرك (${difference.toFixed(2)}%)` 
            };
        } else if (difference > 0) {
            return { 
                status: 'above', 
                difference: difference, 
                description: `فوق المتوسط المتحرك (+${difference.toFixed(2)}%)` 
            };
        } else {
            return { 
                status: 'below', 
                difference: difference, 
                description: `تحت المتوسط المتحرك (${difference.toFixed(2)}%)` 
            };
        }
    }

    // حساب معدل التغير (ROC) - مُحسّن
    static calculateROC(data, period = 12) {
        if (!data || !Array.isArray(data) || data.length < period + 1) {
            console.warn(`بيانات غير كافية لحساب ROC. تحتاج ${period + 1} نقطة على الأقل`);
            return new Array(data?.length || 0).fill(0);
        }
        
        const roc = new Array(data.length).fill(0);
        
        for (let i = period; i < data.length; i++) {
            if (data[i - period] !== 0) {
                roc[i] = ((data[i] - data[i - period]) / data[i - period]) * 100;
            }
        }
        
        return roc;
    }

    // دالة مساعدة لتحليل الاتجاه العام بناءً على متعددة المؤشرات
    static comprehensiveTrendAnalysis(prices, shortPeriod = 20, mediumPeriod = 50, longPeriod = 100) {
        const ema20 = this.calculateEMA(prices, shortPeriod);
        const ema50 = this.calculateEMA(prices, mediumPeriod);
        const ema100 = this.calculateEMA(prices, longPeriod);
        const rsi = this.calculateRSI(prices, 14);
        
        const currentPrice = prices[prices.length - 1];
        const currentEma20 = ema20[ema20.length - 1];
        const currentEma50 = ema50[ema50.length - 1];
        const currentEma100 = ema100[ema100.length - 1];
        const currentRsi = rsi[rsi.length - 1];
        
        // تحليل الاتجاه بناءً على المتوسطات
        let trendScore = 0;
        let trend = 'neutral';
        
        if (currentPrice > currentEma20 && currentEma20 > currentEma50 && currentEma50 > currentEma100) {
            trendScore += 2;
        } else if (currentPrice < currentEma20 && currentEma20 < currentEma50 && currentEma50 < currentEma100) {
            trendScore -= 2;
        }
        
        // إضافة تأثير RSI
        if (currentRsi > 60) trendScore += 1;
        if (currentRsi < 40) trendScore -= 1;
        
        // تحديد الاتجاه النهائي
        if (trendScore >= 2) {
            trend = 'strong_bullish';
        } else if (trendScore > 0) {
            trend = 'bullish';
        } else if (trendScore <= -2) {
            trend = 'strong_bearish';
        } else if (trendScore < 0) {
            trend = 'bearish';
        }
        
        return {
            trend,
            trendScore,
            indicators: {
                ema20: currentEma20,
                ema50: currentEma50,
                ema100: currentEma100,
                rsi: currentRsi,
                price: currentPrice
            },
            timestamp: Date.now()
        };
    }
}

// دالة مساعدة لتحليل حالة RSI - مُحسّن
function analyzeRSI(rsiValue) {
    if (typeof rsiValue !== 'number' || isNaN(rsiValue)) {
        return { status: 'unknown', signal: 'neutral', description: 'قيمة RSI غير متاحة' };
    }
    
    if (rsiValue < 20) {
        return { status: 'extremely_oversold', signal: 'strong_buy', description: 'ذروة بيع شديدة - فرصة شراء قوية' };
    } else if (rsiValue < 30) {
        return { status: 'oversold', signal: 'buy', description: 'ذروة بيع - فرصة شراء' };
    } else if (rsiValue > 80) {
        return { status: 'extremely_overbought', signal: 'strong_sell', description: 'ذروة شراء شديدة - فرصة بيع قوية' };
    } else if (rsiValue > 70) {
        return { status: 'overbought', signal: 'sell', description: 'ذروة شراء - فرصة بيع' };
    } else if (rsiValue < 45) {
        return { status: 'bearish', signal: 'neutral', description: 'منطقة هبوط' };
    } else if (rsiValue > 55) {
        return { status: 'bullish', signal: 'neutral', description: 'منطقة صعود' };
    } else {
        return { status: 'neutral', signal: 'neutral', description: 'منطقة محايدة' };
    }
}

// دالة مساعدة لتحليل MACD - مُحسّن
function analyzeMACD(macdLine, signalLine, previousMacd, previousSignal) {
    if (macdLine === undefined || signalLine === undefined || 
        typeof macdLine !== 'number' || typeof signalLine !== 'number') {
        return { signal: 'neutral', description: 'بيانات غير متاحة' };
    }
    
    const cross = TechnicalIndicators.checkCross(macdLine, previousMacd, signalLine, previousSignal);
    const histogram = macdLine - signalLine;
    
    if (cross === 'bullish') {
        return { 
            signal: 'bullish', 
            strength: histogram > 0 ? 'strong' : 'weak',
            description: histogram > 0 ? 'تقاطع صاعد قوي - إشارة شراء' : 'تقاطع صاعد - إشارة شراء'
        };
    } else if (cross === 'bearish') {
        return { 
            signal: 'bearish', 
            strength: histogram < 0 ? 'strong' : 'weak',
            description: histogram < 0 ? 'تقاطع هابط قوي - إشارة بيع' : 'تقاطع هابط - إشارة بيع'
        };
    } else if (macdLine > signalLine && histogram > 0) {
        return { signal: 'bullish', strength: 'moderate', description: 'اتجاه صاعد' };
    } else if (macdLine < signalLine && histogram < 0) {
        return { signal: 'bearish', strength: 'moderate', description: 'اتجاه هابط' };
    } else {
        return { signal: 'neutral', strength: 'none', description: 'لا يوجد إشارة واضحة' };
    }
}

// دالة مساعدة لتحليل بولينجر باندز - مُحسّن
function analyzeBollingerBands(price, upperBand, lowerBand, middleBand) {
    if (price === undefined || upperBand === undefined || lowerBand === undefined || 
        typeof price !== 'number' || typeof upperBand !== 'number' || typeof lowerBand !== 'number') {
        return { status: 'unknown', description: 'بيانات غير متاحة' };
    }
    
    const bandwidth = ((upperBand - lowerBand) / ((upperBand + lowerBand) / 2)) * 100;
    const position = ((price - lowerBand) / (upperBand - lowerBand)) * 100;
    
    if (price >= upperBand) {
        return { 
            status: 'overbought', 
            strength: position > 95 ? 'strong' : 'moderate',
            description: position > 95 ? 'السعر فوق النطاق العلوي بشكل كبير - ذروة شراء' : 'السعر عند النطاق العلوي - ذروة شراء'
        };
    } else if (price <= lowerBand) {
        return { 
            status: 'oversold', 
            strength: position < 5 ? 'strong' : 'moderate',
            description: position < 5 ? 'السعر تحت النطاق السفلي بشكل كبير - ذروة بيع' : 'السعر عند النطاق السفلي - ذروة بيع'
        };
    } else if (bandwidth < 3) {
        return { status: 'squeeze', description: 'النطاق مضغوط بشدة - تحضر لحركة قوية' };
    } else if (bandwidth < 6) {
        return { status: 'tight', description: 'النطاق مضغوط - تحضر لحركة' };
    } else if (position > 70) {
        return { status: 'upper_band', description: 'السعر قرب النطاق العلوي' };
    } else if (position < 30) {
        return { status: 'lower_band', description: 'السعر قرب النطاق السفلي' };
    } else {
        return { status: 'normal', description: 'السعر في منتصف النطاق - ظروف طبيعية' };
    }
}

// دالة مساعدة لتقييم قوة الاتجاه بشكل عام - مُحسّن
function evaluateTrendStrength(strengthValue) {
    if (typeof strengthValue !== 'number' || isNaN(strengthValue)) {
        return { level: 'none', description: 'لا يمكن تقييم قوة الاتجاه' };
    }
    
    if (strengthValue > 8) {
        return { level: 'very_strong', description: 'اتجاه قوي جداً' };
    } else if (strengthValue > 5) {
        return { level: 'strong', description: 'اتجاه قوي' };
    } else if (strengthValue > 2) {
        return { level: 'moderate', description: 'اتجاه متوسط' };
    } else if (strengthValue > 0.5) {
        return { level: 'weak', description: 'اتجاه ضعيف' };
    } else {
        return { level: 'none', description: 'لا يوجد اتجاه واضح' };
    }
}

// دالة مساعدة للتحليل الشامل
function comprehensiveAnalysis(priceData) {
    if (!priceData || !Array.isArray(priceData) || priceData.length < 50) {
        return { error: 'بيانات غير كافية للتحليل الشامل' };
    }
    
    const closes = priceData;
    const trendAnalysis = TechnicalIndicators.comprehensiveTrendAnalysis(closes);
    const rsi = TechnicalIndicators.calculateRSI(closes, 14);
    const macd = TechnicalIndicators.calculateMACD(closes);
    const bb = TechnicalIndicators.calculateBollingerBands(closes);
    
    const currentPrice = closes[closes.length - 1];
    const currentRsi = rsi[rsi.length - 1];
    const currentMacdLine = macd.macdLine[macd.macdLine.length - 1];
    const currentSignalLine = macd.signalLine[macd.signalLine.length - 1];
    const previousMacdLine = macd.macdLine[macd.macdLine.length - 2];
    const previousSignalLine = macd.signalLine[macd.signalLine.length - 2];
    
    const rsiAnalysis = analyzeRSI(currentRsi);
    const macdAnalysis = analyzeMACD(currentMacdLine, currentSignalLine, previousMacdLine, previousSignalLine);
    const bbAnalysis = analyzeBollingerBands(currentPrice, bb.upper[bb.upper.length - 1], bb.lower[bb.lower.length - 1]);
    
    // حساب النقاط الإجمالية
    let totalScore = 0;
    
    // RSI
    if (rsiAnalysis.signal === 'strong_buy') totalScore += 2;
    else if (rsiAnalysis.signal === 'buy') totalScore += 1;
    else if (rsiAnalysis.signal === 'strong_sell') totalScore -= 2;
    else if (rsiAnalysis.signal === 'sell') totalScore -= 1;
    
    // MACD
    if (macdAnalysis.signal === 'bullish' && macdAnalysis.strength === 'strong') totalScore += 2;
    else if (macdAnalysis.signal === 'bullish') totalScore += 1;
    else if (macdAnalysis.signal === 'bearish' && macdAnalysis.strength === 'strong') totalScore -= 2;
    else if (macdAnalysis.signal === 'bearish') totalScore -= 1;
    
    // الاتجاه
    if (trendAnalysis.trend === 'strong_bullish') totalScore += 2;
    else if (trendAnalysis.trend === 'bullish') totalScore += 1;
    else if (trendAnalysis.trend === 'strong_bearish') totalScore -= 2;
    else if (trendAnalysis.trend === 'bearish') totalScore -= 1;
    
    // بولينجر باندز
    if (bbAnalysis.status === 'oversold' && bbAnalysis.strength === 'strong') totalScore += 1;
    else if (bbAnalysis.status === 'overbought' && bbAnalysis.strength === 'strong') totalScore -= 1;
    
    return {
        overallScore: totalScore,
        recommendation: totalScore >= 3 ? 'strong_buy' : 
                       totalScore >= 1 ? 'buy' : 
                       totalScore <= -3 ? 'strong_sell' : 
                       totalScore <= -1 ? 'sell' : 'hold',
        trend: trendAnalysis,
        rsi: rsiAnalysis,
        macd: macdAnalysis,
        bollingerBands: bbAnalysis,
        timestamp: Date.now()
    };
}

// تصدير الدوال للاستخدام في الملفات الأخرى
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        TechnicalIndicators,
        analyzeRSI,
        analyzeMACD,
        analyzeBollingerBands,
        evaluateTrendStrength,
        comprehensiveAnalysis
    };
}
// دوال تحديد مستويات الدعم والمقاومة
class SupportResistance {
    // تحديد القمم والقيعان المحلية
    static findPeaksAndValleys(prices, lookback = 5) {
        const peaks = [];
        const valleys = [];
        
        for (let i = lookback; i < prices.length - lookback; i++) {
            const currentPrice = prices[i];
            let isPeak = true;
            let isValley = true;
            
            // التحقق إذا كانت قمة
            for (let j = 1; j <= lookback; j++) {
                if (prices[i - j] >= currentPrice || prices[i + j] >= currentPrice) {
                    isPeak = false;
                    break;
                }
            }
            
            // التحقق إذا كانت قاع
            for (let j = 1; j <= lookback; j++) {
                if (prices[i - j] <= currentPrice || prices[i + j] <= currentPrice) {
                    isValley = false;
                    break;
                }
            }
            
            if (isPeak) {
                peaks.push({ index: i, price: currentPrice });
            }
            if (isValley) {
                valleys.push({ index: i, price: currentPrice });
            }
        }
        
        return { peaks, valleys };
    }

    // تجميع المستويات القريبة
    static groupLevels(levels, thresholdPercent = 1.0) {
        if (levels.length === 0) return [];
        
        const grouped = [];
        const sortedLevels = [...levels].sort((a, b) => a.price - b.price);
        
        let currentGroup = [sortedLevels[0]];
        
        for (let i = 1; i < sortedLevels.length; i++) {
            const currentLevel = sortedLevels[i];
            const lastInGroup = currentGroup[currentGroup.length - 1];
            const threshold = lastInGroup.price * (thresholdPercent / 100);
            
            if (Math.abs(currentLevel.price - lastInGroup.price) <= threshold) {
                currentGroup.push(currentLevel);
            } else {
                // حساب متوسط المجموعة السابقة
                const avgPrice = currentGroup.reduce((sum, level) => sum + level.price, 0) / currentGroup.length;
                const strength = currentGroup.length;
                
                grouped.push({
                    price: avgPrice,
                    strength: strength,
                    touches: currentGroup.length,
                    members: currentGroup
                });
                
                currentGroup = [currentLevel];
            }
        }
        
        // إضافة المجموعة الأخيرة
        if (currentGroup.length > 0) {
            const avgPrice = currentGroup.reduce((sum, level) => sum + level.price, 0) / currentGroup.length;
            const strength = currentGroup.length;
            
            grouped.push({
                price: avgPrice,
                strength: strength,
                touches: currentGroup.length,
                members: currentGroup
            });
        }
        
        return grouped;
    }

    // تحديد مستويات الدعم والمقاومة الرئيسية
    static detectSupportResistance(highs, lows, closes, lookback = 5, minStrength = 2) {
        const { peaks, valleys } = this.findPeaksAndValleys(closes, lookback);
        
        // تجميع المستويات
        const resistanceLevels = this.groupLevels(peaks.map(p => ({ price: p.price })), 1.0);
        const supportLevels = this.groupLevels(valleys.map(v => ({ price: v.price })), 1.0);
        
        // تصفية المستويات الضعيفة
        const strongResistance = resistanceLevels
            .filter(level => level.strength >= minStrength)
            .sort((a, b) => b.strength - a.strength)
            .slice(0, 5); // أعلى 5 مستويات مقاومة
        
        const strongSupport = supportLevels
            .filter(level => level.strength >= minStrength)
            .sort((a, b) => b.strength - a.strength)
            .slice(0, 5); // أعلى 5 مستويات دعم
        
        // تحديد المستويات القريبة من السعر الحالي
        const currentPrice = closes[closes.length - 1];
        
        const nearbyResistance = strongResistance
            .filter(level => level.price > currentPrice)
            .sort((a, b) => a.price - b.price)
            .slice(0, 3); // أقرب 3 مستويات مقاومة فوق السعر
        
        const nearbySupport = strongSupport
            .filter(level => level.price < currentPrice)
            .sort((a, b) => b.price - a.price)
            .slice(0, 3); // أقرب 3 مستويات دعم تحت السعر
        
        return {
            resistance: strongResistance,
            support: strongSupport,
            nearbyResistance,
            nearbySupport,
            currentPrice
        };
    }

    // تحليل قوة المستويات
    static analyzeLevelStrength(levels, currentPrice) {
        return levels.map(level => {
            const distance = Math.abs(level.price - currentPrice);
            const distancePercent = (distance / currentPrice) * 100;
            const isBreakout = level.price < currentPrice ? 'مقاومة تم اختراقها' : 'دعم تم اختراقه';
            const isActive = level.price > currentPrice ? 'مقاومة نشطة' : 'دعم نشط';
            
            return {
                ...level,
                distance: distance,
                distancePercent: distancePercent,
                status: level.price < currentPrice ? isBreakout : isActive,
                strengthDescription: level.strength >= 4 ? 'قوي جداً' : 
                                   level.strength >= 3 ? 'قوي' : 
                                   level.strength >= 2 ? 'متوسط' : 'ضعيف'
            };
        });
    }
}

// دالة مساعدة لتحليل الدعم والمقاومة
function analyzeSupportResistance(highs, lows, closes) {
    const levels = SupportResistance.detectSupportResistance(highs, lows, closes);
    
    const analyzedResistance = SupportResistance.analyzeLevelStrength(levels.resistance, levels.currentPrice);
    const analyzedSupport = SupportResistance.analyzeLevelStrength(levels.support, levels.currentPrice);
    const analyzedNearbyResistance = SupportResistance.analyzeLevelStrength(levels.nearbyResistance, levels.currentPrice);
    const analyzedNearbySupport = SupportResistance.analyzeLevelStrength(levels.nearbySupport, levels.currentPrice);
    
    return {
        ...levels,
        resistance: analyzedResistance,
        support: analyzedSupport,
        nearbyResistance: analyzedNearbyResistance,
        nearbySupport: analyzedNearbySupport,
        summary: {
            totalResistanceLevels: analyzedResistance.length,
            totalSupportLevels: analyzedSupport.length,
            strongResistanceLevels: analyzedResistance.filter(l => l.strength >= 3).length,
            strongSupportLevels: analyzedSupport.filter(l => l.strength >= 3).length
        }
    };
}