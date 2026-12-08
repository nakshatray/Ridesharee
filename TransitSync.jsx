import React, { useState } from "react";
import { Compass, Search, MapPin, CloudRain, AlertTriangle, ArrowRight, RefreshCw } from "lucide-react";
import axios from "axios";
import MapWrapper from "../components/MapWrapper";
import PlacesAutocomplete from "../components/PlacesAutocomplete";

export default function TransitSync() {
  const [source, setSource] = useState({ name: "", lat: null, lng: null });
  const [dest, setDest] = useState({ name: "", lat: null, lng: null });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [selectedRoute, setSelectedRoute] = useState(null);

  const handlePlanRoute = async (e) => {
    e.preventDefault();
    setError("");

    if (!source.lat || !source.lng) {
      setError("Please select a valid start location from the suggestions.");
      return;
    }
    if (!dest.lat || !dest.lng) {
      setError("Please select a valid destination from the suggestions.");
      return;
    }
    if (source.lat === dest.lat && source.lng === dest.lng) {
      setError("Source and destination cannot be the same location.");
      return;
    }

    setLoading(true);
    setResult(null);
    setSelectedRoute(null);

    const token = localStorage.getItem("token");

    try {
      const res = await axios.post("http://localhost:9000/api/transitsync/plan", {
        source_name: source.name,
        source_lat: source.lat,
        source_lng: source.lng,
        dest_name: dest.name,
        dest_lat: dest.lat,
        dest_lng: dest.lng
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setResult(res.data);
      const sorted = [...res.data.routes].sort((a, b) => b.smartmove_score - a.smartmove_score);
      setSelectedRoute(sorted[0]);
    } catch (err) {
      setError("Failed to fetch route recommendations. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 85) return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
    if (score >= 70) return "bg-indigo-500/20 text-indigo-400 border-indigo-500/30";
    return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
  };

  const mapMarkers = [
    ...(source.lat ? [{ lat: source.lat, lng: source.lng, popupText: `Start: ${source.name}`, type: "passenger" }] : []),
    ...(dest.lat ? [{ lat: dest.lat, lng: dest.lng, popupText: `End: ${dest.name}`, type: "sos" }] : []),
  ];

  const mapBounds = source.lat && dest.lat
    ? [[source.lat, source.lng], [dest.lat, dest.lng]]
    : [];

  return (
    <div className="flex-1 px-6 py-8 flex flex-col gap-6 max-w-7xl mx-auto w-full relative">
      <div className="aurora-container">
        <div className="aurora-orb aurora-indigo" style={{ opacity: 0.05 }}></div>
        <div className="aurora-orb aurora-purple" style={{ opacity: 0.05 }}></div>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">TransitSync Route Planner</h1>
        <p className="text-gray-400 text-sm mt-1">AI-powered multi-modal route optimization. Compare Metro, Bus, Taxi, Rideshare, and more.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Input Form */}
        <div className="glass-card rounded-3xl p-6 border flex flex-col gap-4">
          <h3 className="font-extrabold text-lg text-white">Route Query</h3>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handlePlanRoute} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Start Location</label>
              <PlacesAutocomplete
                id="transit-source"
                placeholder="Search start location..."
                value={source.name}
                onSelect={(place) => setSource(place)}
                iconColor="text-emerald-400"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Destination</label>
              <PlacesAutocomplete
                id="transit-dest"
                placeholder="Search destination..."
                value={dest.name}
                onSelect={(place) => setDest(place)}
                iconColor="text-red-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Calculating Routes...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  Calculate Optimizations
                </>
              )}
            </button>
          </form>

          {/* Weather panel */}
          {result && (
            <div className="border-t border-white/5 pt-4 mt-2 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Weather</span>
                <span className="flex items-center gap-1.5 text-xs text-white bg-white/5 border border-white/10 px-2.5 py-0.5 rounded-full font-semibold">
                  <CloudRain className="w-3.5 h-3.5 text-yellow-400" />
                  {result.weather_condition} ({result.weather_temp}°C)
                </span>
              </div>
              {result.alert_message && (
                <div className="border border-yellow-500/20 bg-yellow-500/10 text-yellow-400 p-3 rounded-xl text-[11px] leading-relaxed flex gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{result.alert_message}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Map */}
        <div className="lg:col-span-2 glass-card rounded-3xl p-6 border flex flex-col gap-4 min-h-[450px]">
          <div className="flex justify-between items-center">
            <h3 className="font-extrabold text-lg text-white">Route Overlay</h3>
            {selectedRoute && (
              <span className="text-xs text-gray-400 font-bold bg-white/5 border border-white/10 px-2.5 py-1 rounded-full uppercase tracking-wider">
                {selectedRoute.route_type} (selected)
              </span>
            )}
          </div>
          <div className="flex-1 w-full h-[350px] relative">
            <MapWrapper
              markers={mapMarkers}
              polylineCoords={selectedRoute ? selectedRoute.coordinates : []}
              bounds={mapBounds}
            />
          </div>
        </div>
      </div>

      {/* Route Cards */}
      {result && (
        <div className="flex flex-col gap-4 mt-2">
          <h3 className="font-extrabold text-xl text-white">Travel Mode Optimization Matrix</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {result.routes.map((route, idx) => (
              <div
                key={idx}
                onClick={() => setSelectedRoute(route)}
                className={`glass-card rounded-2xl p-5 border cursor-pointer flex flex-col gap-3.5 transition-all hover:scale-[1.01] ${selectedRoute?.route_type === route.route_type ? "border-indigo-500 bg-indigo-600/5 ring-1 ring-indigo-500/30" : ""}`}
              >
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-base text-white">{route.route_type}</span>
                  <div className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getScoreColor(route.smartmove_score)}`}>
                    {route.smartmove_score}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 border-y border-white/5 py-2.5 text-xs text-center text-gray-400">
                  <div className="flex flex-col">
                    <span className="font-bold text-white text-sm">{route.distance_km} km</span>
                    <span>Distance</span>
                  </div>
                  <div className="flex flex-col border-x border-white/5">
                    <span className="font-bold text-white text-sm">{route.duration_mins}m</span>
                    <span>ETA</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-white text-sm">₹{route.estimated_cost}</span>
                    <span>Cost</span>
                  </div>
                </div>

                <div className="flex flex-col gap-1 text-[11px] text-gray-400">
                  <div className="flex justify-between">
                    <span>Traffic:</span>
                    <span className="text-white font-medium">{route.traffic_impact}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Weather:</span>
                    <span className="text-white font-medium">{route.weather_impact}</span>
                  </div>
                </div>

                <p className="text-[11px] text-gray-400 leading-normal border-t border-white/5 pt-2.5">
                  {route.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
