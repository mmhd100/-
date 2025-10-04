// app.js - المنطق الرئيسي للتطبيق (مُحسّن ومُصحّح) مع إضافة الدعم والمقاومة
class TradingApp {
    constructor() {
        this.htfChart = null;
        this.ltfChart = null;
        this.currentData = {
            htf: null,
            ltf: null
        };
        this.currentTrend = 'neutral';
        this.currentSignal = 'wait';
        this.isAnalyzing = false;
        this.autoUpdateInterval = null;
        
        this.init();
    }

    async init() {
        try {
            await this.bindEvents();
            this.updateRiskCalculation();
            await this.loadMarketData();
            console.log('✅ تم تهيئة تطبيق التداول بنجاح');
        } catch (error) {
            console.error('❌ خطأ في تهيئة التطبيق:', error);
            this.showError(`خطأ في تهيئة التطبيق: ${error.message}`);
        }
    }

    bindEvents() {
        try {
            // زر التحليل
            document.getElementById('analyzeBtn').addEventListener('click', () => {
                if (!this.isAnalyzing) {
                    this.analyzeMarket();
                }
            });

            // زر فتح الصفقة
            document.getElementById('executeTrade').addEventListener('click', () => {
                this.executeTrade();
            });

            // تحديث حسابات المخاطرة
            const riskInputs = ['capital', 'riskPercentage', 'entryPrice', 'stopLoss', 'takeProfit'];
            riskInputs.forEach(id => {
                const element = document.getElementById(id);
                if (element) {
                    element.addEventListener('input', () => {
                        this.updateRiskCalculation();
                    });
                }
            });

            // تحديث السعر عند تغيير الزوج
            document.getElementById('tradingPair').addEventListener('change', () => {
                this.updateCurrentPrice();
            });

            // زر التحديث التلقائي
            document.getElementById('autoUpdate').addEventListener('click', () => {
                this.toggleAutoUpdate();
            });

            // زر إعادة التعيين
            document.getElementById('resetForm').addEventListener('click', () => {
                this.resetForm();
            });

            // زر تنظيف الذاكرة المؤقتة
            document.getElementById('clearCache').addEventListener('click', () => {
                this.clearCache();
            });

            console.log('✅ تم ربط الأحداث بنجاح');
        } catch (error) {
            console.error('❌ خطأ في ربط الأحداث:', error);
        }
    }

    async loadMarketData() {
        try {
            await this.populateTradingPairs();
            await this.updateCurrentPrice();
            console.log('✅ تم تحميل بيانات السوق بنجاح');
        } catch (error) {
            console.error('❌ خطأ في تحميل بيانات السوق:', error);
            this.showError(`خطأ في تحميل بيانات السوق: ${error.message}`);
        }
    }

    async populateTradingPairs() {
        try {
            // محاولة جلب أزواج التداول من Binance
            const response = await fetch('https://api.binance.com/api/v3/exchangeInfo');
            const data = await response.json();
            
            const popularPairs = data.symbols
                .filter(symbol => symbol.status === 'TRADING' && symbol.quoteAsset === 'USDT')
                .sort((a, b) => {
                    // ترتيب حسب الشعبية (الأزواج الرئيسية أولاً)
                    const priorityPairs = [
                        'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'XRPUSDT',
                        'SOLUSDT', 'DOTUSDT', 'DOGEUSDT', 'MATICUSDT', 'LTCUSDT'
                    ];
                    const aIndex = priorityPairs.indexOf(a.symbol);
                    const bIndex = priorityPairs.indexOf(b.symbol);
                    
                    if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
                    if (aIndex !== -1) return -1;
                    if (bIndex !== -1) return 1;
                    return a.symbol.localeCompare(b.symbol);
                })
                .slice(0, 20); // الحد الأقصى 20 زوج
            
            const pairSelect = document.getElementById('tradingPair');
            pairSelect.innerHTML = '<option value="">-- اختر زوج التداول --</option>' + 
                popularPairs.map(pair => 
                    `<option value="${pair.symbol}">${pair.symbol}</option>`
                ).join('');
            
        } catch (error) {
            console.error('❌ خطأ في جلب أزواج التداول:', error);
            // استخدام قائمة احتياطية في حالة فشل الاتصال
            const backupPairs = [
                'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'XRPUSDT',
                'SOLUSDT', 'DOTUSDT', 'DOGEUSDT', 'MATICUSDT', 'LTCUSDT'
            ];
            
            const pairSelect = document.getElementById('tradingPair');
            pairSelect.innerHTML = '<option value="">-- اختر زوج التداول --</option>' + 
                backupPairs.map(pair => 
                    `<option value="${pair}">${pair}</option>`
                ).join('');
        }
    }

    async analyzeMarket() {
        if (this.isAnalyzing) {
            console.log('⚠️ التحليل قيد التنفيذ بالفعل');
            return;
        }

        const tradingPair = document.getElementById('tradingPair').value;
        const timeframeHTF = document.getElementById('timeframeHTF').value;
        const timeframeLTF = document.getElementById('timeframeLTF').value;

        if (!tradingPair) {
            this.showError('يرجى اختيار زوج التداول');
            return;
        }

        this.isAnalyzing = true;
        this.showLoading(true);
        
        try {
            console.log(`🔄 بدء تحليل ${tradingPair} - ${timeframeHTF}/${timeframeLTF}`);
            
            const [htfData, ltfData, tickerData] = await Promise.all([
                binanceData.getKlines(tradingPair, timeframeHTF, 200),
                binanceData.getKlines(tradingPair, timeframeLTF, 100),
                binanceData.get24hrTicker(tradingPair).catch(() => null) // بيانات إضافية اختيارية
            ]);

            this.currentData.htf = htfData;
            this.currentData.ltf = ltfData;

            // تحديث نظرة السوق إذا كانت البيانات متاحة
            if (tickerData) {
                this.updateMarketOverview(tickerData);
            }

            this.displayAnalysis(htfData, ltfData, timeframeHTF, timeframeLTF);
            this.showLoading(false);
            this.showResults();
            
            console.log('✅ تم تحليل السوق بنجاح');

        } catch (error) {
            console.error('❌ خطأ في تحليل السوق:', error);
            this.showLoading(false);
            this.showError(`خطأ في تحليل السوق: ${error.message}`);
        } finally {
            this.isAnalyzing = false;
        }
    }

