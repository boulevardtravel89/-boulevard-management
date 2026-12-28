import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, Plane, Building, Car, Globe, Sparkles } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';

const knowledgeBase = {
  ar: {
    greeting: 'أهلاً بك في بوليڤارد ترافلز! 👋\nأنا مساعدك الذكي، متاح 24/7 لمساعدتك. كيف أقدر أساعدك؟',
    flights: 'نقدر نحجزلك طيران لأي مكان في العالم! 🛫\n\n✅ أكتر من 500 شركة طيران\n✅ أفضل الأسعار مضمونة\n✅ خصم يصل لـ 12% عن سعر السوق\n\nروح صفحة "الطيران" واختار رحلتك، أو قولي الوجهة وأنا أساعدك!',
    hotels: 'عندنا فنادق في كل مكان في العالم! 🏨\n\n⭐ من فنادق 3 نجوم لغاية 5 نجوم\n✅ أسعار تنافسية\n✅ إلغاء مجاني على فنادق كتير\n\nروح صفحة "الفنادق" واختار فندقك!',
    visas: 'نقدر نساعدك في استخراج التأشيرة! 🛂\n\nالدول المتاحة:\n🇦🇪 الإمارات\n🇸🇦 السعودية\n🇹🇷 تركيا\n🇬🇧 بريطانيا\n🇺🇸 أمريكا\n🇪🇺 شنغن (أوروبا)\nوأكتر من 50 دولة!\n\nروح صفحة "التأشيرات" وقدّم طلبك.',
    transfers: 'عندنا خدمة نقل من وإلى المطار! 🚗\n\n🚗 سيدان\n🚙 SUV عائلي\n🚐 ميني فان\n🚘 ليموزين فاخرة\n\n✅ استقبال مع لافتة بالاسم\n✅ متابعة حالة الرحلة\n✅ إلغاء مجاني\n\nروح صفحة "النقل" واحجز.',
    packages: 'عندنا باقات سفر متنوعة! 🌍\n\nباقات شاملة (طيران + فندق + جولات):\n🏖️ باقات شواطئ\n🏔️ باقات مغامرة\n💑 شهر عسل\n🕌 باقات دينية\n👨‍👩‍👧‍👦 باقات عائلية\n\nروح صفحة "الباقات" وشوف العروض!',
    prices: 'أسعارنا أقل من السوق بنسبة تصل لـ 12%! 💰\n\n✅ ضمان أفضل سعر\n✅ لا رسوم إضافية مخفية\n✅ ادفع عند التأكيد - مفيش خصم مقدم\n✅ إمكانية التقسيط',
    payment: 'طرق الدفع المتاحة:\n\n💳 فيزا / ماستركارد\n🏦 تحويل بنكي\n💵 كاش عند الاستلام\n📱 فودافون كاش / أورانج كاش\n\nالدفع بيكون بعد تأكيد الحجز.',
    contact: 'تقدر تتواصل معانا:\n\n📞 الهاتف: متاح 24/7\n📧 البريد: info@boulevardtravels.com\n💬 الشات ده: أنا هنا دايماً!\n\nأو سجّل في الموقع وهنتواصل معاك.',
    cancel: 'سياسة الإلغاء:\n\n✅ إلغاء مجاني قبل 48 ساعة من السفر\n⚠️ رسوم إلغاء 10% قبل 24 ساعة\n❌ غير قابل للإلغاء خلال 24 ساعة\n\nده بيختلف حسب شركة الطيران والفندق.',
    about: 'بوليڤارد ترافلز ✈️\n\nشريكك الموثوق في عالم السفر والسياحة.\n\n🏆 خبرة 10+ سنوات\n🌍 500+ شركة طيران\n⭐ آلاف الفنادق حول العالم\n💯 رضا 100% للعملاء\n🕐 خدمة 24/7',
    safety: 'حجزك آمن 100%! 🔒\n\n✅ بيانات مشفرة\n✅ دفع آمن\n✅ تأكيد فوري\n✅ دعم 24/7\n✅ ضمان استرداد الأموال',
    fallback: 'شكراً لسؤالك! 🙏\n\nللأسف مقدرش أساعدك في الموضوع ده حالياً.\n\nبس تقدر:\n1️⃣ تتصفح الموقع وتلاقي اللي محتاجه\n2️⃣ تتواصل مع فريق خدمة العملاء\n3️⃣ تسجّل وهنتواصل معاك\n\nفي حاجة تانية أقدر أساعدك فيها؟',
  },
  en: {
    greeting: 'Welcome to Boulevard Travels! 👋\nI\'m your AI assistant, available 24/7. How can I help you?',
    flights: 'We can book flights anywhere in the world! 🛫\n\n✅ 500+ airlines\n✅ Best prices guaranteed\n✅ Up to 12% less than market price\n\nGo to "Flights" page and choose your trip, or tell me your destination!',
    hotels: 'We have hotels everywhere in the world! 🏨\n\n⭐ From 3-star to 5-star\n✅ Competitive prices\n✅ Free cancellation on many hotels\n\nGo to "Hotels" page and pick your hotel!',
    visas: 'We can help with visa applications! 🛂\n\nAvailable countries:\n🇦🇪 UAE\n🇸🇦 Saudi Arabia\n🇹🇷 Turkey\n🇬🇧 UK\n🇺🇸 USA\n🇪🇺 Schengen (Europe)\nAnd 50+ more!\n\nGo to "Visas" page to apply.',
    transfers: 'Airport transfer service available! 🚗\n\n🚗 Sedan\n🚙 Family SUV\n🚐 Mini Van\n🚘 Luxury Limousine\n\n✅ Meet & Greet with name sign\n✅ Flight tracking\n✅ Free cancellation\n\nGo to "Transfers" page to book.',
    packages: 'We offer diverse travel packages! 🌍\n\nAll-inclusive (flight + hotel + tours):\n🏖️ Beach packages\n🏔️ Adventure packages\n💑 Honeymoon\n🕌 Religious packages\n👨‍👩‍👧‍👦 Family packages\n\nGo to "Packages" to see offers!',
    prices: 'Our prices are up to 12% less than market! 💰\n\n✅ Best price guarantee\n✅ No hidden fees\n✅ Pay on confirmation\n✅ Installment options available',
    payment: 'Available payment methods:\n\n💳 Visa / MasterCard\n🏦 Bank transfer\n💵 Cash on delivery\n📱 Mobile wallets\n\nPayment is after booking confirmation.',
    contact: 'Contact us:\n\n📞 Phone: Available 24/7\n📧 Email: info@boulevardtravels.com\n💬 This chat: I\'m always here!\n\nOr register on the website.',
    cancel: 'Cancellation policy:\n\n✅ Free cancellation 48 hours before travel\n⚠️ 10% cancellation fee within 24-48 hours\n❌ Non-refundable within 24 hours\n\nVaries by airline and hotel.',
    about: 'Boulevard Travels ✈️\n\nYour trusted travel partner.\n\n🏆 10+ years experience\n🌍 500+ airlines\n⭐ Thousands of hotels worldwide\n💯 100% customer satisfaction\n🕐 24/7 service',
    safety: 'Your booking is 100% secure! 🔒\n\n✅ Encrypted data\n✅ Secure payment\n✅ Instant confirmation\n✅ 24/7 support\n✅ Money-back guarantee',
    fallback: 'Thanks for your question! 🙏\n\nI can\'t help with that right now.\n\nBut you can:\n1️⃣ Browse the website\n2️⃣ Contact customer service\n3️⃣ Register and we\'ll contact you\n\nAnything else I can help with?',
  },
};

