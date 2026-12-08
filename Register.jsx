import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, Phone, UserCheck, Shield, Award, Sparkles, CheckCircle, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

const capitalize = (str) => str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Register, 2: Upload Photo, 3: Verify & Emergency Contact
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("Male");

  // Photo Simulation
  const [photoUrl, setPhotoUrl] = useState("https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80");

  // Emergency Contacts
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [emergencyRelation, setEmergencyRelation] = useState("");
  const [emergencyEmail, setEmergencyEmail] = useState("");
  const [contacts, setContacts] = useState([]);

  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifySuccess, setVerifySuccess] = useState(false);

  // Step 1: Submit Credentials
  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      // 1. Create account
      const res = await axios.post("http://localhost:9000/api/auth/register", {
        email,
        password
      });

      // 2. Automatically login to get JWT
      const loginRes = await axios.post("http://localhost:9000/api/auth/login", {
        email,
        password
      });

      const jwt = loginRes.data.access_token;
      setToken(jwt);
      localStorage.setItem("token", jwt);

      // Initialize Name
      setName(capitalize(email.split("@")[0]));
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Upload Profile Photo & Update Profile details
  const handleProfileDetails = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Upload photo URL details
      await axios.post(`http://localhost:9000/api/auth/upload-photo?photo_url=${encodeURIComponent(photoUrl)}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Update Profile particulars
      await axios.post("http://localhost:9000/api/auth/profile", {
        name,
        phone,
        gender,
        profile_photo_url: photoUrl
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setStep(3);
    } catch (err) {
      setError("Failed to update profile details.");
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Verify & Save Emergency Contact
  const addEmergencyContact = async (e) => {
    e.preventDefault();
    if (!emergencyName || !emergencyPhone) return;
    try {
      const res = await axios.post("http://localhost:9000/api/auth/emergency-contacts", {
        name: emergencyName,
        phone: emergencyPhone,
        relationship: emergencyRelation,
        email: emergencyEmail
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setContacts([...contacts, res.data]);
      setEmergencyName("");
      setEmergencyPhone("");
      setEmergencyRelation("");
      setEmergencyEmail("");
    } catch (err) {
      setError("Failed to save emergency contact.");
    }
  };

  const handleVerifyEmail = async () => {
    try {
      await axios.post("http://localhost:9000/api/auth/verify-email", {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVerifySuccess(true);
    } catch (err) {
      setError("Verification failed.");
    }
  };

  const finishOnboarding = () => {
    navigate("/dashboard");
  };



  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 relative">
      <div className="aurora-container">
        <div className="aurora-orb aurora-indigo"></div>
        <div className="aurora-orb aurora-purple"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-lg glass-card rounded-3xl p-8 border shadow-2xl relative"
      >
        <div className="flex flex-col items-center mb-6">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
            className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-emerald-500 flex items-center justify-center shadow-lg mb-2"
          >
            <Sparkles className="w-6 h-6 text-white" />
          </motion.div>
          <h2 className="text-2xl font-extrabold text-white">Create your Account</h2>

          {/* Animated Step Progress Bar */}
          <div className="flex items-center gap-2 mt-3">
            {[1, 2, 3].map((s) => (
              <React.Fragment key={s}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500 ${
                  step > s ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30" :
                  step === s ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 animate-pulse" :
                  "bg-white/10 text-gray-500 border border-white/10"
                }`}>
                  {step > s ? <CheckCircle className="w-4 h-4" /> : s}
                </div>
                {s < 3 && <ChevronRight className={`w-4 h-4 transition-colors duration-500 ${step > s ? "text-emerald-400" : "text-gray-600"}`} />}
              </React.Fragment>
            ))}
          </div>
          <p className="text-gray-400 text-xs mt-2">
            {step === 1 ? "Create Credentials" : step === 2 ? "Profile Setup" : "Verify & Safety"}
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-2.5 rounded-lg text-sm mb-6">
            {error}
          </div>
        )}

        {/* Step 1 Form: Credentials */}
        {step === 1 && (
          <form onSubmit={handleRegister} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type="email"
                  required
                  placeholder="name@domain.com"
                  className="w-full pl-10 glass-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  className="w-full pl-10 glass-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/40 hover:-translate-y-0.5 transition-all text-sm"
            >
              {loading ? "Creating Account..." : "Continue to Profile Setup"}
            </button>

            <p className="text-center text-xs text-gray-400 mt-2">
              Already have an account? <Link to="/login" className="text-indigo-400 hover:underline">Log In</Link>
            </p>
          </form>
        )}

        {/* Step 2 Form: Profile Photo & Details */}
        {step === 2 && (
          <form onSubmit={handleProfileDetails} className="flex flex-col gap-4">
            <div className="flex flex-col items-center gap-2 mb-2">
              <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Choose Profile Photo</span>
              <div className="flex gap-3">
                {/* Simulated Photo options */}
                {["1535713875002-d1d0cf377fde", "1494790108377-be9c29b29330", "1507003211169-0a1dd7228f2d"].map((id) => {
                  const url = `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=150&q=80`;
                  return (
                    <img
                      key={id}
                      src={url}
                      alt="Choice"
                      onClick={() => setPhotoUrl(url)}
                      className={`w-14 h-14 rounded-full object-cover cursor-pointer border-2 transition-all ${photoUrl === url ? "border-indigo-500 scale-105 shadow-[0_0_10px_rgba(99,102,241,0.4)]" : "border-transparent opacity-60 hover:opacity-100"}`}
                    />
                  );
                })}
              </div>
              <p className="text-[10px] text-emerald-400 font-semibold mt-1">✓ Complete profile upload: +10 Trust Score</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  required
                  placeholder="John Doe"
                  className="w-full pl-10 glass-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  className="w-full pl-10 glass-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Gender</label>
              <select
                className="w-full glass-input"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="Male" className="bg-darkBg text-white">Male</option>
                <option value="Female" className="bg-darkBg text-white">Female</option>
                <option value="Other" className="bg-darkBg text-white">Other</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-lg"
            >
              Save Profile Details
            </button>
          </form>
        )}

        {/* Step 3 Form: Verify & Emergency Contact */}
        {step === 3 && (
          <div className="flex flex-col gap-5">
            {/* Email Verification Box */}
            <div className="border border-white/5 bg-white/5 p-4 rounded-2xl flex flex-col gap-2.5">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-indigo-400" />
                  <span className="font-bold text-sm text-white">Email Verification</span>
                </div>
                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">+10 Score</span>
              </div>
              <p className="text-xs text-gray-400">Verifying your email confirms account authenticity. Highly recommended for passenger matchings.</p>
              {verifySuccess ? (
                <div className="w-full bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold py-2.5 rounded-lg text-center flex items-center justify-center gap-2">
                  <CheckCircle className="w-4 h-4" /> Email Verified! Trust Score +10
                </div>
              ) : (
                <button
                  onClick={handleVerifyEmail}
                  className="w-full bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/20 text-xs font-bold py-2 rounded-lg transition-all"
                >
                  Verify Email Now
                </button>
              )}
            </div>

            {/* Emergency Contacts Setup */}
            <form onSubmit={addEmergencyContact} className="border border-white/5 bg-white/5 p-4 rounded-2xl flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-emerald-400" />
                  <span className="font-bold text-sm text-white font-sans">Emergency SOS Contacts</span>
                </div>
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Max 5</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Contact Name"
                  className="glass-input text-xs py-2 px-3"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                />
                <input
                  type="tel"
                  placeholder="Phone"
                  className="glass-input text-xs py-2 px-3"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Relationship"
                  className="glass-input text-xs py-2 px-3"
                  value={emergencyRelation}
                  onChange={(e) => setEmergencyRelation(e.target.value)}
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  className="glass-input text-xs py-2 px-3"
                  value={emergencyEmail}
                  onChange={(e) => setEmergencyEmail(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/20 text-xs font-bold py-2 rounded-lg transition-all"
              >
                + Add Emergency Contact
              </button>

              {/* Added list */}
              {contacts.length > 0 && (
                <div className="flex flex-col gap-1.5 mt-2">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Contacts added:</span>
                  {contacts.map((c, i) => (
                    <div key={i} className="flex justify-between items-center bg-darkBg/60 px-3 py-1.5 rounded-lg border border-white/5 text-[11px]">
                      <span className="text-white font-medium">{c.name} ({c.relationship || "Contact"})</span>
                      <span className="text-gray-400">{c.phone}</span>
                    </div>
                  ))}
                </div>
              )}
            </form>

            <button
              onClick={finishOnboarding}
              className="mt-2 w-full bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-700 hover:to-emerald-600 text-white font-bold py-3.5 rounded-xl shadow-lg hover:shadow-indigo-500/10 text-sm"
            >
              Complete Onboarding & Go to Dashboard
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
