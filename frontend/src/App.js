import React, { useEffect, useState } from "react";
import { initPosthog } from "@/initPosthog";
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
import BioGasRajasthanInsights from "@/pages/BioGasRajasthanInsights";
import BioGasRajasthanMap from "@/pages/BioGasRajasthanMap";
import MangroveInsights from "@/pages/MangroveInsights";
import BiocharArtisanalInsights from "@/pages/BiocharArtisanalInsights";
import AllRadisu from "@/pages/AllRadisu";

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
  useEffect(() => {
    initPosthog();
  }, []);

  return (
    <div className="App">
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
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
              <Route path="/insights/bio-gas-rajasthan" element={<BioGasRajasthanInsights />} />
              <Route path="/insights/mangroves" element={<MangroveInsights />} />
              <Route path="/insights/biochar-artisanal" element={<BiocharArtisanalInsights />} />
              <Route path="/biogas-map" element={<BioGasRajasthanMap />} />
              <Route path="/all-radisu" element={<AllRadisu />} />
              <Route path="/map/biochar-artisanal" element={<MapView />} />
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