const keywords = {
  flights: ['طيران', 'رحل', 'تذكر', 'سفر', 'مطار', 'flight', 'fly', 'ticket', 'airport', 'plane', 'travel'],
  hotels: ['فندق', 'فنادق', 'إقامة', 'hotel', 'stay', 'room', 'accommodation'],
  visas: ['تأشير', 'فيزا', 'visa', 'سفار'],
  transfers: ['نقل', 'ليموزين', 'سيار', 'مطار', 'توصيل', 'transfer', 'limo', 'car', 'pickup', 'taxi'],
  packages: ['باق', 'رحل', 'عرض', 'عروض', 'package', 'deal', 'offer', 'tour'],
  prices: ['سعر', 'أسعار', 'كم', 'تكلف', 'فلوس', 'price', 'cost', 'how much', 'cheap', 'expensive'],
  payment: ['دفع', 'فيزا كارد', 'تحويل', 'كاش', 'pay', 'payment', 'visa card', 'money'],
  contact: ['تواصل', 'اتصال', 'رقم', 'تليفون', 'contact', 'phone', 'call', 'email', 'واتس'],
  cancel: ['إلغا', 'الغ', 'استرداد', 'رجع', 'cancel', 'refund', 'return'],
  about: ['عن بوليڤارد', 'مين', 'شركة', 'about', 'who', 'company', 'boulevard'],
  safety: ['أمان', 'آمن', 'ثقة', 'safe', 'secure', 'trust'],
};

