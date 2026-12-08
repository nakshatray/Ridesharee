import React, { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icon issues in React builds
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

let DefaultIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Custom Icons for Leaflet
const createCustomIcon = (color, size = 16) => {
  return new L.DivIcon({
    html: `<div style="background-color: ${color}; width: ${size}px; height: ${size}px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.5)"></div>`,
    className: "custom-marker-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2]
  });
};

const createVehicleEmojiIcon = (emoji, isCompleted = false) => {
  return new L.DivIcon({
    html: `
      <div style="
        font-size: 28px;
        line-height: 1;
        filter: drop-shadow(0 2px 6px rgba(0,0,0,0.55));
        transform: scale(${isCompleted ? 1.1 : 1});
        transition: transform 0.4s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 42px;
        height: 42px;
      ">
        <span>${emoji}</span>
        ${isCompleted ? `<span style="position:absolute;bottom:-10px;left:50%;transform:translateX(-50%);font-size:9px;background:#10b981;color:white;font-weight:800;padding:1px 5px;border-radius:999px;white-space:nowrap;font-family:sans-serif;">Arrived!</span>` : ""}
      </div>`,
    className: "vehicle-emoji-icon",
    iconSize: [42, 42],
    iconAnchor: [21, 21],
    popupAnchor: [0, -25]
  });
};

const DriverIcon = createCustomIcon("#6366f1"); // Indigo
const PassengerIcon = createCustomIcon("#10b981"); // Emerald
const SOSIcon = createCustomIcon("#ef4444", 20); // Red - larger
const WaypointIcon = createCustomIcon("#f59e0b", 10); // Amber - small waypoint

// Helper Component for Leaflet Map updates
function ChangeView({ bounds, center, zoom }) {
  const map = useMap();

  useEffect(() => {
    // Wait for container to be fully painted before invalidating
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [map]);

  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    const container = map.getContainer();
    if (container) {
      resizeObserver.observe(container);
    }
    return () => {
      resizeObserver.disconnect();
    };
  }, [map]);

  useEffect(() => {
    if (bounds && bounds.length > 1) {
      try {
        map.fitBounds(bounds, { padding: [50, 50] });
      } catch (_) {}
    } else if (center && center[0] != null && center[1] != null) {
      map.setView(center, zoom || map.getZoom());
    }
  }, [bounds, center, zoom, map]);

  return null;
}

// Google Maps Styling matching premium dark theme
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

