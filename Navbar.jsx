import React, { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Compass, ShieldAlert, Sparkles, User as UserIcon, LogOut, BarChart3, Car, Zap, Activity, Menu, X } from "lucide-react";
import axios from "axios";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (token) {
      axios.get("http://localhost:9000/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => setUser(res.data))
      .catch(() => {
        localStorage.removeItem("token");
        setUser(null);
      });
    }
  }, [location, token]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setMobileOpen(false);
    navigate("/login");
  };

  if (!token || !user) return null;

  // Determine trust score status color
  const score = user.trust_score || 50;
  let scoreColor = "bg-red-500/20 text-red-400 border-red-500/30";
  if (score >= 75) {
    scoreColor = "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
  } else if (score >= 50) {
    scoreColor = "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
  }

  const isActive = (path) => location.pathname === path;
  const linkClass = (path) => `flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm transition-all duration-200 ${
    isActive(path)
      ? "bg-indigo-600/25 text-indigo-400 border border-indigo-500/30 shadow-[0_0_15px_rgba(99,102,241,0.15)]"
      : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
  }`;

  const mobileLinkClass = (path) => `flex items-center gap-2 px-4 py-3 rounded-xl text-sm transition-all ${
    isActive(path)
      ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30"
      : "text-gray-300 hover:text-white hover:bg-white/5"
  }`;

  const navLinks = [
    { to: "/dashboard", icon: <Activity className="w-4 h-4" />, label: "Dashboard" },
    { to: "/transitsync", icon: <Compass className="w-4 h-4" />, label: "TransitSync" },
    { to: "/rideshare", icon: <Car className="w-4 h-4" />, label: "RideShare" },
    { to: "/smartcommute", icon: <BarChart3 className="w-4 h-4" />, label: "SmartCommute" },
    { to: "/traveltwin", icon: <Zap className="w-4 h-4" />, label: "TravelTwin" },
    { to: "/ai-assistant", icon: <Sparkles className="w-4 h-4 text-purple-400" />, label: "AI Copilot" },
    { to: "/profile", icon: <UserIcon className="w-4 h-4" />, label: "My Profile" },
  ];

  if (user.role === "admin") {
    navLinks.push({ to: "/admin", icon: <ShieldAlert className="w-4 h-4 text-red-400" />, label: "Admin Panel" });
  }

  return (
    <>
      <nav className="glass sticky top-0 z-50 w-full border-b px-6 py-3.5 flex items-center justify-between shadow-lg">
        {/* Brand Logo */}
        <Link to="/dashboard" className="flex items-center gap-2" onClick={() => setMobileOpen(false)}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-emerald-500 flex items-center justify-center shadow-md">
            <Zap className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight text-white">SmartMove</span>
            <span className="text-emerald-400 font-bold ml-1 text-sm bg-emerald-500/10 px-1.5 py-0.5 rounded-md border border-emerald-500/20">AI</span>
          </div>
        </Link>

        {/* Nav Actions — Desktop */}
        <div className="hidden lg:flex items-center gap-2">
          {navLinks.map(link => (
            <Link key={link.to} to={link.to} className={linkClass(link.to)}>
              {link.icon}
              {link.label}
            </Link>
          ))}
        </div>

        {/* User settings menu */}
        <div className="flex items-center gap-3">
          {/* Trust score pill */}
          <div className={`hidden sm:flex flex-col items-end`}>
            <span className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Trust Score</span>
            <div className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${scoreColor}`}>
              {score} / 100
            </div>
          </div>

          {/* Profile Details */}
          <Link to="/profile" className="flex items-center gap-2.5 border-l border-white/10 pl-3" onClick={() => setMobileOpen(false)}>
            <div className="w-9 h-9 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-300 font-semibold overflow-hidden hover:border-indigo-400 transition-all">
              {user.profile?.profile_photo_url ? (
                <img src={user.profile.profile_photo_url} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <UserIcon className="w-4 h-4" />
              )}
            </div>
            <div className="hidden md:flex flex-col">
              <span className="text-sm font-medium text-white max-w-[120px] truncate">{user.profile?.name || "User"}</span>
              <span className="text-[10px] text-gray-400 capitalize">{user.role}</span>
            </div>
          </Link>

          <button 
            onClick={handleLogout}
            className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <div className="lg:hidden glass border-b border-white/5 px-4 py-3 flex flex-col gap-1 z-40 sticky top-[65px] shadow-xl animate-slideDown">
          {navLinks.map(link => (
            <Link
              key={link.to}
              to={link.to}
              className={mobileLinkClass(link.to)}
              onClick={() => setMobileOpen(false)}
            >
              {link.icon}
              {link.label}
            </Link>
          ))}
          <div className="border-t border-white/5 mt-2 pt-2">
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm text-red-400 hover:bg-red-500/10 w-full"
            >
              <LogOut className="w-4 h-4" />
              Log Out
            </button>
          </div>
        </div>
      )}
    </>
  );
}