    updateMarketOverview(tickerData) {
        try {
            const marketPriceElement = document.getElementById('marketPrice');
            const marketChangeElement = document.getElementById('marketChange');
            const marketVolumeElement = document.getElementById('marketVolume');

            if (marketPriceElement && tickerData.lastPrice) {
                marketPriceElement.textContent = parseFloat(tickerData.lastPrice).toFixed(6);
            }
            
            if (marketChangeElement && tickerData.priceChangePercent) {
                const change = parseFloat(tickerData.priceChangePercent);
                marketChangeElement.textContent = `${change.toFixed(2)}%`;
                marketChangeElement.style.color = change >= 0 ? 'var(--success-color)' : 'var(--danger-color)';
            }
            
            if (marketVolumeElement && tickerData.volume) {
                marketVolumeElement.textContent = this.formatNumber(parseFloat(tickerData.volume));
            }
        } catch (error) {
            console.error('❌ خطأ في تحديث نظرة السوق:', error);
        }
    }

    displayAnalysis(htfData, ltfData, htfInterval, ltfInterval) {
        try {
            document.getElementById('htfLabel').textContent = this.getIntervalName(htfInterval);
            document.getElementById('ltfLabel').textContent = this.getIntervalName(ltfInterval);

            this.analyzeHTF(htfData);
            this.analyzeLTF(ltfData);
            this.generateRecommendation();
            this.updateRiskCalculation(); // تحديث حسابات المخاطرة بعد التحليل
            
            console.log('✅ تم عرض التحليل بنجاح');
        } catch (error) {
            console.error('❌ خطأ في عرض التحليل:', error);
            this.showError(`خطأ في عرض التحليل: ${error.message}`);
        }
    }

    // دالة لتحليل الدعم والمقاومة
    analyzeSupportResistance(data) {
        try {
            const highs = data.map(d => parseFloat(d.high));
            const lows = data.map(d => parseFloat(d.low));
            const closes = data.map(d => parseFloat(d.close));
            
            const analysis = analyzeSupportResistance(highs, lows, closes);
            return analysis;
            
        } catch (error) {
            console.error('❌ خطأ في تحليل الدعم والمقاومة:', error);
            return null;
        }
    }

    // دالة لعرض مستويات الدعم والمقاومة
    displaySupportResistance(analysis, containerId, timeframe) {
        try {
            const container = document.getElementById(containerId);
            if (!container || !analysis) return;

            const { nearbySupport, nearbyResistance, summary, currentPrice } = analysis;

            const levelsHTML = `
                <div class="support-resistance-levels">
                    <div class="sr-header">
                        <h4>📊 مستويات الدعم والمقاومة (${timeframe})</h4>
                        <div class="sr-summary">
                            <span class="sr-stat">الدعم: ${summary.totalSupportLevels}</span>
                            <span class="sr-stat">المقاومة: ${summary.totalResistanceLevels}</span>
                            <span class="sr-stat">القوية: ${summary.strongResistanceLevels + summary.strongSupportLevels}</span>
                        </div>
                    </div>
                    
                    <div class="sr-levels-grid">
                        <div class="resistance-levels">
                            <h5>🎯 المقاومة القريبة</h5>
                            ${nearbyResistance.length > 0 ? nearbyResistance.map(level => `
                                <div class="level-item resistance ${level.strength >= 3 ? 'strong' : ''}">
                                    <div class="level-info">
                                        <span class="level-price">${level.price.toFixed(6)}</span>
                                        <span class="level-distance">+${level.distancePercent.toFixed(2)}%</span>
                                    </div>
                                    <div class="level-meta">
                                        <span class="level-strength ${level.strength >= 3 ? 'strong' : ''}">قوة: ${level.strengthDescription}</span>
                                        <span class="level-touches">لمسات: ${level.touches}</span>
                                    </div>
                                </div>
                            `).join('') : '<p class="no-levels">لا توجد مستويات مقاومة قريبة</p>'}
                        </div>
                        
                        <div class="current-price-indicator">
                            <div class="current-price">
                                <span>السعر الحالي</span>
                                <strong>${currentPrice.toFixed(6)}</strong>
                            </div>
                        </div>
                        
                        <div class="support-levels">
                            <h5>🛡️ الدعم القريب</h5>
                            ${nearbySupport.length > 0 ? nearbySupport.map(level => `
                                <div class="level-item support ${level.strength >= 3 ? 'strong' : ''}">
                                    <div class="level-info">
                                        <span class="level-price">${level.price.toFixed(6)}</span>
                                        <span class="level-distance">-${level.distancePercent.toFixed(2)}%</span>
                                    </div>
                                    <div class="level-meta">
                                        <span class="level-strength ${level.strength >= 3 ? 'strong' : ''}">قوة: ${level.strengthDescription}</span>
                                        <span class="level-touches">لمسات: ${level.touches}</span>
                                    </div>
                                </div>
                            `).join('') : '<p class="no-levels">لا توجد مستويات دعم قريبة</p>'}
                        </div>
                    </div>
                    
                    <div class="sr-recommendations">
                        <h5>💡 توصيات بناءً على المستويات:</h5>
                        <ul>
                            ${this.generateSRRecommendations(analysis)}
                        </ul>
                    </div>
                </div>
            `;

            // إضافة إلى الحاوية
            const existingSR = container.querySelector('.support-resistance-levels');
            if (existingSR) {
                existingSR.remove();
            }
            container.insertAdjacentHTML('beforeend', levelsHTML);
            
        } catch (error) {
            console.error('❌ خطأ في عرض مستويات الدعم والمقاومة:', error);
        }
    }