export default function MapWrapper({ 
  center = [17.3850, 78.4867], // Default Hyderabad center
  zoom = 13, 
  markers = [], 
  polylineCoords = [], 
  polylines = [],     
  bounds = [],
  vehicleMarker = null, 
  mapKey = "default",   
}) {
  const [mapType, setMapType] = useState("google"); // "google" or "leaflet"
  
  const mapContainerRef = useRef(null);
  const googleMapRef = useRef(null);
  const googleMarkersRef = useRef([]);
  const googlePolylinesRef = useRef([]);
  const googleVehicleMarkerRef = useRef(null);

  // Compute effective bounds
  const effectiveBounds = bounds.length > 0 ? bounds : (() => {
    const allPoints = [
      ...polylineCoords,
      ...polylines.flatMap(p => p.coords || [])
    ];
    return allPoints.length > 1 ? allPoints : bounds;
  })();

  // Render Google Maps markers, polylines, and bounds
  const updateGoogleMapElements = () => {
    if (!window.google || !googleMapRef.current) return;

    // Clear existing elements
    googleMarkersRef.current.forEach(m => m.setMap(null));
    googleMarkersRef.current = [];
    googlePolylinesRef.current.forEach(p => p.setMap(null));
    googlePolylinesRef.current = [];
    if (googleVehicleMarkerRef.current) {
      googleVehicleMarkerRef.current.setMap(null);
      googleVehicleMarkerRef.current = null;
    }

    // Add custom markers
    markers.forEach(m => {
      let fillColor = '#6366f1';
      let scale = 6;
      if (m.type === 'driver') fillColor = '#6366f1';
      if (m.type === 'passenger') fillColor = '#10b981';
      if (m.type === 'sos') { fillColor = '#ef4444'; scale = 8; }
      if (m.type === 'waypoint') { fillColor = '#f59e0b'; scale = 4; }

      const marker = new window.google.maps.Marker({
        position: { lat: m.lat, lng: m.lng },
        map: googleMapRef.current,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: scale,
          fillColor: fillColor,
          fillOpacity: 1,
          strokeColor: 'white',
          strokeWeight: 1.5
        }
      });
      googleMarkersRef.current.push(marker);
    });

    // Add vehicle emoji marker
    if (vehicleMarker && vehicleMarker.lat != null && vehicleMarker.lng != null) {
      const vehicleEmoji = vehicleMarker.emoji || "🚗";
      const markerIconSvg = `
      <svg width="42" height="42" viewBox="0 0 42 42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <text x="21" y="29" font-size="26" text-anchor="middle">${vehicleEmoji}</text>
      </svg>
      `;
      googleVehicleMarkerRef.current = new window.google.maps.Marker({
        position: { lat: vehicleMarker.lat, lng: vehicleMarker.lng },
        map: googleMapRef.current,
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(markerIconSvg),
          scaledSize: new window.google.maps.Size(42, 42),
          anchor: new window.google.maps.Point(21, 21)
        }
      });
    }

    // Add legacy single polyline
    if (polylineCoords && polylineCoords.length > 1) {
      const path = polylineCoords.map(pt => ({ lat: pt[0], lng: pt[1] }));
      const poly = new window.google.maps.Polyline({
        path: path,
        geodesic: true,
        strokeColor: '#6366f1',
        strokeOpacity: 0.85,
        strokeWeight: 4,
        map: googleMapRef.current
      });
      googlePolylinesRef.current.push(poly);
    }

    // Add multi-route polylines
    polylines.forEach(pl => {
      if (pl.coords && pl.coords.length > 1) {
        const path = pl.coords.map(pt => ({ lat: pt[0], lng: pt[1] }));
        const poly = new window.google.maps.Polyline({
          path: path,
          geodesic: true,
          strokeColor: pl.color || '#6366f1',
          strokeOpacity: pl.opacity || 0.85,
          strokeWeight: pl.weight || 4,
          map: googleMapRef.current
        });
        googlePolylinesRef.current.push(poly);
      }
    });

    // Auto-fit bounds
    const allPoints = [
      ...(effectiveBounds || []),
      ...(vehicleMarker?.lat != null ? [[vehicleMarker.lat, vehicleMarker.lng]] : []),
      ...markers.map(m => [m.lat, m.lng])
    ];

    if (allPoints.length > 1) {
      const googleBounds = new window.google.maps.LatLngBounds();
      allPoints.forEach(pt => googleBounds.extend({ lat: pt[0], lng: pt[1] }));
      googleMapRef.current.fitBounds(googleBounds);
    } else if (center && center[0] != null && center[1] != null) {
      googleMapRef.current.setCenter({ lat: center[0], lng: center[1] });
      googleMapRef.current.setZoom(zoom);
    }
  };

  // Google Maps load & setup hook
  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
    const isPlaceholder = !apiKey || apiKey === "AIzaSyDWnl720U58BRQISjw7jsxUlQyEJtSi1pA";

    window.gm_authFailure = () => {
      console.warn("Google Maps auth failure in MapWrapper. Swapped to Leaflet.");
      setMapType("leaflet");
    };

    const initGoogleMap = () => {
      if (!mapContainerRef.current || googleMapRef.current || mapType === "leaflet") return;
      try {
        googleMapRef.current = new window.google.maps.Map(mapContainerRef.current, {
          center: { lat: center[0] || 17.3850, lng: center[1] || 78.4867 },
          zoom: zoom,
          styles: googleMapStyle,
          disableDefaultUI: true,
          zoomControl: true,
          zoomControlOptions: {
            position: window.google.maps.ControlPosition.RIGHT_BOTTOM
          }
        });
        updateGoogleMapElements();
      } catch (err) {
        console.warn("Failed to init Google Map in MapWrapper. Using Leaflet.");
        setMapType("leaflet");
      }
    };

    if (isPlaceholder) {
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
          console.warn("Script load error. Swapped to Leaflet.");
          setMapType("leaflet");
        };
        document.head.appendChild(script);
      }

      let attempts = 0;
      const checkInterval = setInterval(() => {
        attempts++;
        if (mapType === "leaflet") {
          clearInterval(checkInterval);
        } else if (window.google && window.google.maps) {
          clearInterval(checkInterval);
          initGoogleMap();
        } else if (attempts >= 30) {
          clearInterval(checkInterval);
          console.warn("Google Maps script load timeout. Swapped to Leaflet.");
          setMapType("leaflet");
        }
      }, 100);
    }
  }, [mapType]);

  // Update elements when props change in Google Maps mode
  useEffect(() => {
    if (mapType === "google") {
      updateGoogleMapElements();
    }
  }, [markers, polylineCoords, polylines, bounds, vehicleMarker, center, zoom, mapType]);

  return (
    <div className="w-full h-full min-h-[300px] rounded-2xl overflow-hidden border border-white/10 shadow-inner relative">
      {/* Google Maps Render */}
      {mapType === "google" && (
        <div ref={mapContainerRef} className="w-full h-full" style={{ minHeight: "300px" }} />
      )}

      {/* Leaflet Fallback Render (Styled as Carto Dark Matter) */}
      {mapType === "leaflet" && (
        <MapContainer 
          key={mapKey}
          center={center} 
          zoom={zoom} 
          scrollWheelZoom={true}
          className="w-full h-full"
          style={{ minHeight: "300px" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"
            subdomains={["a", "b", "c", "d"]}
            crossOrigin=""
            keepBuffer={4}
            updateWhenIdle={false}
            maxZoom={19}
          />

          <ChangeView bounds={effectiveBounds} center={center} zoom={zoom} />

          {/* Markers */}
          {markers.map((marker, idx) => {
            let icon = DefaultIcon;
            if (marker.type === "driver") icon = DriverIcon;
            if (marker.type === "passenger") icon = PassengerIcon;
            if (marker.type === "sos") icon = SOSIcon;
            if (marker.type === "waypoint") icon = WaypointIcon;
            
            return (
              <Marker key={idx} position={[marker.lat, marker.lng]} icon={icon}>
                {marker.popupText && (
                  <Popup>
                    <div className="text-xs font-semibold py-0.5">{marker.popupText}</div>
                  </Popup>
                )}
              </Marker>
            );
          })}

          {/* Vehicle emoji marker */}
          {vehicleMarker && vehicleMarker.lat != null && vehicleMarker.lng != null && (
            <Marker
              position={[vehicleMarker.lat, vehicleMarker.lng]}
              icon={createVehicleEmojiIcon(vehicleMarker.emoji || "🚗", vehicleMarker.isCompleted)}
            >
              {vehicleMarker.popupText && (
                <Popup>
                  <div className="text-xs font-semibold py-0.5">{vehicleMarker.popupText}</div>
                </Popup>
              )}
            </Marker>
          )}

          {/* Legacy single polyline */}
          {polylineCoords && polylineCoords.length > 1 && (
            <>
              <Polyline positions={polylineCoords} color="#6366f1" weight={10} opacity={0.15} />
              <Polyline positions={polylineCoords} color="#6366f1" weight={4} opacity={0.95} dashArray="2, 6" />
            </>
          )}

          {/* Multi-route polylines */}
          {polylines.map((pl, idx) => (
            pl.coords && pl.coords.length > 1 && (
              <React.Fragment key={idx}>
                <Polyline positions={pl.coords} color={pl.color || "#6366f1"} weight={(pl.weight || 4) + 6} opacity={0.15} />
                <Polyline positions={pl.coords} color={pl.color || "#6366f1"} weight={pl.weight || 4} opacity={pl.opacity || 0.85} dashArray={pl.dashArray} />
              </React.Fragment>
            )
          ))}
        </MapContainer>
      )}
    </div>
  );
}

export { DriverIcon, PassengerIcon, SOSIcon, WaypointIcon };
