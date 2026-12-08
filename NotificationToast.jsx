import React, { useEffect, useState, createContext, useContext } from "react";
import { Bell, Info, ShieldAlert, CheckCircle, XCircle, Sparkles, CloudRain } from "lucide-react";
import axios from "axios";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const [activeToast, setActiveToast] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const token = localStorage.getItem("token");
  
  // Fetch unread count initially
  const fetchUnread = () => {
    if (!token) return;
    axios.get("http://localhost:9000/api/notifications", {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(res => {
      const unread = res.data.filter(n => !n.is_read).length;
      setUnreadCount(unread);
    })
    .catch(err => console.log("Failed to fetch notifications: ", err));
  };

  useEffect(() => {
    fetchUnread();
  }, [token]);

  useEffect(() => {
    if (!token) return;

    // Decode token to get user_id
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(window.atob(base64));
      const userId = payload.user_id;

      const wsHost = window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname;
      const wsPort = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.match(/^\d+\.\d+\.\d+\.\d+$/)) ? ':9000' : '';
      const ws = new WebSocket(`ws://${wsHost}${wsPort}/ws/notifications/${userId}`);

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        showToast(data.title, data.message, data.category);
        fetchUnread();
      };

      ws.onclose = () => {
        console.log("[WS Notifications] Closed, reconnecting...");
      };

      return () => ws.close();
    } catch (e) {
      console.log("Error binding notification socket: ", e);
    }
  }, [token]);

  const showToast = (title, message, category) => {
    setActiveToast({ id: Date.now(), title, message, category });
    
    // Auto dismiss after 5s
    setTimeout(() => {
      setActiveToast(prev => (prev && prev.title === title ? null : prev));
    }, 5000);
  };

  const getIcon = (category) => {
    const c = category.toLowerCase();
    if (c.includes("sos") || c.includes("danger") || c.includes("deviation")) {
      return <ShieldAlert className="w-5 h-5 text-red-400" />;
    }
    if (c.includes("accept") || c.includes("completed") || c.includes("verified")) {
      return <CheckCircle className="w-5 h-5 text-emerald-400" />;
    }
    if (c.includes("reject") || c.includes("cancel")) {
      return <XCircle className="w-5 h-5 text-rose-400" />;
    }
    if (c.includes("weather") || c.includes("rain")) {
      return <CloudRain className="w-5 h-5 text-yellow-400" />;
    }
    if (c.includes("ai") || c.includes("suggestion")) {
      return <Sparkles className="w-5 h-5 text-purple-400" />;
    }
    return <Info className="w-5 h-5 text-indigo-400" />;
  };

  const getToastStyle = (category) => {
    const c = category.toLowerCase();
    if (c.includes("sos") || c.includes("danger") || c.includes("deviation")) {
      return "border-red-500/30 bg-red-500/10 shadow-red-500/5";
    }
    if (c.includes("accept") || c.includes("completed") || c.includes("verified")) {
      return "border-emerald-500/30 bg-emerald-500/10 shadow-emerald-500/5";
    }
    if (c.includes("weather") || c.includes("rain")) {
      return "border-yellow-500/30 bg-yellow-500/10 shadow-yellow-500/5";
    }
    return "border-indigo-500/30 bg-indigo-500/10 shadow-indigo-500/5";
  };

  return (
    <NotificationContext.Provider value={{ showToast, unreadCount, fetchUnread }}>
      {children}
      {/* Toast Alert Portal */}
      {activeToast && (
        <div className={`fixed top-4 right-4 z-[9999] flex gap-3 p-4 rounded-xl border glass backdrop-blur-xl animate-float max-w-sm shadow-2xl ${getToastStyle(activeToast.category)}`}>
          <div className="mt-0.5">{getIcon(activeToast.category)}</div>
          <div className="flex-1 flex flex-col gap-0.5">
            <span className="font-bold text-sm text-white">{activeToast.title}</span>
            <span className="text-xs text-gray-300 leading-relaxed">{activeToast.message}</span>
          </div>
          <button 
            onClick={() => setActiveToast(null)} 
            className="text-gray-500 hover:text-white text-xs font-semibold px-1 align-top self-start"
          >
            ✕
          </button>
        </div>
      )}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
