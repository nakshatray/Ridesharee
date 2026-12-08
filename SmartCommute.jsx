import React, { useEffect, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from "recharts";
import { BarChart3, Award, MapPin, Calendar, Clock, Plus, Trash2, Check, RefreshCw } from "lucide-react";
import axios from "axios";

export default function SmartCommute() {
  const token = localStorage.getItem("token");
  const [analytics, setAnalytics] = useState(null);
  const [savedLocs, setSavedLocs] = useState([]);
  const [scheduledRides, setScheduledRides] = useState([]);
  const [loading, setLoading] = useState(false);

  // Form states - Saved Location
  const [locLabel, setLocLabel] = useState("Home");
  const [locAddress, setLocAddress] = useState("");
  const [locLat, setLocLat] = useState("");
  const [locLng, setLocLng] = useState("");

  // Form states - Schedule Ride
  const [schSrc, setSchSrc] = useState("");
  const [schDst, setSchDst] = useState("");
  const [schTime, setSchTime] = useState("08:30");
  const [schFreq, setSchFreq] = useState("daily");

  useEffect(() => {
    // 1. Fetch analytics cost structure
    axios.get("http://localhost:9000/api/smartcommute/analytics", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setAnalytics(res.data))
    .catch(err => console.log(err));

    // 2. Fetch saved locations
    axios.get("http://localhost:9000/api/locations", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setSavedLocs(res.data))
    .catch(err => console.log(err));

    // 3. Fetch schedules
    axios.get("http://localhost:9000/api/locations/schedule", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setScheduledRides(res.data))
    .catch(err => console.log(err));
  }, [token]);

  // Create Saved Location
  const handleSaveLocation = async (e) => {
    e.preventDefault();
    if (!locAddress || !locLat || !locLng) return;
    try {
      const res = await axios.post("http://localhost:9000/api/locations", {
        label: locLabel,
        address: locAddress,
        latitude: parseFloat(locLat),
        longitude: parseFloat(locLng)
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSavedLocs([...savedLocs, res.data]);
      setLocAddress("");
      setLocLat("");
      setLocLng("");
    } catch (err) {
      console.log(err);
    }
  };

  // Delete Saved Location
  const handleDeleteLocation = async (id) => {
    try {
      await axios.delete(`http://localhost:9000/api/locations/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSavedLocs(savedLocs.filter(l => l.id !== id));
    } catch (err) {
      console.log(err);
    }
  };

  // Schedule Ride
  const handleScheduleRide = async (e) => {
    e.preventDefault();
    if (!schSrc || !schDst) return;
    try {
      const res = await axios.post("http://localhost:9000/api/locations/schedule", {
        source_name: schSrc,
        source_lat: 12.9715, // preset defaults
        source_lng: 77.5946,
        dest_name: schDst,
        dest_lat: 12.9610,
        dest_lng: 77.6015,
        preferred_time: schTime + ":00",
        frequency: schFreq
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setScheduledRides([...scheduledRides, res.data]);
      setSchSrc("");
      setSchDst("");
    } catch (err) {
      console.log(err);
    }
  };

  // Toggle Schedule Status
  const handleToggleSchedule = async (id) => {
    try {
      const res = await axios.post(`http://localhost:9000/api/locations/schedule/${id}/toggle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setScheduledRides(scheduledRides.map(r => r.id === id ? { ...r, is_active: res.data.is_active } : r));
    } catch (err) {
      console.log(err);
    }
  };

  // Delete Schedule
  const handleDeleteSchedule = async (id) => {
    try {
      await axios.delete(`http://localhost:9000/api/locations/schedule/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setScheduledRides(scheduledRides.filter(r => r.id !== id));
    } catch (err) {
      console.log(err);
    }
  };

  // Parse chart data structures from analytics
  const costData = [];
  if (analytics && analytics.cost_history) {
    const months = analytics.cost_history.months;
    const costs = analytics.cost_history.costs;
    for (let i = 0; i < months.length; i++) {
      costData.push({ month: months[i], cost: costs[i] });
    }
  } else {
    // defaults
    costData.push(
      { month: "Jan", cost: 650 },
      { month: "Feb", cost: 580 },
      { month: "Mar", cost: 720 },
      { month: "Apr", cost: 500 },
      { month: "May", cost: 480 },
      { month: "Jun", cost: 390 }
    );
  }

  const pieData = [];
  const COLORS = ["#6366f1", "#10b981", "#a855f7", "#eab308", "#ef4444", "#3b82f6"];
  if (analytics && analytics.commute_distribution) {
    Object.keys(analytics.commute_distribution).forEach(k => {
      const val = analytics.commute_distribution[k];
      if (val > 0) {
        pieData.push({ name: k, value: val });
      }
    });
  }
  if (pieData.length === 0) {
    pieData.push(
      { name: "RideShare", value: 45 },
      { name: "Metro", value: 25 },
      { name: "Car", value: 15 },
      { name: "Walking", value: 15 }
    );
  }

  return (
    <div className="flex-1 px-6 py-8 flex flex-col gap-6 max-w-7xl mx-auto w-full relative">
      <div className="aurora-container">
        <div className="aurora-orb aurora-indigo" style={{ opacity: 0.05 }}></div>
        <div className="aurora-orb aurora-purple" style={{ opacity: 0.05 }}></div>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">SmartCommute AI Analytics</h1>
        <p className="text-gray-400 text-sm mt-1">Commute habits, carbon footprints, saved coordinates, and scheduled recurring ride matches.</p>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Cost trends - Area Chart */}
        <div className="lg:col-span-2 glass-card rounded-3xl p-6 border h-[350px] flex flex-col">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 block">Monthly Commute Spend Trends (INR)</span>
          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={costData}>
                <defs>
                  <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="rgba(255,255,255,0.4)" />
                <YAxis stroke="rgba(255,255,255,0.4)" />
                <Tooltip contentStyle={{ backgroundColor: "#121420", borderColor: "rgba(255,255,255,0.1)", color: "white" }} />
                <Area type="monotone" dataKey="cost" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorCost)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Transit Mode distribution - Pie/Donut Chart */}
        <div className="glass-card rounded-3xl p-6 border h-[350px] flex flex-col">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 block">Transit Mode Distribution (%)</span>
          <div className="flex-1 w-full relative flex items-center justify-center text-xs">
            <ResponsiveContainer width="100%" height="80%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: "#121420", borderColor: "rgba(255,255,255,0.1)", color: "white" }} />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Custom Legend */}
            <div className="absolute bottom-0 w-full flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-[10px]">
              {pieData.map((entry, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                  <span className="text-gray-400 font-semibold">{entry.name} ({entry.value}%)</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Saved Locations, Schedules, Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Saved Locations */}
        <div className="glass-card rounded-3xl p-6 border flex flex-col gap-4">
          <h3 className="font-extrabold text-lg text-white flex items-center gap-1.5">
            <MapPin className="w-5 h-5 text-indigo-400" />
            Saved Coordinates
          </h3>

          <form onSubmit={handleSaveLocation} className="flex flex-col gap-3 border-b border-white/5 pb-4">
            <div className="grid grid-cols-2 gap-2">
              <select className="glass-input text-xs py-1.5" value={locLabel} onChange={(e) => setLocLabel(e.target.value)}>
                <option value="Home" className="bg-darkBg">Home</option>
                <option value="Office" className="bg-darkBg">Office</option>
                <option value="College" className="bg-darkBg">College</option>
                <option value="Hostel" className="bg-darkBg">Hostel</option>
                <option value="Favorite" className="bg-darkBg">Favorite</option>
              </select>
              <input type="text" required placeholder="Address" className="glass-input text-xs py-1.5" value={locAddress} onChange={(e) => setLocAddress(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input type="number" step="any" required placeholder="Latitude" className="glass-input text-xs py-1.5" value={locLat} onChange={(e) => setLocLat(e.target.value)} />
              <input type="number" step="any" required placeholder="Longitude" className="glass-input text-xs py-1.5" value={locLng} onChange={(e) => setLocLng(e.target.value)} />
            </div>

            <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 rounded-xl flex items-center justify-center gap-1.5 shadow">
              <Plus className="w-4 h-4" /> Save Marker
            </button>
          </form>

          {/* List */}
          <div className="flex flex-col gap-2.5 max-h-[220px] overflow-y-auto pr-1">
            {savedLocs.length === 0 ? (
              <span className="text-xs text-gray-500 italic text-center py-4">No saved markers yet.</span>
            ) : (
              savedLocs.map(loc => (
                <div key={loc.id} className="bg-white/5 border border-white/5 rounded-xl p-3 flex justify-between items-center text-xs">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-bold text-white">{loc.label}</span>
                    <span className="text-gray-400 truncate max-w-[150px]">{loc.address}</span>
                  </div>
                  <button onClick={() => handleDeleteLocation(loc.id)} className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-all">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Scheduled Commutes */}
        <div className="glass-card rounded-3xl p-6 border flex flex-col gap-4">
          <h3 className="font-extrabold text-lg text-white flex items-center gap-1.5">
            <Calendar className="w-5 h-5 text-emerald-400" />
            Scheduled Commutes
          </h3>

          <form onSubmit={handleScheduleRide} className="flex flex-col gap-3 border-b border-white/5 pb-4">
            <div className="grid grid-cols-2 gap-2">
              <input type="text" required placeholder="Source" className="glass-input text-xs py-1.5" value={schSrc} onChange={(e) => setSchSrc(e.target.value)} />
              <input type="text" required placeholder="Dest" className="glass-input text-xs py-1.5" value={schDst} onChange={(e) => setSchDst(e.target.value)} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input type="time" className="glass-input text-xs py-1.5" value={schTime} onChange={(e) => setSchTime(e.target.value)} />
              <select className="glass-input text-xs py-1.5" value={schFreq} onChange={(e) => setSchFreq(e.target.value)}>
                <option value="one-time" className="bg-darkBg">One-Time</option>
                <option value="daily" className="bg-darkBg">Daily Weekdays</option>
                <option value="weekly" className="bg-darkBg">Weekly</option>
              </select>
            </div>

            <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-xl flex items-center justify-center gap-1.5 shadow">
              <Clock className="w-4 h-4" /> Schedule Ride
            </button>
          </form>

          {/* List */}
          <div className="flex flex-col gap-2.5 max-h-[220px] overflow-y-auto pr-1">
            {scheduledRides.length === 0 ? (
              <span className="text-xs text-gray-500 italic text-center py-4">No scheduled commutes.</span>
            ) : (
              scheduledRides.map(ride => (
                <div key={ride.id} className="bg-white/5 border border-white/5 rounded-xl p-3 flex justify-between items-center text-xs">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-bold text-white">{ride.source_name} ➔ {ride.dest_name}</span>
                    <span className="text-gray-400 capitalize">{ride.frequency} at {ride.preferred_time}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleToggleSchedule(ride.id)} 
                      className={`p-1 rounded ${ride.is_active ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-white/5 text-gray-500 border border-white/10"}`}
                      title={ride.is_active ? "Deactivate" : "Activate"}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDeleteSchedule(ride.id)} className="p-1 text-gray-500 hover:text-red-400 rounded">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Eco Badge Showcase */}
        <div className="glass-card rounded-3xl p-6 border flex flex-col gap-4">
          <h3 className="font-extrabold text-lg text-white flex items-center gap-1.5">
            <Award className="w-5 h-5 text-purple-400 animate-pulse" />
            Sustainability Badges
          </h3>

          <p className="text-xs text-gray-400 leading-normal">Reduce emissions to unlock badges. Green badges unlock system discount indices and prioritization rankings.</p>
          
          <div className="flex flex-col gap-3 mt-1">
            {/* Eco Traveler Badge */}
            <div className={`border rounded-2xl p-4 flex gap-3 transition-all ${analytics?.total_co2_saved_kg > 10.0 ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.1)]" : "border-white/5 bg-white/5 opacity-55"}`}>
              <div className="text-xl">🌿</div>
              <div className="flex flex-col text-xs leading-normal">
                <span className="font-bold text-white">Eco Traveler</span>
                <span className="text-gray-400 mt-0.5">Unlocked by saving more than 10.0 kg of carbon emissions.</span>
              </div>
            </div>

            {/* Green Commuter Badge */}
            <div className={`border rounded-2xl p-4 flex gap-3 transition-all ${analytics?.commute_score >= 85 ? "border-indigo-500/20 bg-indigo-500/5 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.1)]" : "border-white/5 bg-white/5 opacity-55"}`}>
              <div className="text-xl">🏆</div>
              <div className="flex flex-col text-xs leading-normal">
                <span className="font-bold text-white">Green Commuter</span>
                <span className="text-gray-400 mt-0.5">Unlocked by completing 10 or more rides with electric vehicles/Metro modes.</span>
              </div>
            </div>

            {/* RideShare Champion Badge */}
            <div className={`border rounded-2xl p-4 flex gap-3 transition-all ${analytics?.monthly_savings > 400.0 ? "border-purple-500/20 bg-purple-500/5 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.1)]" : "border-white/5 bg-white/5 opacity-55"}`}>
              <div className="text-xl">🚀</div>
              <div className="flex flex-col text-xs leading-normal">
                <span className="font-bold text-white">RideShare Champion</span>
                <span className="text-gray-400 mt-0.5">Unlocked by completing 5 shared rideshares on our matched routing schedules.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
