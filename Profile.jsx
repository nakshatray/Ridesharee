import React, { useEffect, useState } from "react";
import { User, Shield, Award, Phone, Mail, Edit3, CheckCircle, Leaf, Trash2, Plus } from "lucide-react";
import axios from "axios";

export default function Profile() {
  const token = localStorage.getItem("token");
  const [user, setUser] = useState(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("Male");
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  // Emergency contact form states
  const [ecName, setEcName] = useState("");
  const [ecPhone, setEcPhone] = useState("");
  const [ecRelation, setEcRelation] = useState("");
  const [ecEmail, setEcEmail] = useState("");

  const fetchProfile = () => {
    axios.get("http://localhost:9000/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        setUser(res.data);
        setName(res.data.profile?.name || "");
        setPhone(res.data.profile?.phone || "");
        setGender(res.data.profile?.gender || "Male");
      })
      .catch(err => console.log(err));
  };

  const fetchContacts = () => {
    axios.get("http://localhost:9000/api/auth/emergency-contacts", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => setContacts(res.data))
      .catch(() => { }); // endpoint may not exist yet, silently fail
  };

  useEffect(() => {
    fetchProfile();
    fetchContacts();
  }, [token]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post("http://localhost:9000/api/auth/profile", {
        name, phone, gender,
        profile_photo_url: user?.profile?.profile_photo_url || ""
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSaved(true);
      setEditing(false);
      fetchProfile();
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    if (!ecName || !ecPhone) return;
    try {
      const res = await axios.post("http://localhost:9000/api/auth/emergency-contacts", {
        name: ecName, phone: ecPhone,
        relationship: ecRelation,
        email: ecEmail
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setContacts([...contacts, res.data]);
      setEcName(""); setEcPhone(""); setEcRelation(""); setEcEmail("");
    } catch (err) {
      console.log(err);
    }
  };

  const handleDeleteContact = async (id) => {
    try {
      await axios.delete(`http://localhost:9000/api/auth/emergency-contacts/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setContacts(contacts.filter(c => c.id !== id));
    } catch (err) {
      console.log(err);
    }
  };

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const score = user.trust_score || 50;
  let trustColor = "text-red-400";
  let trustBg = "bg-red-500/10 border-red-500/30";
  if (score >= 75) { trustColor = "text-emerald-400"; trustBg = "bg-emerald-500/10 border-emerald-500/30"; }
  else if (score >= 50) { trustColor = "text-yellow-400"; trustBg = "bg-yellow-500/10 border-yellow-500/30"; }

  return (
    <div className="flex-1 px-6 py-8 flex flex-col gap-6 max-w-5xl mx-auto w-full relative">
      <div className="aurora-container">
        <div className="aurora-orb aurora-indigo" style={{ opacity: 0.05 }}></div>
        <div className="aurora-orb aurora-purple" style={{ opacity: 0.05 }}></div>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">My Profile</h1>
        <p className="text-gray-400 text-sm mt-1">Manage your identity, trust score, and emergency contacts.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="glass-card rounded-3xl p-6 border flex flex-col items-center gap-4">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center overflow-hidden">
            {user.profile?.profile_photo_url ? (
              <img src={user.profile.profile_photo_url} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="w-9 h-9 text-indigo-400" />
            )}
          </div>

          <div className="text-center">
            <h2 className="text-xl font-extrabold text-white">{user.profile?.name || "User"}</h2>
            <p className="text-xs text-gray-400 mt-0.5 flex items-center justify-center gap-1">
              <Mail className="w-3 h-3" /> {user.email}
            </p>
          </div>

          {/* Trust Score Ring */}
          <div className={`w-full border rounded-2xl p-4 flex flex-col items-center gap-1 ${trustBg}`}>
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Commuter Trust Score</span>
            <span className={`text-4xl font-extrabold ${trustColor}`}>{score}</span>
            <span className="text-xs text-gray-500">/ 100</span>
            <div className="w-full bg-white/10 h-1.5 rounded-full mt-1 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${score >= 75 ? "bg-emerald-400" : score >= 50 ? "bg-yellow-400" : "bg-red-400"}`}
                style={{ width: `${score}%` }}
              />
            </div>
          </div>

          <div className={`w-full px-3 py-2 rounded-xl text-xs font-bold text-center border ${trustBg} ${trustColor}`}>
            {score >= 75 ? "✓ Verified Commuter" : score >= 50 ? "⚡ Standard Commuter" : "⚠ Build Your Trust"}
          </div>
        </div>

        {/* Edit Profile Form */}
        <div className="lg:col-span-2 glass-card rounded-3xl p-6 border flex flex-col gap-5">
          <div className="flex justify-between items-center">
            <h3 className="font-extrabold text-lg text-white">Profile Details</h3>
            {!editing ? (
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-600/30 text-xs font-bold transition-all"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Profile
              </button>
            ) : (
              <button
                onClick={() => setEditing(false)}
                className="text-xs text-gray-400 hover:text-white transition-all"
              >
                Cancel
              </button>
            )}
          </div>

          {saved && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
              <CheckCircle className="w-4 h-4" /> Profile saved successfully!
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  disabled={!editing}
                  className="glass-input disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="Your full name"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    disabled={!editing}
                    className="w-full pl-10 glass-input disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-500" />
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full pl-10 glass-input opacity-50 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Gender</label>
                <select
                  value={gender}
                  onChange={e => setGender(e.target.value)}
                  disabled={!editing}
                  className="glass-input disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ backgroundColor: "#0a0b10" }}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {editing && (
              <button
                type="submit"
                disabled={loading}
                className="mt-2 bg-gradient-to-r from-indigo-600 to-emerald-500 hover:from-indigo-700 hover:to-emerald-600 text-white font-bold py-3 rounded-xl shadow-lg transition-all"
              >
                {loading ? "Saving..." : "Save Changes"}
              </button>
            )}
          </form>

          {/* Account Info */}
          <div className="border-t border-white/5 pt-5 flex flex-col gap-3">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Account Info</span>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col gap-0.5 text-xs">
                <span className="text-gray-400">Role</span>
                <span className="text-white font-bold capitalize">{user.role}</span>
              </div>
              <div className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col gap-0.5 text-xs">
                <span className="text-gray-400">Account Status</span>
                <span className="text-emerald-400 font-bold">{user.is_active ? "Active" : "Suspended"}</span>
              </div>
              <div className="bg-white/5 border border-white/5 rounded-xl p-3 flex flex-col gap-0.5 text-xs">
                <span className="text-gray-400">Member Since</span>
                <span className="text-white font-bold">
                  {user.created_at ? new Date(user.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "N/A"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Contacts */}
      <div className="glass-card rounded-3xl p-6 border flex flex-col gap-5">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-emerald-400" />
          <h3 className="font-extrabold text-lg text-white">Emergency SOS Contacts</h3>
          <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 ml-auto">
            {contacts.length} / 5 Added
          </span>
        </div>

        <p className="text-xs text-gray-400 leading-relaxed">
          These contacts will be alerted immediately with your GPS coordinates if you trigger the SOS panic button during a ride.
        </p>

        {/* Add Contact Form */}
        {contacts.length < 5 && (
          <form onSubmit={handleAddContact} className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <input
              type="text" placeholder="Full Name" value={ecName}
              onChange={e => setEcName(e.target.value)} required
              className="glass-input text-xs py-2 px-3"
            />
            <input
              type="tel" placeholder="Phone Number" value={ecPhone}
              onChange={e => setEcPhone(e.target.value)} required
              className="glass-input text-xs py-2 px-3"
            />
            <input
              type="text" placeholder="Relationship (e.g. Dad)" value={ecRelation}
              onChange={e => setEcRelation(e.target.value)}
              className="glass-input text-xs py-2 px-3"
            />
            <div className="flex gap-2">
              <input
                type="email" placeholder="Email (optional)" value={ecEmail}
                onChange={e => setEcEmail(e.target.value)}
                className="flex-1 glass-input text-xs py-2 px-3"
              />
              <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded-xl transition-all">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* Contacts List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {contacts.length === 0 ? (
            <div className="col-span-full text-xs text-gray-500 italic text-center py-6">
              No emergency contacts added yet. Add up to 5 contacts who will be notified in an SOS event.
            </div>
          ) : (
            contacts.map(contact => (
              <div key={contact.id} className="bg-white/5 border border-white/5 rounded-2xl p-4 flex justify-between items-start text-xs">
                <div className="flex flex-col gap-0.5">
                  <span className="font-bold text-white text-sm">{contact.name}</span>
                  <span className="text-gray-400">{contact.relationship || "Contact"}</span>
                  <span className="text-gray-500">{contact.phone}</span>
                  {contact.email && <span className="text-gray-500">{contact.email}</span>}
                </div>
                <button
                  onClick={() => handleDeleteContact(contact.id)}
                  className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
