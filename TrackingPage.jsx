import React, { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap, ZoomControl } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icons for Vite
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

const DefaultLeafletIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultLeafletIcon;

// Custom DivIcons for Leaflet
const driverLeafletIcon = new L.DivIcon({
  html: `<div style="width:18px;height:18px;background:#6366f1;border-radius:50%;border:3px solid white;box-shadow:0 0 10px rgba(99,102,241,0.6)"></div>`,
  className: "custom-driver-icon",
  iconSize: [18, 18],
  iconAnchor: [9, 9]
});

const waypointLeafletIcon = new L.DivIcon({
  html: `<div style="width:12px;height:12px;background:#f59e0b;border-radius:50%;border:2px solid white;box-shadow:0 0 6px rgba(245,158,11,0.5)"></div>`,
  className: "custom-waypoint-icon",
  iconSize: [12, 12],
  iconAnchor: [6, 6]
});

const VEHICLE_EMOJI = {
  "Car": "🚗",
  "Bike": "🏍️",
  "Scooty": "🛵",
  "Electric Vehicle": "⚡🚗",
  "Auto Rickshaw": "🛺",
  "Minivan": "🚐",
  "SUV": "🚙",
};

// AutoFit helper for Leaflet Map
function LeafletAutoFit({ driverPos, sourcePos, destPos }) {
  const map = useMap();
  const fitted = useRef(false);
  useEffect(() => {
    map.invalidateSize();
  }, [map]);
  useEffect(() => {
    if (!fitted.current && sourcePos && destPos) {
      try {
        map.fitBounds([sourcePos, destPos], { padding: [60, 60] });
        fitted.current = true;
      } catch (_) {}
    } else if (driverPos) {
      map.setView(driverPos, map.getZoom());
    }
  }, [driverPos, sourcePos, destPos, map]);
  return null;
}