    // دالة لتوليد توصيات بناءً على مستويات الدعم والمقاومة
    generateSRRecommendations(analysis) {
        const recommendations = [];
        const { nearbySupport, nearbyResistance, currentPrice } = analysis;
        
        if (nearbySupport.length === 0 && nearbyResistance.length === 0) {
            recommendations.push('<li>لا توجد مستويات دعم أو مقاومة واضحة قريبة</li>');
            return recommendations;
        }
        
        // تحليل أقرب مستوى دعم ومقاومة
        const closestSupport = nearbySupport[0];
        const closestResistance = nearbyResistance[0];
        
        if (closestSupport) {
            const supportDistancePercent = closestSupport.distancePercent;
            recommendations.push(`<li>أقرب دعم عند <strong>${closestSupport.price.toFixed(6)}</strong> (${supportDistancePercent.toFixed(2)}% تحت السعر الحالي)</li>`);
            
            if (supportDistancePercent < 2) {
                recommendations.push('<li>🔴 السعر قريب جداً من مستوى الدعم - كن حذراً من الاختراق</li>');
            } else if (supportDistancePercent < 5) {
                recommendations.push('<li>🟡 منطقة دعم قريبة - مراقبة الارتداد</li>');
            }
        }
        
        if (closestResistance) {
            const resistanceDistancePercent = closestResistance.distancePercent;
            recommendations.push(`<li>أقرب مقاومة عند <strong>${closestResistance.price.toFixed(6)}</strong> (${resistanceDistancePercent.toFixed(2)}% فوق السعر الحالي)</li>`);
            
            if (resistanceDistancePercent < 2) {
                recommendations.push('<li>🔴 السعر قريب جداً من مستوى المقاومة - احتمال تصحيح</li>');
            } else if (resistanceDistancePercent < 5) {
                recommendations.push('<li>🟡 منطقة مقاومة قريبة - مراقبة رد الفعل</li>');
            }
        }
        
        // توصيات التداول
        if (closestSupport && closestResistance) {
            const rangeSize = ((closestResistance.price - closestSupport.price) / currentPrice * 100);
            
            if (rangeSize < 3) {
                recommendations.push('<li>📏 النطاق السعري ضيق - تحضر لحركة قوية</li>');
            } else if (rangeSize > 10) {
                recommendations.push('<li>📏 النطاق السعري واسع - فرص تداول داخل النطاق</li>');
            }
            
            // تحديد إذا كان السعر في منتصف النطاق
            const midPoint = (closestSupport.price + closestResistance.price) / 2;
            const positionFromMid = ((currentPrice - midPoint) / midPoint * 100);
            
            if (Math.abs(positionFromMid) < 2) {
                recommendations.push('<li>⚖️ السعر في منتصف النطاق - انتظار breakout</li>');
            }
        }
        
        // قوة المستويات
        const strongLevels = [...analysis.resistance, ...analysis.support].filter(l => l.strength >= 3);
        if (strongLevels.length > 0) {
            recommendations.push(`<li>💪 يوجد ${strongLevels.length} مستوى قوي قد يؤثر على الحركة</li>`);
        }
        
        return recommendations;
    }

    analyzeHTF(data) {
        try {
            if (!data || data.length === 0) {
                throw new Error('لا توجد بيانات للتحليل');
            }

            const closes = data.map(d => parseFloat(d.close));
            const currentPrice = closes[closes.length - 1];
            
            // استخدام المؤشرات المُحسّنة
            const ema20 = TechnicalIndicators.calculateEMA(closes, 20);
            const ema50 = TechnicalIndicators.calculateEMA(closes, 50);
            const ema100 = TechnicalIndicators.calculateEMA(closes, 100);
            
            const currentEma20 = ema20[ema20.length - 1];
            const currentEma50 = ema50[ema50.length - 1];
            const currentEma100 = ema100[ema100.length - 1];
            
            // استخدام التحليل الشامل للمؤشرات
            const trendAnalysis = TechnicalIndicators.comprehensiveTrendAnalysis(closes);
            this.currentTrend = trendAnalysis.trend;
            
            const trendIcon = this.getTrendIcon(trendAnalysis.trend);
            const trendText = this.getTrendText(trendAnalysis.trend);
            const trendStrength = TechnicalIndicators.getTrendStrength(ema20, ema100);
            
            const indicatorsHTML = `
                <div class="trend-indicator ${trendAnalysis.trend.includes('bullish') ? 'bullish' : trendAnalysis.trend.includes('bearish') ? 'bearish' : 'neutral'}">
                    <div class="trend-header">
                        <span class="trend-icon">${trendIcon}</span>
                        <strong>الاتجاه العام: ${trendText}</strong>
                    </div>
                    <div class="trend-details">
                        <div class="trend-strength">
                            <span>قوة الاتجاه: ${trendStrength.toFixed(2)}%</span>
                            <div class="strength-bar">
                                <div class="strength-fill" style="width: ${Math.min(trendStrength, 100)}%"></div>
                            </div>
                        </div>
                        <div class="price-levels">
                            <span>السعر: ${currentPrice.toFixed(6)}</span>
                            <span class="indicator-item ${currentPrice > currentEma20 ? 'positive' : 'negative'}">EMA 20: ${currentEma20.toFixed(6)}</span>
                            <span class="indicator-item ${currentPrice > currentEma50 ? 'positive' : 'negative'}">EMA 50: ${currentEma50.toFixed(6)}</span>
                            <span class="indicator-item ${currentPrice > currentEma100 ? 'positive' : 'negative'}">EMA 100: ${currentEma100.toFixed(6)}</span>
                        </div>
                        <div class="trend-score">
                            <span>نقاط الاتجاه: ${trendAnalysis.trendScore}</span>
                        </div>
                    </div>
                </div>
            `;
            
            document.getElementById('htfIndicators').innerHTML = indicatorsHTML;
            
            // تحليل الدعم والمقاومة للإطار الزمني الطويل
            const srAnalysis = this.analyzeSupportResistance(data);
            if (srAnalysis) {
                this.displaySupportResistance(srAnalysis, 'htfIndicators', this.getIntervalName(document.getElementById('timeframeHTF').value));
            }
            
            // رسم الرسم البياني مع المؤشرات
            this.drawChart('htfChart', data, [
                { data: closes, label: 'السعر', color: '#f0b90b' },
                { data: ema20, label: 'EMA 20', color: '#03a66d' },
                { data: ema50, label: 'EMA 50', color: '#3366ff' },
                { data: ema100, label: 'EMA 100', color: '#ff3366' }
            ], `التحليل الفني للاتجاه العام (${this.getIntervalName(document.getElementById('timeframeHTF').value)})`);

        } catch (error) {
            console.error('❌ خطأ في تحليل الاتجاه العام:', error);
            document.getElementById('htfIndicators').innerHTML = 
                `<div class="error-message">خطأ في تحليل الاتجاه العام: ${error.message}</div>`;
        }
    }

