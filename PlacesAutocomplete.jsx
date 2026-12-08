import React, { useRef, useEffect, useState } from "react";
import { MapPin, Loader } from "lucide-react";

/**
 * PlacesAutocomplete
 * Reusable location search input with Google Places support and a robust OpenStreetMap Nominatim fallback.
 *
 * Props:
 *   placeholder  – Input placeholder text
 *   value        – Controlled display string (address text)
 *   onSelect     – Called with { name, lat, lng } when user picks a place
 *   icon         – Optional ReactNode icon (defaults to MapPin)
 *   iconColor    – Tailwind color class for default icon (default: text-indigo-400)
 *   id           – Optional unique id for the input element
 *   required     – Whether input is required
 */
export default function PlacesAutocomplete({
  placeholder = "Search location...",
  value = "",
  onSelect,
  icon,
  iconColor = "text-indigo-400",
  id,
  required = false,
}) {
  const inputRef = useRef(null);
  const autocompleteRef = useRef(null);
  const dropdownRef = useRef(null);
  const [inputValue, setInputValue] = useState(value);
  const [isLoading, setIsLoading] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);

  // Fallback states (used if Google Maps fails to load or fails authentication)
  const [useFallback, setUseFallback] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Sync external value changes (e.g. on reset)
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Monitor Google Maps authentication status
  useEffect(() => {
    const checkGoogleError = setInterval(() => {
      if (window._googleMapsError) {
        setUseFallback(true);
        setGoogleReady(false);
        clearInterval(checkGoogleError);
      }
    }, 300);
    return () => clearInterval(checkGoogleError);
  }, []);

  // Wait for Google Maps to load, then initialize Autocomplete
  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    const isPlaceholderKey = !apiKey || apiKey === "AIzaSyDWnl720U58BRQISjw7jsxUlQyEJtSi1pA";

    if (isPlaceholderKey) {
      console.info("[PlacesAutocomplete] Default placeholder key detected. Bypassing Google Maps and using Nominatim.");
      setUseFallback(true);
      setGoogleReady(false);
      return;
    }

    // Load Google Maps script dynamically if not already loaded
    if (!document.getElementById("google-maps-script")) {
      const script = document.createElement("script");
      script.id = "google-maps-script";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=initGoogleMaps`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    let attempts = 0;
    const maxAttempts = 40; // 4 seconds total

    const tryInit = () => {
      attempts++;
      if (window._googleMapsError) {
        console.warn("[PlacesAutocomplete] Google Maps error detected. Forcing fallback to Nominatim.");
        setUseFallback(true);
        setGoogleReady(false);
      } else if (window.google && window.google.maps && window.google.maps.places) {
        setGoogleReady(true);
        initAutocomplete();
      } else if (attempts < maxAttempts) {
        setTimeout(tryInit, 100);
      } else {
        console.warn("[PlacesAutocomplete] Google Maps API not loaded. Falling back to Nominatim.");
        setUseFallback(true);
        setGoogleReady(false);
      }
    };

    const initAutocomplete = () => {
      if (!inputRef.current || autocompleteRef.current) return;

      try {
        const ac = new window.google.maps.places.Autocomplete(inputRef.current, {
          componentRestrictions: { country: "in" },
          fields: ["geometry", "formatted_address", "name"],
          types: ["geocode", "establishment"],
        });

        ac.addListener("place_changed", () => {
          const place = ac.getPlace();
          if (!place.geometry || !place.geometry.location) {
            console.warn("[PlacesAutocomplete] No geometry for selected place");
            return;
          }
          const lat = place.geometry.location.lat();
          const lng = place.geometry.location.lng();
          const name = place.formatted_address || place.name || inputRef.current.value;

          setInputValue(name);
          if (onSelect) onSelect({ name, lat, lng });
        });

        autocompleteRef.current = ac;
      } catch (err) {
        console.error("[PlacesAutocomplete] Failed to initialize Google Autocomplete:", err);
        setUseFallback(true);
        setGoogleReady(false);
      }
    };

    tryInit();

    // Cleanup
    return () => {
      if (autocompleteRef.current && window.google?.maps?.event) {
        window.google.maps.event.clearInstanceListeners(autocompleteRef.current);
        autocompleteRef.current = null;
      }
    };
  }, [onSelect]);

  // Debounce the input query for the Nominatim geocoding API
  useEffect(() => {
    if (!useFallback || !inputValue.trim() || inputValue === value) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedQuery(inputValue);
    }, 400);
    return () => clearTimeout(timer);
  }, [inputValue, useFallback, value]);

  // Fetch search predictions from OpenStreetMap Nominatim
  useEffect(() => {
    if (!useFallback || !debouncedQuery.trim()) return;

    const fetchSuggestions = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
            debouncedQuery
          )}&format=json&limit=5&countrycodes=in`,
          {
            headers: {
              "Accept-Language": "en-US,en;q=0.9",
              "User-Agent": "SmartMove-AI/1.0 (Location Autocomplete Fallback)"
            }
          }
        );
        if (response.ok) {
          const data = await response.json();
          const formatted = data.map((item) => ({
            name: item.display_name,
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon)
          }));
          setSuggestions(formatted);
          setShowDropdown(true);
        }
      } catch (err) {
        console.error("[PlacesAutocomplete] Nominatim fallback failed:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSuggestions();
  }, [debouncedQuery, useFallback]);

  // Close dropdown when user clicks outside the component
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative w-full font-sans" ref={dropdownRef}>
      {/* Icon */}
      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10">
        {isLoading ? (
          <Loader className="w-4 h-4 text-indigo-400 animate-spin" />
        ) : icon ? (
          icon
        ) : (
          <MapPin className={`w-4 h-4 ${iconColor}`} />
        )}
      </div>

      {/* Input */}
      <input
        key={useFallback ? "fallback" : "google"}
        ref={inputRef}
        id={id}
        type="text"
        required={required}
        placeholder={placeholder}
        value={inputValue}
        onChange={(e) => {
          setInputValue(e.target.value);
          if (useFallback) {
            setShowDropdown(true);
          }
        }}
        className="w-full pl-10 pr-4 glass-input text-sm"
        autoComplete="off"
        style={{ paddingLeft: "2.5rem" }}
      />

      {/* Google branding */}
      {googleReady && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <span className="text-[9px] text-gray-500 font-medium">powered by</span>
        </div>
      )}

      {/* Nominatim Suggestions Dropdown */}
      {useFallback && showDropdown && suggestions.length > 0 && (
        <ul className="absolute z-50 w-full mt-1.5 bg-[#0a0b10]/95 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden shadow-2xl max-h-60 overflow-y-auto">
          {suggestions.map((item, index) => (
            <li
              key={index}
              onClick={() => {
                setInputValue(item.name);
                setShowDropdown(false);
                if (onSelect) {
                  onSelect({ name: item.name, lat: item.lat, lng: item.lng });
                }
              }}
              className="px-4 py-2.5 hover:bg-white/5 text-xs text-gray-200 cursor-pointer border-b border-white/5 last:border-b-0 flex items-start gap-2.5 transition-all"
            >
              <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
              <span>{item.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
