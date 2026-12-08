import React, { useEffect, useState } from "react";
import { ShieldAlert, Users, Compass, BarChart3, AlertTriangle, CheckCircle, RefreshCw, XCircle, MapPin } from "lucide-react";
import axios from "axios";
import MapWrapper from "../components/MapWrapper";

export default function AdminDashboard() {
  const token = localStorage.getItem("token");
  const [activeTab, setActiveTab] = useState("overview"); // 'overview', 'sos', 'users', 'reports', 'heatmaps'
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [heatmapData, setHeatmapData] = useState(null);
  const [popularRoutes, setPopularRoutes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [resolveComment, setResolveComment] = useState("");
  const [selectedReportId, setSelectedReportId] = useState(null);

  const fetchStats = () => {
    axios.get("http://localhost:9000/api/admin/stats", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setStats(res.data))
    .catch(err => console.log(err));
  };

  const fetchUsers = () => {
    axios.get("http://localhost:9000/api/admin/users", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setUsers(res.data))
    .catch(err => console.log(err));
  };

  const fetchReports = () => {
    axios.get("http://localhost:9000/api/admin/reports", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setReports(res.data))
    .catch(err => console.log(err));
  };

  const fetchSOSAlerts = () => {
    axios.get("http://localhost:9000/api/admin/sos-alerts", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setSosAlerts(res.data))
    .catch(err => console.log(err));
  };

  const fetchHeatmaps = () => {
    axios.get("http://localhost:9000/api/admin/heatmaps", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setHeatmapData(res.data))
    .catch(err => console.log(err));
  };

  const fetchPopularRoutes = () => {
    axios.get("http://localhost:9000/api/admin/popular-routes", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => setPopularRoutes(res.data))
    .catch(err => console.log(err));
  };

  useEffect(() => {
    fetchStats();
    if (activeTab === "users") fetchUsers();
    if (activeTab === "reports") fetchReports();
    if (activeTab === "sos") fetchSOSAlerts();
    if (activeTab === "heatmaps") fetchHeatmaps();
    if (activeTab === "popular") fetchPopularRoutes();
  }, [activeTab, token]);

  const handleUserAction = async (userId, action) => {
    try {
      await axios.post(`http://localhost:9000/api/admin/users/${userId}/${action}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchUsers();
    } catch (err) {
      alert("Failed to modify user status.");
    }
  };

  const handleResolveReport = async (reportId) => {
    if (!resolveComment) return;
    try {
      await axios.post(`http://localhost:9000/api/admin/reports/${reportId}/resolve`, { action_desc: resolveComment }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedReportId(null);
      setResolveComment("");
      fetchReports();
      fetchSOSAlerts();
      fetchStats();
    } catch (err) {
      alert("Failed to resolve report.");
    }
  };

  // Compile markers and polylines for active tabs
  let mapMarkers = [];
  let mapPolylines = [];
  let mapCenter = [12.9715, 77.5946];
  
  const ROUTE_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#a855f7", "#06b6d4", "#84cc16", "#f97316", "#ec4899", "#14b8a6"];

  if (activeTab === "sos" && sosAlerts.length > 0) {
    mapMarkers = sosAlerts.map(alert => ({
      lat: alert.latitude,
      lng: alert.longitude,
      popupText: `SOS Triggered by ${alert.user_name} (${alert.phone}) on Ride ${alert.ride_id}`,
      type: "sos"
    }));
    mapCenter = [sosAlerts[0].latitude, sosAlerts[0].longitude];
  } else if (activeTab === "heatmaps" && heatmapData) {
    // Show pickups as markers with standard icons
    mapMarkers = [
      ...heatmapData.pickups.map(p => ({ lat: p.lat, lng: p.lng, popupText: `Pickup Hub: ${p.name} (Weight: ${p.weight})`, type: "passenger" })),
      ...heatmapData.drops.map(d => ({ lat: d.lat, lng: d.lng, popupText: `Drop Hub: ${d.name} (Weight: ${d.weight})`, type: "driver" }))
    ];
  } else if (activeTab === "popular" && popularRoutes.length > 0) {
    // Show source/dest markers + polylines for each popular route
    popularRoutes.forEach((route, idx) => {
      const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
      mapMarkers.push({ lat: route.source_lat, lng: route.source_lng, popupText: `From: ${route.source_name}`, type: "passenger" });
      mapMarkers.push({ lat: route.dest_lat, lng: route.dest_lng, popupText: `To: ${route.dest_name}`, type: "driver" });
      if (route.geometry && route.geometry.length > 1) {
        mapPolylines.push({ coords: route.geometry, color, weight: 3 + Math.min(route.search_count, 4), label: route.route_label });
      }
    });
  }

  const getSeverityStyle = (type) => {
    return type === "serious" 
      ? "bg-red-500/25 text-red-400 border-red-500/30 font-bold" 
      : "bg-yellow-500/25 text-yellow-400 border-yellow-500/30";
  };

  return (
    <div className="flex-1 px-6 py-8 flex flex-col gap-6 max-w-7xl mx-auto w-full relative">
      <div className="aurora-container">
        <div className="aurora-orb aurora-indigo" style={{ opacity: 0.05 }}></div>
        <div className="aurora-orb aurora-purple" style={{ opacity: 0.05 }}></div>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <ShieldAlert className="w-8 h-8 text-red-500 animate-pulse" />
          Admin Monitoring System
        </h1>
        <p className="text-gray-400 text-sm mt-1">Platform metrics logs, emergency SOS alerts maps, user accounts lockouts, and demand heatmap overlays.</p>
      </div>

      {/* Admin Action Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/5 pb-4">
        {[
          { id: "overview", label: "Dashboard Metrics", icon: BarChart3 },
          { id: "sos", label: "Active SOS Alerts", icon: ShieldAlert },
          { id: "users", label: "User Management", icon: Users },
          { id: "reports", label: "Safety Warnings Center", icon: AlertTriangle },
          { id: "heatmaps", label: "Demand Heatmaps", icon: Compass },
          { id: "popular", label: "Popular Routes", icon: MapPin }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${activeTab === tab.id ? "bg-indigo-600/25 text-indigo-400 border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.15)]" : "text-gray-400 border-transparent hover:text-white"}`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Sections */}

      {/* 1. Overview */}
      {activeTab === "overview" && stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card rounded-2xl p-5 border flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Registered Commuters</span>
            <span className="text-3xl font-extrabold text-white text-glow">{stats.total_users}</span>
          </div>

          <div className="glass-card rounded-2xl p-5 border flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Live Active RideShares</span>
            <span className="text-3xl font-extrabold text-indigo-400 text-glow">{stats.active_rides}</span>
          </div>

          <div className="glass-card rounded-2xl p-5 border flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Platform Carbon Savings</span>
            <span className="text-3xl font-extrabold text-emerald-400 text-glow-green">{stats.platform_co2_saved_kg} kg</span>
          </div>

          <div className="glass-card rounded-2xl p-5 border flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Accumulated Financial Savings</span>
            <span className="text-3xl font-extrabold text-white">₹{stats.platform_financial_savings}</span>
          </div>

          <div className="glass-card rounded-2xl p-5 border flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active SOS Signals</span>
            <span className="text-3xl font-extrabold text-red-400 animate-pulse text-glow">{stats.pending_sos_alerts}</span>
          </div>

          <div className="glass-card rounded-2xl p-5 border flex flex-col gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Platform Health Rating</span>
            <span className="text-3xl font-extrabold text-emerald-400 text-glow-green">99.8%</span>
          </div>
        </div>
      )}

      {/* 2. SOS Map Tracking */}
      {activeTab === "sos" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="glass-card rounded-3xl p-6 border flex flex-col gap-4">
            <h3 className="font-extrabold text-lg text-white">SOS Incident Log</h3>
            
            <div className="flex flex-col gap-2.5 max-h-[350px] overflow-y-auto pr-1">
              {sosAlerts.length === 0 ? (
                <div className="text-xs text-gray-400 italic py-6 text-center">
                  No active emergency alerts. All quiet.
                </div>
              ) : (
                sosAlerts.map(alert => (
                  <div key={alert.report_id} className="bg-red-950/20 border border-red-500/20 p-4 rounded-2xl flex flex-col gap-2.5 text-xs">
                    <div className="flex justify-between items-start">
                      <span className="font-extrabold text-white">{alert.user_name}</span>
                      <span className="text-red-400 font-bold bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">SOS PANIC</span>
                    </div>
                    
                    <div className="flex flex-col gap-0.5 text-gray-400">
                      <span>Phone: {alert.phone}</span>
                      <span>Route: {alert.source} ➔ {alert.destination}</span>
                    </div>

                    <button 
                      onClick={() => setSelectedReportId(alert.report_id)}
                      className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-xl text-[11px]"
                    >
                      Resolve & Dispatch Help
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Resolve Form Overlay */}
            {selectedReportId && (
              <div className="border border-white/5 bg-white/5 p-4 rounded-2xl flex flex-col gap-3">
                <span className="font-bold text-sm text-white">Log Resolution Details</span>
                <input 
                  type="text" 
                  placeholder="e.g., Police contact logged, user safe" 
                  className="glass-input text-xs py-2"
                  value={resolveComment}
                  onChange={(e) => setResolveComment(e.target.value)}
                />
                <div className="flex gap-2">
                  <button onClick={() => setSelectedReportId(null)} className="flex-1 bg-white/5 text-white text-xs py-2 rounded-lg">Cancel</button>
                  <button onClick={() => handleResolveReport(selectedReportId)} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs py-2 rounded-lg">Resolve</button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 glass-card rounded-3xl p-6 border h-[420px]">
            <MapWrapper markers={mapMarkers} center={mapCenter} />
          </div>
        </div>
      )}

      {/* 3. User Management */}
      {activeTab === "users" && (
        <div className="glass-card rounded-3xl p-6 border overflow-x-auto">
          <h3 className="font-extrabold text-lg text-white mb-4">User Registry Index</h3>
          
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-gray-400">
                <th className="py-2.5">Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Trust Score</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-semibold text-gray-300">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-white/5">
                  <td className="py-3 text-white font-bold">{u.name}</td>
                  <td>{u.email}</td>
                  <td className="capitalize">{u.role}</td>
                  <td className="text-indigo-400 font-extrabold">{u.trust_score} / 100</td>
                  <td>
                    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${u.is_active ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-red-500/20 text-red-400 border-red-500/30"}`}>
                      {u.is_active ? "Active" : "Banned"}
                    </span>
                  </td>
                  <td className="text-right">
                    {u.is_active ? (
                      <button 
                        onClick={() => handleUserAction(u.id, "suspend")}
                        className="bg-red-600/20 border border-red-500/20 text-red-400 hover:bg-red-500/30 px-3 py-1.5 rounded-lg font-bold"
                      >
                        Suspend
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleUserAction(u.id, "restore")}
                        className="bg-emerald-600/20 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 px-3 py-1.5 rounded-lg font-bold"
                      >
                        Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. Safety Reports center */}
      {activeTab === "reports" && (
        <div className="glass-card rounded-3xl p-6 border flex flex-col gap-4">
          <h3 className="font-extrabold text-lg text-white">Commute Incident Reports</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-gray-400">
                  <th className="py-2.5">Reporter</th>
                  <th>Offender ID</th>
                  <th>Ride Ref</th>
                  <th>Severity</th>
                  <th>Details</th>
                  <th>Status</th>
                  <th className="text-right">Resolutions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-semibold text-gray-300">
                {reports.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-6 text-center italic text-gray-500">No incident reports filed on record.</td>
                  </tr>
                ) : (
                  reports.map(rep => (
                    <tr key={rep.id} className="hover:bg-white/5">
                      <td className="py-3 text-white font-bold">User #{rep.reporter_id}</td>
                      <td>User #{rep.reported_id}</td>
                      <td>Ride #{rep.ride_id}</td>
                      <td>
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase border ${getSeverityStyle(rep.report_type)}`}>
                          {rep.report_type}
                        </span>
                      </td>
                      <td className="max-w-[200px] truncate">{rep.description}</td>
                      <td>
                        <span className={`px-2 py-0.5 rounded text-[10px] uppercase border ${rep.status === "pending" ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"}`}>
                          {rep.status}
                        </span>
                      </td>
                      <td className="text-right">
                        {rep.status === "pending" ? (
                          <div className="flex gap-1.5 justify-end">
                            <input 
                              type="text" 
                              placeholder="Action taken" 
                              className="glass-input text-[10px] py-1 max-w-[120px]"
                              onChange={(e) => setResolveComment(e.target.value)}
                            />
                            <button 
                              onClick={() => handleResolveReport(rep.id)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded-lg"
                            >
                              Resolve
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic text-[11px]">{rep.action_taken_desc}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Demand Heatmaps */}
      {activeTab === "heatmaps" && heatmapData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="glass-card rounded-3xl p-6 border flex flex-col gap-4">
            <h3 className="font-extrabold text-lg text-white">Ecosystem Hotspots</h3>
            
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Commute Demand Hotspots</span>
              {heatmapData.demand_zones.map((zone, idx) => (
                <div key={idx} className="bg-white/5 border border-white/5 rounded-2xl p-4 flex justify-between items-center text-xs">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-bold text-white">{zone.label}</span>
                    <span className="text-gray-400">Activity Radius: {zone.radius} meters</span>
                  </div>
                  <span className="text-indigo-400 font-extrabold bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded">
                    {Math.round(zone.intensity * 100)}% Intensity
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-white/5 pt-4 mt-2 flex flex-col gap-2 text-xs">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block">Peak Commuter Hours</span>
              <div className="grid grid-cols-4 gap-2 text-center font-bold">
                {Object.keys(heatmapData.peak_hours).slice(0, 4).map(hour => (
                  <div key={hour} className="bg-white/5 border border-white/5 p-2 rounded-xl">
                    <span className="text-indigo-400 text-sm block">{heatmapData.peak_hours[hour]} rides</span>
                    <span className="text-[10px] text-gray-500">{hour} hrs</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 glass-card rounded-3xl p-4 border h-[450px]">
            <MapWrapper markers={mapMarkers} polylines={mapPolylines.length > 0 ? mapPolylines : undefined} />
          </div>
        </div>
      )}

      {/* 6. Popular Routes Map */}
      {activeTab === "popular" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="glass-card rounded-3xl p-6 border flex flex-col gap-4 max-h-[500px] overflow-y-auto">
            <h3 className="font-extrabold text-lg text-white sticky top-0 bg-cardBg pb-2 border-b border-white/5">
              Top Searched Routes
            </h3>

            {popularRoutes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-gray-500 gap-2">
                <MapPin className="w-8 h-8 text-gray-600" />
                <span className="text-sm">No route data yet. Routes appear after users search via TransitSync.</span>
              </div>
            ) : (
              popularRoutes.map((route, idx) => {
                const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
                return (
                  <div key={idx} className="bg-white/5 border border-white/5 rounded-2xl p-4 flex flex-col gap-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-extrabold text-white text-sm truncate max-w-[180px]">{route.route_label}</span>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: color + "40", border: `1px solid ${color}80`, color }}
                      >
                        #{idx + 1} Popular
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mt-1">
                      <div className="flex flex-col">
                        <span className="text-gray-500">Searches</span>
                        <span className="font-bold text-white">{route.search_count}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-gray-500">Avg Distance</span>
                        <span className="font-bold text-indigo-400">{route.avg_distance_km} km</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-gray-500">Avg Time</span>
                        <span className="font-bold text-emerald-400">{route.avg_duration_mins} min</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="lg:col-span-2 glass-card rounded-3xl p-4 border h-[500px]">
            <MapWrapper markers={mapMarkers} polylines={mapPolylines} center={mapCenter} />
          </div>
        </div>
      )}
    </div>
  );
}