    analyzeLTF(data) {
        try {
            if (!data || data.length === 0) {
                throw new Error('لا توجد بيانات للتحليل');
            }

            const closes = data.map(d => parseFloat(d.close));
            const currentPrice = closes[closes.length - 1];
            
            // استخدام المؤشرات المُحسّنة
            const ema9 = TechnicalIndicators.calculateEMA(closes, 9);
            const ema21 = TechnicalIndicators.calculateEMA(closes, 21);
            const rsi = TechnicalIndicators.calculateRSI(closes, 14);
            const macd = TechnicalIndicators.calculateMACD(closes);
            const bb = TechnicalIndicators.calculateBollingerBands(closes, 20, 2);
            
            const currentEma9 = ema9[ema9.length - 1];
            const currentEma21 = ema21[ema21.length - 1];
            const currentRsi = rsi[rsi.length - 1];
            const currentMacd = macd.macdLine[macd.macdLine.length - 1];
            const currentSignal = macd.signalLine[macd.signalLine.length - 1];
            const previousMacd = macd.macdLine[macd.macdLine.length - 2];
            const previousSignal = macd.signalLine[macd.signalLine.length - 2];
            
            // استخدام الدوال المُحسّنة للتحليل
            const emaAnalysis = TechnicalIndicators.analyzePricePosition(currentPrice, currentEma9);
            const rsiAnalysis = analyzeRSI(currentRsi);
            const macdAnalysis = analyzeMACD(currentMacd, currentSignal, previousMacd, previousSignal);
            const bbAnalysis = analyzeBollingerBands(currentPrice, bb.upper[bb.upper.length - 1], bb.lower[bb.lower.length - 1]);
            
            // تحديد إشارة الدخول بناءً على التحليل الشامل
            let signal = 'wait';
            let signalStrength = 0;
            let signalReasons = [];
            
            // نظام النقاط للإشارة
            if (emaAnalysis.status === 'above' && currentEma9 > currentEma21) {
                signalStrength += 1;
                signalReasons.push('المتوسطات المتحركة تدعم الصعود');
            }
            
            if (rsiAnalysis.signal === 'buy' || rsiAnalysis.signal === 'strong_buy') {
                signalStrength += 1;
                signalReasons.push('RSI يشير إلى ذروة بيع');
            }
            
            if (macdAnalysis.signal === 'bullish') {
                signalStrength += 1;
                signalReasons.push('MACD يشير إلى اتجاه صاعد');
            }
            
            if (bbAnalysis.status === 'oversold') {
                signalStrength += 1;
                signalReasons.push('السعر عند النطاق السفلي لبولينجر');
            }
            
            // تحديد الإشارة النهائية
            if (signalStrength >= 3) {
                signal = 'buy';
            } else if (signalStrength <= -3) {
                signal = 'sell';
            }
            
            this.currentSignal = signal;
            
            const signalIcon = this.getSignalIcon(signal);
            const signalText = this.getSignalText(signal);
            
            const indicatorsHTML = `
                <div class="signal-indicator ${signal}">
                    <div class="signal-header">
                        <span class="signal-icon">${signalIcon}</span>
                        <strong>إشارة الدخول: ${signalText}</strong>
                    </div>
                    <div class="signal-details">
                        <div class="signal-strength">
                            <span>قوة الإشارة: ${signalStrength}/4</span>
                            <div class="strength-bar">
                                <div class="strength-fill" style="width: ${(signalStrength / 4) * 100}%"></div>
                            </div>
                        </div>
                        <div class="indicators-readings">
                            <span class="indicator-item ${emaAnalysis.status === 'above' ? 'positive' : emaAnalysis.status === 'below' ? 'negative' : 'neutral'}">
                                EMA: ${emaAnalysis.description}
                            </span>
                            <span class="indicator-item ${rsiAnalysis.signal.includes('buy') ? 'positive' : rsiAnalysis.signal.includes('sell') ? 'negative' : 'neutral'}">
                                RSI: ${currentRsi.toFixed(1)} - ${rsiAnalysis.description}
                            </span>
                            <span class="indicator-item ${macdAnalysis.signal === 'bullish' ? 'positive' : macdAnalysis.signal === 'bearish' ? 'negative' : 'neutral'}">
                                MACD: ${macdAnalysis.description}
                            </span>
                            <span class="indicator-item ${bbAnalysis.status === 'oversold' ? 'positive' : bbAnalysis.status === 'overbought' ? 'negative' : 'neutral'}">
                                BB: ${bbAnalysis.description}
                            </span>
                        </div>
                        ${signalReasons.length > 0 ? `
                        <div class="signal-reasons">
                            <strong>أسباب الإشارة:</strong>
                            <ul>
                                ${signalReasons.map(reason => `<li>${reason}</li>`).join('')}
                            </ul>
                        </div>
                        ` : ''}
                    </div>
                </div>
            `;
            
            document.getElementById('ltfIndicators').innerHTML = indicatorsHTML;
            
            // تحليل الدعم والمقاومة للإطار الزمني القصير
            const srAnalysis = this.analyzeSupportResistance(data);
            if (srAnalysis) {
                this.displaySupportResistance(srAnalysis, 'ltfIndicators', this.getIntervalName(document.getElementById('timeframeLTF').value));
            }
            
            // تحديث سعر الدخول تلقائياً
            document.getElementById('entryPrice').value = currentPrice.toFixed(8);
            
            // رسم الرسم البياني
            this.drawChart('ltfChart', data, [
                { data: closes, label: 'السعر', color: '#f0b90b' },
                { data: ema9, label: 'EMA 9', color: '#ff3366' },
                { data: ema21, label: 'EMA 21', color: '#3366ff' },
                { data: bb.upper, label: 'النطاق العلوي', color: '#848e9c', borderDash: [5, 5] },
                { data: bb.lower, label: 'النطاق السفلي', color: '#848e9c', borderDash: [5, 5] }
            ], `تحليل نقاط الدخول الفورية (${this.getIntervalName(document.getElementById('timeframeLTF').value)})`);

        } catch (error) {
            console.error('❌ خطأ في تحليل نقاط الدخول:', error);
            document.getElementById('ltfIndicators').innerHTML = 
                `<div class="error-message">خطأ في تحليل نقاط الدخول: ${error.message}</div>`;
        }
    }

