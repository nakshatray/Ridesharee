import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Zap, Sparkles, Compass, Car, BarChart3, ShieldCheck, Activity, 
  ArrowRight, CloudRain, Leaf, DollarSign, MessageSquare, 
  UserCheck, Shield, ChevronRight, Play, CheckCircle
} from "lucide-react";

export default function Landing() {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState("transitsync");
  
  // States for interactive TravelTwin calculator in features
  const [mileage, setMileage] = useState(600);
  const [carType, setCarType] = useState("petrol");
  
  // Verify if token exists
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      setIsLoggedIn(true);
    }
  }, []);

  // Features list for interactive showcase
  const features = [
    {
      id: "transitsync",
      icon: <Compass className="w-5 h-5" />,
      title: "TransitSync",
      badge: "Real-time Planning",
      badgeColor: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
      description: "Plan smart multi-modal routes overlays with real-time transit status, weather forecasts, and safety warnings.",
      bullets: [
        "Compares metro, bus, cabs, and personal vehicles instantly.",
        "Live weather check updates dynamically.",
        "Automatic rain warnings recommend alternative modes to save time."
      ]
    },
    {
      id: "rideshare",
      icon: <Car className="w-5 h-5" />,
      title: "RideShare",
      badge: "Verified Carpooling",
      badgeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      description: "Coordinate sharing with peers on identical routes. Features advanced matching scores and transparent fare splits.",
      bullets: [
        "Advanced route similarity scoring algorithm.",
        "Verified profiles and interactive trust ranking system.",
        "In-app live tracking links for shared safety."
      ]
    },
    {
      id: "smartcommute",
      icon: <BarChart3 className="w-5 h-5" />,
      title: "SmartCommute",
      badge: "Carbon & Expense Tracker",
      badgeColor: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
      description: "Visualizes commuting habits, computes carbon footprints saved, and rewards users with green mobility badges.",
      bullets: [
        "Visual analytics showing cost and time trends.",
        "CO2 emissions offset reporting against industry baselines.",
        "Badges and levels rewarding sustainable commuter choices."
      ]
    },
    {
      id: "traveltwin",
      icon: <Zap className="w-5 h-5" />,
      title: "TravelTwin",
      badge: "Cost Digital Twin",
      badgeColor: "bg-purple-500/10 text-purple-400 border-purple-500/20",
      description: "Simulate ownership, maintenance, EMI, and fuel costs for multiple vehicle segments in a visual simulator.",
      bullets: [
        "Digital twin cost simulations updated based on market rates.",
        "Custom metrics comparing electric (EV) vs combustion engines.",
        "Breakdowns detailing maintenance, EMI, and operational costs."
      ]
    },
    {
      id: "ai-assistant",
      icon: <Sparkles className="w-5 h-5 text-purple-400" />,
      title: "AI Commute Assistant",
      badge: "Gemini AI Driven",
      badgeColor: "bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/20",
      description: "Receive personalized route suggestions, savings tips, and warnings based on live weather and historical trends.",
      bullets: [
        "Natural language conversation for transit routing suggestions.",
        "Aggregates history to offer proactive daily travel tips.",
        "Assesses extreme weather to suggest protective travel plans."
      ]
    }
  ];

  // Simulated TravelTwin calculation
  const getTravelTwinCost = () => {
    let basePerKm = 8; // petrol
    if (carType === "diesel") basePerKm = 6.5;
    if (carType === "ev") basePerKm = 1.2;
    if (carType === "hybrid") basePerKm = 4.5;
    
    const fuelCost = mileage * basePerKm;
    const maintenance = Math.round(mileage * 1.5 + 1200);
    const emi = 12500; // static monthly EMI mock
    return {
      fuelCost,
      maintenance,
      emi,
      total: fuelCost + maintenance + emi
    };
  };

  const twinCost = getTravelTwinCost();

  // Animation variants
  const fadeIn = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
  };

  const stagger = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  return (
    <div className="min-h-screen text-white relative bg-[#0a0b10] overflow-hidden">
      {/* Background Orbs */}
      <div className="aurora-container">
        <div className="aurora-orb aurora-indigo" style={{ opacity: 0.15 }}></div>
        <div className="aurora-orb aurora-emerald" style={{ opacity: 0.1 }}></div>
        <div className="aurora-orb aurora-purple" style={{ opacity: 0.12 }}></div>
      </div>

      {/* Guest Navigation Header */}
      <header className="glass sticky top-0 z-50 w-full border-b border-white/5 px-6 py-4 flex items-center justify-between shadow-xl backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-emerald-500 flex items-center justify-center shadow-md">
            <Zap className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight text-white">SmartMove</span>
            <span className="text-emerald-400 font-bold ml-1 text-sm bg-emerald-500/10 px-1.5 py-0.5 rounded-md border border-emerald-500/20">AI</span>
          </div>
        </div>

        {/* Desktop links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#trust" className="hover:text-white transition-colors">Trust Ecosystem</a>
          <a href="#simulator" className="hover:text-white transition-colors">Digital Twin Sim</a>
        </nav>

        {/* Action Button */}
        <div className="flex items-center gap-3">
          {isLoggedIn ? (
            <Link 
              to="/dashboard" 
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-indigo-600/25 transition-all hover:-translate-y-0.5"
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link 
                to="/login" 
                className="text-gray-300 hover:text-white text-sm font-semibold px-4 py-2 transition-all"
              >
                Sign In
              </Link>
              <Link 
                to="/register" 
                className="bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-700 hover:to-emerald-600 text-white text-sm font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-indigo-600/10 hover:shadow-indigo-600/20 transition-all hover:-translate-y-0.5"
              >
                Create Account
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 px-6 max-w-7xl mx-auto flex flex-col items-center text-center">
        {/* Glow Badge */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 text-xs font-bold uppercase tracking-wider mb-6"
        >
          <Sparkles className="w-3.5 h-3.5" /> ✨ Next-Gen AI Mobility Platform
        </motion.div>

        {/* Main Title */}
        <motion.h1 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
          className="text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight text-white max-w-5xl leading-tight"
        >
          Reimagining Urban Transit with <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent text-glow">Artificial Intelligence</span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
          className="text-gray-400 text-base sm:text-xl max-w-3xl mt-6 leading-relaxed"
        >
          Experience a unified, eco-friendly, and cost-efficient commuting ecosystem powered by multi-modal route planning, real-time weather analytics, and smart peer carpooling.
        </motion.p>

        {/* CTAs */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center gap-4 mt-10"
        >
          {isLoggedIn ? (
            <Link 
              to="/dashboard" 
              className="w-full sm:w-auto bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-700 hover:to-emerald-600 text-white font-bold px-8 py-4 rounded-xl text-base shadow-xl shadow-indigo-600/15 hover:shadow-indigo-500/30 transition-all hover:-translate-y-1 flex items-center justify-center gap-2 group"
            >
              Enter Workspace Dashboard <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          ) : (
            <>
              <Link 
                to="/register" 
                className="w-full sm:w-auto bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-700 hover:to-emerald-600 text-white font-bold px-8 py-4 rounded-xl text-base shadow-xl shadow-indigo-600/15 hover:shadow-indigo-500/30 transition-all hover:-translate-y-1 flex items-center justify-center gap-2 group"
              >
                Get Started for Free <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a 
                href="#features" 
                className="w-full sm:w-auto glass hover:bg-white/5 border border-white/10 text-white font-bold px-8 py-4 rounded-xl text-base transition-all hover:-translate-y-1 flex items-center justify-center gap-2"
              >
                Explore Features <Play className="w-4 h-4 text-emerald-400 fill-emerald-400" />
              </a>
            </>
          )}
        </motion.div>

        {/* Floating Mini Mockup Dashboard */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.4 }}
          className="w-full max-w-5xl mt-16 glass-card rounded-3xl p-4 sm:p-6 border border-white/10 shadow-[0_0_50px_rgba(99,102,241,0.15)] relative"
        >
          {/* Glass Card Header */}
          <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-4 text-xs text-gray-500 font-mono">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-500/60"></span>
              <span className="w-3 h-3 rounded-full bg-yellow-500/60"></span>
              <span className="w-3 h-3 rounded-full bg-emerald-500/60"></span>
              <span className="ml-2 text-gray-400">SMARTMOVE-AI // PREVIEW_PANEL</span>
            </div>
            <div className="bg-white/5 px-2.5 py-1 rounded-md border border-white/5 text-gray-400 flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> SYSTEM ACTIVE
            </div>
          </div>

          {/* Grid Layout inside Mockup */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
            {/* Box 1: Plan route mock */}
            <div className="glass bg-white/5 rounded-2xl p-4 border border-white/5 flex flex-col gap-2.5 relative overflow-hidden group">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-indigo-400" />
                <span className="font-bold text-sm text-white">TransitSync Routing</span>
              </div>
              <div className="flex flex-col gap-1.5 text-xs">
                <div className="bg-darkBg/60 border border-white/5 p-2 rounded-lg text-gray-300">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-bold">Source</span>
                  Hostel Block-D (Campus)
                </div>
                <div className="bg-darkBg/60 border border-white/5 p-2 rounded-lg text-gray-300">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider block font-bold">Destination</span>
                  Aviation Technology Center
                </div>
              </div>
              <div className="border border-indigo-500/20 bg-indigo-500/10 p-2.5 rounded-xl text-[10px] text-indigo-300 leading-normal flex items-start gap-2">
                <CloudRain className="w-4 h-4 flex-shrink-0 text-indigo-400 animate-bounce" />
                <span>Heavy rain alert in route. Cabs are showing 2.5x delay. Metro Line-1 recommended.</span>
              </div>
            </div>

            {/* Box 2: Ride share match */}
            <div className="glass bg-white/5 rounded-2xl p-4 border border-white/5 flex flex-col justify-between gap-3 relative overflow-hidden">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Car className="w-5 h-5 text-emerald-400" />
                  <span className="font-bold text-sm text-white">RideShare Matching</span>
                </div>
                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold px-1.5 py-0.5 rounded-md uppercase">2 Matches</span>
              </div>

              <div className="flex flex-col gap-2">
                <div className="bg-white/5 border border-white/5 rounded-xl p-2.5 flex justify-between items-center text-[11px]">
                  <div>
                    <span className="font-bold text-white block">Dr. Rohan Sen (Faculty)</span>
                    <span className="text-gray-400 text-[10px]">SUV · Departs 09:10 AM</span>
                  </div>
                  <div className="text-right">
                    <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-1.5 py-0.5 rounded">94% Match</span>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/5 rounded-xl p-2.5 flex justify-between items-center text-[11px]">
                  <div>
                    <span className="font-bold text-white block">Neha Kapoor (Student)</span>
                    <span className="text-gray-400 text-[10px]">EV Sedan · Departs 09:15 AM</span>
                  </div>
                  <div className="text-right">
                    <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-1.5 py-0.5 rounded">89% Match</span>
                  </div>
                </div>
              </div>

              <button className="w-full bg-emerald-600/30 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/20 py-1.5 rounded-lg text-xs font-bold transition-all">
                Send Ride Match Request
              </button>
            </div>

            {/* Box 3: Commute stats */}
            <div className="glass bg-white/5 rounded-2xl p-4 border border-white/5 flex flex-col justify-between gap-3 relative overflow-hidden">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-yellow-400" />
                  <span className="font-bold text-sm text-white">Commuter Trust & ECO</span>
                </div>
                <Leaf className="w-4 h-4 text-emerald-400 animate-pulse" />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-end">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">ECO Carbon Saved</span>
                    <span className="text-2xl font-black text-emerald-400 text-glow-green">14.8 kg</span>
                  </div>
                  <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-bold px-1.5 py-0.5 rounded">
                    🌿 Eco Champion
                  </span>
                </div>

                <div className="border-t border-white/5 pt-2.5 mt-1 flex flex-col gap-1.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-gray-400">Commuter Trust Level</span>
                    <span className="text-white font-bold">85 / 100</span>
                  </div>
                  <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden border border-white/5">
                    <div className="bg-gradient-to-r from-indigo-500 to-emerald-400 h-full rounded-full" style={{ width: "85%" }}></div>
                  </div>
                </div>
              </div>

              <div className="text-[9px] text-gray-500 leading-normal italic text-center">
                Commuting dashboard aggregates travel stats to build real-time digital ratings.
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features Interactive Showcase Section */}
      <section id="features" className="py-24 px-6 border-t border-white/5 relative max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white">Full Suite of Intelligent Features</h2>
          <p className="text-gray-400 text-sm mt-3 max-w-2xl mx-auto">
            SmartMove AI brings together five pillars of smart mobility to streamline your journey, track your spending, and lower your carbon impact.
          </p>
        </div>

        {/* Showcase Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Tab Selectors */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            {features.map((feat) => (
              <button
                key={feat.id}
                onClick={() => setActiveTab(feat.id)}
                className={`w-full flex items-start gap-4 p-5 rounded-2xl border text-left transition-all ${
                  activeTab === feat.id
                    ? "bg-gradient-to-r from-indigo-950/40 to-indigo-900/10 border-indigo-500/40 shadow-lg shadow-indigo-500/5 text-white"
                    : "bg-white/5 border-transparent text-gray-400 hover:text-white hover:bg-white/10"
                }`}
              >
                <div className={`p-2.5 rounded-xl border ${
                  activeTab === feat.id
                    ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/30"
                    : "bg-white/5 text-gray-400 border-white/5"
                }`}>
                  {feat.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base">{feat.title}</span>
                    {activeTab === feat.id && (
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping"></span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 leading-normal mt-1 truncate max-w-[200px] sm:max-w-xs">{feat.description}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Right Column: Tab View Showcase Panel */}
          <div className="lg:col-span-8 glass-card rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl relative min-h-[420px] flex flex-col justify-between">
            <AnimatePresence mode="wait">
              {features.map((feat) => {
                if (feat.id !== activeTab) return null;
                return (
                  <motion.div
                    key={feat.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                    className="flex flex-col gap-6"
                  >
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center text-indigo-400">
                          {feat.icon}
                        </div>
                        <div>
                          <h3 className="font-extrabold text-xl text-white">{feat.title}</h3>
                          <span className={`text-[10px] font-bold px-2 py-0.5 border rounded-full uppercase mt-0.5 block w-max ${feat.badgeColor}`}>
                            {feat.badge}
                          </span>
                        </div>
                      </div>
                      <Link 
                        to="/login"
                        className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 bg-indigo-500/10 hover:bg-indigo-500/20 px-3.5 py-2 rounded-xl transition-all"
                      >
                        Try Feature <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    {/* Content split */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                      <div className="flex flex-col gap-4 text-left">
                        <p className="text-gray-300 text-sm leading-relaxed">{feat.description}</p>
                        
                        <div className="flex flex-col gap-2.5 mt-2">
                          {feat.bullets.map((b, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-xs text-gray-400 leading-normal">
                              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                              <span>{b}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Interactive Visual Demos inside tabs */}
                      <div className="glass bg-darkBg/50 border border-white/5 rounded-2xl p-5 flex flex-col gap-4 text-left">
                        {feat.id === "transitsync" && (
                          <div className="flex flex-col gap-3">
                            <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Multi-Modal Routes:</span>
                            
                            <div className="bg-white/5 border border-white/5 p-3 rounded-xl flex items-center justify-between text-xs hover:border-indigo-500/20 transition-all">
                              <div className="flex items-center gap-2">
                                <span className="p-1 rounded bg-indigo-500/20 text-indigo-400 font-bold text-[10px]">METRO</span>
                                <span className="font-bold text-white">Line-1 + Walk</span>
                              </div>
                              <div className="text-right">
                                <span className="font-bold text-white block">₹40 · 22 Mins</span>
                                <span className="text-emerald-400 text-[10px]">Optimal Choice</span>
                              </div>
                            </div>

                            <div className="bg-white/5 border border-white/5 p-3 rounded-xl flex items-center justify-between text-xs opacity-60">
                              <div className="flex items-center gap-2">
                                <span className="p-1 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">AUTO</span>
                                <span className="font-bold text-white">Ride Matching</span>
                              </div>
                              <div className="text-right">
                                <span className="font-bold text-white block">₹120 · 35 Mins</span>
                                <span className="text-yellow-400 text-[10px]">Heavy Traffic Delay</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {feat.id === "rideshare" && (
                          <div className="flex flex-col gap-3">
                            <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Fare Split Preview:</span>
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-gray-400">Total Route Distance</span>
                              <span className="text-white font-bold">12.4 Km</span>
                            </div>
                            <div className="flex justify-between items-center text-xs border-b border-white/5 pb-2">
                              <span className="text-gray-400">Baseline Cab Cost</span>
                              <span className="text-red-400 font-bold">₹360.00</span>
                            </div>
                            <div className="flex justify-between items-center text-xs mt-1">
                              <span className="text-gray-400 font-medium">Split with 3 Co-passengers</span>
                              <span className="text-emerald-400 font-extrabold text-sm">₹90.00 each!</span>
                            </div>
                            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold py-1 px-2.5 rounded-lg text-center mt-1">
                              ✓ You save 75% commuting expenses!
                            </span>
                          </div>
                        )}

                        {feat.id === "smartcommute" && (
                          <div className="flex flex-col gap-3">
                            <span className="text-[10px] text-yellow-400 font-bold uppercase tracking-wider">Simulated Savings Analytics:</span>
                            <div className="flex flex-col gap-1.5 mt-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-gray-400">Weekly Commute Speed</span>
                                <span className="text-white font-bold">85% efficiency</span>
                              </div>
                              <div className="w-full bg-white/5 rounded-full h-2 border border-white/5 overflow-hidden">
                                <div className="bg-yellow-500 h-full rounded-full" style={{ width: "85%" }}></div>
                              </div>
                            </div>

                            <div className="flex flex-col gap-1.5">
                              <div className="flex justify-between text-xs">
                                <span className="text-gray-400">Green Mode Frequency</span>
                                <span className="text-emerald-400 font-bold">90% Green</span>
                              </div>
                              <div className="w-full bg-white/5 rounded-full h-2 border border-white/5 overflow-hidden">
                                <div className="bg-emerald-400 h-full rounded-full" style={{ width: "90%" }}></div>
                              </div>
                            </div>
                          </div>
                        )}

                        {feat.id === "traveltwin" && (
                          <div className="flex flex-col gap-2.5">
                            <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">Digital Twin Calculator:</span>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div>
                                <label className="text-[10px] text-gray-500 block mb-1">Monthly km</label>
                                <input 
                                  type="number" 
                                  className="w-full bg-white/5 border border-white/5 py-1 px-2 rounded-lg text-white font-bold outline-none text-center" 
                                  value={mileage}
                                  onChange={(e) => setMileage(Math.max(0, parseInt(e.target.value) || 0))}
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-gray-500 block mb-1">Engine type</label>
                                <select 
                                  className="w-full bg-white/5 border border-white/5 py-1 px-2 rounded-lg text-white font-bold outline-none text-xs"
                                  value={carType}
                                  onChange={(e) => setCarType(e.target.value)}
                                >
                                  <option value="petrol" className="bg-[#0a0b10]">Petrol</option>
                                  <option value="diesel" className="bg-[#0a0b10]">Diesel</option>
                                  <option value="ev" className="bg-[#0a0b10]">Electric (EV)</option>
                                  <option value="hybrid" className="bg-[#0a0b10]">Hybrid</option>
                                </select>
                              </div>
                            </div>
                            <div className="border-t border-white/5 pt-2 mt-1 flex justify-between items-center text-xs">
                              <span className="text-gray-400">Twin Cost:</span>
                              <span className="text-purple-400 font-extrabold text-sm">₹{twinCost.total.toLocaleString()} / month</span>
                            </div>
                          </div>
                        )}

                        {feat.id === "ai-assistant" && (
                          <div className="flex flex-col gap-2.5 text-xs">
                            <span className="text-[10px] text-fuchsia-400 font-bold uppercase tracking-wider">Gemini Guidance Log:</span>
                            <div className="flex flex-col gap-2 max-h-[120px] overflow-y-auto pr-1">
                              <div className="bg-white/5 border border-white/5 p-2 rounded-xl text-gray-300">
                                <span className="text-[9px] text-fuchsia-400 font-bold block">User Question</span>
                                Suggest 3 quick ways I can save fuel this week.
                              </div>
                              <div className="bg-fuchsia-500/10 border border-fuchsia-500/10 p-2 rounded-xl text-fuchsia-300">
                                <span className="text-[9px] text-fuchsia-400 font-bold block">Gemini Suggestion</span>
                                1. Combine trips near the Science Lab block. 2. Carpool with Rahul, who leaves at 9:05 AM.
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Trust & Safety Section */}
      <section id="trust" className="py-24 px-6 bg-gradient-to-b from-[#0a0b10] to-[#0d0e16] border-t border-white/5">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Details */}
          <div className="text-left flex flex-col gap-5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-bold uppercase tracking-wider w-max">
              <ShieldCheck className="w-4 h-4" /> Safety First
            </div>
            
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
              A Verified Trust Network For Seamless Sharing
            </h2>
            
            <p className="text-gray-400 text-sm leading-relaxed">
              We prioritize your safety. SmartMove AI relies on a decentralized, behavioral Trust Scoring mechanism. By verifying your institutional credentials, uploading actual images, and keeping emergency SOS contacts connected, you gain validation points.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <div className="glass bg-white/5 p-4 rounded-2xl border border-white/5 flex gap-3">
                <UserCheck className="w-5 h-5 text-indigo-400 flex-shrink-0" />
                <div>
                  <span className="font-bold text-sm text-white block">Identity Verification</span>
                  <span className="text-xs text-gray-500 leading-normal">Confirming profile photo and email earns trust status.</span>
                </div>
              </div>

              <div className="glass bg-white/5 p-4 rounded-2xl border border-white/5 flex gap-3">
                <Shield className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <div>
                  <span className="font-bold text-sm text-white block">Emergency SOS Contacts</span>
                  <span className="text-xs text-gray-500 leading-normal">Integrate up to 5 immediate family or emergency contacts.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Trust Score Simulator Card */}
          <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl relative text-left">
            <h3 className="font-extrabold text-lg text-white mb-4">Simulate Commuter Trust Score</h3>
            
            <div className="flex flex-col gap-4">
              {/* Photo setup */}
              <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-sm text-white block">Profile Picture Uploaded</span>
                    <span className="text-xs text-gray-500">Increases verification level and score.</span>
                  </div>
                </div>
                <span className="text-emerald-400 text-xs font-bold font-mono bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">+10 Score</span>
              </div>

              {/* Email Verify */}
              <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-sm text-white block">Email Verified</span>
                    <span className="text-xs text-gray-500">Confirms institutional authenticity.</span>
                  </div>
                </div>
                <span className="text-emerald-400 text-xs font-bold font-mono bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">+10 Score</span>
              </div>

              {/* SOS Add */}
              <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-sm text-white block">Emergency SOS Connected</span>
                    <span className="text-xs text-gray-500">Enables in-app live sharing hooks.</span>
                  </div>
                </div>
                <span className="text-emerald-400 text-xs font-bold font-mono bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">+10 Score</span>
              </div>

              {/* Score bar */}
              <div className="border-t border-white/5 pt-4 mt-2">
                <div className="flex justify-between items-baseline mb-2">
                  <span className="text-xs text-gray-400 font-bold uppercase">Estimated Trust Score:</span>
                  <span className="text-2xl font-black text-indigo-400 text-glow">80 / 100</span>
                </div>
                <div className="w-full bg-white/5 rounded-full h-2.5 overflow-hidden border border-white/5">
                  <div className="bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400 h-full rounded-full" style={{ width: "80%" }}></div>
                </div>
                <span className="text-[10px] text-gray-500 leading-normal block mt-2 text-center">
                  Score above 75 unlocks Priority Matching and zero booking deposit benefits.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TravelTwin Cost Simulator Interactive Section */}
      <section id="simulator" className="py-24 px-6 border-t border-white/5 relative max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Visual Digital Twin */}
          <div className="lg:col-span-6 text-left flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/25 text-purple-400 text-xs font-bold uppercase tracking-wider w-max">
              <Zap className="w-3.5 h-3.5" /> DIGITAL TRAVEL TWIN
            </div>
            
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight">
              Simulate Your Commute Economics in Real-time
            </h2>
            
            <p className="text-gray-400 text-sm leading-relaxed">
              Use our Digital Twin Simulator to calculate exact monthly transportation metrics. Toggle driving frequency, car fuel types, and calculate fuel efficiency vs EV baselines. Compare carbon impacts and project potential carpooling cost benefits immediately.
            </p>

            <div className="flex flex-col gap-4 mt-2">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-bold text-xs">1</div>
                <span className="text-xs text-gray-300">Set estimated monthly mileage (Km) using the range slider.</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-bold text-xs">2</div>
                <span className="text-xs text-gray-300">Choose vehicle engine type (Petrol, Diesel, EV, or Hybrid).</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-bold text-xs">3</div>
                <span className="text-xs text-gray-300">Compare calculated operational cost and maintenance twins.</span>
              </div>
            </div>
          </div>

          {/* Calculator Card */}
          <div className="lg:col-span-6 glass-card rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl relative text-left">
            <h3 className="font-extrabold text-lg text-white mb-6">Digital Cost Twin Simulator</h3>

            <div className="flex flex-col gap-6">
              {/* Range slider */}
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400">Monthly Mileage</span>
                  <span className="text-white font-extrabold text-sm">{mileage} Km</span>
                </div>
                <input 
                  type="range" 
                  min="100" 
                  max="3000" 
                  step="50"
                  className="w-full accent-indigo-500 cursor-pointer h-1 bg-white/10 rounded-lg appearance-none" 
                  value={mileage}
                  onChange={(e) => setMileage(parseInt(e.target.value))}
                />
                <div className="flex justify-between text-[10px] text-gray-500 font-mono">
                  <span>100 Km</span>
                  <span>1,500 Km</span>
                  <span>3,000 Km</span>
                </div>
              </div>

              {/* Selector */}
              <div className="flex flex-col gap-2">
                <label className="text-xs text-gray-400">Select Engine Type</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: "petrol", label: "Petrol" },
                    { id: "diesel", label: "Diesel" },
                    { id: "ev", label: "EV (Electric)" },
                    { id: "hybrid", label: "Hybrid" }
                  ].map(type => (
                    <button
                      key={type.id}
                      onClick={() => setCarType(type.id)}
                      className={`py-2 px-3 text-xs font-bold rounded-xl border text-center transition-all ${
                        carType === type.id 
                          ? "bg-purple-600/20 text-purple-300 border-purple-500/40" 
                          : "bg-white/5 border-transparent text-gray-400 hover:bg-white/10"
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Output cards grid */}
              <div className="grid grid-cols-3 gap-2.5 mt-2">
                <div className="bg-white/5 border border-white/5 rounded-2xl p-3 flex flex-col gap-1 text-center">
                  <span className="text-[10px] text-gray-500 font-bold uppercase">Fuel / Power</span>
                  <span className="text-white font-extrabold text-sm">₹{twinCost.fuelCost.toLocaleString()}</span>
                </div>
                <div className="bg-white/5 border border-white/5 rounded-2xl p-3 flex flex-col gap-1 text-center">
                  <span className="text-[10px] text-gray-500 font-bold uppercase">Maintenance</span>
                  <span className="text-white font-extrabold text-sm">₹{twinCost.maintenance.toLocaleString()}</span>
                </div>
                <div className="bg-white/5 border border-white/5 rounded-2xl p-3 flex flex-col gap-1 text-center">
                  <span className="text-[10px] text-gray-500 font-bold uppercase">EMI Estimate</span>
                  <span className="text-white font-extrabold text-sm">₹{twinCost.emi.toLocaleString()}</span>
                </div>
              </div>

              {/* Total indicator */}
              <div className="border-t border-white/5 pt-4 flex justify-between items-center bg-purple-500/5 -mx-8 -mb-8 p-8 rounded-b-3xl border-t border-purple-500/10">
                <div>
                  <span className="text-xs text-gray-400 block font-semibold">Total Est. Ownership Twin Cost</span>
                  <span className="text-2xl font-black text-purple-300 text-glow">₹{twinCost.total.toLocaleString()} <span className="text-xs text-gray-500 font-normal">/ month</span></span>
                </div>
                <Link
                  to="/login"
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-lg shadow-purple-600/25 transition-all"
                >
                  Twin Full Simulator
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer Wrapper */}
      <section className="py-24 px-6 border-t border-white/5 text-center relative max-w-7xl mx-auto">
        <div className="glass-card rounded-3xl p-8 sm:p-16 border border-white/10 shadow-[0_0_50px_rgba(99,102,241,0.1)] relative max-w-4xl mx-auto overflow-hidden">
          <div className="aurora-orb aurora-indigo" style={{ width: "300px", height: "300px", top: "-50px", left: "20%" }}></div>
          
          <h2 className="text-3xl sm:text-5xl font-black text-white relative z-10">Start Traveling Smarter Today</h2>
          <p className="text-gray-400 text-sm mt-4 max-w-xl mx-auto relative z-10 leading-relaxed">
            Join the SmartMove AI ecosystem. Verify your profile, plan multi-modal journeys, connect with matching carpools, and optimize your monthly travel spending.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8 relative z-10">
            {isLoggedIn ? (
              <Link 
                to="/dashboard"
                className="w-full sm:w-auto bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-700 hover:to-emerald-600 text-white font-bold px-8 py-3.5 rounded-xl shadow-lg transition-all"
              >
                Go to Workspace
              </Link>
            ) : (
              <>
                <Link 
                  to="/register"
                  className="w-full sm:w-auto bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-700 hover:to-emerald-600 text-white font-bold px-8 py-3.5 rounded-xl shadow-lg transition-all hover:-translate-y-0.5"
                >
                  Create Free Account
                </Link>
                <Link 
                  to="/login"
                  className="w-full sm:w-auto glass hover:bg-white/5 border border-white/10 text-white font-bold px-8 py-3.5 rounded-xl transition-all hover:-translate-y-0.5"
                >
                  Sign In to Account
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-12 px-6 text-center text-xs text-gray-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-400" />
            <span className="font-extrabold text-sm text-white">SmartMove AI</span>
          </div>
          <span>&copy; {new Date().getFullYear()} SmartMove AI Transportation Ecosystem. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
