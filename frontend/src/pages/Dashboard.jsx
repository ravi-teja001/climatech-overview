import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MapPin,
  Sprout,
  User,
  LogOut,
  Map,
  BarChart3,
  TrendingUp,
  Users,
  Layers,
  ChevronRight,
  Wheat
} from "lucide-react";
import { getOverviewStats } from "@/data/supabaseApi";

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, isLoggedIn, logout } = React.useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }
    
    const fetchStats = async () => {
      setLoading(true);
      try {
        const data = await getOverviewStats();
        setStats(data);
      } catch (error) {
        console.error('Error loading stats:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchStats();
  }, [isLoggedIn, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleViewMap = () => {
    navigate("/map");
  };

  if (!isLoggedIn) return null;

  return (
    <div className="min-h-screen bg-[#F5F7F2]" data-testid="dashboard">
      {/* Header */}
      <header className="bg-white border-b border-[#E1F2E6] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#1A4D2E] rounded-xl flex items-center justify-center">
              <MapPin className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-xl text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                AgriGeo
              </h1>
              <p className="text-xs text-slate-500">Varri Dashboard - Telangana</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button
              onClick={handleViewMap}
              data-testid="view-map-btn"
              className="bg-[#1A4D2E] hover:bg-[#163D26] text-white rounded-xl flex items-center gap-2"
            >
              <Map className="w-4 h-4" />
              View Map
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="rounded-xl flex items-center gap-2" data-testid="user-menu-btn">
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">{user?.name || "Demo User"}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={handleLogout} data-testid="logout-btn">
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-[#123220] mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Welcome back, {user?.name?.split(' ')[0] || 'User'}!
          </h2>
          <p className="text-slate-600">
            Overview of Varri (Rice) cultivation projects across Telangana districts.
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {loading ? (
            Array(4).fill(0).map((_, i) => (
              <Card key={i} className="p-6 rounded-2xl">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-20" />
              </Card>
            ))
          ) : (
            <>
              <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6] lift-hover">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-[#E1F2E6] rounded-xl flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 text-[#1A4D2E]" />
                  </div>
                  <span className="text-sm text-slate-500">Total Records</span>
                </div>
                <div className="text-3xl font-bold text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {stats?.total_projects?.toLocaleString() || 0}
                </div>
              </Card>

              <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6] lift-hover">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-[#FFFBEB] rounded-xl flex items-center justify-center">
                    <Layers className="w-5 h-5 text-[#D97706]" />
                  </div>
                  <span className="text-sm text-slate-500">Land Area</span>
                </div>
                <div className="text-3xl font-bold text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {stats?.total_land_area || 0}
                  <span className="text-sm font-normal text-slate-500 ml-1">ha</span>
                </div>
              </Card>

              <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6] lift-hover">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-[#E0F2FE] rounded-xl flex items-center justify-center">
                    <Users className="w-5 h-5 text-[#0284C7]" />
                  </div>
                  <span className="text-sm text-slate-500">Farmers</span>
                </div>
                <div className="text-3xl font-bold text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {stats?.farmer_count?.toLocaleString() || 0}
                </div>
              </Card>

              <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6] lift-hover">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-[#ECFDF5] rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <span className="text-sm text-slate-500">Districts</span>
                </div>
                <div className="text-3xl font-bold text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  6
                </div>
              </Card>
            </>
          )}
        </div>

        {/* Varri Project Card */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Project Overview
            </h3>
            <Button
              variant="ghost"
              onClick={handleViewMap}
              className="text-[#3F8F5E] hover:text-[#1A4D2E] hover:bg-[#E1F2E6]"
            >
              View on Map
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>

          <Card
            onClick={handleViewMap}
            data-testid="project-card-varri"
            className="overflow-hidden rounded-2xl border border-[#E1F2E6] bg-white lift-hover cursor-pointer group max-w-md"
          >
            <div className="relative h-48 overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1536054337653-84a6c770de0f?w=600"
                alt="Rice Paddy Field"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
              <div className="absolute top-3 left-3 w-12 h-12 rounded-xl flex items-center justify-center bg-green-100">
                <Wheat className="w-6 h-6 text-green-700" />
              </div>
            </div>
            <div className="p-5">
              <h4 className="font-semibold text-lg text-[#123220] mb-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Varri (Rice Cultivation)
              </h4>
              <p className="text-sm text-slate-500 mb-3">
                Telangana - 6 Districts, 14 Mandals
              </p>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-green-700">
                  {loading ? <Skeleton className="h-8 w-20" /> : stats?.total_projects?.toLocaleString() || 0}
                </span>
                <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                  Records
                </Badge>
              </div>
            </div>
          </Card>
        </div>

        {/* Districts Overview */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-[#123220] mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Districts Covered
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {['Jagtial', 'Mahabubnagar', 'Nagarkurnool', 'Narayanpet', 'Peddapalli', 'Wanaparthy'].map((district) => (
              <Card 
                key={district} 
                className="p-4 rounded-xl bg-white border border-[#E1F2E6] hover:border-[#3F8F5E] transition-colors cursor-pointer"
                onClick={() => navigate('/map')}
              >
                <div className="flex items-center gap-2 mb-2">
                  <MapPin className="w-4 h-4 text-[#3F8F5E]" />
                  <span className="font-medium text-[#123220] text-sm">{district}</span>
                </div>
                <p className="text-xs text-slate-500">Telangana</p>
              </Card>
            ))}
          </div>
        </div>

        {/* Season Info */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-3 h-3 rounded-full bg-[#10B981]"></div>
              <span className="font-medium text-[#123220]">Kharif Season</span>
            </div>
            <p className="text-sm text-slate-500">June - October (Monsoon crop)</p>
            <p className="text-xs text-slate-400 mt-2">Primary rice growing season in Telangana</p>
          </Card>

          <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-3 h-3 rounded-full bg-[#F59E0B]"></div>
              <span className="font-medium text-[#123220]">Rabi Season</span>
            </div>
            <p className="text-sm text-slate-500">November - April (Winter crop)</p>
            <p className="text-xs text-slate-400 mt-2">Secondary rice growing season</p>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