    generateRecommendation() {
        if (!this.currentData.htf || !this.currentData.ltf) {
            console.warn('⚠️ لا توجد بيانات كافية لتوليد التوصية');
            return;
        }

        const trend = this.currentTrend;
        const signal = this.currentSignal;

        let recommendation = 'wait';
        let reason = 'انتظار إشارة دخول مناسبة';
        let details = [];
        let confidence = 'منخفضة';

        // تحسين منطق التوصية
        if (trend.includes('bullish') && signal === 'buy') {
            recommendation = 'buy';
            confidence = trend.includes('strong') ? 'عالية' : 'متوسطة';
            reason = `✅ إشارة شراء ${confidence} - الاتجاه العام صاعد والإشارة الفنية مؤكدة`;
            details = [
                '• الاتجاه العام في حالة صعود',
                '• المؤشرات الفنية تدعم عملية الشراء',
                '• التوقيت مناسب للدخول في صفقة شراء',
                trend.includes('strong') ? '• قوة الاتجاه عالية' : '• قوة الاتجاه متوسطة'
            ];
        } else if (trend.includes('bearish') && signal === 'sell') {
            recommendation = 'sell';
            confidence = trend.includes('strong') ? 'عالية' : 'متوسطة';
            reason = `✅ إشارة بيع ${confidence} - الاتجاه العام هابط والإشارة الفنية مؤكدة`;
            details = [
                '• الاتجاه العام في حالة هبوط',
                '• المؤشرات الفنية تدعم عملية البيع',
                '• التوقيت مناسب للدخول في صفقة بيع',
                trend.includes('strong') ? '• قوة الاتجاه عالية' : '• قوة الاتجاه متوسطة'
            ];
        } else if (trend.includes('bullish') && signal === 'wait') {
            reason = '⏳ الاتجاه صاعد لكن إشارة الدخول غير مؤكدة بعد';
            details = ['• انتظار تأكيد المؤشرات الفنية للدخول', '• المراقبة للفرص الجيدة'];
        } else if (trend.includes('bearish') && signal === 'wait') {
            reason = '⏳ الاتجاه هابط لكن إشارة الدخول غير مؤكدة بعد';
            details = ['• انتظار تأكيد المؤشرات الفنية للدخول', '• الحذر من الدخول ضد الاتجاه'];
        } else if (trend === 'neutral') {
            reason = '⚖️ السوق في حالة اتزان - انتظار ظهور اتجاه واضح';
            details = ['• لا يوجد اتجاه واضح في السوق حالياً', '• المراقبة لظهور إشارات اتجاه جديدة'];
        }

        // إضافة تحذير إذا كانت الثقة منخفضة
        if (confidence === 'منخفضة') {
            details.push('• تنبيه: ثقة التوصية منخفضة - توخ الحذر');
        }

        this.showRecommendation(recommendation, reason, details, confidence);
    }

    // التحقق من صحة الصفقة قبل التنفيذ - مُحسّن
    validateTrade(entryPrice, stopLossPercent, takeProfitPercent) {
        if (!entryPrice || entryPrice <= 0) {
            return {
                valid: false,
                message: 'سعر الدخول غير صالح'
            };
        }

        const stopLossPrice = entryPrice * (1 - (stopLossPercent / 100));
        const takeProfitPrice = entryPrice * (1 + (takeProfitPercent / 100));
        
        // التحقق من أن وقف الخسارة أقل من سعر الدخول للشراء
        if (this.currentSignal === 'buy' && stopLossPrice >= entryPrice) {
            return {
                valid: false,
                message: 'وقف الخسارة يجب أن يكون أقل من سعر الدخول في صفقات الشراء'
            };
        }
        
        // التحقق من أن وقف الخسارة أعلى من سعر الدخول للبيع
        if (this.currentSignal === 'sell' && stopLossPrice <= entryPrice) {
            return {
                valid: false,
                message: 'وقف الخسارة يجب أن يكون أعلى من سعر الدخول في صفقات البيع'
            };
        }
        
        // التحقق من أن نسبة المخاطرة إلى العائد معقولة
        const riskRewardRatio = (takeProfitPrice - entryPrice) / Math.abs(entryPrice - stopLossPrice);
        if (riskRewardRatio < 1) {
            return {
                valid: false,
                message: `نسبة المخاطرة إلى العائد غير مناسبة (${riskRewardRatio.toFixed(2)}) - يجب أن تكون 1:1 على الأقل`
            };
        }

        // تحقق إضافي: التأكد من أن وقف الخسارة ليس قريباً جداً من سعر الدخول
        const priceDifferencePercent = Math.abs(entryPrice - stopLossPrice) / entryPrice * 100;
        if (priceDifferencePercent < 0.1) {
            return {
                valid: false,
                message: 'وقف الخسارة قريب جداً من سعر الدخول - يرجى تعديله'
            };
        }
        
        return { 
            valid: true, 
            message: 'الصفقة متوازنة ومناسبة',
            riskRewardRatio: riskRewardRatio.toFixed(2)
        };
    }