const quickReplies = {
  ar: [
    { label: '✈️ حجز طيران', topic: 'flights' },
    { label: '🏨 فنادق', topic: 'hotels' },
    { label: '🚗 نقل مطار', topic: 'transfers' },
    { label: '🛂 تأشيرات', topic: 'visas' },
    { label: '📦 باقات', topic: 'packages' },
    { label: '💰 الأسعار', topic: 'prices' },
    { label: '💳 طرق الدفع', topic: 'payment' },
    { label: '📞 تواصل معنا', topic: 'contact' },
  ],
  en: [
    { label: '✈️ Flights', topic: 'flights' },
    { label: '🏨 Hotels', topic: 'hotels' },
    { label: '🚗 Transfers', topic: 'transfers' },
    { label: '🛂 Visas', topic: 'visas' },
    { label: '📦 Packages', topic: 'packages' },
    { label: '💰 Prices', topic: 'prices' },
    { label: '💳 Payment', topic: 'payment' },
    { label: '📞 Contact', topic: 'contact' },
  ],
};

function detectTopic(text) {
  const lower = text.toLowerCase();
  let best = null, bestScore = 0;
  for (const [topic, words] of Object.entries(keywords)) {
    const score = words.filter(w => lower.includes(w)).length;
    if (score > bestScore) { bestScore = score; best = topic; }
  }
  return best;
}

