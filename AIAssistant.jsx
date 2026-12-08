import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Sparkles, Send, Bot, User, Trash2, ArrowRight, Mic, MicOff,
  Cloud, Sun, CloudRain, Zap, TrendingUp, Car, Leaf, MapPin,
  RotateCcw, Copy, ThumbsUp, ThumbsDown, ChevronDown, Wind,
  Droplets, Thermometer, AlertTriangle, Navigation, Clock,
  Star, Shield, Brain, Cpu
} from "lucide-react";
import axios from "axios";

const API = "http://localhost:9000";

// ── Markdown-lite renderer ──────────────────────────────────────────────────
function MdText({ text }) {
  const lines = text.split("\n");
  return (
    <div className="flex flex-col gap-1">
      {lines.map((line, i) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        const rendered = parts.map((part, j) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return <strong key={j} className="text-white font-bold">{part.slice(2, -2)}</strong>;
          }
          return <span key={j}>{part}</span>;
        });
        if (line.match(/^\d+\.\s/)) {
          return (
            <div key={i} className="flex gap-2 items-start mt-0.5">
              <span className="bg-indigo-500/30 text-indigo-300 text-[9px] font-black rounded-full w-4 h-4 flex-shrink-0 flex items-center justify-center mt-0.5">
                {line.match(/^(\d+)\./)?.[1]}
              </span>
              <span>{rendered.slice(1)}</span>
            </div>
          );
        }
        if (line.startsWith("- ") || line.startsWith("\u2022 ")) {
          return (
            <div key={i} className="flex gap-2 items-start mt-0.5">
              <span className="text-indigo-400 mt-0.5">\u25b8</span>
              <span>{rendered.slice(1)}</span>
            </div>
          );
        }
        if (line === "") return <div key={i} className="h-1" />;
        return <p key={i}>{rendered}</p>;
      })}
    </div>
  );
}

// ── Weather Icon ────────────────────────────────────────────────────────────
function WeatherIcon({ condition, className }) {
  const c = (condition || "").toLowerCase();
  if (c.includes("rain") || c.includes("drizzle")) return <CloudRain className={className + " text-blue-400"} />;
  if (c.includes("cloud")) return <Cloud className={className + " text-gray-400"} />;
  if (c.includes("thunder") || c.includes("storm")) return <Zap className={className + " text-yellow-400"} />;
  return <Sun className={className + " text-yellow-400"} />;
}

// ── Typing dots ─────────────────────────────────────────────────────────────
function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-1">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="w-2 h-2 rounded-full bg-purple-400"
          style={{ animation: `typingBounce 1.2s ${i * 0.2}s ease-in-out infinite` }}
        />
      ))}
    </div>
  );
}

// ── Chip groups ─────────────────────────────────────────────────────────────
const CHIP_GROUPS = [
  {
    label: "\uD83D\uDDFA\uFE0F Routes",
    color: "from-indigo-600/30 to-blue-600/30 border-indigo-500/30 text-indigo-300",
    questions: [
      "What is my travel pattern?",
      "Best route for morning commute?",
      "How to avoid traffic peak hours?",
    ]
  },
  {
    label: "\uD83D\uDCB0 Savings",
    color: "from-emerald-600/30 to-teal-600/30 border-emerald-500/30 text-emerald-300",
    questions: [
      "How can I save money on transport?",
      "Should I use RideShare today?",
      "Compare Metro vs Cab cost",
    ]
  },
  {
    label: "\uD83D\uDE97 Vehicle",
    color: "from-purple-600/30 to-pink-600/30 border-purple-500/30 text-purple-300",
    questions: [
      "Should I buy a Bike or EV?",
      "Best vehicle for my daily commute?",
      "EV vs Petrol cost breakdown",
    ]
  },
  {
    label: "\uD83C\uDF3F Eco",
    color: "from-green-600/30 to-lime-600/30 border-green-500/30 text-green-300",
    questions: [
      "What is my CO2 footprint?",
      "How to earn Green Commuter badge?",
      "Most eco-friendly transport option?",
    ]
  }
];