    updateRiskCalculation() {
        try {
            const capital = parseFloat(document.getElementById('capital').value) || 1000;
            const riskPercentage = parseFloat(document.getElementById('riskPercentage').value) || 2;
            const entryPrice = parseFloat(document.getElementById('entryPrice').value) || 0;
            const stopLoss = parseFloat(document.getElementById('stopLoss').value) || 2;
            const takeProfit = parseFloat(document.getElementById('takeProfit').value) || 4;
            const leverage = parseInt(document.getElementById('leverage').value) || 1;

            if (entryPrice <= 0) {
                document.getElementById('riskCalculation').innerHTML = `
                    <div class="trade-warning">
                        <p>⏳ انتظر حتى يتم تحليل السوق وتعبئة سعر الدخول تلقائياً</p>
                    </div>
                `;
                return;
            }

            // التحقق من صحة الصفقة
            const validation = this.validateTrade(entryPrice, stopLoss, takeProfit);
            
            if (!validation.valid) {
                document.getElementById('riskCalculation').innerHTML = `
                    <div class="trade-warning">
                        <h4>⚠️ تنبيه: الصفقة غير مناسبة</h4>
                        <p>${validation.message}</p>
                        <p>يرجى تعديل الإعدادات للحصول على صفقة متوازنة.</p>
                    </div>
                `;
                return;
            }

            const riskAmount = capital * (riskPercentage / 100);
            const stopLossPrice = this.currentSignal === 'buy' ? 
                entryPrice * (1 - (stopLoss / 100)) : 
                entryPrice * (1 + (stopLoss / 100));
                
            const takeProfitPrice = this.currentSignal === 'buy' ?
                entryPrice * (1 + (takeProfit / 100)) :
                entryPrice * (1 - (takeProfit / 100));
                
            const priceDifference = Math.abs(entryPrice - stopLossPrice);
            const positionSize = riskAmount / priceDifference;
            const positionValue = positionSize * entryPrice;
            const leveragedPositionValue = positionValue * leverage;

            const riskRewardRatio = validation.riskRewardRatio;

            document.getElementById('riskCalculation').innerHTML = `
                <div class="risk-summary">
                    <h4>📊 ملخص إدارة المخاطر</h4>
                    <div class="risk-grid">
                        <div class="risk-item">
                            <span>رأس المال:</span>
                            <strong>${capital.toFixed(2)} USDT</strong>
                        </div>
                        <div class="risk-item">
                            <span>مبلغ المخاطرة:</span>
                            <strong>${riskAmount.toFixed(2)} USDT (${riskPercentage}%)</strong>
                        </div>
                        <div class="risk-item">
                            <span>الرافعة:</span>
                            <strong>${leverage}x</strong>
                        </div>
                        <div class="risk-item">
                            <span>حجم المركز:</span>
                            <strong>${positionSize.toFixed(8)}</strong>
                        </div>
                        <div class="risk-item">
                            <span>قيمة المركز:</span>
                            <strong>${positionValue.toFixed(2)} USDT</strong>
                        </div>
                        <div class="risk-item">
                            <span>القيمة بالرافعة:</span>
                            <strong>${leveragedPositionValue.toFixed(2)} USDT</strong>
                        </div>
                        <div class="risk-item">
                            <span>وقف الخسارة:</span>
                            <strong class="negative">${stopLossPrice.toFixed(8)}</strong>
                        </div>
                        <div class="risk-item">
                            <span>هدف الربح:</span>
                            <strong class="positive">${takeProfitPrice.toFixed(8)}</strong>
                        </div>
                        <div class="risk-item">
                            <span>نسبة R:R:</span>
                            <strong class="${riskRewardRatio >= 2 ? 'positive' : riskRewardRatio >= 1 ? 'neutral' : 'negative'}">1:${riskRewardRatio}</strong>
                        </div>
                    </div>
                </div>
                <div class="trade-instructions">
                    <h4>📋 تعليمات التنفيذ في Binance:</h4>
                    <ol>
                        <li>افتح تطبيق Binance وانتقل إلى قسم <strong>${this.currentSignal === 'buy' ? 'Spot Trading' : 'Futures Trading'}</strong></li>
                        <li>اختر الزوج: <strong>${document.getElementById('tradingPair').value}</strong></li>
                        <li>اضبط أمر الدخول: <strong>${entryPrice.toFixed(8)}</strong></li>
                        <li>حدد وقف الخسارة: <strong>${stopLossPrice.toFixed(8)}</strong></li>
                        <li>حدد هدف الربح: <strong>${takeProfitPrice.toFixed(8)}</strong></li>
                        <li>اضبط الكمية: <strong>${positionSize.toFixed(8)}</strong></li>
                        ${leverage > 1 ? `<li>اضبط الرافعة المالية: <strong>${leverage}x</strong></li>` : ''}
                    </ol>
                    <p class="warning-note">⚠️ <strong>تنبيه:</strong> هذه أداة مساعدة فقط. قم دائمًا بمراجعة الصفقة وتأكد من فهمك للمخاطر قبل التنفيذ.</p>
                </div>
            `;
        } catch (error) {
            console.error('❌ خطأ في حساب المخاطرة:', error);
            document.getElementById('riskCalculation').innerHTML = `
                <div class="error-message">
                    <p>خطأ في حساب المخاطرة: ${error.message}</p>
                </div>
            `;
        }
    }

    async updateCurrentPrice() {
        try {
            const tradingPair = document.getElementById('tradingPair').value;
            if (!tradingPair) return;

            const currentPrice = await binanceData.getCurrentPrice(tradingPair);
            const entryInput = document.getElementById('entryPrice');
            
            // تحديث سعر الدخول فقط إذا كان فارغاً أو صفراً
            if (!entryInput.value || parseFloat(entryInput.value) === 0) {
                entryInput.value = currentPrice.toFixed(8);
            }
            
            // تحديث سعر السوق الحالي في الواجهة
            const marketPriceElement = document.getElementById('marketPrice');
            if (marketPriceElement) {
                marketPriceElement.textContent = currentPrice.toFixed(8);
            }
            
        } catch (error) {
            console.error('❌ خطأ في تحديث السعر الحالي:', error);
        }
    }