export default function AIChatBot() {
  const { isAr, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const messagesEnd = useRef(null);
  const kb = knowledgeBase[lang] || knowledgeBase.ar;

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{ role: 'bot', text: kb.greeting, time: new Date() }]);
    }
  }, [open]);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  function respond(userText) {
    setMessages(prev => [...prev, { role: 'user', text: userText, time: new Date() }]);
    setTyping(true);

    setTimeout(() => {
      const topic = detectTopic(userText);
      const reply = topic ? kb[topic] : kb.fallback;
      setMessages(prev => [...prev, { role: 'bot', text: reply, time: new Date() }]);
      setTyping(false);
    }, 800 + Math.random() * 700);
  }

  function handleSend() {
    if (!input.trim()) return;
    respond(input.trim());
    setInput('');
  }

  function handleQuick(topic) {
    const label = quickReplies[lang]?.find(q => q.topic === topic)?.label || topic;
    setMessages(prev => [...prev, { role: 'user', text: label, time: new Date() }]);
    setTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, { role: 'bot', text: kb[topic], time: new Date() }]);
      setTyping(false);
    }, 600);
  }

  return (
    <>
      {/* Chat Button */}
      <button
        onClick={() => setOpen(!open)}
        className={`fixed bottom-6 ${isAr ? 'left-6' : 'right-6'} z-50 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110 ${
          open ? 'bg-slate-700' : 'bg-gradient-to-r from-blue-600 to-blue-700'
        }`}
      >
        {open ? <X className="w-6 h-6 text-white" /> : (
          <div className="relative">
            <MessageCircle className="w-6 h-6 text-white" />
            <Sparkles className="w-3 h-3 text-yellow-300 absolute -top-1 -right-1" />
          </div>
        )}
      </button>

      {/* Pulsing indicator */}
      {!open && (
        <div className={`fixed bottom-5 ${isAr ? 'left-5' : 'right-5'} z-40 w-16 h-16 rounded-full bg-blue-400/30 animate-ping pointer-events-none`} />
      )}

      {/* Chat Window */}
      {open && (
        <div className={`fixed bottom-24 ${isAr ? 'left-4' : 'right-4'} z-50 w-[360px] max-w-[calc(100vw-32px)] bg-white rounded-2xl shadow-2xl border overflow-hidden flex flex-col`} style={{ height: 'min(520px, calc(100vh - 140px))' }}>
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-700 to-blue-600 px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-white font-bold text-sm">{isAr ? 'مساعد بوليڤارد الذكي' : 'Boulevard AI Assistant'}</p>
              <p className="text-blue-200 text-xs flex items-center gap-1">
                <span className="w-2 h-2 bg-green-400 rounded-full inline-block"></span>
                {isAr ? 'متصل الآن • 24/7' : 'Online now • 24/7'}
              </p>
            </div>
            <div className="flex items-center gap-1 bg-white/10 rounded-full px-2 py-1">
              <Sparkles className="w-3 h-3 text-yellow-300" />
              <span className="text-[10px] text-white font-medium">AI</span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? (isAr ? 'justify-start' : 'justify-end') : (isAr ? 'justify-end' : 'justify-start')} gap-2`}>
                {msg.role === 'bot' && !isAr && (
                  <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4 text-blue-600" />
                  </div>
                )}
                <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-bl-sm'
                    : 'bg-white text-slate-700 border shadow-sm rounded-br-sm'
                }`}>
                  {msg.text}
                  <p className={`text-[10px] mt-1 ${msg.role === 'user' ? 'text-blue-200' : 'text-slate-300'}`}>
                    {msg.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                {msg.role === 'bot' && isAr && (
                  <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4 text-blue-600" />
                  </div>
                )}
              </div>
            ))}

            {typing && (
              <div className={`flex ${isAr ? 'justify-end' : 'justify-start'} gap-2`}>
                {!isAr && <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0"><Bot className="w-4 h-4 text-blue-600" /></div>}
                <div className="bg-white border shadow-sm rounded-2xl px-4 py-3 flex gap-1">
                  <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
                {isAr && <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0"><Bot className="w-4 h-4 text-blue-600" /></div>}
              </div>
            )}

            <div ref={messagesEnd} />
          </div>

          {/* Quick Replies */}
          {messages.length <= 1 && (
            <div className="px-3 py-2 bg-white border-t flex flex-wrap gap-1.5">
              {(quickReplies[lang] || quickReplies.ar).map((q, i) => (
                <button key={i} onClick={() => handleQuick(q.topic)}
                  className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1.5 rounded-full hover:bg-blue-100 transition-colors font-medium">
                  {q.label}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="p-3 bg-white border-t">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
                className="flex-1 bg-slate-100 rounded-full px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-200 transition-all"
                placeholder={isAr ? 'اكتب سؤالك هنا...' : 'Type your question...'}
              />
              <button onClick={handleSend} className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-700 flex items-center justify-center transition-colors">
                <Send className="w-4 h-4 text-white" />
              </button>
            </div>
            <p className="text-[10px] text-center text-slate-300 mt-1.5">
              {isAr ? 'مدعوم بالذكاء الاصطناعي • Boulevard Travels' : 'Powered by AI • Boulevard Travels'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