// ── Stat Pill ───────────────────────────────────────────────────────────────
function StatPill({ icon: Icon, label, value, color }) {
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border bg-gradient-to-r ${color} backdrop-blur-sm`}>
      <Icon className="w-3.5 h-3.5 flex-shrink-0" />
      <div className="flex flex-col">
        <span className="text-[9px] text-gray-400 uppercase tracking-wider font-semibold">{label}</span>
        <span className="text-xs font-black text-white">{value}</span>
      </div>
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────────
export default function AIAssistant() {
  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  const [messages, setMessages] = useState([
    {
      id: 0,
      sender: "bot",
      text: "Hello! I'm your **SmartMove AI Copilot** — powered by Gemini.\n\nI have access to your routes, ride history, TravelTwin profile, and real-time weather. Ask me anything about your commute, savings, or the best vehicle for your needs!\n\nWhat can I help you with today? \uD83D\uDE80",
      timestamp: new Date(),
      liked: null,
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [userLoc, setUserLoc] = useState({ lat: 17.3850, lng: 78.4867 });
  const [activeChipGroup, setActiveChipGroup] = useState(0);
  const [copiedId, setCopiedId] = useState(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [sessionStats, setSessionStats] = useState({ questions: 0, tokens: 0 });

  const feedEndRef = useRef(null);
  const feedRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const msgIdCounter = useRef(1);

  // Geolocation
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
  }, []);

  // Fetch weather
  useEffect(() => {
    const fetchWeather = async () => {
      setWeatherLoading(true);
      try {
        const res = await axios.get(`${API}/api/ai/weather`, {
          params: { lat: userLoc.lat, lng: userLoc.lng },
          headers
        });
        setWeather(res.data);
      } catch {
        setWeather({ temp: 28, condition: "Clear", rain_probability: 10, alert_message: null });
      } finally {
        setWeatherLoading(false);
      }
    };
    fetchWeather();
    const iv = setInterval(fetchWeather, 5 * 60 * 1000);
    return () => clearInterval(iv);
  }, [userLoc]);

  // Scroll tracking
  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    const onScroll = () => {
      setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 80);
    };
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToBottom = useCallback(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!showScrollBtn) scrollToBottom();
  }, [messages, loading]);

  // Voice input
  const toggleVoice = useCallback(() => {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) return;
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = "en-IN";
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = e => {
      const transcript = e.results[0][0].transcript;
      setInput(prev => prev + transcript);
    };
    rec.onend = () => setIsListening(false);
    rec.start();
    recognitionRef.current = rec;
    setIsListening(true);
  }, [isListening]);

  // Send message
  const handleSendMessage = useCallback(async (textToSend) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;
    if (!textToSend) setInput("");

    const userMsg = {
      id: msgIdCounter.current++,
      sender: "user",
      text,
      timestamp: new Date(),
      liked: null,
    };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setSessionStats(s => ({ ...s, questions: s.questions + 1 }));

    try {
      const res = await axios.post(`${API}/api/ai/chat`, { message: text }, { headers });
      const botMsg = {
        id: msgIdCounter.current++,
        sender: "bot",
        text: res.data.response,
        timestamp: new Date(),
        liked: null,
      };
      setMessages(prev => [...prev, botMsg]);
      setSessionStats(s => ({ ...s, tokens: s.tokens + Math.round(res.data.response.length / 4) }));
    } catch {
      setMessages(prev => [...prev, {
        id: msgIdCounter.current++,
        sender: "bot",
        text: "\u26a0\uFE0F Couldn't reach the AI engine. Please check your connection and try again.",
        timestamp: new Date(),
        liked: null,
        isError: true,
      }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }, [input, loading, token]);

  const handleClearChat = () => {
    setMessages([{
      id: msgIdCounter.current++,
      sender: "bot",
      text: "Chat cleared! I'm ready to help. What would you like to explore? \uD83C\uDF1F",
      timestamp: new Date(),
      liked: null,
    }]);
    setSessionStats({ questions: 0, tokens: 0 });
  };

  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleLike = (id, val) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, liked: m.liked === val ? null : val } : m));
  };

  const getTimeStr = (date) => {
    if (!date) return "";
    return new Date(date).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  };

  const getWeatherBg = () => {
    if (!weather) return "from-gray-600/20 to-gray-700/20 border-gray-500/20";
    const c = (weather.condition || "").toLowerCase();
    if (c.includes("rain")) return "from-blue-600/20 to-cyan-700/20 border-blue-500/20";
    if (c.includes("cloud")) return "from-gray-500/20 to-slate-600/20 border-gray-500/20";
    if (c.includes("thunder")) return "from-yellow-600/20 to-orange-600/20 border-yellow-500/20";
    return "from-amber-500/20 to-orange-500/20 border-amber-500/20";
  };

  return (
    <>
      <style>{`
        @keyframes typingBounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-6px); opacity: 1; }
        }
        @keyframes shimmerSlide {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        .ai-gradient-text {
          background: linear-gradient(90deg, #a78bfa, #818cf8, #38bdf8, #a78bfa);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: shimmerSlide 3s linear infinite;
        }
        @keyframes msgPop {
          from { opacity: 0; transform: translateY(10px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .msg-enter { animation: msgPop 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
        .chip-btn:hover { transform: translateY(-1px); }
      `}</style>

      <div className="flex-1 px-4 md:px-6 py-6 flex flex-col gap-4 max-w-6xl mx-auto w-full relative" style={{ height: "calc(100vh - 72px)" }}>

        {/* Aurora */}
        <div className="aurora-container pointer-events-none">
          <div className="aurora-orb aurora-indigo" style={{ opacity: 0.06 }} />
          <div className="aurora-orb aurora-purple" style={{ opacity: 0.05 }} />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative w-12 h-12 flex-shrink-0">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 opacity-20 animate-pulse" />
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600/30 to-indigo-600/30 border border-purple-500/30 flex items-center justify-center">
                <Brain className="w-6 h-6 text-purple-300" />
              </div>
              <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-[#0a0b10] animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight">
                <span className="ai-gradient-text">AI Copilot</span>
              </h1>
              <p className="text-gray-400 text-xs mt-0.5 flex items-center gap-1.5">
                <Cpu className="w-3 h-3 text-indigo-400" />
                Powered by Gemini · Personalized transit intelligence
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="hidden md:flex items-center gap-2 text-[10px] text-gray-500 border border-white/5 bg-white/3 rounded-xl px-3 py-2">
              <span className="text-indigo-400 font-bold">{sessionStats.questions}</span> questions
              <span className="text-white/20 mx-1">·</span>
              <span className="text-purple-400 font-bold">~{sessionStats.tokens}</span> tokens
            </div>
            <button onClick={handleClearChat} className="p-2.5 border border-white/8 bg-white/5 hover:bg-red-500/10 hover:border-red-500/30 rounded-xl text-gray-400 hover:text-red-400 transition-all" title="Clear chat">
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weather + Stats Bar */}
        <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
          <div className={`flex-1 glass-card rounded-2xl p-3.5 border bg-gradient-to-r ${getWeatherBg()} flex items-center gap-3`}>
            {weatherLoading ? (
              <div className="w-full h-8 animate-shimmer rounded-lg" />
            ) : weather ? (
              <>
                <WeatherIcon condition={weather.condition} className="w-8 h-8 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl font-black text-white">{Math.round(weather.temp)}°C</span>
                    <span className="text-xs text-gray-300 font-semibold">{weather.condition}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 text-[10px] text-gray-400">
                    <span className="flex items-center gap-1"><Droplets className="w-3 h-3 text-blue-400" />{Math.round(weather.rain_probability)}% rain</span>
                    <span className="flex items-center gap-1"><Navigation className="w-3 h-3 text-purple-400" />Live</span>
                  </div>
                </div>
                {weather.alert_message && (
                  <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 rounded-xl px-2.5 py-1.5 max-w-[180px]">
                    <AlertTriangle className="w-3 h-3 text-amber-400 flex-shrink-0" />
                    <span className="text-[9px] text-amber-300 font-semibold leading-tight line-clamp-2">{weather.alert_message.slice(0, 60)}…</span>
                  </div>
                )}
              </>
            ) : null}
          </div>
          <div className="flex gap-2 flex-wrap sm:flex-nowrap">
            <StatPill icon={Zap} label="AI Mode" value="Gemini 2.0" color="from-purple-500/10 to-indigo-500/10 border-purple-500/20" />
            <StatPill icon={Shield} label="Context" value="Full Profile" color="from-emerald-500/10 to-teal-500/10 border-emerald-500/20" />
            <StatPill icon={TrendingUp} label="Accuracy" value="Real-time" color="from-blue-500/10 to-cyan-500/10 border-blue-500/20" />
          </div>
        </div>

        {/* Chat + Sidebar */}
        <div className="flex-1 flex gap-4 min-h-0">

          {/* Chip Sidebar */}
          <div className="hidden lg:flex flex-col gap-2 w-56 flex-shrink-0">
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold px-1 mb-1">Quick Ask</p>
            {CHIP_GROUPS.map((group, gi) => (
              <div key={gi} className="flex flex-col gap-1">
                <button
                  onClick={() => setActiveChipGroup(activeChipGroup === gi ? -1 : gi)}
                  className={`flex items-center justify-between w-full px-3 py-2 rounded-xl border text-[10px] font-bold bg-gradient-to-r transition-all ${group.color}`}
                >
                  {group.label}
                  <ChevronDown className={`w-3 h-3 transition-transform ${activeChipGroup === gi ? "rotate-180" : ""}`} />
                </button>
                {activeChipGroup === gi && (
                  <div className="flex flex-col gap-1 pl-1">
                    {group.questions.map((q, qi) => (
                      <button
                        key={qi}
                        onClick={() => handleSendMessage(q)}
                        className="chip-btn text-left text-[10px] text-gray-400 hover:text-white px-3 py-1.5 rounded-lg border border-white/5 bg-white/3 hover:bg-white/8 hover:border-white/15 transition-all flex items-center gap-1.5"
                      >
                        <ArrowRight className="w-2.5 h-2.5 flex-shrink-0 text-indigo-400" />
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Chat Box */}
          <div className="flex-1 glass-card rounded-3xl border flex flex-col min-h-0 overflow-hidden relative">

            {/* Messages */}
            <div ref={feedRef} className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`msg-enter flex gap-3 ${msg.sender === "user" ? "flex-row-reverse self-end max-w-[80%]" : "self-start max-w-[88%]"}`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center border flex-shrink-0 shadow-lg ${
                    msg.sender === "user"
                      ? "bg-gradient-to-br from-indigo-600/30 to-purple-600/30 border-indigo-500/30 text-indigo-300"
                      : "bg-gradient-to-br from-purple-600/30 to-pink-600/20 border-purple-500/30 text-purple-300"
                  }`}>
                    {msg.sender === "user" ? <User className="w-4 h-4" /> : <Brain className="w-4 h-4" />}
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className={`px-4 py-3 rounded-2xl border text-xs leading-relaxed shadow-lg ${
                      msg.sender === "user"
                        ? "bg-gradient-to-br from-indigo-600/20 to-purple-600/15 border-indigo-500/25 text-white rounded-tr-none"
                        : msg.isError
                          ? "bg-red-500/10 border-red-500/20 text-red-300 rounded-tl-none"
                          : "bg-gradient-to-br from-white/6 to-white/3 border-white/8 text-gray-200 rounded-tl-none"
                    }`}>
                      {msg.sender === "bot" ? <MdText text={msg.text} /> : <p>{msg.text}</p>}
                    </div>

                    <div className={`flex items-center gap-2 px-1 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                      <span className="text-[9px] text-gray-600 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />{getTimeStr(msg.timestamp)}
                      </span>
                      {msg.sender === "bot" && (
                        <>
                          <button onClick={() => handleCopy(msg.id, msg.text)} className="text-[9px] text-gray-600 hover:text-gray-300 transition-all flex items-center gap-0.5">
                            <Copy className="w-2.5 h-2.5" />{copiedId === msg.id ? "Copied!" : ""}
                          </button>
                          <button onClick={() => handleLike(msg.id, "up")} className={`text-[9px] transition-all ${msg.liked === "up" ? "text-emerald-400" : "text-gray-600 hover:text-emerald-400"}`}>
                            <ThumbsUp className="w-2.5 h-2.5" />
                          </button>
                          <button onClick={() => handleLike(msg.id, "down")} className={`text-[9px] transition-all ${msg.liked === "down" ? "text-red-400" : "text-gray-600 hover:text-red-400"}`}>
                            <ThumbsDown className="w-2.5 h-2.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="msg-enter flex gap-3 self-start">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600/30 to-pink-600/20 border border-purple-500/30 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-purple-300 animate-spin" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl rounded-tl-none border bg-gradient-to-br from-white/6 to-white/3 border-white/8 shadow-lg">
                    <div className="flex items-center gap-2">
                      <TypingDots />
                      <span className="text-[10px] text-gray-500 italic">Thinking...</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={feedEndRef} />
            </div>

            {/* Scroll btn */}
            {showScrollBtn && (
              <button onClick={scrollToBottom} className="absolute bottom-20 right-4 w-8 h-8 rounded-full bg-indigo-600 hover:bg-indigo-500 shadow-lg flex items-center justify-center transition-all z-10 animate-bounce">
                <ChevronDown className="w-4 h-4 text-white" />
              </button>
            )}

            {/* Mobile chips */}
            <div className="lg:hidden flex gap-2 px-4 py-2 overflow-x-auto border-t border-white/5 flex-shrink-0">
              {CHIP_GROUPS.flatMap(g => g.questions).slice(0, 4).map((q, i) => (
                <button key={i} onClick={() => handleSendMessage(q)} className="flex-shrink-0 text-[10px] text-gray-300 border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-full transition-all whitespace-nowrap">
                  {q}
                </button>
              ))}
            </div>

            {/* Weather alert strip */}
            {weather?.alert_message && (
              <div className="flex-shrink-0 flex items-center gap-2 px-4 py-2 bg-amber-500/10 border-t border-amber-500/20">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                <p className="text-[10px] text-amber-300 font-semibold flex-1">{weather.alert_message}</p>
                <button
                  onClick={() => handleSendMessage(`The weather alert says: "${weather.alert_message}". How should I plan my commute today?`)}
                  className="flex-shrink-0 text-[9px] bg-amber-500/20 border border-amber-500/30 text-amber-300 px-2 py-1 rounded-lg hover:bg-amber-500/30 transition-all font-bold"
                >
                  Ask AI ✨
                </button>
              </div>
            )}

            {/* Input bar */}
            <div className="flex-shrink-0 flex gap-2 items-center px-4 py-3 border-t border-white/8">
              <button
                onClick={toggleVoice}
                className={`w-10 h-10 flex-shrink-0 rounded-xl border flex items-center justify-center transition-all ${
                  isListening
                    ? "bg-red-500/20 border-red-500/40 text-red-400 animate-pulse"
                    : "bg-white/5 border-white/10 text-gray-400 hover:text-indigo-400 hover:border-indigo-500/30"
                }`}
                title="Voice input"
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                ref={inputRef}
                type="text"
                placeholder="Ask anything about your commute, costs, weather impact..."
                className="flex-1 glass-input py-2.5 text-sm placeholder:text-gray-600"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                disabled={loading}
              />

              <button
                onClick={() => handleSendMessage()}
                disabled={loading || !input.trim()}
                className={`w-10 h-10 flex-shrink-0 rounded-xl flex items-center justify-center font-bold shadow-lg transition-all ${
                  loading || !input.trim()
                    ? "bg-white/5 border border-white/10 text-gray-600 cursor-not-allowed"
                    : "bg-gradient-to-br from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-indigo-600/25 hover:scale-105"
                }`}
              >
                {loading ? <Sparkles className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