    executeTrade() {
        try {
            const tradingPair = document.getElementById('tradingPair').value;
            const entryPrice = parseFloat(document.getElementById('entryPrice').value);
            const stopLossPercent = parseFloat(document.getElementById('stopLoss').value);
            const takeProfitPercent = parseFloat(document.getElementById('takeProfit').value);
            
            if (!tradingPair || !entryPrice) {
                this.showError('يرجى تحليل السوق أولاً وتأكد من تعبئة سعر الدخول');
                return;
            }
            
            // التحقق من صحة الصفقة قبل التنفيذ
            const validation = this.validateTrade(entryPrice, stopLossPercent, takeProfitPercent);
            
            if (!validation.valid) {
                this.showError(`⚠️ لا يمكن تنفيذ الصفقة:\n\n${validation.message}`);
                return;
            }
            
            const riskCalculation = document.getElementById('riskCalculation');
            const positionSize = riskCalculation.querySelector('.risk-grid .risk-item:nth-child(4) strong')?.textContent || 'N/A';
            const stopLoss = riskCalculation.querySelector('.risk-grid .risk-item:nth-child(7) strong')?.textContent || 'N/A';
            const takeProfit = riskCalculation.querySelector('.risk-grid .risk-item:nth-child(8) strong')?.textContent || 'N/A';
            const leverage = document.getElementById('leverage').value;
            
            const tradeDetails = `
📊 تفاصيل الصفقة:

زوج التداول: ${tradingPair}
نوع الصفقة: ${this.currentSignal === 'buy' ? 'شراء' : 'بيع'}
سعر الدخول: ${entryPrice}
حجم المركز: ${positionSize}
وقف الخسارة: ${stopLoss}
هدف الربح: ${takeProfit}
الرافعة: ${leverage}x

📋 تعليمات التنفيذ:
1. اذهب إلى Binance ${this.currentSignal === 'buy' ? 'Spot' : 'Futures'} Trading
2. اختر ${tradingPair}
3. أدخل سعر الدخول يدوياً
4. اضبط وقف الخسارة وأمر جني الأرباح
5. اضبط الكمية: ${positionSize}
${leverage > 1 ? `6. اضبط الرافعة: ${leverage}x` : ''}

✅ الصفقة متوازنة ومناسبة للتنفيذ
            `;
            
            if (confirm(`هل تريد متابعة تنفيذ الصفقة؟\n\n${tradeDetails}\n\nتذكر: هذه أداة مساعدة فقط، قم دائمًا بمراجعة الصفقة قبل التنفيذ!`)) {
                console.log('✅ تم تأكيد تنفيذ الصفقة:', tradingPair);
                this.showSuccess('تم تحضير تفاصيل الصفقة للتنفيذ. يرجى الانتقال إلى منصة Binance لإكمال العملية.');
            }
            
        } catch (error) {
            console.error('❌ خطأ في تنفيذ الصفقة:', error);
            this.showError(`خطأ في تنفيذ الصفقة: ${error.message}`);
        }
    }

    toggleAutoUpdate() {
        const autoUpdateBtn = document.getElementById('autoUpdate');
        
        if (this.autoUpdateInterval) {
            clearInterval(this.autoUpdateInterval);
            this.autoUpdateInterval = null;
            autoUpdateBtn.textContent = 'تفعيل التحديث التلقائي';
            autoUpdateBtn.classList.remove('btn-success');
            autoUpdateBtn.classList.add('btn-secondary');
            console.log('❌ تم إيقاف التحديث التلقائي');
        } else {
            this.autoUpdateInterval = setInterval(() => {
                this.updateCurrentPrice();
            }, 10000);
            autoUpdateBtn.textContent = 'إيقاف التحديث التلقائي';
            autoUpdateBtn.classList.remove('btn-secondary');
            autoUpdateBtn.classList.add('btn-success');
            console.log('✅ تم تفعيل التحديث التلقائي');
        }
    }

    clearCache() {
        if (confirm('هل تريد تنظيف الذاكرة المؤقتة؟ هذا سيجبر التطبيق على جلب بيانات جديدة من Binance.')) {
            binanceData.clearCache();
            this.showSuccess('تم تنظيف الذاكرة المؤقتة بنجاح');
            console.log('✅ تم تنظيف الذاكرة المؤقتة');
        }
    }

    resetForm() {
        if (confirm('هل تريد إعادة تعيين جميع الإعدادات؟')) {
            document.getElementById('capital').value = 1000;
            document.getElementById('riskPercentage').value = 2;
            document.getElementById('stopLoss').value = 2;
            document.getElementById('takeProfit').value = 4;
            document.getElementById('leverage').value = 1;
            document.getElementById('entryPrice').value = '';
            
            this.updateRiskCalculation();
            console.log('✅ تم إعادة تعيين النموذج');
        }
    }

    showLoading(show) {
        const analyzeBtn = document.getElementById('analyzeBtn');
        const loadingDiv = document.getElementById('loading');
        
        if (show) {
            analyzeBtn.disabled = true;
            analyzeBtn.innerHTML = '<span class="btn-loader">🔄 جاري التحليل...</span>';
            loadingDiv.classList.remove('hidden');
        } else {
            analyzeBtn.disabled = false;
            analyzeBtn.innerHTML = '<span class="btn-text">🔄 تحليل السوق الآن</span>';
            loadingDiv.classList.add('hidden');
        }
    }

