import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

// Components
import Navbar from "./components/Navbar";
import PrivateRoute from "./components/PrivateRoute";
import { NotificationProvider } from "./components/NotificationToast";

// Pages
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import TransitSync from "./pages/TransitSync";
import RideShare from "./pages/RideShare";
import SmartCommute from "./pages/SmartCommute";
import TravelTwin from "./pages/TravelTwin";
import AIAssistant from "./pages/AIAssistant";
import AdminDashboard from "./pages/AdminDashboard";
import Profile from "./pages/Profile";
import TrackingPage from "./pages/TrackingPage";

export default function App() {
  return (
    <Router>
      <NotificationProvider>
        <div className="flex flex-col min-h-screen relative">
          <Navbar />
          
          {/* Main workspace container */}
          <main className="flex-1 flex flex-col">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              {/* Public live-tracking page — accessible without login */}
              <Route path="/track/:rideId" element={<TrackingPage />} />
              
              {/* Private Routes */}
              <Route path="/dashboard" element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              } />
              <Route path="/transitsync" element={
                <PrivateRoute>
                  <TransitSync />
                </PrivateRoute>
              } />
              <Route path="/rideshare" element={
                <PrivateRoute>
                  <RideShare />
                </PrivateRoute>
              } />
              <Route path="/smartcommute" element={
                <PrivateRoute>
                  <SmartCommute />
                </PrivateRoute>
              } />
              <Route path="/traveltwin" element={
                <PrivateRoute>
                  <TravelTwin />
                </PrivateRoute>
              } />
              <Route path="/ai-assistant" element={
                <PrivateRoute>
                  <AIAssistant />
                </PrivateRoute>
              } />
              <Route path="/admin" element={
                <PrivateRoute>
                  <AdminDashboard />
                </PrivateRoute>
              } />
              <Route path="/profile" element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              } />
            </Routes>
          </main>
        </div>
      </NotificationProvider>
    </Router>
  );
}