// Google Maps custom styling matching premium dark theme
const googleMapStyle = [
  { "elementType": "geometry", "stylers": [{ "color": "#181a20" }] },
  { "elementType": "labels.text.stroke", "stylers": [{ "color": "#181a20" }] },
  { "elementType": "labels.text.fill", "stylers": [{ "color": "#747880" }] },
  { "featureType": "administrative.locality", "elementType": "labels.text.fill", "stylers": [{ "color": "#d5d6db" }] },
  { "featureType": "poi", "elementType": "labels.text.fill", "stylers": [{ "color": "#8b8e99" }] },
  { "featureType": "road", "elementType": "geometry", "stylers": [{ "color": "#23262d" }] },
  { "featureType": "road", "elementType": "geometry.stroke", "stylers": [{ "color": "#1b1d22" }] },
  { "featureType": "road", "elementType": "labels.text.fill", "stylers": [{ "color": "#8b8e99" }] },
  { "featureType": "transit", "elementType": "geometry", "stylers": [{ "color": "#1e222b" }] },
  { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#0d1a2d" }] }
];

export default function TrackingPage() {
  const { rideId } = useParams(); // rideId can be UUID tracking token or legacy integer ID
  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isExpired, setIsExpired] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [mapType, setMapType] = useState("google"); // "google" or "leaflet"
  
  // Google Maps elements refs
  const mapContainerRef = useRef(null);
  const googleMapRef = useRef(null);
  const googleDriverMarkerRef = useRef(null);
  const googleSourceMarkerRef = useRef(null);
  const googleDestMarkerRef = useRef(null);
  const googleRoutePolylineRef = useRef(null);
  
  const currentPosRef = useRef(null);
  const targetPosRef = useRef(null);
  const animIdRef = useRef(null);
  const animStartRef = useRef(null);
  const animDuration = 4000;

  const isToken = isNaN(rideId) || rideId.length > 10;
  const apiEndpoint = isToken ? `/api/track/${rideId}` : `/api/rideshare/public/ride/${rideId}`;

  // Fetch tracking data from backend
  const fetchTracking = async () => {
    try {
      const res = await fetch(apiEndpoint);
      if (res.status === 403 || res.status === 404) {
        setIsExpired(true);
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      
      // Normalize attributes to support both new token API format & legacy public ride format
      const normalizedData = {
        latitude: data.driver_latitude !== undefined ? data.driver_latitude : data.latitude,
        longitude: data.driver_longitude !== undefined ? data.driver_longitude : data.longitude,
        speed: data.speed !== undefined ? data.speed : 0,
        heading: data.heading !== undefined ? data.heading : 0,
        remaining_battery: data.remaining_battery !== undefined ? data.remaining_battery : null,
        driver_name: data.driver_name,
        source_name: data.source_name,
        dest_name: data.dest_name,
        source_lat: data.source_lat,
        source_lng: data.source_lng,
        dest_lat: data.dest_lat,
        dest_lng: data.dest_lng,
        route_geometry: data.route_geometry,
        status: data.status,
        vehicle_type: data.vehicle_type || "Car",
        eta: data.eta !== undefined ? data.eta : (data.duration_minutes !== undefined ? data.duration_minutes : null)
      };

      setRide(normalizedData);
      setLastUpdated(new Date());
      setIsExpired(false);
      
      // Update Google Maps elements if active
      if (mapType === "google") {
        updateGoogleMapElements(normalizedData);
      }
    } catch (e) {
      console.error("Error fetching tracking details:", e);
    } finally {
      setLoading(false);
    }
  };

  // Google Maps linear marker interpolation
  const lerpMarker = (timestamp) => {
    if (!animStartRef.current) animStartRef.current = timestamp;
    const elapsed = timestamp - animStartRef.current;
    const progress = Math.min(elapsed / animDuration, 1);

    const start = currentPosRef.current;
    const target = targetPosRef.current;
    
    if (start && target) {
      const lat = start.lat + (target.lat - start.lat) * progress;
      const lng = start.lng + (target.lng - start.lng) * progress;
      
      const newPos = new window.google.maps.LatLng(lat, lng);
      if (googleDriverMarkerRef.current) {
        googleDriverMarkerRef.current.setPosition(newPos);
      }
      
      if (progress < 1) {
        animIdRef.current = requestAnimationFrame(lerpMarker);
      } else {
        currentPosRef.current = target;
        animIdRef.current = null;
      }
    }
  };

  const updateGoogleMapElements = (data) => {
    if (!window.google || !googleMapRef.current || !data.latitude || !data.longitude) return;

    const newPos = { lat: data.latitude, lng: data.longitude };

    // Update driver marker
    if (!googleDriverMarkerRef.current) {
      const iconSvg = `
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="20" cy="20" r="16" fill="%236366F1" fill-opacity="0.15"/>
          <circle cx="20" cy="20" r="11" fill="%236366F1" stroke="white" stroke-width="2.5"/>
          <circle cx="20" cy="20" r="4.5" fill="white"/>
      </svg>
      `;
      googleDriverMarkerRef.current = new window.google.maps.Marker({
        position: newPos,
        map: googleMapRef.current,
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(iconSvg),
          scaledSize: new window.google.maps.Size(40, 40),
          anchor: new window.google.maps.Point(20, 20)
        },
        flat: true
      });
      currentPosRef.current = newPos;
      googleMapRef.current.setCenter(newPos);
    } else {
      targetPosRef.current = newPos;
      animStartRef.current = null;
      if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
      animIdRef.current = requestAnimationFrame(lerpMarker);
    }

    // Update source marker
    if (!googleSourceMarkerRef.current && data.source_lat && data.source_lng) {
      googleSourceMarkerRef.current = new window.google.maps.Marker({
        position: { lat: data.source_lat, lng: data.source_lng },
        map: googleMapRef.current,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 5,
          fillColor: '#3b82f6',
          fillOpacity: 1,
          strokeColor: 'white',
          strokeWeight: 1.5
        }
      });
    }

    // Update destination marker
    if (!googleDestMarkerRef.current && data.dest_lat && data.dest_lng) {
      googleDestMarkerRef.current = new window.google.maps.Marker({
        position: { lat: data.dest_lat, lng: data.dest_lng },
        map: googleMapRef.current,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 6,
          fillColor: '#10b981',
          fillOpacity: 1,
          strokeColor: 'white',
          strokeWeight: 2
        }
      });
    }

    // Update route polyline
    if (data.route_geometry && !googleRoutePolylineRef.current) {
      try {
        const parsedGeometry = typeof data.route_geometry === 'string' 
          ? JSON.parse(data.route_geometry) 
          : data.route_geometry;
        if (Array.isArray(parsedGeometry)) {
          const path = parsedGeometry.map(pt => ({ lat: pt[0], lng: pt[1] }));
          googleRoutePolylineRef.current = new window.google.maps.Polyline({
            path: path,
            geodesic: true,
            strokeColor: '#6366f1',
            strokeOpacity: 0.85,
            strokeWeight: 4,
            map: googleMapRef.current
          });

          const bounds = new window.google.maps.LatLngBounds();
          path.forEach(pt => bounds.extend(pt));
          googleMapRef.current.fitBounds(bounds);
        }
      } catch (err) {
        console.error("Error parsing polyline:", err);
      }
    }
  };

  // Main Effect: handle dynamic Google Maps script loading with Leaflet fallback on failure/timeout
  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
    const isPlaceholder = !apiKey || apiKey === "AIzaSyDWnl720U58BRQISjw7jsxUlQyEJtSi1pA";

    // Setup global auth failure hook to capture key/auth failures instantly
    window.gm_authFailure = () => {
      console.warn("Google Maps authentication failed. Falling back to Leaflet.");
      setMapType("leaflet");
    };

    const initGoogleMap = () => {
      if (!mapContainerRef.current || googleMapRef.current || mapType === "leaflet") return;
      try {
        googleMapRef.current = new window.google.maps.Map(mapContainerRef.current, {
          center: { lat: 17.3850, lng: 78.4867 },
          zoom: 14,
          styles: googleMapStyle,
          disableDefaultUI: true,
          zoomControl: true,
          zoomControlOptions: {
            position: window.google.maps.ControlPosition.RIGHT_BOTTOM
          }
        });
        fetchTracking();
      } catch (err) {
        console.warn("Failed to initialize Google Maps. Falling back to Leaflet.");
        setMapType("leaflet");
      }
    };

    if (isPlaceholder) {
      console.info("Google Maps key is a placeholder. Using Leaflet fallback.");
      setMapType("leaflet");
    } else if (window.google && window.google.maps) {
      initGoogleMap();
    } else {
      const existingScript = document.getElementById("google-maps-tracking-script");
      if (!existingScript) {
        const script = document.createElement("script");
        script.id = "google-maps-tracking-script";
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
        script.async = true;
        script.defer = true;
        script.onerror = () => {
          console.warn("Failed to load Google Maps script. Using Leaflet.");
          setMapType("leaflet");
        };
        document.head.appendChild(script);
      }

      // Check loop for async loaded window.google with a 3.5s timeout threshold
      let attempts = 0;
      const checkScriptInterval = setInterval(() => {
        attempts++;
        if (mapType === "leaflet") {
          clearInterval(checkScriptInterval);
        } else if (window.google && window.google.maps) {
          clearInterval(checkScriptInterval);
          initGoogleMap();
        } else if (attempts >= 35) { // 3.5 seconds timeout
          clearInterval(checkScriptInterval);
          console.warn("Google Maps load timed out. Using Leaflet.");
          setMapType("leaflet");
        }
      }, 100);
    }

    const fetchInterval = setInterval(fetchTracking, 5000);
    fetchTracking(); // Fetch immediately

    return () => {
      clearInterval(fetchInterval);
      if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
    };
  }, [rideId, mapType]);

  if (isExpired) {
    return (
      <div style={{ minHeight: "100vh", background: "#0f1117", fontFamily: "'Outfit', sans-serif", display: "flex", alignItems: "center", justifyContent: "center", color: "#ffffff", padding: "16px" }}>
        <div style={{ background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.08)", backdropFilter: "blur(16px)", borderRadius: 24, padding: 40, textAlign: "center", maxWidth: 420, width: "100%", boxShadow: "0 20px 50px rgba(0,0,0,0.3)" }}>
          <div style={{ background: "linear-gradient(135deg, #6366f1, #7c3aed)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", fontSize: 24, fontWeight: 900, marginBottom: 30, letterSpacing: "-0.5px" }}>⚡ SmartMove AI</div>
          <div style={{ fontSize: 64, marginBottom: 20 }}>🔒</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 12px 0", color: "#f3f4f6" }}>Tracking Link Expired</h1>
          <p style={{ fontSize: 14, color: "#9ca3af", lineHeight: "1.6", margin: "0 0 30px 0" }}>For your security, this tracking link is invalid or has expired. Live tracking coordinates are automatically removed after the ride is completed or after a timeout period.</p>
          <a href="/" style={{ background: "linear-gradient(135deg, #6366f1, #4f46e5)", color: "#ffffff", textDecoration: "none", padding: "14px 30px", borderRadius: 12, fontWeight: 700, fontSize: 14, display: "inline-block", boxShadow: "0 4px 15px rgba(99, 102, 241, 0.4)" }}>Return to Home</a>
        </div>
      </div>
    );
  }

  if (loading && !ride) {
    return (
      <div style={{ minHeight: "100vh", background: "#0f1117", fontFamily: "'Outfit', sans-serif", display: "flex", alignItems: "center", justifyContent: "center", color: "#ffffff" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ border: "4px solid rgba(255,255,255,0.1)", borderTop: "4px solid #6366f1", borderRadius: "50%", width: 50, height: 50, animation: "spin 1s linear infinite", margin: "0 auto 20px" }}></div>
          <p style={{ fontSize: 15, color: "#9ca3af", fontWeight: 500 }}>Connecting to Live Tracking...</p>
        </div>
        <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Parse Leaflet positions
  const driverPos = ride?.latitude && ride?.longitude ? [ride.latitude, ride.longitude] : null;
  const sourcePos = ride?.source_lat && ride?.source_lng ? [ride.source_lat, ride.source_lng] : null;
  const destPos = ride?.dest_lat && ride?.dest_lng ? [ride.dest_lat, ride.dest_lng] : null;

  let parsedRouteGeometry = null;
  if (ride?.route_geometry) {
    try {
      parsedRouteGeometry = typeof ride.route_geometry === "string"
        ? JSON.parse(ride.route_geometry)
        : ride.route_geometry;
    } catch (_) {}
  }

  const speedKmh = ride ? Math.round(ride.speed * 3.6) : 0;
  const isSOS = ride?.status === "sos" || ride?.sos_active;
  const vehicleEmoji = VEHICLE_EMOJI[ride?.vehicle_type] || "🚗";

  return (
    <div style={{ minHeight: "100vh", background: "#0f1117", fontFamily: "'Outfit', sans-serif", position: "relative", width: "100%", height: "100vh" }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet" />

      {/* Floating details overlay card */}
      <div style={{ position: "fixed", top: 80, left: 20, zIndex: 999, maxWidth: 360, width: "calc(100% - 40px)", pointerEvents: "none" }}>
        <div style={{ background: "rgba(15, 17, 23, 0.92)", border: "1px solid rgba(255, 255, 255, 0.08)", backdropFilter: "blur(16px)", borderRadius: 24, padding: "22px 24px", boxShadow: "0 12px 40px rgba(0, 0, 0, 0.4)", pointerEvents: "auto" }}>
          
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: "linear-gradient(135deg,#6366f1,#10b981)" }} />
              <span style={{ fontSize: 16, fontWeight: 800, color: "#ffffff" }}>Live Ride Tracking</span>
            </div>
            <span style={{
              padding: "4px 10px",
              borderRadius: 20,
              fontSize: 10,
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              border: isSOS ? "1px solid rgba(239, 68, 68, 0.3)" : ride?.status === "active" ? "1px solid rgba(16, 185, 129, 0.3)" : "1px solid rgba(59, 130, 246, 0.3)",
              background: isSOS ? "rgba(239, 68, 68, 0.15)" : ride?.status === "active" ? "rgba(16, 185, 129, 0.15)" : "rgba(59, 130, 246, 0.15)",
              color: isSOS ? "#ef4444" : ride?.status === "active" ? "#10b981" : "#3b82f6",
              animation: isSOS ? "pulse-sos 1.5s infinite" : "none"
            }}>
              {isSOS ? "SOS Active" : ride?.status === "completed" ? "Arrived" : ride?.status}
            </span>
          </div>

          <p style={{ fontSize: 11, color: "#9ca3af", margin: "0 0 18px 0" }}>
            {lastUpdated ? `Last update: ${lastUpdated.toLocaleTimeString()} (${mapType === "google" ? "Google Maps" : "OSM Fallback"})` : "SmartMove AI"}
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 18 }}>
            <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.05)", padding: "10px 12px", borderRadius: 12 }}>
              <div style={{ fontSize: 10, color: "#9ca3af", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Driver</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#ffffff" }}>{ride?.driver_name || "--"}</div>
            </div>
            
            <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.05)", padding: "10px 12px", borderRadius: 12 }}>
              <div style={{ fontSize: 10, color: "#9ca3af", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Speed</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#ffffff" }}>{speedKmh} km/h</div>
              <div style={{ width: "100%", height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2, marginTop: 6, overflow: "hidden" }}>
                <div style={{ height: "100%", background: "linear-gradient(90deg, #6366f1, #3b82f6)", width: `${Math.min(100, (speedKmh / 80) * 100)}%`, transition: "width 0.5s ease" }} />
              </div>
            </div>

            <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.05)", padding: "10px 12px", borderRadius: 12 }}>
              <div style={{ fontSize: 10, color: "#9ca3af", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>Battery</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#ffffff" }}>
                {ride?.remaining_battery !== null ? `🔋 ${Math.round(ride.remaining_battery)}%` : "--"}
              </div>
              <div style={{ width: "100%", height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2, marginTop: 6, overflow: "hidden" }}>
                <div style={{
                  height: "100%",
                  background: ride?.remaining_battery > 50 ? "#10b981" : ride?.remaining_battery > 20 ? "#f59e0b" : "#ef4444",
                  width: ride?.remaining_battery !== null ? `${Math.round(ride.remaining_battery)}%` : "0%",
                  transition: "width 0.5s ease"
                }} />
              </div>
            </div>

            <div style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 255, 255, 0.05)", padding: "10px 12px", borderRadius: 12 }}>
              <div style={{ fontSize: 10, color: "#9ca3af", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: 4 }}>ETA</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#ffffff" }}>
                {ride?.eta !== null ? `${Math.round(ride.eta)} mins` : "--"}
              </div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid rgba(255, 255, 255, 0.08)", paddingTop: 14 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", marginTop: 5, flexShrink: 0, background: "#3b82f6", boxShadow: "0 0 8px rgba(59, 130, 246, 0.6)" }} />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 9, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>From</span>
                <span style={{ fontSize: 12, color: "#ffffff", fontWeight: 600, textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap", maxWidth: 280 }}>
                  {ride?.source_name?.split(",")[0] || "--"}
                </span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", marginTop: 5, flexShrink: 0, background: "#10b981", boxShadow: "0 0 8px rgba(16, 185, 129, 0.6)" }} />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 9, color: "#9ca3af", textTransform: "uppercase", fontWeight: 600 }}>To</span>
                <span style={{ fontSize: 12, color: "#ffffff", fontWeight: 600, textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap", maxWidth: 280 }}>
                  {ride?.dest_name?.split(",")[0] || "--"}
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Render Google Maps View */}
      {mapType === "google" && (
        <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />
      )}

      {/* Render Leaflet Fallback View */}
      {mapType === "leaflet" && (
        <div style={{ width: "100%", height: "100%", position: "absolute", inset: 0 }}>
          <MapContainer
            center={driverPos || sourcePos || [17.3850, 78.4867]}
            zoom={14}
            scrollWheelZoom={true}
            style={{ width: "100%", height: "100%" }}
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"
            />
            <LeafletAutoFit driverPos={driverPos} sourcePos={sourcePos} destPos={destPos} />
            <ZoomControl position="bottomright" />

            {/* Polyline Route */}
            {parsedRouteGeometry && parsedRouteGeometry.length > 1 && (
              <>
                <Polyline positions={parsedRouteGeometry} color="#6366f1" weight={10} opacity={0.15} />
                <Polyline positions={parsedRouteGeometry} color="#6366f1" weight={4} opacity={0.95} />
              </>
            )}

            {/* Start Node */}
            {sourcePos && (
              <Marker position={sourcePos} icon={waypointLeafletIcon}>
                <Popup><div style={{ fontSize: "12px", fontWeight: 700 }}>📍 Start</div></Popup>
              </Marker>
            )}

            {/* End Node */}
            {destPos && (
              <Marker position={destPos} icon={waypointLeafletIcon}>
                <Popup><div style={{ fontSize: "12px", fontWeight: 700 }}>🏁 Destination</div></Popup>
              </Marker>
            )}

            {/* Driver Position (Pulse marker) */}
            {driverPos && (
              <Marker position={driverPos} icon={driverLeafletIcon}>
                <Popup><div style={{ fontSize: "12px", fontWeight: 700 }}>🚗 {ride?.driver_name}</div></Popup>
              </Marker>
            )}

            {/* Vehicle emoji marker overlay */}
            {driverPos && (
              <Marker position={driverPos} icon={new L.DivIcon({
                html: `<div style="font-size:26px;line-height:1;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.55));display:flex;align-items:center;justify-content:center;width:40px;height:40px;position:relative;">
                  <span>${vehicleEmoji}</span>
                  ${ride?.status === "completed" ? `<span style="position:absolute;bottom:-12px;left:50%;transform:translateX(-50%);font-size:9px;background:#10b981;color:white;font-weight:800;padding:1px 5px;border-radius:999px;white-space:nowrap;font-family:sans-serif;">Arrived!</span>` : ""}
                </div>`,
                className: "vehicle-emoji-tracking-icon",
                iconSize: [40, 40],
                iconAnchor: [20, 20]
              })} />
            )}
          </MapContainer>
        </div>
      )}

      <style>{`
        @keyframes pulse-sos { 0% { opacity: 0.7; } 50% { opacity: 1; } 100% { opacity: 0.7; } }
        .vehicle-emoji-tracking-icon { background: transparent !important; border: none !important; }
        .custom-driver-icon { background: transparent !important; border: none !important; }
        .custom-waypoint-icon { background: transparent !important; border: none !important; }
      `}</style>
    </div>
  );
}
