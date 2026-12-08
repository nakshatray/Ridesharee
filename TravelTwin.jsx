import React, { useState, useEffect } from "react";
import { 
  Search, SlidersHorizontal, Heart, Sparkles, Scale, X, RefreshCw, 
  Bookmark, ArrowUpDown, ChevronDown, Check, Info, ArrowLeftRight, Settings,
  AlertCircle, ChevronRight, HelpCircle, User, Compass, DollarSign, Fuel, MapPin, Gauge
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

export default function TravelTwin() {
  const token = localStorage.getItem("token");

  // ==========================================
  // STATE: Vehicle Search Marketplace
  // ==========================================
  const [initLoading, setInitLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [advisoryLoading, setAdvisoryLoading] = useState(false);
  const [initData, setInitData] = useState({
    vehicle_types: ["Bike", "Car", "Scooter", "EV Bike", "EV Car", "SUV"],
    fuel_types: ["Petrol", "Diesel", "Electric", "Hybrid", "CNG"],
    body_types: ["Sports", "Cruiser", "SUV", "Sedan", "Hatchback", "Luxury"],
    transmission_types: ["Manual", "Automatic", "CVT"],
    brands: [],
    mileage_options: [40, 50, 60, 70, 80],
    min_price: 50000,
    max_price: 5000000
  });

  const [filters, setFilters] = useState({
    vehicle_type: "",
    brand: "",
    budget_min: "",
    budget_max: "",
    fuel: "",
    transmission: "",
    mileage: "",
    body_type: "",
    model_name: "",
    sort_by: "price_asc"
  });

  const [vehicles, setVehicles] = useState([]);
  const [savedVehicles, setSavedVehicles] = useState([]);
  const [preferences, setPreferences] = useState(null);
  const [advisoryReport, setAdvisoryReport] = useState("");
  
  // Selection for comparison (max 2)
  const [selectedCompare, setSelectedCompare] = useState([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareData, setCompareData] = useState(null);

  // Detail Modal State
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailVehicle, setDetailVehicle] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // User Preferences Dialog State
  const [prefModalOpen, setPrefModalOpen] = useState(false);
  const [prefSaving, setPrefSaving] = useState(false);
  const [prefForm, setPrefForm] = useState({
    preferred_vehicle_type: "",
    preferred_budget: "",
    preferred_fuel: "",
    preferred_mileage: "",
    preferred_body_type: "",
    daily_distance: ""
  });

  // Sidebar / Saved Drawer State
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [searchError, setSearchError] = useState("");

  // ==========================================
  // FETCHES & API CALLS
  // ==========================================
  
  useEffect(() => {
    if (token) {
      loadInitData();
      loadPreferences();
      loadSavedVehicles();
      loadAIAdvisory();
      handleSearch();
    }
  }, [token]);

  const loadInitData = async () => {
    try {
      const res = await axios.get("http://localhost:9000/api/traveltwin/init", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInitData(res.data);
    } catch (err) {
      console.error("Failed to load initial search configurations", err);
    } finally {
      setInitLoading(false);
    }
  };

  const loadPreferences = async () => {
    try {
      const res = await axios.get("http://localhost:9000/api/traveltwin/preferences", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data) {
        setPreferences(res.data);
        setPrefForm({
          preferred_vehicle_type: res.data.preferred_vehicle_type || "",
          preferred_budget: res.data.preferred_budget || "",
          preferred_fuel: res.data.preferred_fuel || "",
          preferred_mileage: res.data.preferred_mileage || "",
          preferred_body_type: res.data.preferred_body_type || "",
          daily_distance: res.data.daily_distance || ""
        });
      }
    } catch (err) {
      console.error("Failed to load preferences", err);
    }
  };

  const loadSavedVehicles = async () => {
    try {
      const res = await axios.get("http://localhost:9000/api/traveltwin/saved", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSavedVehicles(res.data);
    } catch (err) {
      console.error("Failed to load saved vehicles list", err);
    }
  };

  const loadAIAdvisory = async () => {
    setAdvisoryLoading(true);
    try {
      const res = await axios.get("http://localhost:9000/api/traveltwin/advisory", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAdvisoryReport(res.data.advisory);
    } catch (err) {
      console.error("Failed to compile AI advisory", err);
    } finally {
      setAdvisoryLoading(false);
    }
  };

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    setSearchLoading(true);
    setSearchError("");
    try {
      const payload = {
        vehicle_type: filters.vehicle_type || null,
        brand: filters.brand || null,
        budget_min: filters.budget_min ? parseFloat(filters.budget_min) : null,
        budget_max: filters.budget_max ? parseFloat(filters.budget_max) : null,
        fuel: filters.fuel || null,
        transmission: filters.transmission || null,
        mileage: filters.mileage ? parseFloat(filters.mileage) : null,
        body_type: filters.body_type || null,
        model_name: filters.model_name || null,
        sort_by: filters.sort_by
      };

      const res = await axios.post("http://localhost:9000/api/traveltwin/search", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVehicles(res.data);
    } catch (err) {
      setSearchError("Failed to fetch matching vehicles. Please try again.");
      console.error(err);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleClearFilters = () => {
    setFilters({
      vehicle_type: "",
      brand: "",
      budget_min: "",
      budget_max: "",
      fuel: "",
      transmission: "",
      mileage: "",
      body_type: "",
      model_name: "",
      sort_by: "price_asc"
    });
  };

  const applyPreferencesToFilters = () => {
    if (!preferences) return;
    setFilters(prev => ({
      ...prev,
      vehicle_type: preferences.preferred_vehicle_type || "",
      budget_max: preferences.preferred_budget || "",
      fuel: preferences.preferred_fuel || "",
      mileage: preferences.preferred_mileage || "",
      body_type: preferences.preferred_body_type || ""
    }));
  };

  const toggleSaveVehicle = async (vehicleId) => {
    try {
      const res = await axios.post(`http://localhost:9000/api/traveltwin/save?vehicle_id=${vehicleId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVehicles(prev => prev.map(v => v.vehicle_id === vehicleId ? { ...v, is_saved: res.data.status === "saved" } : v));
      loadSavedVehicles();
      loadAIAdvisory(); 
    } catch (err) {
      console.error("Failed to toggle vehicle save state", err);
    }
  };

  const openDetailModal = async (vehicle) => {
    setDetailVehicle(vehicle);
    setDetailModalOpen(true);
    setDetailLoading(true);
    try {
      const res = await axios.get(`http://localhost:9000/api/traveltwin/vehicle/${vehicle.vehicle_id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDetailVehicle(res.data);
    } catch (err) {
      console.error("Failed to fetch vehicle specifications", err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setPrefSaving(true);
    try {
      const payload = {
        preferred_vehicle_type: prefForm.preferred_vehicle_type || null,
        preferred_budget: prefForm.preferred_budget ? parseFloat(prefForm.preferred_budget) : null,
        preferred_fuel: prefForm.preferred_fuel || null,
        preferred_mileage: prefForm.preferred_mileage ? parseFloat(prefForm.preferred_mileage) : null,
        preferred_body_type: prefForm.preferred_body_type || null,
        daily_distance: prefForm.daily_distance ? parseFloat(prefForm.daily_distance) : null
      };

      const res = await axios.post("http://localhost:9000/api/traveltwin/preferences", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPreferences(res.data);
      setPrefModalOpen(false);
      loadAIAdvisory(); 
    } catch (err) {
      console.error("Failed to save preferences", err);
    } finally {
      setPrefSaving(false);
    }
  };

  const handleSelectCompare = (vehicle) => {
    if (selectedCompare.find(v => v.vehicle_id === vehicle.vehicle_id)) {
      setSelectedCompare(prev => prev.filter(v => v.vehicle_id !== vehicle.vehicle_id));
    } else {
      if (selectedCompare.length >= 2) {
        setSelectedCompare(prev => [prev[1], vehicle]);
      } else {
        setSelectedCompare(prev => [...prev, vehicle]);
      }
    }
  };

  const executeComparison = async () => {
    if (selectedCompare.length !== 2) return;
    setCompareLoading(true);
    setCompareModalOpen(true);
    setCompareData(null);
    try {
      const payload = {
        vehicle1_id: selectedCompare[0].vehicle_id,
        vehicle2_id: selectedCompare[1].vehicle_id
      };
      const res = await axios.post("http://localhost:9000/api/traveltwin/compare", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCompareData(res.data);
    } catch (err) {
      console.error("Comparison failed", err);
    } finally {
      setCompareLoading(false);
    }
  };



  return (
    <div className="flex-1 px-4 md:px-6 py-6 flex flex-col gap-6 max-w-7xl mx-auto w-full relative">
      {/* Background Orbs */}
      <div className="aurora-container">
        <div className="aurora-orb aurora-indigo" style={{ opacity: 0.06 }}></div>
        <div className="aurora-orb aurora-purple" style={{ opacity: 0.06 }}></div>
      </div>

      {/* Header Info */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }} 
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-4"
      >
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
            TravelTwin AI <span className="bg-gradient-to-r from-indigo-400 to-purple-500 bg-clip-text text-transparent">Marketplace</span>
          </h1>
          <p className="text-gray-400 text-sm mt-1">Explore, save, compare vehicles, and get custom Gemini AI buyer recommendations.</p>
        </div>

        {/* Buttons Toolbar */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button 
            onClick={() => setSavedDrawerOpen(true)}
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 py-2.5 px-5 rounded-2xl text-xs font-bold transition-all relative cursor-pointer"
          >
            <Bookmark className="w-4 h-4 text-indigo-400" />
            Bookmarks ({savedVehicles.length})
            {savedVehicles.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-indigo-600 text-white text-[8px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center border border-darkBg animate-pulse">
                {savedVehicles.length}
              </span>
            )}
          </button>

          <button 
            onClick={() => setPrefModalOpen(true)}
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white py-2.5 px-5 rounded-2xl text-xs font-bold transition-all shadow-lg cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            Preferences
          </button>
        </div>
      </motion.div>



      {/* ==========================================
          MAIN SEARCH & RESULT GRID LAYOUT
          ========================================== */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        
        {/* FILTER PANEL */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full lg:w-80 flex-shrink-0 flex flex-col gap-4 bg-gradient-to-b from-white/5 to-transparent p-5 rounded-3xl border border-white/10 backdrop-blur-md"
        >
          <div className="flex justify-between items-center pb-2 border-b border-white/5">
            <span className="font-extrabold text-white flex items-center gap-2 text-sm">
              <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
              FILTERS
            </span>
            <button 
              onClick={handleClearFilters}
              className="text-xs text-indigo-400 hover:text-indigo-300 transition-all font-semibold flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Clear
            </button>
          </div>

          {/* AI Preferences Prefill Hook */}
          {preferences && (
            <button 
              onClick={applyPreferencesToFilters}
              className="w-full py-2.5 px-4 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 rounded-xl text-purple-300 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-purple-400" />
              Apply AI Preferences
            </button>
          )}

          <form onSubmit={handleSearch} className="flex flex-col gap-4">
            {/* Keyword Search */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Model Name / Keywords</label>
              <input 
                type="text" 
                placeholder="e.g. Swift, Apache, EV..."
                className="glass-input text-xs w-full"
                value={filters.model_name}
                onChange={e => setFilters(prev => ({ ...prev, model_name: e.target.value }))}
              />
            </div>

            {/* Vehicle Type */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Vehicle Type</label>
              <select 
                className="glass-input text-xs w-full bg-[#0a0b10]"
                value={filters.vehicle_type}
                onChange={e => setFilters(prev => ({ ...prev, vehicle_type: e.target.value }))}
              >
                <option value="">All Types</option>
                {initData.vehicle_types.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Brand */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Brand</label>
              <select 
                className="glass-input text-xs w-full bg-[#0a0b10]"
                value={filters.brand}
                onChange={e => setFilters(prev => ({ ...prev, brand: e.target.value }))}
              >
                <option value="">All Brands</option>
                {initData.brands.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            {/* Fuel Type */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Fuel Type</label>
              <select 
                className="glass-input text-xs w-full bg-[#0a0b10]"
                value={filters.fuel}
                onChange={e => setFilters(prev => ({ ...prev, fuel: e.target.value }))}
              >
                <option value="">All Fuels</option>
                {initData.fuel_types.map(f => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            {/* Max Budget Slider / Input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Max Budget (Ex-Showroom)</label>
                {filters.budget_max && (
                  <span className="text-xs text-indigo-400 font-extrabold">₹{(parseFloat(filters.budget_max) / 100000).toFixed(1)}L</span>
                )}
              </div>
              <input 
                type="range"
                min={initData.min_price}
                max={initData.max_price}
                step="50000"
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                value={filters.budget_max || initData.max_price}
                onChange={e => setFilters(prev => ({ ...prev, budget_max: e.target.value }))}
              />
              <div className="flex justify-between text-[9px] text-gray-500 font-bold mt-1">
                <span>₹{(initData.min_price / 100000).toFixed(1)}L</span>
                <span>₹{(initData.max_price / 100000).toFixed(1)}L</span>
              </div>
            </div>

            {/* Transmission */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Transmission</label>
              <select 
                className="glass-input text-xs w-full bg-[#0a0b10]"
                value={filters.transmission}
                onChange={e => setFilters(prev => ({ ...prev, transmission: e.target.value }))}
              >
                <option value="">Any Transmission</option>
                {initData.transmission_types.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Min Mileage */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Min Mileage (kmpl or km/charge)</label>
              <select 
                className="glass-input text-xs w-full bg-[#0a0b10]"
                value={filters.mileage}
                onChange={e => setFilters(prev => ({ ...prev, mileage: e.target.value }))}
              >
                <option value="">Any Mileage</option>
                {initData.mileage_options.map(m => (
                  <option key={m} value={m}>{m}+ kmpl / charge</option>
                ))}
              </select>
            </div>

            {/* Sort Options */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Sort Results By</label>
              <select 
                className="glass-input text-xs w-full bg-[#0a0b10]"
                value={filters.sort_by}
                onChange={e => setFilters(prev => ({ ...prev, sort_by: e.target.value }))}
              >
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="mileage_desc">Mileage: High to Low</option>
                <option value="newest">Newest Launch</option>
              </select>
            </div>

            <button 
              type="submit" 
              disabled={searchLoading}
              className="mt-3 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 text-xs cursor-pointer"
            >
              {searchLoading ? "Fetching Marketplace..." : "Search Vehicles"}
            </button>
          </form>
        </motion.div>

        {/* RESULTS GRID COLUMN */}
        <div className="flex-1 w-full flex flex-col gap-4">
          
          {/* Toolbar counter */}
          <div className="flex justify-between items-center bg-white/5 py-3.5 px-5 rounded-2xl border border-white/5 text-xs text-gray-400">
            <span>Found <strong className="text-white">{vehicles.length}</strong> vehicles matching query</span>
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Scroll down to view details</span>
          </div>

          {searchError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
              {searchError}
            </div>
          )}

          {/* Sticky Comparison Overlay Bar */}
          {selectedCompare.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-indigo-950/80 via-purple-950/80 to-[#121420]/80 backdrop-blur-md border border-purple-500/30 rounded-2xl p-4 flex flex-col md:flex-row justify-between items-center gap-3 shadow-lg z-20"
            >
              <div className="flex items-center gap-3 text-xs">
                <div className="bg-purple-500/20 p-2 rounded-xl text-purple-400">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-extrabold text-white">Compare Vehicles Side-by-Side</p>
                  <p className="text-gray-400 text-[11px]">
                    {selectedCompare.length === 1 
                      ? "Select 1 more vehicle to run Gemini AI analysis" 
                      : `Ready: ${selectedCompare[0].brand} vs ${selectedCompare[1].brand}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {selectedCompare.map(v => (
                    <div 
                      key={v.vehicle_id}
                      className="bg-darkBg border-2 border-indigo-500/60 rounded-full px-3 py-1 text-[10px] font-bold text-white shadow-md relative"
                    >
                      {v.brand} {v.model}
                      <button 
                        onClick={() => handleSelectCompare(v)}
                        className="absolute -top-1 -right-1 bg-red-500 hover:bg-red-600 rounded-full w-3 h-3 flex items-center justify-center text-[8px] text-white"
                      >
                        <X className="w-2 h-2" />
                      </button>
                    </div>
                  ))}
                </div>

                {selectedCompare.length === 2 && (
                  <button 
                    onClick={executeComparison}
                    className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-extrabold text-xs py-2 px-4 rounded-xl shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Compare Now
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {/* Cards Grid */}
          <div className="w-full">
            {searchLoading && vehicles.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="glass-card rounded-3xl h-64 border border-white/5 p-4 flex flex-col gap-4 animate-shimmer">
                    <div className="w-full h-32 bg-white/5 rounded-2xl"></div>
                    <div className="h-4 bg-white/5 rounded-md w-2/3"></div>
                    <div className="h-3 bg-white/5 rounded-md w-1/2"></div>
                  </div>
                ))}
              </div>
            ) : vehicles.length === 0 ? (
              <div className="glass-card rounded-3xl p-12 text-center flex flex-col items-center gap-3">
                <HelpCircle className="w-10 h-10 text-gray-500" />
                <h4 className="text-white font-extrabold text-md">No Vehicles Found</h4>
                <p className="text-gray-400 text-xs max-w-sm">We couldn't find vehicles matching those filters. Try softening your budget or range criteria.</p>
                <button 
                  onClick={handleClearFilters}
                  className="mt-2 py-2 px-4 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <motion.div 
                layout 
                className="grid grid-cols-1 md:grid-cols-2 gap-5"
              >
                <AnimatePresence>
                  {vehicles.map(v => {
                    const isChecked = selectedCompare.some(item => item.vehicle_id === v.vehicle_id);
                    return (
                      <motion.div 
                        key={v.vehicle_id}
                        layout
                        initial={{ opacity: 0, y: 25, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        className="group bg-[#141625]/60 hover:bg-[#1c1e30]/80 rounded-3xl border border-white/5 p-4 flex flex-col gap-3 relative transition-all duration-350 hover:shadow-[0_12px_32px_rgba(99,102,241,0.08)] overflow-hidden cursor-default select-none hover:border-indigo-500/30"
                      >
                        {/* Image Block */}
                        <div className="w-full h-36 bg-neutral-900 rounded-2xl relative overflow-hidden group/img">
                          <img 
                            src={v.image_url || `https://source.unsplash.com/640x360/?${encodeURIComponent((v.brand || '') + ' ' + (v.vehicle_type || 'car'))}`} 
                            alt={`${v.brand} ${v.model}`}
                            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-500"
                            onError={(e) => { e.target.onerror = null; e.target.src = `https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=640&q=80`; }}
                          />
                          
                          {/* Top Tags */}
                          <div className="absolute top-2 left-2 flex gap-1">
                            <span className="bg-[#121420]/80 backdrop-blur-md text-[9px] text-white font-extrabold px-2.5 py-0.5 rounded-md uppercase border border-white/5">
                              {v.vehicle_type}
                            </span>
                            <span className="bg-indigo-600/90 backdrop-blur-md text-[9px] text-white font-extrabold px-2.5 py-0.5 rounded-md uppercase border border-indigo-500/10">
                              {v.fuel_type}
                            </span>
                          </div>

                          {/* Heart/Bookmark Button */}
                          <button 
                            onClick={(e) => { e.stopPropagation(); toggleSaveVehicle(v.vehicle_id); }}
                            className="absolute top-2 right-2 bg-[#121420]/80 backdrop-blur-md hover:bg-white/15 rounded-full w-8 h-8 flex items-center justify-center transition-all border border-white/10 cursor-pointer z-20"
                          >
                            <Heart className={`w-4 h-4 transition-transform active:scale-75 ${v.is_saved ? "fill-red-500 text-red-500" : "text-white"}`} />
                          </button>
                        </div>

                        {/* Brand & Model */}
                        <div>
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-extrabold text-white text-[15px]">{v.brand} {v.model}</h4>
                              <span className="text-[10px] text-gray-400 font-semibold">{v.variant || "Standard Variant"}</span>
                            </div>
                            <span className="text-xs text-emerald-400 font-extrabold bg-emerald-500/10 py-1 px-2.5 rounded-xl border border-emerald-500/20">
                              ₹{(v.ex_showroom_price / 100000).toFixed(2)} L
                            </span>
                          </div>
                        </div>

                        {/* Specs Summary Row */}
                        <div 
                          className="grid grid-cols-3 gap-2 bg-white/5 p-2 rounded-xl text-[10px] text-gray-300 font-semibold text-center"
                        >
                          <div>
                            <span className="text-gray-500 block text-[8px] uppercase font-bold">Engine</span>
                            <span className="text-white truncate block">{v.engine || "EV Motor"}</span>
                          </div>
                          <div>
                            <span className="text-gray-500 block text-[8px] uppercase font-bold">Gearbox</span>
                            <span className="text-white block">{v.transmission || "Auto"}</span>
                          </div>
                          <div>
                            <span className="text-gray-500 block text-[8px] uppercase font-bold">Mileage</span>
                            <span className="text-white block">{v.mileage} {v.fuel_type === "Electric" ? "km/ch" : "kmpl"}</span>
                          </div>
                        </div>

                        {v.description && (
                          <p className="text-[11px] text-gray-400 line-clamp-2 leading-relaxed">
                            {v.description}
                          </p>
                        )}

                        {/* Action Toolbar */}
                        <div className="flex items-center justify-between border-t border-white/5 pt-3 mt-1 text-xs gap-3">
                          <label className="flex items-center gap-1.5 cursor-pointer text-gray-400 hover:text-white select-none">
                            <input 
                              type="checkbox" 
                              className="w-3.5 h-3.5 accent-indigo-500 rounded border-white/10"
                              checked={isChecked}
                              onChange={() => handleSelectCompare(v)}
                            />
                            Compare
                          </label>
                          
                          <button 
                            onClick={() => openDetailModal(v)}
                            className="bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold py-1.5 px-4 rounded-xl text-[11px] flex items-center gap-1 transition-all cursor-pointer"
                          >
                            <Info className="w-3.5 h-3.5" /> Details & AI Advice
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            )}
          </div>
        </div>

      </div>

      {/* ==========================================
          MODAL: SPECIFICATIONS & AI ADVISORY
          ========================================== */}
      <AnimatePresence>
        {detailModalOpen && detailVehicle && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4" style={{ perspective: "1200px" }}>
            {/* Backdrop Dismiss */}
            <div className="absolute inset-0" onClick={() => setDetailModalOpen(false)}></div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.85, rotateX: 18 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, scale: 0.85, rotateX: -18 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="glass-card rounded-3xl border border-white/10 max-w-2xl w-full max-h-[85vh] overflow-y-auto flex flex-col shadow-2xl relative"
            >
              {/* Header image */}
              <div className="w-full h-56 bg-neutral-900 relative">
                <img 
                  src={detailVehicle.image_url || `https://source.unsplash.com/900x400/?${encodeURIComponent((detailVehicle.brand || '') + ' ' + (detailVehicle.vehicle_type || 'car'))}`} 
                  alt={`${detailVehicle.brand} ${detailVehicle.model}`} 
                  className="w-full h-full object-cover" 
                  onError={(e) => { e.target.onerror = null; e.target.src = `https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=900&q=80`; }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-darkBg to-transparent"></div>
                
                {/* Close Button */}
                <button 
                  onClick={() => setDetailModalOpen(false)}
                  className="absolute top-4 right-4 bg-black/60 backdrop-blur-md text-white border border-white/10 hover:bg-white/15 rounded-full w-8 h-8 flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>

                <div className="absolute bottom-4 left-4 right-4">
                  <span className="bg-indigo-600 text-[10px] text-white font-extrabold py-0.5 px-2.5 rounded uppercase border border-indigo-500/10">
                    {detailVehicle.vehicle_type}
                  </span>
                  <h2 className="text-2xl font-extrabold text-white mt-1.5">{detailVehicle.brand} {detailVehicle.model}</h2>
                  <p className="text-gray-300 text-xs font-semibold">{detailVehicle.variant || "Standard Specs"}</p>
                </div>
              </div>

              {/* Spec Matrix & AI recommendations */}
              <div className="p-6 flex flex-col gap-6">
                
                <div className="flex flex-col gap-3">
                  <h3 className="font-extrabold text-sm text-white uppercase tracking-wider border-b border-white/5 pb-2">Technical Specifications</h3>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                      <span className="text-gray-500 block text-[9px] uppercase font-bold">Fuel Type</span>
                      <span className="text-white font-extrabold">{detailVehicle.fuel_type}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                      <span className="text-gray-500 block text-[9px] uppercase font-bold">Transmission</span>
                      <span className="text-white font-extrabold">{detailVehicle.transmission || "Automatic"}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                      <span className="text-gray-500 block text-[9px] uppercase font-bold">Mileage</span>
                      <span className="text-white font-extrabold">{detailVehicle.mileage} {detailVehicle.fuel_type === "Electric" ? "km/ch" : "kmpl"}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                      <span className="text-gray-500 block text-[9px] uppercase font-bold">Engine displacement</span>
                      <span className="text-white font-extrabold">{detailVehicle.engine || "Electric Powertrain"}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                      <span className="text-gray-500 block text-[9px] uppercase font-bold">Max Power</span>
                      <span className="text-white font-extrabold">{detailVehicle.power || "N/A"}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                      <span className="text-gray-500 block text-[9px] uppercase font-bold">Max Torque</span>
                      <span className="text-white font-extrabold">{detailVehicle.torque || "N/A"}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                      <span className="text-gray-500 block text-[9px] uppercase font-bold">Ground Clearance</span>
                      <span className="text-white font-extrabold">{detailVehicle.ground_clearance ? `${detailVehicle.ground_clearance} mm` : "N/A"}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                      <span className="text-gray-500 block text-[9px] uppercase font-bold">Curb Weight</span>
                      <span className="text-white font-extrabold">{detailVehicle.weight ? `${detailVehicle.weight} kg` : "N/A"}</span>
                    </div>
                    <div className="bg-white/5 p-3 rounded-2xl border border-white/5">
                      <span className="text-gray-500 block text-[9px] uppercase font-bold">Ex-Showroom Price</span>
                      <span className="text-emerald-400 font-extrabold">₹{detailVehicle.ex_showroom_price?.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                {/* Extra Details */}
                {(detailVehicle.safety_features || detailVehicle.warranty) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs border-t border-white/5 pt-4">
                    {detailVehicle.safety_features && (
                      <div className="flex flex-col gap-1">
                        <span className="text-gray-500 text-[9px] uppercase font-bold">Safety Features</span>
                        <p className="text-gray-300 font-medium leading-relaxed">{detailVehicle.safety_features}</p>
                      </div>
                    )}
                    {detailVehicle.warranty && (
                      <div className="flex flex-col gap-1">
                        <span className="text-gray-500 text-[9px] uppercase font-bold">Manufacturer Warranty</span>
                        <p className="text-gray-300 font-medium">{detailVehicle.warranty}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* GEMINI AI RECOMMENDATION BOX */}
                <div className="border border-purple-500/20 bg-gradient-to-r from-purple-900/10 to-indigo-900/10 p-5 rounded-2xl flex flex-col gap-3 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                    <Sparkles className="w-16 h-16 text-purple-400" />
                  </div>

                  <div className="flex items-center gap-2 text-xs font-extrabold text-purple-300 uppercase tracking-widest">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    TravelTwin AI Advice
                  </div>

                  {detailLoading ? (
                    <div className="flex flex-col gap-2 py-2 animate-shimmer">
                      <div className="h-3.5 bg-white/5 rounded-md w-full"></div>
                      <div className="h-3.5 bg-white/5 rounded-md w-11/12"></div>
                      <div className="h-3.5 bg-white/5 rounded-md w-4/5"></div>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-300 leading-relaxed font-semibold">
                      {detailVehicle.ai_recommendation || "AI analysis is currently unavailable."}
                    </p>
                  )}
                </div>

                {/* Bottom Actions */}
                <div className="flex justify-between items-center border-t border-white/5 pt-4">
                  <button 
                    onClick={() => toggleSaveVehicle(detailVehicle.vehicle_id)}
                    className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold py-2.5 px-5 rounded-xl flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Heart className={`w-4 h-4 ${detailVehicle.is_saved ? "fill-red-500 text-red-500" : "text-white"}`} />
                    {detailVehicle.is_saved ? "Saved" : "Save to List"}
                  </button>

                  <button 
                    onClick={() => setDetailModalOpen(false)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold py-2.5 px-6 rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    Close
                  </button>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==========================================
          MODAL: VEHICLES SIDE-BY-SIDE COMPARE & GEMINI VERDICT
          ========================================== */}
      <AnimatePresence>
        {compareModalOpen && (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-[9999] p-4" style={{ perspective: "1200px" }}>
            <div className="absolute inset-0" onClick={() => setCompareModalOpen(false)}></div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.85, rotateX: 18 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, scale: 0.85, rotateX: -18 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="glass-card rounded-3xl border border-white/10 max-w-4xl w-full max-h-[90vh] overflow-y-auto flex flex-col shadow-2xl relative"
            >
              <div className="flex justify-between items-center p-6 border-b border-white/5">
                <div>
                  <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <ArrowLeftRight className="w-5 h-5 text-indigo-400" />
                    Vehicle Comparison Sheet
                  </h3>
                  <p className="text-gray-400 text-[11px] mt-0.5">Analysing specs and ownership parameters side-by-side.</p>
                </div>
                
                <button 
                  onClick={() => setCompareModalOpen(false)}
                  className="bg-white/5 text-white hover:bg-white/10 border border-white/10 rounded-full w-8 h-8 flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 flex flex-col gap-6">
                {compareLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 gap-4">
                    <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-xs text-gray-400 font-bold tracking-wider animate-pulse">Running TravelTwin AI comparison models...</span>
                  </div>
                ) : compareData ? (
                  <div className="flex flex-col gap-6">
                    <div className="overflow-x-auto border border-white/5 rounded-2xl bg-white/5">
                      <table className="w-full text-xs text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 text-gray-400 font-bold bg-[#121420]/80">
                            <th className="p-3.5 w-1/3">Feature Specification</th>
                            <th className="p-3.5 text-indigo-300 text-sm font-extrabold">{compareData.vehicle1.brand} {compareData.vehicle1.model}</th>
                            <th className="p-3.5 text-purple-300 text-sm font-extrabold">{compareData.vehicle2.brand} {compareData.vehicle2.model}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 font-semibold text-gray-300">
                          <tr className="hover:bg-white/5 transition-all">
                            <td className="p-3 text-gray-500 font-bold">Vehicle Type</td>
                            <td className="p-3">{compareData.vehicle1.vehicle_type}</td>
                            <td className="p-3">{compareData.vehicle2.vehicle_type}</td>
                          </tr>
                          <tr className="hover:bg-white/5 transition-all">
                            <td className="p-3 text-gray-500 font-bold">Fuel Type</td>
                            <td className="p-3">{compareData.vehicle1.fuel_type}</td>
                            <td className="p-3">{compareData.vehicle2.fuel_type}</td>
                          </tr>
                          <tr className="hover:bg-white/5 transition-all">
                            <td className="p-3 text-gray-500 font-bold">Price (Ex-Showroom)</td>
                            <td className="p-3 text-emerald-400 font-extrabold">₹{compareData.vehicle1.ex_showroom_price.toLocaleString('en-IN')}</td>
                            <td className="p-3 text-emerald-400 font-extrabold">₹{compareData.vehicle2.ex_showroom_price.toLocaleString('en-IN')}</td>
                          </tr>
                          <tr className="hover:bg-white/5 transition-all">
                            <td className="p-3 text-gray-500 font-bold">Engine Capacity</td>
                            <td className="p-3">{compareData.vehicle1.engine || "Electric Powertrain"}</td>
                            <td className="p-3">{compareData.vehicle2.engine || "Electric Powertrain"}</td>
                          </tr>
                          <tr className="hover:bg-white/5 transition-all">
                            <td className="p-3 text-gray-500 font-bold">Max Power Output</td>
                            <td className="p-3">{compareData.vehicle1.power || "N/A"}</td>
                            <td className="p-3">{compareData.vehicle2.power || "N/A"}</td>
                          </tr>
                          <tr className="hover:bg-white/5 transition-all">
                            <td className="p-3 text-gray-500 font-bold">Max Torque Output</td>
                            <td className="p-3">{compareData.vehicle1.torque || "N/A"}</td>
                            <td className="p-3">{compareData.vehicle2.torque || "N/A"}</td>
                          </tr>
                          <tr className="hover:bg-white/5 transition-all">
                            <td className="p-3 text-gray-500 font-bold">Certified Mileage</td>
                            <td className="p-3">{compareData.vehicle1.mileage} {compareData.vehicle1.fuel_type === "Electric" ? "km/ch" : "kmpl"}</td>
                            <td className="p-3">{compareData.vehicle2.mileage} {compareData.vehicle2.fuel_type === "Electric" ? "km/ch" : "kmpl"}</td>
                          </tr>
                          <tr className="hover:bg-white/5 transition-all">
                            <td className="p-3 text-gray-500 font-bold">Safety Features</td>
                            <td className="p-3 max-w-[200px] truncate leading-normal" title={compareData.vehicle1.safety_features}>{compareData.vehicle1.safety_features || "Standard"}</td>
                            <td className="p-3 max-w-[200px] truncate leading-normal" title={compareData.vehicle2.safety_features}>{compareData.vehicle2.safety_features || "Standard"}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* GEMINI COMPARISON VERDICT */}
                    <div className="border border-purple-500/20 bg-gradient-to-r from-purple-900/10 to-indigo-900/10 p-5 rounded-2xl flex flex-col gap-3 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                        <Sparkles className="w-16 h-16 text-purple-400" />
                      </div>

                      <div className="flex items-center gap-2 text-xs font-extrabold text-purple-300 uppercase tracking-widest">
                        <Sparkles className="w-4 h-4 text-purple-400" />
                        TravelTwin AI Analysis & Verdict
                      </div>

                      <div className="text-xs text-gray-300 leading-relaxed font-semibold whitespace-pre-wrap select-text">
                        {compareData.ai_comparison}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-xs text-gray-500 py-10">
                    Failed to load comparative analysis.
                  </div>
                )}

                <div className="flex justify-end border-t border-white/5 pt-4">
                  <button 
                    onClick={() => setCompareModalOpen(false)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold py-2.5 px-6 rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    Dismiss Compare Sheet
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==========================================
          MODAL: USER PREFERENCES SETUP
          ========================================== */}
      <AnimatePresence>
        {prefModalOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[9999] p-4" style={{ perspective: "1200px" }}>
            <div className="absolute inset-0" onClick={() => setPrefModalOpen(false)}></div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.85, rotateX: 18 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, scale: 0.85, rotateX: -18 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="glass-card rounded-3xl border border-white/10 max-w-md w-full flex flex-col shadow-2xl relative"
            >
              <div className="flex justify-between items-center p-6 border-b border-white/5">
                <h3 className="text-md font-extrabold text-white flex items-center gap-2">
                  <Settings className="w-5 h-5 text-indigo-400" />
                  Configure Vehicle Preferences
                </h3>
                <button 
                  onClick={() => setPrefModalOpen(false)}
                  className="bg-white/5 text-white hover:bg-white/10 border border-white/10 rounded-full w-7 h-7 flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSavePreferences} className="p-6 flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Preferred Vehicle Type</label>
                  <select 
                    className="glass-input text-xs w-full bg-[#0a0b10]"
                    value={prefForm.preferred_vehicle_type}
                    onChange={e => setPrefForm(prev => ({ ...prev, preferred_vehicle_type: e.target.value }))}
                  >
                    <option value="">No Preference</option>
                    {initData.vehicle_types.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Preferred Max Budget (INR)</label>
                  <input 
                    type="number"
                    placeholder="e.g. 1500000"
                    className="glass-input text-xs w-full"
                    value={prefForm.preferred_budget}
                    onChange={e => setPrefForm(prev => ({ ...prev, preferred_budget: e.target.value }))}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Preferred Fuel Type</label>
                  <select 
                    className="glass-input text-xs w-full bg-[#0a0b10]"
                    value={prefForm.preferred_fuel}
                    onChange={e => setPrefForm(prev => ({ ...prev, preferred_fuel: e.target.value }))}
                  >
                    <option value="">No Preference</option>
                    {initData.fuel_types.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Preferred Min Mileage (kmpl or km/charge)</label>
                  <input 
                    type="number"
                    placeholder="e.g. 15"
                    className="glass-input text-xs w-full"
                    value={prefForm.preferred_mileage}
                    onChange={e => setPrefForm(prev => ({ ...prev, preferred_mileage: e.target.value }))}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Preferred Body Type</label>
                  <select 
                    className="glass-input text-xs w-full bg-[#0a0b10]"
                    value={prefForm.preferred_body_type}
                    onChange={e => setPrefForm(prev => ({ ...prev, preferred_body_type: e.target.value }))}
                  >
                    <option value="">No Preference</option>
                    {initData.body_types.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Daily Commute Distance (km)</label>
                  <input 
                    type="number"
                    placeholder="e.g. 30"
                    className="glass-input text-xs w-full"
                    value={prefForm.daily_distance}
                    onChange={e => setPrefForm(prev => ({ ...prev, daily_distance: e.target.value }))}
                  />
                </div>

                <div className="flex justify-between items-center border-t border-white/5 pt-4 mt-2">
                  <button 
                    type="button"
                    onClick={() => setPrefModalOpen(false)}
                    className="bg-white/5 hover:bg-white/10 text-white text-xs font-bold py-2.5 px-5 rounded-xl transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={prefSaving}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold py-2.5 px-6 rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    {prefSaving ? "Saving..." : "Save Preferences"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==========================================
          SIDE DRAWER / SIDEBAR: SAVED VEHICLES LIST
          ========================================== */}
      <AnimatePresence>
        {savedDrawerOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998] flex justify-end">
            <div className="absolute inset-0" onClick={() => setSavedDrawerOpen(false)}></div>
            
            <motion.div 
              initial={{ opacity: 0, x: 280 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 280 }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="glass-card w-full max-w-md h-full flex flex-col z-[9999] border-l border-white/10 relative shadow-2xl"
            >
              <div className="p-6 border-b border-white/5 flex justify-between items-center bg-[#121420]/90">
                <div>
                  <h3 className="font-extrabold text-white text-md flex items-center gap-1.5">
                    <Bookmark className="w-5 h-5 text-indigo-400" />
                    Saved Vehicles
                  </h3>
                  <span className="text-[10px] text-gray-500 block mt-0.5">Quick lookup of your bookmarked rides.</span>
                </div>
                
                <button 
                  onClick={() => setSavedDrawerOpen(false)}
                  className="bg-white/5 text-white hover:bg-white/10 border border-white/10 rounded-full w-8 h-8 flex items-center justify-center transition-all cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                {savedVehicles.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center gap-2.5 text-xs text-gray-500 py-20">
                    <Heart className="w-8 h-8 text-gray-700" />
                    <p className="font-bold text-white">Your list is currently empty</p>
                    <p className="max-w-[200px]">Click the heart icon on any vehicle card to save it for easy reference.</p>
                  </div>
                ) : (
                  savedVehicles.map(v => (
                    <div 
                      key={v.vehicle_id}
                      className="bg-white/5 border border-white/5 hover:border-white/10 rounded-2xl p-3 flex gap-3 text-xs items-center justify-between group transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-neutral-900 overflow-hidden flex-shrink-0">
                          <img src={v.image_url} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="font-extrabold text-white text-[13px]">{v.brand} {v.model}</span>
                          <span className="text-[10px] text-gray-400 font-semibold uppercase">{v.fuel_type} • ₹{(v.ex_showroom_price / 100000).toFixed(2)}L</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button 
                          onClick={() => { setSavedDrawerOpen(false); openDetailModal(v); }}
                          className="bg-white/5 hover:bg-white/10 text-white py-1.5 px-3 rounded-lg text-[10px] font-bold border border-white/10 transition-all cursor-pointer"
                        >
                          Details
                        </button>
                        <button 
                          onClick={() => toggleSaveVehicle(v.vehicle_id)}
                          className="text-red-400 hover:text-red-300 p-1.5 rounded-lg transition-all cursor-pointer"
                          title="Remove bookmark"
                        >
                          <X className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {savedVehicles.length >= 2 && (
                <div className="p-4 border-t border-white/5 bg-[#121420]/90 flex flex-col gap-2">
                  <span className="text-[10px] text-gray-500 font-semibold block text-center">Select saved vehicles for quick comparison</span>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => {
                        setSelectedCompare(savedVehicles.slice(0, 2));
                        setSavedDrawerOpen(false);
                      }}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs py-2.5 rounded-xl text-center transition-all cursor-pointer"
                    >
                      Compare First 2
                    </button>
                    <button 
                      onClick={() => {
                        setSelectedCompare([]);
                        setSavedDrawerOpen(false);
                      }}
                      className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-xs py-2.5 rounded-xl text-center transition-all cursor-pointer"
                    >
                      Clear Select
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
