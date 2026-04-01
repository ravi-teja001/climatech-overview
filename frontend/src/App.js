import React, { useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import Dashboard from "@/pages/Dashboard";
import MapView from "@/pages/MapView";
import VarriInsights from "@/pages/VarriInsights";
import AgroforestryInsights from "@/pages/AgroforestryInsights";
import BiocharInsights from "@/pages/BiocharInsights";
import BiodigesterInsights from "@/pages/BiodigesterInsights";

// Simple auth context with static user
export const AuthContext = React.createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState({
    user_id: "user_demo123",
    name: "User",
    email: "demo@agrigeo.com",
    picture: null,
  });
  const [isLoggedIn, setIsLoggedIn] = useState(true);

  const login = () => {
    setUser({
      user_id: "user_demo123",
      name: "User",
      email: "demo@agrigeo.com",
      picture: null
    });
    setIsLoggedIn(true);
  };

  const logout = () => {
    setUser(null);
    setIsLoggedIn(false);
  };

  return (
    <AuthContext.Provider value={{ user, isLoggedIn, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

function App() {
  return (
    <div className="App">
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/login" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/insights/varri" element={<VarriInsights />} />
              <Route path="/insights/agroforestry" element={<AgroforestryInsights />} />
              <Route path="/insights/biochar" element={<BiocharInsights />} />
              <Route path="/insights/biodigester" element={<BiodigesterInsights />} />
              <Route path="/map" element={<MapView />} />
              <Route path="/map/:projectType" element={<MapView />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <Toaster position="top-right" richColors />
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </div>
  );
}

export default App;
