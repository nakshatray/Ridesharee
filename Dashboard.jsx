import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Compass, Car, Sparkles, Zap, BarChart3, CloudSun, ShieldCheck, Heart, AlertTriangle, ArrowRight, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";
import axios from "axios";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [weather, setWeather] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [activeRides, setActiveRides] = useState([]);
  const token = localStorage.getItem("token");

  useEffect(() => {
    // 1. Get commute analytics
    axios.get("http://localhost:9000/api/smartcommute/analytics", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      setData(res.data);
      // Fetch recommendations based on this
      fetchAIRecommendations();
    })
    .catch(err => console.log("Failed loading analytics", err));

    // 2. Fetch current weather forecast
    // (Pulls standard coordinates around college region by default)
    axios.post("http://localhost:9000/api/transitsync/plan", {
      source_name: "Hostel",
      source_lat: 12.9715,
      source_lng: 77.5946,
      dest_name: "College",
      dest_lat: 12.9610,
      dest_lng: 77.6015
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      setWeather({
        temp: res.data.weather_temp,
        condition: res.data.weather_condition,
        rain: res.data.rain_probability,
        alert: res.data.alert_message
      });
    })
    .catch(err => console.log("Failed loading weather check", err));

    // 3. Fetch active ride details
    axios.post("http://localhost:9000/api/rideshare/find", {
      source_lat: 12.9715,
      source_lng: 77.5946,
      dest_lat: 12.9610,
      dest_lng: 77.6015
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      setActiveRides(res.data.slice(0, 2));
    })
    .catch(err => console.log("Failed loading rides", err));
  }, [token]);

  const fetchAIRecommendations = () => {
    // Call AI Chat to fetch customized recommendations
    axios.post("http://localhost:9000/api/ai/chat", {
      message: "Suggest 3 quick ways I can save money and fuel this week."
    }, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      // Simulate recommendation segments if Gemini returns a paragraph
      const lines = res.data.response.split("\n").filter(l => l.trim().length > 10).slice(0, 3);
      if (lines.length > 0) {
        setRecommendations(lines.map((l, idx) => ({
          id: idx,
          title: ["Commute Smart Tip", "Financial Advice", "Eco Alert"][idx],
          text: l.replace(/^\d+\.\s*/, "").replace(/^-\s*/, ""),
          type: ["route", "savings", "tip"][idx]
        })));
      } else {
        // Fallback
        setRecommendations([
          { id: 1, title: "Commute Smart Tip", text: "Use Metro Line-1 instead of private cabs. It saves 320 INR and avoids high peak hour delays.", type: "route" },
          { id: 2, title: "Financial Advice", text: "Carpooling via RideShare AI can reduce your monthly transportation expenses by 45%.", type: "savings" }
        ]);
      }
    })
    .catch(() => {
      setRecommendations([
        { id: 1, title: "Commute Smart Tip", text: "Use Metro Line-1 instead of private cabs. It saves 320 INR and avoids high peak hour delays.", type: "route" },
        { id: 2, title: "Financial Advice", text: "Carpooling via RideShare AI can reduce your monthly transportation expenses by 45%.", type: "savings" }
      ]);
    });
  };

  const getRecColor = (type) => {
    if (type === "route") return "border-indigo-500/20 bg-indigo-500/5 text-indigo-400";
    if (type === "savings") return "border-emerald-500/20 bg-emerald-500/5 text-emerald-400";
    return "border-purple-500/20 bg-purple-500/5 text-purple-400";
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } }
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="flex-1 px-6 py-8 flex flex-col gap-6 relative max-w-7xl mx-auto w-full"
    >
      {/* Background Orbs */}
      <div className="aurora-container">
        <div className="aurora-orb aurora-indigo" style={{ opacity: 0.08 }}></div>
        <div className="aurora-orb aurora-purple" style={{ opacity: 0.08 }}></div>
      </div>

      {/* Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Ecosystem Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">Travel Smarter. Spend Less. Move Better.</p>
        </div>
        
        {/* Weather Ticker */}
        {weather && (
          <div className="glass px-4 py-2.5 rounded-2xl flex items-center gap-3 border border-white/5 shadow-md">
            <CloudSun className="w-6 h-6 text-yellow-400 animate-pulse" />
            <div className="flex flex-col text-xs">
              <span className="text-gray-400">Weather Forecast</span>
              <span className="text-white font-bold">{weather.temp}°C · {weather.condition}</span>
            </div>
            {weather.rain > 50 && (
              <span className="bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-extrabold px-1.5 py-0.5 rounded uppercase">Rain Alert</span>
            )}
          </div>
        )}
      </div>

      {/* Quick Alerts for Safety warnings */}
      {weather?.alert && (
        <div className="border border-yellow-500/20 bg-yellow-500/10 text-yellow-400 p-4 rounded-2xl flex gap-3 text-xs leading-relaxed">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>{weather.alert}</span>
        </div>
      )}

      {/* Overview Stat Cards Grid */}
      <motion.div variants={containerVariants} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Commute score card */}
        <motion.div variants={itemVariants} className="glass-card rounded-2xl p-5 border flex flex-col gap-3 group">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Commute Score</span>
            <Zap className="w-5 h-5 text-indigo-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-white text-glow">{data?.commute_score || 80}</span>
            <span className="text-xs text-gray-500">/ 100</span>
          </div>
          <span className="text-xs text-gray-400 leading-normal">Evaluates speed, spending efficiency, and green mode frequency.</span>
        </motion.div>

        {/* Carbon savings card */}
        <motion.div variants={itemVariants} className="glass-card rounded-2xl p-5 border flex flex-col gap-3 group">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Carbon Savings</span>
            <Heart className="w-5 h-5 text-emerald-400 animate-pulse" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-emerald-400 text-glow-green">{data?.total_co2_saved_kg || 14.5} kg</span>
            <span className="text-xs text-gray-500">CO₂ saved</span>
          </div>
          <div className="text-[10px] flex gap-2">
            {(data?.eco_badges || []).slice(0, 2).map((b, idx) => (
              <span key={idx} className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold px-2 py-0.5 rounded">
                🏆 {b}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Monthly financial savings card */}
        <motion.div variants={itemVariants} className="glass-card rounded-2xl p-5 border flex flex-col gap-3 group">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Monthly Savings</span>
            <Zap className="w-5 h-5 text-yellow-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-white">₹{data?.monthly_savings || 320.00}</span>
            <span className="text-xs text-gray-500">INR Saved</span>
          </div>
          <span className="text-xs text-gray-400 leading-normal">Total savings calculated against standard cab and self-driving baseline.</span>
        </motion.div>

        {/* Commuter Verification Status */}
        <motion.div variants={itemVariants} className="glass-card rounded-2xl p-5 border flex flex-col gap-3 group">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Trust Ranking</span>
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-white">Level 4</span>
            <span className="text-xs text-emerald-400 font-semibold">(Verified)</span>
          </div>
          <span className="text-xs text-gray-400 leading-normal">High score unlocks priority passenger matching and zero security deposits.</span>
        </motion.div>
      </motion.div>

      {/* Main Grid: Quick Actions & AI Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Quick Actions Card */}
        <div className="lg:col-span-2 glass-card rounded-3xl p-6 border flex flex-col gap-4">
          <h3 className="font-extrabold text-lg text-white">Quick System Actions</h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <Link to="/transitsync" className="border border-white/5 bg-white/5 hover:bg-white/10 p-4 rounded-2xl flex flex-col gap-2 transition-all group">
              <Compass className="w-8 h-8 text-indigo-400 group-hover:rotate-12 transition-transform" />
              <span className="font-bold text-sm text-white mt-1">Plan Route</span>
              <span className="text-[11px] text-gray-400 leading-normal">Multi-modal route compares and weather warning overlays.</span>
            </Link>

            <Link to="/rideshare" className="border border-white/5 bg-white/5 hover:bg-white/10 p-4 rounded-2xl flex flex-col gap-2 transition-all group">
              <Car className="w-8 h-8 text-emerald-400 group-hover:scale-105 transition-transform" />
              <span className="font-bold text-sm text-white mt-1">Offer or Find Ride</span>
              <span className="text-[11px] text-gray-400 leading-normal">Instantly coordinate ride-sharing and track routes live.</span>
            </Link>

            <Link to="/traveltwin" className="border border-white/5 bg-white/5 hover:bg-white/10 p-4 rounded-2xl flex flex-col gap-2 transition-all group">
              <Zap className="w-8 h-8 text-purple-400 group-hover:translate-y-[-2px] transition-transform" />
              <span className="font-bold text-sm text-white mt-1">TravelTwin Sim</span>
              <span className="text-[11px] text-gray-400 leading-normal">Simulate EMI, fuel, maintenance costs for vehicles.</span>
            </Link>

            <Link to="/smartcommute" className="border border-white/5 bg-white/5 hover:bg-white/10 p-4 rounded-2xl flex flex-col gap-2 transition-all group">
              <BarChart3 className="w-8 h-8 text-yellow-400 group-hover:scale-105 transition-transform" />
              <span className="font-bold text-sm text-white mt-1">View Analytics</span>
              <span className="text-[11px] text-gray-400 leading-normal">Track costs, frequency, distribution graphs.</span>
            </Link>

            <Link to="/ai-assistant" className="border border-white/5 bg-white/5 hover:bg-white/10 p-4 rounded-2xl flex flex-col gap-2 transition-all group">
              <Sparkles className="w-8 h-8 text-purple-400 animate-pulse" />
              <span className="font-bold text-sm text-white mt-1">AI Copilot</span>
              <span className="text-[11px] text-gray-400 leading-normal">Personalized transit guidance powered by Gemini.</span>
            </Link>
          </div>

          {/* Active Rides preview */}
          {activeRides.length > 0 && (
            <div className="border-t border-white/5 pt-4 mt-2">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Active RideShares Nearby:</span>
              <div className="flex flex-col gap-2 mt-2">
                {activeRides.map((ride, idx) => (
                  <div key={idx} className="bg-white/5 border border-white/5 rounded-xl p-3 flex justify-between items-center text-xs">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold text-white">Driver: {ride.driver_name} ({ride.vehicle_type})</span>
                      <span className="text-gray-400">{ride.source_name} ➔ {ride.dest_name}</span>
                    </div>
                    <Link to="/rideshare" className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-bold">
                      Match {ride.match_score}% <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Central AI Recommendations Panel */}
        <div className="glass-card rounded-3xl p-6 border flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <h3 className="font-extrabold text-lg text-white">AI Suggestion Engine</h3>
            <Sparkles className="w-5 h-5 text-purple-400 animate-pulse" />
          </div>

          <div className="flex flex-col gap-3">
            {/* Memory pattern alert */}
            {data?.frequent_pattern_alert && (
              <div className="border border-indigo-500/20 bg-indigo-500/10 p-3.5 rounded-2xl text-xs leading-relaxed flex flex-col gap-2">
                <span className="font-bold text-indigo-300">💡 Smart Commute Memory</span>
                <span className="text-gray-300">{data.frequent_pattern_alert}</span>
                <Link to="/transitsync" className="self-end text-xs font-bold text-white bg-indigo-600 px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-all">
                  Plan Route
                </Link>
              </div>
            )}

            {/* General tips */}
            {recommendations.map((rec) => (
              <div key={rec.id} className={`border p-3.5 rounded-2xl flex flex-col gap-1.5 ${getRecColor(rec.type)}`}>
                <span className="font-bold text-xs uppercase tracking-wider">{rec.title}</span>
                <span className="text-xs text-gray-300 leading-normal">{rec.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