    showResults() {
        const resultsSection = document.getElementById('resultsSection');
        if (resultsSection) {
            resultsSection.classList.remove('hidden');
            resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    showRecommendation(type, reason, details = [], confidence = 'متوسطة') {
        const recommendationDiv = document.getElementById('recommendation');
        const types = {
            'buy': { text: 'شراء (BUY)', class: 'recommendation-buy', icon: '🟢' },
            'sell': { text: 'بيع (SELL)', class: 'recommendation-sell', icon: '🔴' },
            'wait': { text: 'انتظر (WAIT)', class: 'recommendation-wait', icon: '🟡' }
        };
        
        const recInfo = types[type] || types.wait;
        
        let detailsHTML = '';
        if (details.length > 0) {
            detailsHTML = `
                <div class="recommendation-details">
                    <strong>📈 تفاصيل التحليل (ثقة ${confidence}):</strong>
                    ${details.map(detail => `<div class="detail-item">${detail}</div>`).join('')}
                </div>
            `;
        }
        
        recommendationDiv.className = `recommendation ${recInfo.class}`;
        recommendationDiv.innerHTML = `
            <div class="recommendation-header">
                <h3>${recInfo.icon} ${recInfo.text}</h3>
                <div class="recommendation-meta">
                    <span class="recommendation-time">${new Date().toLocaleTimeString('ar-EG')}</span>
                    <span class="recommendation-confidence">ثقة ${confidence}</span>
                </div>
            </div>
            <p class="recommendation-reason">${reason}</p>
            ${detailsHTML}
        `;
        
        recommendationDiv.classList.remove('hidden');
    }

    drawChart(canvasId, priceData, indicatorData, title) {
        try {
            const ctx = document.getElementById(canvasId)?.getContext('2d');
            if (!ctx) {
                console.warn(`⚠️ عنصر ${canvasId} غير موجود`);
                return;
            }
            
            if (this[canvasId]) {
                this[canvasId].destroy();
            }
            
            const labels = priceData.map((_, i) => i);
            const datasets = [];
            
            // إضافة بيانات السعر أولاً
            datasets.push({
                label: indicatorData[0].label,
                data: indicatorData[0].data,
                borderColor: indicatorData[0].color,
                backgroundColor: 'rgba(240, 185, 11, 0.1)',
                borderWidth: 2,
                tension: 0.1,
                fill: true
            });
            
            // إضافة المؤشرات الأخرى
            for (let i = 1; i < indicatorData.length; i++) {
                const indicator = indicatorData[i];
                datasets.push({
                    label: indicator.label,
                    data: indicator.data,
                    borderColor: indicator.color,
                    borderWidth: indicator.borderWidth || 1.5,
                    tension: 0.1,
                    fill: false,
                    borderDash: indicator.borderDash || []
                });
            }
            
            this[canvasId] = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: datasets
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        title: {
                            display: true,
                            text: title,
                            color: '#eaecef',
                            font: { size: 14, weight: 'bold' }
                        },
                        legend: {
                            position: 'top',
                            labels: {
                                color: '#eaecef',
                                usePointStyle: true,
                                font: { size: 11 }
                            }
                        },
                        tooltip: {
                            mode: 'index',
                            intersect: false,
                            backgroundColor: 'rgba(30, 32, 38, 0.95)',
                            titleColor: '#f0b90b',
                            bodyColor: '#eaecef',
                            borderColor: '#2b3139',
                            borderWidth: 1,
                            padding: 12,
                            callbacks: {
                                label: function(context) {
                                    let label = context.dataset.label || '';
                                    if (label) {
                                        label += ': ';
                                    }
                                    if (context.parsed.y !== null) {
                                        label += parseFloat(context.parsed.y).toFixed(6);
                                    }
                                    return label;
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            display: false,
                            grid: { color: '#2b3139' }
                        },
                        y: {
                            display: true,
                            position: 'right',
                            grid: { color: '#2b3139' },
                            ticks: { 
                                color: '#848e9c',
                                callback: function(value) {
                                    return parseFloat(value).toFixed(4);
                                }
                            }
                        }
                    },
                    interaction: {
                        intersect: false,
                        mode: 'index'
                    },
                    animation: {
                        duration: 1000,
                        easing: 'easeOutQuart'
                    }
                }
            });
        } catch (error) {
            console.error(`❌ خطأ في رسم الرسم البياني ${canvasId}:`, error);
        }
    }

    getIntervalName(interval) {
        const intervals = {
            '1d': 'يومي', '4h': '4 ساعات', '2h': '2 ساعة', '1h': 'ساعة',
            '30m': '30 دقيقة', '15m': '15 دقيقة', '5m': '5 دقائق', '1m': 'دقيقة',
            '12h': '12 ساعة', '8h': '8 ساعات', '6h': '6 ساعات', '3m': '3 دقائق'
        };
        return intervals[interval] || interval;
    }

    getTrendIcon(trend) {
        const icons = {
            'strong_bullish': '🟢',
            'bullish': '🟢',
            'neutral': '🟡',
            'bearish': '🔴',
            'strong_bearish': '🔴'
        };
        return icons[trend] || '🟡';
    }

    getTrendText(trend) {
        const texts = {
            'strong_bullish': 'صاعد قوي',
            'bullish': 'صاعد',
            'neutral': 'محايد',
            'bearish': 'هابط',
            'strong_bearish': 'هابط قوي'
        };
        return texts[trend] || 'محايد';
    }

    getSignalIcon(signal) {
        const icons = {
            'buy': '🟢',
            'sell': '🔴',
            'wait': '🟡'
        };
        return icons[signal] || '🟡';
    }

    getSignalText(signal) {
        const texts = {
            'buy': 'شراء',
            'sell': 'بيع',
            'wait': 'انتظار'
        };
        return texts[signal] || 'انتظار';
    }

    formatNumber(number) {
        if (number >= 1000000) {
            return (number / 1000000).toFixed(2) + 'M';
        } else if (number >= 1000) {
            return (number / 1000).toFixed(2) + 'K';
        }
        return number.toFixed(2);
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">${type === 'error' ? '❌' : type === 'success' ? '✅' : 'ℹ️'}</span>
                <span class="notification-message">${message}</span>
                <button class="notification-close">&times;</button>
            </div>
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? 'var(--danger-color)' : type === 'success' ? 'var(--success-color)' : 'var(--info-color)'};
            color: white;
            padding: 1rem;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            max-width: 400px;
            animation: slideInRight 0.3s ease-out;
        `;
        
        document.body.appendChild(notification);
        
        // إضافة CSS للأنيميشن إذا لم يكن موجوداً
        if (!document.getElementById('notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                .notification-close {
                    background: none;
                    border: none;
                    color: white;
                    font-size: 1.2rem;
                    cursor: pointer;
                    margin-left: 10px;
                }
            `;
            document.head.appendChild(style);
        }
        
        // إضافة حدث الإغلاق
        notification.querySelector('.notification-close').addEventListener('click', () => {
            notification.remove();
        });
        
        // إزالة تلقائية بعد 5 ثوانٍ
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }
}

// تهيئة التطبيق
document.addEventListener('DOMContentLoaded', () => {
    try {
        window.tradingApp = new TradingApp();
    } catch (error) {
        console.error('❌ فشل في تهيئة التطبيق:', error);
        alert('حدث خطأ في تحميل التطبيق. يرجى تحديث الصفحة.');
    }
});