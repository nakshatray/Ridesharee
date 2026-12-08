import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Car, Search, MapPin, Shield, Send, Star, Navigation, CheckCircle,
  List, X, User, MessageSquare, TrendingUp, Award, AlertTriangle,
  Clock, ChevronDown, ChevronUp, Zap, Phone, Info
} from "lucide-react";
import axios from "axios";
import MapWrapper from "../components/MapWrapper";
import PlacesAutocomplete from "../components/PlacesAutocomplete";

// ─── Custom Confirm Modal (replaces window.confirm / window.alert) ────────────
const ConfirmModal = ({ isOpen, title, message, confirmLabel = "OK", cancelLabel = "Cancel",
  confirmVariant = "primary", onConfirm, onCancel, isAlert = false }) => {
  if (!isOpen) return null;
  const variants = {
    primary:  "bg-indigo-600 hover:bg-indigo-700 text-white",
    danger:   "bg-red-600 hover:bg-red-700 text-white",
    warning:  "bg-amber-500 hover:bg-amber-400 text-black",
    success:  "bg-emerald-600 hover:bg-emerald-700 text-white",
  };
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[10000] p-4" onClick={isAlert ? onCancel : undefined}>
      <div className="glass-card rounded-3xl p-6 border border-white/15 max-w-sm w-full flex flex-col gap-4 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex flex-col gap-2">
          <h3 className="font-extrabold text-lg text-white">{title}</h3>
          <p className="text-sm text-gray-300 leading-relaxed">{message}</p>
        </div>
        <div className={`flex gap-3 ${isAlert ? "" : ""}`}>
          {!isAlert && (
            <button onClick={onCancel} className="flex-1 bg-white/5 border border-white/10 text-white font-bold py-2.5 rounded-xl text-sm hover:bg-white/10 transition-all">
              {cancelLabel}
            </button>
          )}
          <button onClick={onConfirm} className={`flex-1 font-extrabold py-2.5 rounded-xl text-sm shadow-md transition-all ${variants[confirmVariant] || variants.primary}`}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

const API = "http://localhost:9000";

// Hyderabad default coordinates (fallback when geolocation denied)
const HYDERABAD = { lat: 17.3850, lng: 78.4867 };

// ─── Status Config ────────────────────────────────────────────────────────────
const STATUS_STEPS = [
  { key: "offered",   label: "Published",   icon: "📢" },
  { key: "pending",   label: "Pending",     icon: "⏳" },
  { key: "accepted",  label: "Confirmed",   icon: "✅" },
  { key: "active",    label: "Started",     icon: "🚗" },
  { key: "completed", label: "Completed",   icon: "🏁" },
];
const STATUS_ORDER = { offered: 0, matching: 0, pending: 1, accepted: 2, active: 3, completed: 4, cancelled: -1, rejected: -1 };
const STATUS_COLORS = {
  offered:   "bg-amber-500/20 text-amber-400 border-amber-500/30",
  matching:  "bg-blue-500/20 text-blue-400 border-blue-500/30",
  pending:   "bg-orange-500/20 text-orange-400 border-orange-500/30",
  accepted:  "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
  active:    "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  completed: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  cancelled: "bg-red-500/20 text-red-400 border-red-500/30",
  rejected:  "bg-red-500/20 text-red-400 border-red-500/30",
};

const VEHICLE_TYPES = ["Car", "Bike", "Scooty", "Electric Vehicle", "Auto Rickshaw", "Minivan", "SUV"];

// Vehicle emoji map — used for animated marker on route
const VEHICLE_EMOJI = {
  "Car": "🚗",
  "Bike": "🏍️",
  "Scooty": "🛵",
  "Electric Vehicle": "⚡🚗",
  "Auto Rickshaw": "🛺",
  "Minivan": "🚐",
  "SUV": "🚙",
};

// Quick chat messages
const QUICK_MSGS = [
  { label: "🚶 I'm Reaching", text: "I'm on my way to the pickup point." },
  { label: "⏱️ Wait 5 Mins",  text: "Please wait 5 minutes, I'm close." },
  { label: "📍 At Pickup",    text: "I have reached the pickup point!" },
  { label: "👍 On the way",   text: "Great! We're heading to the destination." },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const Avatar = ({ name = "", photoUrl = "", size = "md" }) => {
  const s = { sm: "w-8 h-8 text-sm", md: "w-11 h-11 text-base", lg: "w-16 h-16 text-2xl" }[size] || "w-11 h-11";
  return photoUrl
    ? <img src={photoUrl} alt={name} className={`${s} rounded-xl object-cover border border-white/10 flex-shrink-0`} />
    : <div className={`${s} rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/20 text-indigo-300 flex items-center justify-center font-extrabold flex-shrink-0`}>{name?.charAt(0)?.toUpperCase() || "?"}</div>;
};

const StarRow = ({ rating = 0 }) => (
  <span className="flex items-center gap-0.5">
    {[1,2,3,4,5].map(i => <span key={i} className={`text-xs ${i <= Math.round(rating) ? "text-yellow-400" : "text-gray-600"}`}>★</span>)}
    <span className="text-[10px] text-gray-400 ml-1">{Number(rating).toFixed(1)}</span>
  </span>
);

const Badge = ({ score = 0 }) => score >= 80 ? (
  <span className="inline-flex items-center gap-0.5 bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[8px] font-extrabold px-1.5 py-0.5 rounded-full">
    <Shield className="w-2.5 h-2.5" /> Verified
  </span>
) : null;

const StatusPill = ({ status }) => (
  <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border capitalize ${STATUS_COLORS[status] || "bg-white/10 text-white border-white/20"}`}>
    {status}
  </span>
);

const getDayOfWeek = (dateStr) => {
  if (!dateStr) return "";
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { weekday: "long" });
};

// ─── Status Stepper ───────────────────────────────────────────────────────────
const StatusStepper = ({ status }) => {
  const idx = STATUS_ORDER[status] ?? -1;
  if (idx < 0) return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${STATUS_COLORS[status]}`}>
      <X className="w-4 h-4" /><span className="text-xs font-bold capitalize">{status}</span>
    </div>
  );
  return (
    <div className="flex items-center w-full overflow-x-auto pb-1 gap-0">
      {STATUS_STEPS.map((step, i) => {
        const active = i === idx, done = i < idx;
        return (
          <React.Fragment key={step.key}>
            <div className={`flex flex-col items-center gap-0.5 flex-shrink-0 ${active ? "opacity-100" : done ? "opacity-70" : "opacity-25"}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border-2 ${active ? "border-indigo-400 bg-indigo-500/20 scale-110" : done ? "border-emerald-500 bg-emerald-500/20" : "border-white/10 bg-white/5"}`}>
                {done ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <span>{step.icon}</span>}
              </div>
              <span className={`text-[8px] font-bold whitespace-nowrap ${active ? "text-indigo-300" : done ? "text-emerald-400" : "text-gray-600"}`}>{step.label}</span>
            </div>
            {i < STATUS_STEPS.length - 1 && <div className={`h-0.5 flex-1 min-w-[8px] mx-0.5 ${i < idx ? "bg-emerald-500/60" : "bg-white/10"}`} />}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
export default function RideShare() {
  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  const [view, setView] = useState("main");
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  // Location
  const [source, setSource] = useState({ name: "", lat: null, lng: null });
  const [dest, setDest] = useState({ name: "", lat: null, lng: null });

  // Geolocation
  const [userGeoLoc, setUserGeoLoc] = useState(HYDERABAD);
  const [geoLoading, setGeoLoading] = useState(false);

  // Offer form (DL & RC removed – moved to Profile)
  const [rideDate, setRideDate] = useState(new Date().toISOString().split("T")[0]);
  const [rideTime, setRideTime] = useState("08:30");
  const [vehicleType, setVehicleType] = useState("Car");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [vehicleName, setVehicleName] = useState("");
  const [vehicleColor, setVehicleColor] = useState("");
  const [seats, setSeats] = useState(3);
  const [pricePerSeat, setPricePerSeat] = useState(0);
  const [rideNotes, setRideNotes] = useState("");

  // Data
  const [matchedRides, setMatchedRides] = useState([]);
  const [allAvailableRides, setAllAvailableRides] = useState([]);
  const [availableLoading, setAvailableLoading] = useState(false);
  const [activeRide, setActiveRide] = useState(null);
  const [currentDriverRide, setCurrentDriverRide] = useState(null); // existing active published ride
  const [requests, setRequests] = useState([]);
  const [myRides, setMyRides] = useState([]);

  // Lobby / chat
  const [otpInput, setOtpInput] = useState("");
  const [individualOtps, setIndividualOtps] = useState({}); // req.id -> otp string
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatOpen, setChatOpen] = useState(true);
  const [driverLoc, setDriverLoc] = useState(null);
  const [passLoc, setPassLoc] = useState(null);
  const [rideRouteGeometry, setRideRouteGeometry] = useState([]);
  // Animated vehicle emoji position along the route
  const [vehicleAnimPos, setVehicleAnimPos] = useState(null);  // { lat, lng }
  const [rideCompleted, setRideCompleted] = useState(false);
  const chatEndRef = useRef(null);

  // Modals
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [ratingVal, setRatingVal] = useState(5);
  const [ratingComment, setRatingComment] = useState("");
  const [showReviewsModal, setShowReviewsModal] = useState(false);
  const [activeReviewsList, setActiveReviewsList] = useState([]);
  const [activeReviewsUser, setActiveReviewsUser] = useState("");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activeProfileRide, setActiveProfileRide] = useState(null);

  // Custom confirm/alert modal (replaces window.confirm and window.alert)
  const [confirmModal, setConfirmModal] = useState({ isOpen: false });
  const showConfirm = (opts) => new Promise(resolve => {
    setConfirmModal({ isOpen: true, ...opts,
      onConfirm: () => { setConfirmModal({ isOpen: false }); resolve(true); },
      onCancel:  () => { setConfirmModal({ isOpen: false }); resolve(false); },
    });
  });
  const showAlert = (title, message, variant = "primary") => new Promise(resolve => {
    setConfirmModal({ isOpen: true, title, message, isAlert: true,
      confirmLabel: "OK", confirmVariant: variant,
      onConfirm: () => { setConfirmModal({ isOpen: false }); resolve(); },
      onCancel:  () => { setConfirmModal({ isOpen: false }); resolve(); },
    });
  });

  // My Rides tabs
  const [myRidesRole, setMyRidesRole] = useState("driver");
  const [driverTab, setDriverTab] = useState("published");
  const [passengerTab, setPassengerTab] = useState("pending");

  const wsChatRef = useRef(null);
  const requestPollRef = useRef(null);
  const passengerPollRef = useRef(null);
  const watchIdRef = useRef(null);
  const [simulationMode, setSimulationMode] = useState(true);

  // ── Geolocation on mount ──────────────────────────────────────────────────
  useEffect(() => {
    setGeoLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          setUserGeoLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setGeoLoading(false);
        },
        () => { setUserGeoLoc(HYDERABAD); setGeoLoading(false); },
        { timeout: 5000, maximumAge: 60000 }
      );
    } else {
      setUserGeoLoc(HYDERABAD);
      setGeoLoading(false);
    }
  }, []);

  // ── Load user + check for existing active ride ────────────────────────────
  useEffect(() => {
    if (!token) return;
    axios.get(`${API}/api/auth/me`, { headers })
      .then(r => {
        setUser(r.data);
        // Immediately check for existing driver ride
        return axios.get(`${API}/api/rideshare/my-rides`, { headers });
      })
      .then(r => {
        setMyRides(r.data);
        checkCurrentDriverRide(r.data);
      })
      .catch(e => console.log(e));
  }, [token]);

  // Scroll chat to bottom
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatMessages]);

  // Cleanup polling
  useEffect(() => () => {
    if (requestPollRef.current) clearInterval(requestPollRef.current);
    if (passengerPollRef.current) clearInterval(passengerPollRef.current);
  }, []);

  // ── Check if driver has active/pending ride ───────────────────────────────
  const checkCurrentDriverRide = (rides) => {
    if (!user && !rides) return;
    const activeStatuses = ["offered", "matching", "accepted", "active"];
    const existing = rides.find(r => user ? r.driver_id === user.id : false && activeStatuses.includes(r.status));
    setCurrentDriverRide(existing || null);
  };

  // Re-check after user loads
  useEffect(() => {
    if (user && myRides.length > 0) {
      const activeStatuses = ["offered", "matching", "accepted", "active"];
      const existing = myRides.find(r => r.driver_id === user.id && activeStatuses.includes(r.status));
      setCurrentDriverRide(existing || null);
    }
  }, [user, myRides]);

  // ── Validate locations ────────────────────────────────────────────────────
  const validateLocations = () => {
    if (!source.lat || !source.lng) { setError("Please select a valid pickup location from the suggestions."); return false; }
    if (!dest.lat || !dest.lng) { setError("Please select a valid destination from the suggestions."); return false; }
    if (source.lat === dest.lat && source.lng === dest.lng) { setError("Source and destination cannot be the same."); return false; }
    return true;
  };

  // ── Fetch All Available Rides (other users) ──────────────────────────────
  const fetchAllAvailableRides = async () => {
    setAvailableLoading(true);
    try {
      const res = await axios.get(`${API}/api/rideshare/available`, { headers });
      setAllAvailableRides(res.data);
    } catch (err) {
      console.log("Failed to load available rides:", err);
    } finally {
      setAvailableLoading(false);
    }
  };

  // Auto-fetch all available rides when entering the Find Ride view
  useEffect(() => {
    if (view === "find") {
      fetchAllAvailableRides();
    }
  }, [view]);


  // ── Offer Ride ────────────────────────────────────────────────────────────
  const handleOfferRide = async (e) => {
    e.preventDefault();
    setError("");
    if (!validateLocations()) return;
    try {
      const res = await axios.post(`${API}/api/rideshare/offer`, {
        source_name: source.name, source_lat: source.lat, source_lng: source.lng,
        dest_name: dest.name, dest_lat: dest.lat, dest_lng: dest.lng,
        ride_date: rideDate, ride_time: rideTime + ":00",
        vehicle_type: vehicleType, vehicle_number: vehicleNumber,
        vehicle_name: vehicleName || null, vehicle_color: vehicleColor || null,
        vehicle_license: null, vehicle_rc: null,
        total_seats: seats, price_per_seat: parseFloat(pricePerSeat) || 0,
        notes: rideNotes || null
      }, { headers });
      setActiveRide(res.data);
      setCurrentDriverRide(res.data);
      setDriverLoc({ lat: source.lat, lng: source.lng });
      setPassLoc({ lat: source.lat, lng: source.lng });
      if (res.data.route_geometry) {
        try {
          const geo = JSON.parse(res.data.route_geometry);
          if (Array.isArray(geo) && geo.length > 1) setRideRouteGeometry(geo);
        } catch (_) {}
      }
      setView("lobby");
      pollRideRequests(res.data.id);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to publish ride.");
    }
  };

  // ── Find Rides (no time filter) ───────────────────────────────────────────
  const handleFindRides = async (e) => {
    e.preventDefault();
    setError("");
    if (!validateLocations()) return;
    try {
      const res = await axios.post(`${API}/api/rideshare/find`, {
        source_lat: source.lat, source_lng: source.lng,
        dest_lat: dest.lat, dest_lng: dest.lng
        // No preferred_time — match purely on route
      }, { headers });
      setMatchedRides(res.data);
      if (res.data.length === 0) setError("No matching rides found for this route. Try adjusting your locations.");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to search rides.");
    }
  };

  // ── My Rides fetch ────────────────────────────────────────────────────────
  const fetchMyRides = async () => {
    try {
      const res = await axios.get(`${API}/api/rideshare/my-rides`, { headers });
      setMyRides(res.data);
      if (user) {
        const activeStatuses = ["offered", "matching", "accepted", "active"];
        const existing = res.data.find(r => r.driver_id === user.id && activeStatuses.includes(r.status));
        setCurrentDriverRide(existing || null);
      }
    } catch (err) { console.log(err); }
  };

  // ── Request ride ──────────────────────────────────────────────────────────
  const handleJoinRide = async (rideId) => {
    try {
      await axios.post(`${API}/api/rideshare/ride/${rideId}/request`, {}, { headers });
      await showAlert("Request Sent!", "✅ Your ride request has been sent. The driver will review your profile and you'll receive a confirmation email with your boarding code when accepted.", "success");
      setMatchedRides([]);
      setShowProfileModal(false);
      setView("myrides");
      setMyRidesRole("passenger");
      setPassengerTab("pending");
      fetchMyRides();
    } catch (err) {
      await showAlert("Request Failed", err.response?.data?.detail || "Request failed. You may have already requested this ride.", "danger");
    }
  };

  // ── Cancel Ride ───────────────────────────────────────────────────────────
  const handleCancelRide = async (rideId) => {
    const ok = await showConfirm({
      title: "Cancel Ride?",
      message: "This will cancel your published ride. All pending passengers will be notified by email.",
      confirmLabel: "Yes, Cancel Ride",
      cancelLabel: "Keep Ride",
      confirmVariant: "danger",
    });
    if (!ok) return;
    try {
      const res = await axios.delete(`${API}/api/rideshare/ride/${rideId}`, { headers });
      await showAlert("Ride Cancelled", `✅ ${res.data.message}`, "success");
      setCurrentDriverRide(null);
      if (activeRide?.id === rideId) { setActiveRide(null); setView("main"); }
      fetchMyRides();
    } catch (err) {
      await showAlert("Error", err.response?.data?.detail || "Failed to cancel ride. Please try again.", "danger");
    }
  };

  // ── Poll Requests (driver) ────────────────────────────────────────────────
  const pollRideRequests = useCallback((rideId) => {
    if (requestPollRef.current) clearInterval(requestPollRef.current);
    const doFetch = () => axios.get(`${API}/api/rideshare/ride/${rideId}/requests`, { headers })
      .then(r => setRequests(r.data)).catch(console.log);
    doFetch();
    requestPollRef.current = setInterval(doFetch, 5000);
  }, [token]);

  // ── Poll Passenger Status ─────────────────────────────────────────────────
  const pollPassengerStatus = useCallback((rideId) => {
    if (passengerPollRef.current) clearInterval(passengerPollRef.current);
    const doFetch = () => {
      axios.get(`${API}/api/rideshare/my-rides`, { headers })
        .then(r => {
          const ride = r.data.find(rd => rd.id === rideId);
          if (ride) {
            setActiveRide(ride);
            if (ride.status === "completed") { 
              clearInterval(passengerPollRef.current); 
              setShowRating(true); 
            }
          }
        }).catch(console.log);

      axios.get(`${API}/api/rideshare/public/ride/${rideId}`)
        .then(r => {
          if (r.data.driver_latitude && r.data.driver_longitude) {
            setDriverLoc({ lat: r.data.driver_latitude, lng: r.data.driver_longitude });
          }
        }).catch(console.log);
    };
    doFetch();
    passengerPollRef.current = setInterval(doFetch, 5000);
  }, [token]);

  // ── Accept / Reject ───────────────────────────────────────────────────────
  const handleAcceptRequest = async (reqId) => {
    try {
      await axios.post(`${API}/api/rideshare/request/${reqId}/accept`, {}, { headers });
      if (activeRide) {
        pollRideRequests(activeRide.id);
        const r = await axios.get(`${API}/api/rideshare/my-rides`, { headers });
        const updated = r.data.find(rd => rd.id === activeRide.id);
        if (updated) setActiveRide(updated);
      }
    } catch (err) { await showAlert("Action Failed", err.response?.data?.detail || "Failed to accept.", "danger"); }
  };

  const handleRejectRequest = async (reqId) => {
    try {
      await axios.post(`${API}/api/rideshare/request/${reqId}/reject`, {}, { headers });
      if (activeRide) pollRideRequests(activeRide.id);
    } catch (err) { await showAlert("Action Failed", err.response?.data?.detail || "Failed to reject.", "danger"); }
  };

  // ── Tracking Consent ──────────────────────────────────────────────────────
  const handleTrackingConsent = async (share) => {
    setShowTrackingModal(false);
    if (!activeRide) return;
    try {
      const isDriver = user?.id === activeRide.driver_id;
      const res = await axios.post(`${API}/api/rideshare/ride/${activeRide.id}/tracking-consent`,
        { share_tracking: share, role: isDriver ? "driver" : "passenger" }, { headers });
      if (share) await showAlert("✅ Live Tracking Shared", res.data.message || "Your emergency contacts will receive your live location.", "success");
    } catch (err) { console.log(err); }
  };

  const handleVerifyPassengerOtp = async (reqId, otpCode) => {
    if (!activeRide) return;
    try {
      await axios.post(`${API}/api/rideshare/ride/${activeRide.id}/start?otp_code=${otpCode}`, {}, { headers });
      await showAlert("✅ Passenger Boarded", "Passenger verified and checked in successfully.", "success");
      setIndividualOtps(prev => ({ ...prev, [reqId]: "" }));
      pollRideRequests(activeRide.id);
      const r = await axios.get(`${API}/api/rideshare/my-rides`, { headers });
      const updated = r.data.find(rd => rd.id === activeRide.id);
      if (updated) setActiveRide(updated);
    } catch (err) {
      await showAlert("Invalid Code", err.response?.data?.detail || "Invalid code.", "danger");
    }
  };

  // ── WebSocket Chat ────────────────────────────────────────────────────────
  useEffect(() => {
    const chatEnabled = activeRide && user && ["accepted", "active", "completed"].includes(activeRide.status);
    if (view === "lobby" && chatEnabled) {
      // Fetch chat history first
      const fetchChatHistory = async () => {
        try {
          const res = await axios.get(`${API}/api/rideshare/ride/${activeRide.id}/chat`, { headers });
          setChatMessages(res.data);
        } catch (err) {
          console.error("Failed to fetch chat history:", err);
        }
      };
      fetchChatHistory();

      const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsHost = window.location.hostname === "localhost" ? "127.0.0.1" : window.location.hostname;
      const wsPort = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.match(/^\d+\.\d+\.\d+\.\d+$/)) ? ':9000' : '';
      const ws = new WebSocket(`${wsProtocol}//${wsHost}${wsPort}/ws/chat/${activeRide.id}/${user.id}`);
      ws.onmessage = e => {
        const payload = JSON.parse(e.data);
        if (payload.type === "chat_message") {
          setChatMessages(prev => {
            if (prev.some(m => m.id === payload.id)) return prev;
            return [...prev, payload];
          });
        }
      };
      wsChatRef.current = ws;
      return () => ws.close();
    }
  }, [view, activeRide?.id, activeRide?.status, user?.id]);

  // ── Send Chat ─────────────────────────────────────────────────────────────
  const handleSendChat = (text) => {
    const msg = text || chatInput;
    if (!msg.trim() || !wsChatRef.current) return;
    wsChatRef.current.send(JSON.stringify({ message_text: msg, message_type: "text" }));
    if (!text) setChatInput("");
  };

  const handleShareLocation = () => {
    if (!wsChatRef.current || !passLoc) return;
    wsChatRef.current.send(JSON.stringify({
      message_text: `📍 My current location: ${passLoc.lat.toFixed(5)}, ${passLoc.lng.toFixed(5)}`,
      message_type: "location", latitude: passLoc.lat, longitude: passLoc.lng
    }));
  };

  // ── GPS Simulation & Real GPS Watcher ──────────────────────────────────────
  useEffect(() => {
    const isDriver = user && activeRide && user.id === activeRide.driver_id;
    const startLat = activeRide?.source_lat || source.lat;
    const startLng = activeRide?.source_lng || source.lng;
    const endLat = activeRide?.dest_lat || dest.lat;
    const endLng = activeRide?.dest_lng || dest.lng;

    if (isDriver && activeRide?.status === "active") {
      // Reset completed flag when ride becomes active
      setRideCompleted(false);
      if (simulationMode) {
        // Use actual route geometry for animation if available, else linear interpolation
        const routePoints = rideRouteGeometry.length > 1 ? rideRouteGeometry : (
          startLat && endLat ? [[startLat, startLng], [endLat, endLng]] : []
        );
        if (routePoints.length > 1) {
          let step = 0;
          const totalSteps = Math.min(routePoints.length - 1, 20); // up to 20 steps along route
          const iv = setInterval(() => {
            if (step < totalSteps) {
              step++;
              // Interpolate along actual route geometry
              const idx = Math.floor((step / totalSteps) * (routePoints.length - 1));
              const pt = routePoints[idx];
              const lat = pt[0], lng = pt[1];
              setDriverLoc({ lat, lng });
              setVehicleAnimPos({ lat, lng });
              
              axios.post(`${API}/api/rideshare/ride/${activeRide.id}/location`, {
                latitude: lat,
                longitude: lng,
                speed: 11.1,
                heading: 180.0,
                battery: Math.max(10, 92 - step)
              }, { headers })
                .then(res => { 
                  if (res.data.status === "warning") {
                    showAlert("⚠️ Safety Alert", "Route Deviation Detected! Safety Guardian has been notified.", "warning"); 
                  } 
                })
                .catch(console.log);
            } else {
              // Arrived at destination
              const lastPt = routePoints[routePoints.length - 1];
              setVehicleAnimPos({ lat: lastPt[0], lng: lastPt[1] });
              setRideCompleted(true);
              clearInterval(iv);
            }
          }, 5000);
          return () => clearInterval(iv);
        }
      } else {
        // Real GPS Tracking Mode
        if (navigator.geolocation) {
          watchIdRef.current = navigator.geolocation.watchPosition(
            async (pos) => {
              const lat = pos.coords.latitude;
              const lng = pos.coords.longitude;
              const speed = pos.coords.speed;
              const heading = pos.coords.heading;
              setDriverLoc({ lat, lng });
              setVehicleAnimPos({ lat, lng });
              
              let battery = null;
              if (navigator.getBattery) {
                try {
                  const batt = await navigator.getBattery();
                  battery = batt.level * 100;
                } catch (e) {}
              }
              
              axios.post(`${API}/api/rideshare/ride/${activeRide.id}/location`, {
                latitude: lat,
                longitude: lng,
                speed: speed,
                heading: heading,
                battery: battery
              }, { headers })
                .then(res => { 
                  if (res.data.status === "warning") {
                    showAlert("⚠️ Safety Alert", "Route Deviation Detected! Safety Guardian has been notified.", "warning"); 
                  } 
                })
                .catch(console.log);
            },
            (err) => console.log("Real GPS tracking error:", err),
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
          );
          return () => {
            if (watchIdRef.current) {
              navigator.geolocation.clearWatch(watchIdRef.current);
              watchIdRef.current = null;
            }
          };
        } else {
          showAlert("GPS Error", "Real GPS tracking is not supported by your browser.", "danger");
        }
      }
    }
  }, [activeRide?.status, activeRide?.id, user?.id, simulationMode]);

  // ── Start Ride ────────────────────────────────────────────────────────────
  const handleStartRide = async () => {
    if (!otpInput) { await showAlert("Code Required", "Enter the passenger's 6-digit verification code before starting.", "warning"); return; }
    try {
      await axios.post(`${API}/api/rideshare/ride/${activeRide.id}/start?otp_code=${otpInput}`, {}, { headers });
      setActiveRide({ ...activeRide, status: "active" });
      setOtpInput(""); setShowTrackingModal(true);
    } catch (err) { await showAlert("Invalid Code", err.response?.data?.detail || "Invalid code. Ask the passenger to share their boarding code.", "danger"); }
  };

  // ── Complete Ride ─────────────────────────────────────────────────────────
  const handleCompleteRide = async () => {
    const ok = await showConfirm({ title: "Complete Ride?", message: "Mark this ride as completed? Both you and the passenger will be prompted to rate each other.", confirmLabel: "Yes, Complete", confirmVariant: "success" });
    if (!ok) return;
    try {
      await axios.post(`${API}/api/rideshare/ride/${activeRide.id}/complete`, {}, { headers });
      setActiveRide({ ...activeRide, status: "completed" });
      setCurrentDriverRide(null);
      setShowRating(true);
    } catch (err) { await showAlert("Error", err.response?.data?.detail || "Error completing ride.", "danger"); }
  };

  // ── Submit Rating ─────────────────────────────────────────────────────────
  const handleSubmitRating = async () => {
    try {
      await axios.post(`${API}/api/rideshare/ride/${activeRide.id}/rate`,
        { rating_val: ratingVal, comment: ratingComment }, { headers });
      await showAlert("⭐ Rating Submitted", "Thank you for your feedback! It helps build trust in the community.", "success");
      setShowRating(false); setRatingVal(5); setRatingComment("");
      exitLobby();
    } catch (err) { console.log(err); }
  };

  // ── SOS ───────────────────────────────────────────────────────────────────
  const handleTriggerSOS = async () => {
    const ok = await showConfirm({
      title: "🚨 Trigger SOS Alert?",
      message: "This will immediately notify all your emergency contacts with your current location. Only use in a genuine emergency.",
      confirmLabel: "Send SOS Now",
      cancelLabel: "Cancel",
      confirmVariant: "danger",
    });
    if (!ok) return;
    try {
      const res = await axios.post(`${API}/api/rideshare/ride/${activeRide.id}/sos`, {}, { headers });
      if (res.data.status === "sos_active")
        await showAlert("🚨 SOS Alert Sent", "Emergency contacts have been notified with your location. Stay safe — help is on the way.", "danger");
    } catch (err) { console.log(err); }
  };

  // ── Exit Lobby ─────────────────────────────────────────────────────────────
  const exitLobby = () => {
    setView("main");
    setActiveRide(null);
    setChatMessages([]);
    setDriverLoc(null);
    setPassLoc(null);
    setRideRouteGeometry([]);
    setVehicleAnimPos(null);
    setRideCompleted(false);
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  // ── Open Lobby ────────────────────────────────────────────────────────────
  const openLobby = (ride) => {
    setActiveRide(ride); setChatMessages([]); setView("lobby");
    
    // Extract and set route geometry if present
    if (ride.route_geometry) {
      try {
        const geo = typeof ride.route_geometry === 'string' ? JSON.parse(ride.route_geometry) : ride.route_geometry;
        if (Array.isArray(geo) && geo.length > 1) {
          setRideRouteGeometry(geo);
        }
      } catch (_) {}
    } else {
      setRideRouteGeometry([]);
    }
    
    // Set initial marker coordinates using ride's source coordinates
    if (ride.source_lat && ride.source_lng) {
      setDriverLoc({ lat: ride.source_lat, lng: ride.source_lng });
      setPassLoc({ lat: ride.source_lat, lng: ride.source_lng });
    }

    const isDriver = user && user.id === ride.driver_id;
    if (isDriver) pollRideRequests(ride.id);
    else pollPassengerStatus(ride.id);
  };

  // ── Map Markers ───────────────────────────────────────────────────────────
  const mapMarkers = [
    ...(driverLoc ? [{ lat: driverLoc.lat, lng: driverLoc.lng, popupText: "Driver", type: "driver" }] : []),
    ...(passLoc ? [{ lat: passLoc.lat, lng: passLoc.lng, popupText: "Passenger", type: "passenger" }] : []),
  ];
  const trackingPolylines = rideRouteGeometry.length > 1
    ? [{ coords: rideRouteGeometry, color: "#3b82f6", weight: 5, dashArray: null }] : [];

  const driverRides = myRides.filter(r => user && r.driver_id === user.id);
  const passengerRides = myRides.filter(r => user && r.driver_id !== user.id);

  // ─── Ride Card (My Rides) ─────────────────────────────────────────────────
  const RideCard = ({ ride, isDriverRole }) => {
    const st = ride.status;
    return (
      <div className="glass-card rounded-2xl p-4 border flex flex-col gap-3 hover:border-white/20 transition-all">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0">
            <span className="font-extrabold text-sm text-white truncate block">{ride.source_name?.split(",")[0]} → {ride.dest_name?.split(",")[0]}</span>
            <span className="text-[10px] text-gray-400">{getDayOfWeek(ride.ride_date)}, {ride.ride_date} · {String(ride.ride_time).substring(0,5)}</span>
          </div>
          <StatusPill status={st} />
        </div>
        <div className="text-xs text-gray-400 grid grid-cols-2 gap-x-3 gap-y-1 border-y border-white/5 py-2">
          <span>Role</span><span className={`font-semibold ${isDriverRole ? "text-emerald-400" : "text-indigo-400"} text-right`}>{isDriverRole ? "🚗 Driver" : "🧑 Passenger"}</span>
          <span>Vehicle</span><span className="text-white text-right truncate">{ride.vehicle_name} · {ride.vehicle_color} · {ride.vehicle_type}</span>
          <span>Seats</span><span className="text-white text-right">{ride.available_seats}/{ride.total_seats}</span>
          {ride.price_per_seat > 0 && <><span>Price</span><span className="text-emerald-400 font-bold text-right">₹{ride.price_per_seat}/seat</span></>}
        </div>
        <div className="flex gap-2">
          {isDriverRole && (st === "offered" || st === "matching") && <>
            <button onClick={() => openLobby(ride)} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 rounded-xl transition-all">View Requests</button>
            <button onClick={() => handleCancelRide(ride.id)} className="bg-red-600/20 border border-red-500/30 hover:bg-red-600/40 text-red-400 text-xs px-3 py-2 rounded-xl" title="Cancel"><X className="w-4 h-4" /></button>
          </>}
          {(st === "accepted" || st === "active") && <button onClick={() => openLobby(ride)} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 rounded-xl transition-all">Open Lobby</button>}
          {st === "completed" && (
            <div className="flex gap-2 w-full">
              <span className="text-gray-500 text-[10px] font-bold uppercase flex items-center justify-center flex-1 bg-white/5 border border-white/5 rounded-xl py-1">✅ Completed</span>
              <button
                onClick={() => {
                  openLobby(ride);
                  setShowRating(true);
                }}
                className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white text-xs font-extrabold py-2 rounded-xl transition-all shadow-lg shadow-yellow-600/10"
              >
                ⭐ Rate Commuter
              </button>
            </div>
          )}
          {(st === "cancelled" || st === "rejected") && <span className="w-full text-center text-red-500/60 text-[10px] font-bold uppercase py-1">❌ {st}</span>}
          {st === "pending" && <span className="w-full text-center text-orange-400 text-[10px] font-bold uppercase py-1">⏳ Awaiting Driver Approval</span>}
        </div>
      </div>
    );
  };

  const EmptyState = ({ msg = "No rides here yet." }) => (
    <div className="glass-card rounded-3xl p-10 border flex flex-col items-center text-center text-gray-400 gap-3">
      <Car className="w-12 h-12 text-gray-600" />
      <span className="font-semibold text-sm">{msg}</span>
    </div>
  );

  const RideGrid = ({ rides, isDriverRole }) => rides.length === 0
    ? <EmptyState />
    : <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 animate-fadeInUp">{rides.map(r => <RideCard key={r.id} ride={r} isDriverRole={isDriverRole} />)}</div>;

  // ── Shared Ride Search Card (used in Find Ride view) ─────────────────────
  const RideSearchCard = ({ ride, showScore, onProfile, onReviews, onRequest }) => (
    <div className="glass-card rounded-2xl p-4 border flex flex-col gap-3 hover:border-white/20 transition-all">
      {/* Driver Header */}
      <div className="flex items-start gap-3">
        <Avatar name={ride.driver_name} photoUrl={ride.driver_photo_url} size="md" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-extrabold text-sm text-white">{ride.driver_name}</span>
            <Badge score={ride.driver_trust_score} />
          </div>
          <StarRow rating={ride.driver_rating} />
          <span className="text-[10px] text-gray-400">{ride.driver_trips_completed || 0} trips completed</span>
        </div>
        {showScore && ride.match_score != null ? (
          <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-extrabold px-2 py-0.5 rounded-full flex-shrink-0">
            ✅ {ride.match_score}% Match
          </span>
        ) : (
          <span className="bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-[10px] font-extrabold px-2 py-0.5 rounded-full flex-shrink-0">
            🚗 Available
          </span>
        )}
      </div>

      {/* Ride Info Grid */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-gray-400 bg-white/3 border border-white/5 rounded-xl p-2.5">
        <span>Vehicle</span><span className="text-white font-medium text-right">{ride.vehicle_color} {ride.vehicle_name}</span>
        <span>Type</span><span className="text-white font-medium text-right">{ride.vehicle_type}</span>
        <span>From</span><span className="text-white font-medium text-right truncate">{ride.source_name?.split(",")[0]}</span>
        <span>To</span><span className="text-white font-medium text-right truncate">{ride.dest_name?.split(",")[0]}</span>
        <span>Day &amp; Date</span><span className="text-white font-medium text-right">{getDayOfWeek(ride.ride_date)}, {ride.ride_date}</span>
        <span>Time</span><span className="text-white font-medium text-right">{String(ride.ride_time).substring(0,5)}</span>
        <span>Seats Left</span><span className="text-white font-medium text-right">{ride.available_seats} of {ride.total_seats}</span>
        {ride.price_per_seat > 0 && <><span>Price</span><span className="text-emerald-400 font-bold text-right">₹{ride.price_per_seat}/seat</span></>}
        {ride.notes && <><span>Notes</span><span className="text-indigo-300 text-right italic truncate">{ride.notes}</span></>}
      </div>

      {/* Actions */}
      <div className="grid grid-cols-3 gap-2">
        <button onClick={onProfile} className="flex items-center justify-center gap-1 bg-white/5 border border-white/10 hover:bg-white/10 text-white text-[10px] font-bold py-2 rounded-lg transition-all">
          <User className="w-3 h-3" /> Profile
        </button>
        <button onClick={onReviews} className="flex items-center justify-center gap-1 bg-white/5 border border-white/10 hover:bg-white/10 text-white text-[10px] font-bold py-2 rounded-lg transition-all">
          <Star className="w-3 h-3" /> Reviews
        </button>
        <button onClick={onRequest} className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-[10px] font-extrabold py-2 rounded-lg shadow-md transition-all">
          Request
        </button>
      </div>
    </div>
  );



  // ──────────────────────────────────────────────────────────────────────────
  return (
    <div className="flex-1 px-4 md:px-6 py-8 flex flex-col gap-6 max-w-7xl mx-auto w-full relative">
      <div className="aurora-container pointer-events-none">
        <div className="aurora-orb aurora-indigo" style={{ opacity: 0.04 }} />
        <div className="aurora-orb aurora-emerald" style={{ opacity: 0.04 }} />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">RideShare AI</h1>
          <p className="text-gray-400 text-sm mt-1">Safe, verified carpooling · Real-time GPS · AI route matching.</p>
        </div>
        {view !== "main" && (
          <button onClick={() => { setView("main"); setError(""); setMatchedRides([]); }}
            className="text-xs text-gray-400 hover:text-white border border-white/10 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition-all">
            ← Home
          </button>
        )}
      </div>

      {/* ── MAIN VIEW ─────────────────────────────────────────────────────── */}
      {view === "main" && (
        <div className="flex flex-col gap-6">
          {/* Active Ride Banner (shown if driver has a published ride) */}
          {currentDriverRide && (
            <div className="glass-card rounded-2xl p-4 border border-amber-500/30 bg-amber-500/5 flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center flex-shrink-0">
                  <Car className="w-5 h-5 text-amber-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold text-white">Active Ride</span>
                    <StatusPill status={currentDriverRide.status} />
                  </div>
                  <span className="text-xs text-gray-400 truncate block">
                    {currentDriverRide.source_name?.split(",")[0]} → {currentDriverRide.dest_name?.split(",")[0]}
                    &nbsp;·&nbsp;{getDayOfWeek(currentDriverRide.ride_date)}, {String(currentDriverRide.ride_time).substring(0,5)}
                  </span>
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => openLobby(currentDriverRide)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all">
                  Open Lobby
                </button>
                <button onClick={() => handleCancelRide(currentDriverRide.id)}
                  className="bg-red-600/20 border border-red-500/30 hover:bg-red-600/30 text-red-400 text-xs font-bold px-4 py-2 rounded-xl transition-all">
                  Cancel Ride
                </button>
              </div>
            </div>
          )}

          {/* 3 Nav Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Offer a Ride */}
            <div
              onClick={async () => {
                if (currentDriverRide) {
                  await showAlert(
                    "⚠️ Active Ride Exists",
                    `You already have an active ride (Status: ${currentDriverRide.status}). Please complete or cancel your current ride before publishing a new one.`,
                    "warning"
                  );
                  return;
                }
                setView("offer");
              }}
              className={`glass-card rounded-3xl p-7 border flex flex-col items-center text-center gap-4 transition-all ${currentDriverRide ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:scale-[1.02] hover:border-white/20"}`}
            >
              <div className={`w-16 h-16 rounded-2xl border flex items-center justify-center transition-all ${currentDriverRide ? "bg-gray-500/10 border-gray-500/20" : "bg-emerald-500/10 border-emerald-500/20"}`}>
                <Car className={`w-8 h-8 ${currentDriverRide ? "text-gray-500" : "text-emerald-400"}`} />
              </div>
              <div>
                <h3 className="font-extrabold text-xl text-white">Offer a Ride</h3>
                <p className="text-sm text-gray-400 mt-1 leading-relaxed">
                  {currentDriverRide
                    ? "Complete or cancel your current ride first."
                    : "Publish your route and share seats with verified passengers."}
                </p>
              </div>
              {currentDriverRide && (
                <span className="text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-lg font-semibold">
                  ⚠️ 1 Active Ride Already Published
                </span>
              )}
            </div>

            {/* Find a Ride */}
            <div onClick={() => setView("find")}
              className="glass-card rounded-3xl p-7 border cursor-pointer flex flex-col items-center text-center gap-4 hover:scale-[1.02] hover:border-white/20 transition-all">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <Search className="w-8 h-8 text-indigo-400" />
              </div>
              <div>
                <h3 className="font-extrabold text-xl text-white">Find a Ride</h3>
                <p className="text-sm text-gray-400 mt-1 leading-relaxed">Search AI-matched rides from verified drivers on your route.</p>
              </div>
            </div>

            {/* My Rides */}
            <div onClick={() => { setView("myrides"); fetchMyRides(); }}
              className="glass-card rounded-3xl p-7 border cursor-pointer flex flex-col items-center text-center gap-4 hover:scale-[1.02] hover:border-white/20 transition-all">
              <div className="w-16 h-16 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
                <List className="w-8 h-8 text-yellow-400" />
              </div>
              <div>
                <h3 className="font-extrabold text-xl text-white">My Rides</h3>
                <p className="text-sm text-gray-400 mt-1 leading-relaxed">View and manage all your rides as driver and passenger.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── OFFER RIDE ─────────────────────────────────────────────────────── */}
      {view === "offer" && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 glass-card rounded-3xl p-6 border flex flex-col gap-4">
            <div>
              <h3 className="font-extrabold text-lg text-white">Publish a Ride</h3>
              <p className="text-xs text-gray-400 mt-0.5">Fill details — passengers will find and request your ride.</p>
            </div>

            {/* Blocked if active ride */}
            {currentDriverRide ? (
              <div className="flex flex-col items-center gap-3 py-6 text-center border border-amber-500/30 bg-amber-500/5 rounded-2xl px-4">
                <AlertTriangle className="w-10 h-10 text-amber-400" />
                <p className="text-sm font-bold text-white">You have an active ride</p>
                <p className="text-xs text-gray-400">Complete or cancel your current ride before publishing a new one.</p>
                <div className="flex gap-2 mt-1">
                  <button onClick={() => openLobby(currentDriverRide)} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl">Open Lobby</button>
                  <button onClick={() => handleCancelRide(currentDriverRide.id)} className="bg-red-600/20 border border-red-500/30 text-red-400 text-xs font-bold px-4 py-2 rounded-xl">Cancel Ride</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleOfferRide} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Pickup Location</label>
                  <PlacesAutocomplete id="src-loc" placeholder="Search pickup location..." value={source.name} onSelect={p => setSource(p)} iconColor="text-emerald-400" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Destination</label>
                  <PlacesAutocomplete id="dst-loc" placeholder="Search destination..." value={dest.name} onSelect={p => setDest(p)} iconColor="text-red-400" />
                </div>

                {/* Date & Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Date</label>
                    <input type="date" className="glass-input text-xs" value={rideDate} onChange={e => setRideDate(e.target.value)} required />
                    {rideDate && <span className="text-[10px] text-indigo-400 font-semibold pl-1">{getDayOfWeek(rideDate)}</span>}
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Time</label>
                    <input type="time" className="glass-input text-xs" value={rideTime} onChange={e => setRideTime(e.target.value)} required />
                  </div>
                </div>

                {/* Vehicle Type & Seats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Vehicle Type</label>
                    <select className="glass-input text-xs" value={vehicleType} onChange={e => setVehicleType(e.target.value)}>
                      {VEHICLE_TYPES.map(t => <option key={t} value={t} className="bg-gray-900">{t}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Available Seats</label>
                    <input type="number" min="1" max="8" className="glass-input text-xs" value={seats} onChange={e => setSeats(parseInt(e.target.value))} required />
                  </div>
                </div>

                {/* Vehicle Name & Color */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Model/Name</label>
                    <input type="text" className="glass-input text-xs" placeholder="e.g. Swift Dzire" value={vehicleName} onChange={e => setVehicleName(e.target.value)} required />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Color</label>
                    <input type="text" className="glass-input text-xs" placeholder="e.g. Pearl White" value={vehicleColor} onChange={e => setVehicleColor(e.target.value)} required />
                  </div>
                </div>

                {/* Registration No. */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Vehicle Registration No.</label>
                  <input type="text" className="glass-input text-xs" placeholder="e.g. TS-09-XY-1234" value={vehicleNumber} onChange={e => setVehicleNumber(e.target.value)} required />
                </div>

                {/* Price & Notes */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Price/Seat (₹)</label>
                    <input type="number" min="0" step="5" className="glass-input text-xs" placeholder="0 = Free" value={pricePerSeat} onChange={e => setPricePerSeat(e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Notes</label>
                    <input type="text" className="glass-input text-xs" placeholder="AC, ladies only..." value={rideNotes} onChange={e => setRideNotes(e.target.value)} />
                  </div>
                </div>

                {/* DL/RC notice */}
                <div className="flex items-start gap-2 bg-indigo-500/5 border border-indigo-500/20 rounded-xl px-3 py-2">
                  <Shield className="w-3.5 h-3.5 text-indigo-400 mt-0.5 flex-shrink-0" />
                  <span className="text-[10px] text-gray-400">DL &amp; RC Book verification is done through <strong className="text-indigo-300">My Profile → Driver Verification</strong>. Your documents are never shown to passengers.</span>
                </div>

                {error && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>}

                <div className="flex gap-2.5 pt-1">
                  <button type="button" onClick={() => { setView("main"); setError(""); }} className="flex-1 bg-white/5 border border-white/10 text-white text-xs font-bold py-3 rounded-xl hover:bg-white/10 transition-all">Cancel</button>
                  <button type="submit" className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-extrabold py-3 rounded-xl shadow-lg transition-all">🚗 Publish Ride</button>
                </div>
              </form>
            )}
          </div>

          {/* Map: center on user's current location — key forces re-mount when geolocation resolves */}
          <div className="lg:col-span-3 glass-card rounded-3xl p-3 border" style={{ height: 520 }}>
            <MapWrapper
              mapKey={`offer-${userGeoLoc.lat}-${userGeoLoc.lng}`}
              markers={[
                ...(source.lat ? [{ lat: source.lat, lng: source.lng, popupText: `📍 Pickup: ${source.name}`, type: "passenger" }] : []),
                ...(dest.lat ? [{ lat: dest.lat, lng: dest.lng, popupText: `🏁 Drop: ${dest.name}`, type: "sos" }] : []),
                ...(!source.lat && !dest.lat ? [{ lat: userGeoLoc.lat, lng: userGeoLoc.lng, popupText: "📍 Your Location", type: "passenger" }] : []),
              ]}
              polylines={
                source.lat && dest.lat
                  ? [{ coords: rideRouteGeometry.length > 1 ? rideRouteGeometry : [[source.lat, source.lng], [dest.lat, dest.lng]], color: "#6366f1", weight: 4, dashArray: rideRouteGeometry.length > 1 ? null : "2, 6" }]
                  : []
              }
              center={source.lat && dest.lat ? undefined : (source.lat ? [source.lat, source.lng] : (dest.lat ? [dest.lat, dest.lng] : [userGeoLoc.lat, userGeoLoc.lng]))}
              bounds={source.lat && dest.lat ? [[source.lat, source.lng], [dest.lat, dest.lng]] : []}
              zoom={source.lat ? undefined : 13}
            />
          </div>
        </div>
      )}

      {/* ── FIND RIDE ─────────────────────────────────────────────────────── */}
      {view === "find" && (
        <div className="flex flex-col gap-6">
          {/* Search panel */}
          <div className="glass-card rounded-3xl p-6 border flex flex-col gap-4">
            <div>
              <h3 className="font-extrabold text-lg text-white">Find Available Rides</h3>
              <p className="text-xs text-gray-400 mt-0.5">Browse all available rides below, or search by route for AI-matched results.</p>
            </div>
            <form onSubmit={handleFindRides} className="flex flex-col md:flex-row gap-3 items-end">
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Pickup Location</label>
                  <PlacesAutocomplete id="src-loc-find" placeholder="Search pickup location..." value={source.name} onSelect={p => setSource(p)} iconColor="text-emerald-400" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Destination</label>
                  <PlacesAutocomplete id="dst-loc-find" placeholder="Search destination..." value={dest.name} onSelect={p => setDest(p)} iconColor="text-red-400" />
                </div>
              </div>
              <div className="flex gap-2.5 flex-shrink-0">
                <button type="button" onClick={() => { setView("main"); setError(""); setMatchedRides([]); setAllAvailableRides([]); }} className="bg-white/5 border border-white/10 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-white/10 transition-all">← Back</button>
                <button type="submit" className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow-lg transition-all">🔍 Search by Route</button>
              </div>
            </form>
            {error && <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">{error}</p>}
          </div>

          {/* Route-matched results (shown after search) */}
          {matchedRides.length > 0 && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">🎯 Route-Matched Results ({matchedRides.length})</span>
                <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">Sorted by match %</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {matchedRides.map(ride => (
                  <RideSearchCard key={ride.id} ride={ride} showScore={true}
                    onProfile={() => { setActiveProfileRide(ride); setShowProfileModal(true); }}
                    onReviews={() => { setActiveReviewsList(ride.driver_reviews || []); setActiveReviewsUser(ride.driver_name); setShowReviewsModal(true); }}
                    onRequest={() => handleJoinRide(ride.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* All available rides */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">🚗 All Available Rides {availableLoading ? "" : `(${allAvailableRides.length})`}</span>
              <button onClick={fetchAllAvailableRides} className="text-xs text-indigo-400 hover:text-indigo-300 border border-indigo-500/20 bg-indigo-500/5 hover:bg-indigo-500/10 px-3 py-1 rounded-full transition-all">↻ Refresh</button>
            </div>

            {availableLoading ? (
              <div className="glass-card rounded-3xl p-10 border flex flex-col items-center text-center text-gray-400 gap-3">
                <div className="w-8 h-8 border-2 border-indigo-500/40 border-t-indigo-400 rounded-full animate-spin" />
                <span className="text-sm font-semibold">Loading available rides...</span>
              </div>
            ) : allAvailableRides.length === 0 ? (
              <div className="glass-card rounded-3xl p-10 border flex flex-col items-center text-center text-gray-400 gap-3">
                <Search className="w-12 h-12 text-gray-600" />
                <span className="font-semibold text-sm">No rides available right now.</span>
                <span className="text-xs">Check back later or ask a friend to publish a ride.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {allAvailableRides.map(ride => (
                  <RideSearchCard key={ride.id} ride={ride} showScore={false}
                    onProfile={() => { setActiveProfileRide(ride); setShowProfileModal(true); }}
                    onReviews={() => { setActiveReviewsList(ride.driver_reviews || []); setActiveReviewsUser(ride.driver_name); setShowReviewsModal(true); }}
                    onRequest={() => handleJoinRide(ride.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── LOBBY ─────────────────────────────────────────────────────────── */}
      {view === "lobby" && activeRide && (() => {
        const isDriver = user?.id === activeRide.driver_id;
        const st = activeRide.status;
        const chatEnabled = ["accepted", "active", "completed"].includes(st);

        return (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
            {/* ─ Left Panel: Status + Controls ─────────────────────────── */}
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div className="glass-card rounded-3xl p-5 border flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-extrabold text-lg text-white">Ride Lobby</h3>
                  <StatusPill status={st} />
                </div>

                <StatusStepper status={st} />

                {/* Route Summary */}
                <div className="bg-white/4 border border-white/5 rounded-2xl p-3 text-xs text-gray-400 grid grid-cols-2 gap-x-3 gap-y-1">
                  <span>From</span><span className="text-white font-medium text-right truncate">{activeRide.source_name?.split(",")[0]}</span>
                  <span>To</span><span className="text-white font-medium text-right truncate">{activeRide.dest_name?.split(",")[0]}</span>
                  <span>Vehicle</span><span className="text-white font-medium text-right">{activeRide.vehicle_name} · {activeRide.vehicle_color}</span>
                  <span>Reg. No.</span><span className="text-white font-medium text-right">{activeRide.vehicle_number}</span>
                  <span>Day &amp; Time</span><span className="text-white font-medium text-right">{getDayOfWeek(activeRide.ride_date)}, {String(activeRide.ride_time).substring(0,5)}</span>
                  {activeRide.price_per_seat > 0 && <><span>Price</span><span className="text-emerald-400 font-bold text-right">₹{activeRide.price_per_seat}/seat</span></>}
                  {activeRide.notes && <><span>Notes</span><span className="text-indigo-300 italic text-right truncate">{activeRide.notes}</span></>}
                </div>

                {/* OTP – when accepted */}
                {st === "accepted" && (
                  <div className="border border-indigo-500/20 bg-indigo-500/5 p-4 rounded-2xl flex flex-col gap-3">
                    <span className="font-bold text-sm text-indigo-300 flex items-center gap-1.5"><Shield className="w-4 h-4 text-indigo-400" /> Verification Code</span>
                    {isDriver ? (
                      <div className="flex flex-col gap-2">
                        <p className="text-xs text-gray-400">Enter the 6-digit code your passenger received by email.</p>
                        <div className="flex gap-2">
                          <input type="text" maxLength={6} placeholder="000000" className="glass-input text-xs py-2 flex-1 text-center font-mono tracking-[0.3em] text-lg" value={otpInput} onChange={e => setOtpInput(e.target.value)} />
                          <button onClick={handleStartRide} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl">Verify &amp; Start</button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <p className="text-xs text-gray-400 mb-2">Share this code with your driver to start the ride:</p>
                        {activeRide.otp_code ? (
                          <div className="bg-indigo-600/10 border-2 border-dashed border-indigo-500/40 rounded-2xl p-4 text-center">
                            <span className="text-4xl font-black text-white tracking-[0.4em] font-mono">{activeRide.otp_code}</span>
                            <p className="text-[10px] text-indigo-300 mt-1.5 font-semibold">Your Boarding Code</p>
                          </div>
                        ) : (
                          <p className="text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-3 py-2">🔒 Your code was sent to your email.</p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Active Controls */}
                {st === "active" && (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center gap-2.5 border border-emerald-500/20 bg-emerald-500/5 p-3 rounded-2xl">
                      <Navigation className="w-5 h-5 text-emerald-400 animate-pulse" />
                      <div>
                        <p className="text-xs font-bold text-emerald-400">Live Tracking Active</p>
                        <p className="text-[10px] text-gray-400">
                          {simulationMode ? "Simulated GPS logged every 5s." : "Hardware device GPS active."}
                        </p>
                      </div>
                    </div>

                    {isDriver && (
                      <div className="flex items-center justify-between border border-white/5 bg-white/3 px-3 py-2.5 rounded-2xl text-xs">
                        <span className="text-gray-300 font-semibold">🔧 Tracking Source</span>
                        <button 
                          onClick={() => {
                            setSimulationMode(!simulationMode);
                            showAlert("Tracking Source Swapped", `Commencing ${!simulationMode ? 'Real-time Hardware GPS' : 'Simulated Route'} tracking.`, "success");
                          }} 
                          className="bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 text-indigo-300 font-bold px-2.5 py-1.5 rounded-xl transition-all"
                        >
                          {simulationMode ? "Simulation Mode" : "Real GPS Mode"}
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={handleTriggerSOS} className="bg-red-600 hover:bg-red-700 text-white font-extrabold py-3 rounded-xl text-xs shadow-lg shadow-red-600/25 animate-pulse">🚨 SOS ALERT</button>
                      {isDriver ? (
                        <button onClick={handleCompleteRide} className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-3 rounded-xl text-xs">✅ Complete</button>
                      ) : (
                        <button onClick={() => setShowTrackingModal(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3 rounded-xl text-xs">🔒 Emergency Share</button>
                      )}
                    </div>
                  </div>
                )}

                {/* Completed */}
                {st === "completed" && !showRating && (
                  <div className="border border-yellow-500/20 bg-yellow-500/5 p-3 rounded-2xl text-center">
                    <p className="text-xs font-bold text-yellow-400">🏁 Ride Completed!</p>
                    <button onClick={() => setShowRating(true)} className="mt-2 text-xs bg-yellow-500/20 border border-yellow-500/30 text-yellow-300 px-3 py-1.5 rounded-lg hover:bg-yellow-500/30 transition-all">⭐ Rate your commuter</button>
                  </div>
                )}

                {/* Rating */}
                {showRating && (
                  <div className="border border-yellow-500/20 bg-yellow-500/5 p-4 rounded-2xl flex flex-col gap-3">
                    <span className="font-bold text-sm text-white flex items-center gap-1.5"><Star className="w-4 h-4 text-yellow-400 fill-current" />Rate Your {isDriver ? "Passenger" : "Driver"}</span>
                    <div className="flex gap-2 justify-center">{[1,2,3,4,5].map(v => <button key={v} onClick={() => setRatingVal(v)} className={`text-2xl ${ratingVal >= v ? "text-yellow-400" : "text-gray-600 hover:text-yellow-600"}`}>★</button>)}</div>
                    <input type="text" placeholder="Write a review (optional)..." className="glass-input text-xs py-2" value={ratingComment} onChange={e => setRatingComment(e.target.value)} />
                    <button onClick={handleSubmitRating} className="bg-yellow-500 hover:bg-yellow-400 text-black font-extrabold text-xs py-2.5 rounded-xl">Submit Rating</button>
                  </div>
                )}

                {/* Offered / no requests yet */}
                {isDriver && st === "offered" && requests.length === 0 && (
                  <div className="text-center py-3 text-gray-500 text-xs flex flex-col gap-1">
                    <span className="text-2xl">📢</span>
                    <span className="font-semibold">Waiting for ride requests...</span>
                    <span>Your ride is visible to all matching passengers.</span>
                  </div>
                )}

                {/* Driver Join Requests */}
                {isDriver && requests.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">Join Requests ({requests.filter(r => r.status === "pending").length} pending)</span>
                    <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto pr-1">
                      {requests.map(req => (
                        <div key={req.id} className="bg-white/5 border border-white/5 rounded-2xl p-3 flex flex-col gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <Avatar name={req.passenger_name} photoUrl={req.passenger_photo_url} size="sm" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1"><span className="text-xs font-extrabold text-white">{req.passenger_name}</span><Badge score={req.passenger_trust_score} /></div>
                                <StarRow rating={req.passenger_rating || 4.5} />
                                <span className="text-[9px] text-gray-500">{req.passenger_trips_completed || 0} trips</span>
                              </div>
                            </div>
                            {req.status === "pending" && (
                              <div className="flex gap-1 flex-shrink-0">
                                <button onClick={() => handleAcceptRequest(req.id)} className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg">Accept</button>
                                <button onClick={() => handleRejectRequest(req.id)} className="bg-red-600/20 border border-red-500/30 text-red-400 text-[10px] font-bold px-2.5 py-1.5 rounded-lg">Reject</button>
                              </div>
                            )}
                            {req.status === "rejected" && (
                              <span className="text-[10px] font-bold text-red-400 flex-shrink-0">❌ Rejected</span>
                            )}
                            {req.status === "accepted" && (
                              <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                                {req.participant_status === "joined" ? (
                                  <div className="flex gap-1.5 items-center">
                                    <input
                                      type="text"
                                      maxLength={6}
                                      placeholder="OTP"
                                      className="glass-input text-center text-[10px] font-mono py-1 px-1.5 w-14 uppercase tracking-wider font-bold"
                                      value={individualOtps[req.id] || ""}
                                      onChange={e => setIndividualOtps({ ...individualOtps, [req.id]: e.target.value })}
                                      onKeyDown={async (e) => {
                                        if (e.key === "Enter") {
                                          const otpVal = e.target.value;
                                          if (otpVal.length === 6) {
                                            await handleVerifyPassengerOtp(req.id, otpVal);
                                          }
                                        }
                                      }}
                                    />
                                    <button
                                      onClick={async () => {
                                        const otpVal = individualOtps[req.id] || "";
                                        if (otpVal.length === 6) {
                                          await handleVerifyPassengerOtp(req.id, otpVal);
                                        } else {
                                          await showAlert("Invalid Code", "Please enter a 6-digit OTP.", "danger");
                                        }
                                      }}
                                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-[9px] font-bold px-2 py-1 rounded-lg transition-all"
                                    >
                                      Verify
                                    </button>
                                  </div>
                                ) : (
                                  <span className={`text-[10px] font-bold ${req.participant_status === "picked_up" ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-lg" : "text-gray-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded-lg"}`}>
                                    {req.participant_status === "picked_up" ? "🟢 Boarded" : `🏁 ${req.participant_status}`}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                          <button onClick={() => { setActiveReviewsList(req.passenger_reviews || []); setActiveReviewsUser(req.passenger_name); setShowReviewsModal(true); }} className="w-full text-[10px] text-gray-400 hover:text-white border border-white/5 hover:border-white/15 bg-white/3 hover:bg-white/8 py-1.5 rounded-lg transition-all">View Passenger Reviews</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button onClick={exitLobby} className="text-xs text-gray-500 hover:text-gray-300 text-center py-1">← Back to Main</button>
              </div>
            </div>

            {/* ─ Right Panel: Map + Chat Bottom Sheet ──────────────────────── */}
            <div className="lg:col-span-3 flex flex-col gap-0 rounded-3xl overflow-hidden border border-white/8">
              {/* Map */}
              <div style={{ height: chatOpen ? 300 : 520 }} className="transition-all duration-300">
                <MapWrapper
                  mapKey={`lobby-${activeRide?.id}`}
                  markers={mapMarkers.length > 0 ? mapMarkers : [{ lat: userGeoLoc.lat, lng: userGeoLoc.lng, popupText: "📍 Your Location", type: "passenger" }]}
                  polylines={trackingPolylines}
                  zoom={13}
                  center={driverLoc ? [driverLoc.lat, driverLoc.lng] : (activeRide?.source_lat ? [activeRide.source_lat, activeRide.source_lng] : [userGeoLoc.lat, userGeoLoc.lng])}
                  vehicleMarker={
                    vehicleAnimPos ? {
                      lat: vehicleAnimPos.lat,
                      lng: vehicleAnimPos.lng,
                      emoji: VEHICLE_EMOJI[activeRide?.vehicle_type] || "🚗",
                      isCompleted: rideCompleted,
                      popupText: `${VEHICLE_EMOJI[activeRide?.vehicle_type] || "🚗"} ${activeRide?.vehicle_name || activeRide?.vehicle_type || "Vehicle"}`
                    } : (
                      // Show static emoji at source before ride starts
                      activeRide?.source_lat ? {
                        lat: activeRide.source_lat,
                        lng: activeRide.source_lng,
                        emoji: VEHICLE_EMOJI[activeRide?.vehicle_type] || "🚗",
                        isCompleted: false,
                        popupText: `${VEHICLE_EMOJI[activeRide?.vehicle_type] || "🚗"} ${activeRide?.vehicle_name || activeRide?.vehicle_type || "Vehicle"} · Waiting`
                      } : null
                    )
                  }
                />
              </div>

              {/* Chat Bottom Sheet */}
              <div className="glass-card border-0 border-t border-white/8 flex flex-col" style={{ height: chatOpen ? 300 : 52 }}>
                {/* Chat Header / Toggle */}
                <button
                  onClick={() => setChatOpen(!chatOpen)}
                  className="flex items-center justify-between px-4 py-3 border-b border-white/8 hover:bg-white/5 transition-all"
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-indigo-400" />
                    <span className="text-xs font-extrabold text-gray-200 uppercase tracking-wider">Coordination Chat</span>
                    {chatEnabled
                      ? <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded-full font-bold">● LIVE</span>
                      : <span className="text-[9px] bg-gray-500/20 text-gray-500 border border-gray-500/30 px-1.5 py-0.5 rounded-full">Locked</span>}
                  </div>
                  {chatOpen ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronUp className="w-4 h-4 text-gray-400" />}
                </button>

                {chatOpen && (
                  <div className="flex flex-col flex-1 overflow-hidden">
                    {/* Dynamic OTP Banner inside Chatbox */}
                    {chatEnabled && st === "accepted" && (
                      <div className="bg-indigo-950/40 border-b border-indigo-500/20 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                        {isDriver ? (
                          <div className="flex items-center justify-between w-full gap-2">
                            <div className="flex items-center gap-1.5 text-indigo-300">
                              <Shield className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                              <span>Enter passenger Boarding OTP to start ride:</span>
                            </div>
                            <div className="flex gap-1.5 items-center">
                              <input
                                type="text"
                                maxLength={6}
                                placeholder="000000"
                                className="glass-input text-center text-xs py-1 px-2 w-20 font-mono font-bold uppercase tracking-wider"
                                value={otpInput}
                                onChange={e => setOtpInput(e.target.value)}
                              />
                              <button
                                onClick={handleStartRide}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-extrabold px-3 py-1.5 rounded-lg transition-all shadow-md"
                              >
                                Start Ride
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between w-full gap-2">
                            <div className="flex items-center gap-1.5 text-indigo-300">
                              <Shield className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                              <span>Your Ride Boarding OTP:</span>
                            </div>
                            <div className="flex items-center gap-2">
                              {activeRide.otp_code ? (
                                <>
                                  <span className="bg-indigo-500/20 border border-indigo-500/30 text-white font-mono font-black text-sm px-2.5 py-0.5 rounded-lg">
                                    {activeRide.otp_code}
                                  </span>
                                  <button
                                    onClick={() => handleSendChat(`🔑 My Boarding Code is: ${activeRide.otp_code}`)}
                                    className="bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/30 text-indigo-200 text-[10px] font-bold px-2 py-1 rounded-lg transition-all"
                                  >
                                    Send to Chat
                                  </button>
                                </>
                              ) : (
                                <button
                                  onClick={fetchMyRides}
                                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold px-3 py-1 rounded-lg transition-all"
                                >
                                  Get OTP
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {!chatEnabled ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 text-gray-500 px-4">
                        <Shield className="w-7 h-7 text-gray-600" />
                        <p className="text-xs font-semibold">Chat unlocks after the driver confirms your request</p>
                      </div>
                    ) : (
                      <>
                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto flex flex-col gap-2 px-4 py-2">
                          {chatMessages.length === 0
                            ? <div className="flex-1 flex items-center justify-center text-gray-500 text-xs italic">No messages yet. Use quick actions or type below.</div>
                            : chatMessages.map((msg, i) => {
                                const isOtpMsg = msg.message_text?.startsWith("🔑 My Boarding Code is:");
                                const otpCodeMatch = isOtpMsg ? msg.message_text.match(/🔑 My Boarding Code is:\s*(\d{6})/) : null;
                                const otpCode = otpCodeMatch ? otpCodeMatch[1] : null;

                                return (
                                  <div key={i} className={`flex flex-col max-w-[75%] rounded-2xl px-3 py-2 border text-xs ${msg.sender_id === user?.id ? "self-end bg-indigo-600/20 border-indigo-500/20 text-right" : "self-start bg-white/5 border-white/5"}`}>
                                    <span className="text-[9px] text-indigo-400 font-bold uppercase mb-0.5">{msg.sender_name}</span>
                                    <span className="text-white">{msg.message_text}</span>
                                    {msg.message_type === "location" && <span className="text-[9px] text-emerald-400 mt-1 font-semibold">📍 {msg.latitude?.toFixed(4)}, {msg.longitude?.toFixed(4)}</span>}
                                    {isDriver && otpCode && st === "accepted" && (
                                      <button
                                        onClick={() => {
                                          setOtpInput(otpCode);
                                          // Small timeout to show input change, then submit
                                          setTimeout(() => {
                                            axios.post(`${API}/api/rideshare/ride/${activeRide.id}/start?otp_code=${otpCode}`, {}, { headers })
                                              .then(res => {
                                                setActiveRide({ ...activeRide, status: "active" });
                                                setOtpInput("");
                                                setShowTrackingModal(true);
                                              })
                                              .catch(err => {
                                                showAlert("Invalid Code", err.response?.data?.detail || "Invalid code.", "danger");
                                              });
                                          }, 100);
                                        }}
                                        className="mt-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-extrabold py-1 px-2.5 rounded-lg self-end transition-all shadow-md"
                                      >
                                        Verify &amp; Start Ride
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                          <div ref={chatEndRef} />
                        </div>

                        {/* Quick Actions */}
                        <div className="flex gap-1.5 px-3 pb-1.5 overflow-x-auto">
                          {QUICK_MSGS.map(q => (
                            <button key={q.label} onClick={() => handleSendChat(q.text)} className="flex-shrink-0 text-[9px] font-semibold bg-white/5 border border-white/10 hover:bg-indigo-600/20 hover:border-indigo-500/30 text-gray-300 hover:text-white px-2.5 py-1.5 rounded-lg transition-all whitespace-nowrap">
                              {q.label}
                            </button>
                          ))}
                        </div>

                        {/* Input Row */}
                        <div className="flex gap-2 px-3 pb-3">
                          <input
                            type="text" placeholder="Type a message..."
                            className="glass-input text-xs py-2 flex-1"
                            value={chatInput} onChange={e => setChatInput(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && handleSendChat()}
                          />
                          {passLoc && (
                            <button onClick={handleShareLocation} className="bg-emerald-600/20 border border-emerald-500/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-bold px-3 rounded-xl" title="Share Location">📍</button>
                          )}
                          <button onClick={() => handleSendChat()} className="bg-indigo-600 hover:bg-indigo-700 text-white p-2.5 rounded-xl flex items-center">
                            <Send className="w-4 h-4" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── MY RIDES ──────────────────────────────────────────────────────── */}
      {view === "myrides" && (
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-white">My Rides</h2>
            <button onClick={fetchMyRides} className="text-xs text-indigo-400 border border-indigo-500/30 px-3 py-1.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 transition-all">↻ Refresh</button>
          </div>

          {/* Role Tabs */}
          <div className="flex border-b border-white/10">
            {[{ role: "driver", icon: <Car className="w-4 h-4" />, label: "Driver Panel" }, { role: "passenger", icon: <Navigation className="w-4 h-4" />, label: "Passenger Panel" }].map(t => (
              <button key={t.role} onClick={() => setMyRidesRole(t.role)}
                className={`flex-1 py-3 text-sm font-bold border-b-2 transition-all flex items-center justify-center gap-2 ${myRidesRole === t.role ? "border-indigo-500 text-white bg-indigo-500/5" : "border-transparent text-gray-400 hover:text-gray-300"}`}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* Driver Tabs */}
          {myRidesRole === "driver" && (
            <div className="flex flex-col gap-4">
              <div className="flex gap-1 p-1 bg-white/5 border border-white/10 rounded-xl overflow-x-auto">
                {[
                  { key: "active",      label: "Active",       filter: r => r.status === "active" },
                  { key: "published",   label: "Published",    filter: r => r.status === "offered" || r.status === "matching" },
                  { key: "pending_req", label: "Requests",     filter: r => r.status === "offered" || r.status === "matching" },
                  { key: "confirmed",   label: "Confirmed",    filter: r => r.status === "accepted" },
                  { key: "history",     label: "History",      filter: r => r.status === "completed" || r.status === "cancelled" },
                ].map(tab => {
                  const count = driverRides.filter(tab.filter).length;
                  return (
                    <button key={tab.key} onClick={() => setDriverTab(tab.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1 transition-all ${driverTab === tab.key ? "bg-indigo-600 text-white shadow" : "text-gray-400 hover:text-white"}`}>
                      {tab.label}
                      {count > 0 && <span className={`text-[9px] rounded-full px-1 min-w-[16px] text-center font-extrabold ${driverTab === tab.key ? "bg-white/20" : "bg-indigo-600/50 text-indigo-200"}`}>{count}</span>}
                    </button>
                  );
                })}
              </div>

              {driverTab === "pending_req" ? (
                driverRides.filter(r => r.status === "offered" || r.status === "matching").length === 0
                  ? <EmptyState msg="No published rides with pending requests." />
                  : <div className="flex flex-col gap-2">
                    {driverRides.filter(r => r.status === "offered" || r.status === "matching").map(ride => (
                      <div key={ride.id} className="glass-card rounded-2xl p-4 border flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-sm font-extrabold text-white truncate block">{ride.source_name?.split(",")[0]} → {ride.dest_name?.split(",")[0]}</span>
                          <span className="text-[10px] text-gray-400">{ride.ride_date} · {String(ride.ride_time).substring(0,5)}</span>
                        </div>
                        <button onClick={() => openLobby(ride)} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl flex-shrink-0">View Requests</button>
                      </div>
                    ))}
                  </div>
              ) : (
                <RideGrid
                  rides={driverRides.filter(r => {
                    if (driverTab === "active") return r.status === "active";
                    if (driverTab === "published") return r.status === "offered" || r.status === "matching";
                    if (driverTab === "confirmed") return r.status === "accepted";
                    if (driverTab === "history") return r.status === "completed" || r.status === "cancelled";
                    return false;
                  })}
                  isDriverRole={true}
                />
              )}
            </div>
          )}

          {/* Passenger Tabs */}
          {myRidesRole === "passenger" && (
            <div className="flex flex-col gap-4">
              <div className="flex gap-1 p-1 bg-white/5 border border-white/10 rounded-xl overflow-x-auto">
                {[
                  { key: "current",   label: "Current",      filter: r => r.status === "active" },
                  { key: "pending",   label: "Pending",      filter: r => r.status === "pending" },
                  { key: "confirmed", label: "Confirmed",    filter: r => r.status === "accepted" },
                  { key: "active_t",  label: "Active Trips", filter: r => r.status === "active" },
                  { key: "history",   label: "History",      filter: r => ["completed","cancelled","rejected"].includes(r.status) },
                ].map(tab => {
                  const count = passengerRides.filter(tab.filter).length;
                  return (
                    <button key={tab.key} onClick={() => setPassengerTab(tab.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1 transition-all ${passengerTab === tab.key ? "bg-indigo-600 text-white shadow" : "text-gray-400 hover:text-white"}`}>
                      {tab.label}
                      {count > 0 && <span className={`text-[9px] rounded-full px-1 min-w-[16px] text-center font-extrabold ${passengerTab === tab.key ? "bg-white/20" : "bg-indigo-600/50 text-indigo-200"}`}>{count}</span>}
                    </button>
                  );
                })}
              </div>
              <RideGrid
                rides={passengerRides.filter(r => {
                  if (passengerTab === "current" || passengerTab === "active_t") return r.status === "active";
                  if (passengerTab === "pending") return r.status === "pending";
                  if (passengerTab === "confirmed") return r.status === "accepted";
                  if (passengerTab === "history") return ["completed","cancelled","rejected"].includes(r.status);
                  return false;
                })}
                isDriverRole={false}
              />
              {/* Open Lobby button for confirmed passenger rides */}
              {passengerTab === "confirmed" && passengerRides.filter(r => r.status === "accepted").map(ride => (
                <div key={`lobby-${ride.id}`} className="glass-card rounded-2xl p-4 border border-indigo-500/20 bg-indigo-500/5 flex items-center justify-between gap-3 -mt-2">
                  <div>
                    <p className="text-xs font-bold text-indigo-300">✅ Your request was accepted!</p>
                    <p className="text-[10px] text-gray-400">Check your email for the OTP boarding code.</p>
                  </div>
                  <button onClick={() => openLobby(ride)} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl flex-shrink-0">Open Lobby</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── TRACKING CONSENT MODAL ─────────────────────────────────────────── */}
      {showTrackingModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="glass-card rounded-3xl p-7 border border-indigo-500/30 max-w-sm w-full flex flex-col gap-5 shadow-2xl">
            <div className="flex flex-col items-center text-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center"><Shield className="w-8 h-8 text-indigo-400" /></div>
              <h3 className="font-extrabold text-xl text-white">Share Live Tracking?</h3>
              <p className="text-sm text-gray-400">Share your real-time location with your <strong className="text-white">emergency contacts</strong> for safety.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => handleTrackingConsent(false)} className="bg-white/5 border border-white/10 text-white font-bold py-3 rounded-xl text-sm hover:bg-white/10 transition-all">Skip</button>
              <button onClick={() => handleTrackingConsent(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3 rounded-xl text-sm shadow-lg transition-all">✅ Yes, Share</button>
            </div>
          </div>
        </div>
      )}

      {/* ── DRIVER PROFILE MODAL ──────────────────────────────────────────── */}
      {showProfileModal && activeProfileRide && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="glass-card rounded-3xl p-6 border border-white/10 max-w-lg w-full flex flex-col gap-4 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button onClick={() => setShowProfileModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white p-1.5 hover:bg-white/10 rounded-full transition-all"><X className="w-5 h-5" /></button>
            <div className="flex items-center gap-4">
              <Avatar name={activeProfileRide.driver_name} photoUrl={activeProfileRide.driver_photo_url} size="lg" />
              <div>
                <div className="flex items-center gap-2 flex-wrap"><h3 className="font-extrabold text-xl text-white">{activeProfileRide.driver_name}</h3><Badge score={activeProfileRide.driver_trust_score} /></div>
                <StarRow rating={activeProfileRide.driver_rating} />
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                  <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3 text-indigo-400" />{activeProfileRide.driver_trips_completed || 0} trips</span>
                  <span className="flex items-center gap-1"><Award className="w-3 h-3 text-yellow-400" />Trust: {activeProfileRide.driver_trust_score}/100</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs bg-white/3 border border-white/5 rounded-2xl p-3">
              <span className="text-gray-400">Vehicle</span><span className="text-white font-medium text-right">{activeProfileRide.vehicle_name}</span>
              <span className="text-gray-400">Type</span><span className="text-white font-medium text-right">{activeProfileRide.vehicle_type}</span>
              <span className="text-gray-400">Color</span><span className="text-white font-medium text-right">{activeProfileRide.vehicle_color}</span>
              <span className="text-gray-400">Route</span><span className="text-white font-medium text-right">{activeProfileRide.source_name?.split(",")[0]} → {activeProfileRide.dest_name?.split(",")[0]}</span>
              <span className="text-gray-400">Day</span><span className="text-white font-medium text-right">{getDayOfWeek(activeProfileRide.ride_date)}, {activeProfileRide.ride_date}</span>
              <span className="text-gray-400">Time</span><span className="text-white font-medium text-right">{String(activeProfileRide.ride_time).substring(0,5)}</span>
              <span className="text-gray-400">Seats Left</span><span className="text-white font-medium text-right">{activeProfileRide.available_seats}</span>
              {activeProfileRide.price_per_seat > 0 && <><span className="text-gray-400">Price</span><span className="text-emerald-400 font-bold text-right">₹{activeProfileRide.price_per_seat}/seat</span></>}
              {activeProfileRide.match_score && <><span className="text-gray-400">Route Match</span><span className="text-emerald-400 font-bold text-right">{activeProfileRide.match_score}%</span></>}
            </div>
            {(activeProfileRide.driver_reviews || []).length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-extrabold text-gray-300 uppercase tracking-wider">Recent Reviews</span>
                {activeProfileRide.driver_reviews.slice(0,3).map((rev, i) => (
                  <div key={i} className="bg-white/5 border border-white/5 rounded-xl p-3"><div className="flex justify-between"><span className="text-xs font-bold text-white">{rev.reviewer_name}</span><StarRow rating={rev.rating_val} /></div>{rev.comment && <p className="text-[10px] text-gray-300 italic mt-1">"{rev.comment}"</p>}</div>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => { setActiveReviewsList(activeProfileRide.driver_reviews || []); setActiveReviewsUser(activeProfileRide.driver_name); setShowProfileModal(false); setShowReviewsModal(true); }} className="bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold py-2.5 rounded-xl text-xs transition-all">All Reviews</button>
              <button onClick={() => { setShowProfileModal(false); handleJoinRide(activeProfileRide.id); }} className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-extrabold py-2.5 rounded-xl text-xs shadow-lg transition-all">Request Seat</button>
            </div>
          </div>
        </div>
      )}

      {/* ── REVIEWS MODAL ──────────────────────────────────────────────────── */}
      {showReviewsModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div className="glass-card rounded-3xl p-6 border border-white/10 max-w-lg w-full flex flex-col gap-4 shadow-2xl relative max-h-[85vh]">
            <button onClick={() => setShowReviewsModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white p-1.5 hover:bg-white/10 rounded-full transition-all"><X className="w-5 h-5" /></button>
            <div className="flex items-center gap-2 border-b border-white/5 pb-3"><Star className="w-5 h-5 text-yellow-400 fill-current" /><h3 className="font-extrabold text-lg text-white">Reviews for {activeReviewsUser}</h3></div>
            <div className="overflow-y-auto flex flex-col gap-3 flex-1">
              {activeReviewsList.length === 0
                ? <div className="text-center py-10 text-gray-400 flex flex-col gap-2"><Star className="w-10 h-10 text-gray-600 mx-auto" /><span className="font-semibold text-sm">No reviews yet.</span></div>
                : activeReviewsList.map((rev, i) => (
                  <div key={i} className="bg-white/5 border border-white/5 rounded-2xl p-4 flex flex-col gap-2">
                    <div className="flex justify-between items-center"><span className="text-xs font-extrabold text-white">{rev.reviewer_name}</span><span className="text-[10px] text-gray-500">{rev.created_at}</span></div>
                    <StarRow rating={rev.rating_val} />
                    {rev.comment && <p className="text-xs text-gray-300 italic bg-black/10 border border-white/5 rounded-xl px-3 py-2">"{rev.comment}"</p>}
                  </div>
                ))}
            </div>
            <button onClick={() => setShowReviewsModal(false)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3 rounded-xl text-xs shadow-md">Close</button>
          </div>
        </div>
      )}

      {/* ── CONFIRM / ALERT MODAL ──────────────────────────────────────────── */}
      <ConfirmModal {...confirmModal} />

    </div>
  );
}
