import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "@/App";
import axios from "axios";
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
  Trees,
  Droplets,
  Flame,
  User,
  LogOut,
  Map,
  BarChart3,
  TrendingUp,
  Users,
  Layers,
  ChevronRight,
  RefreshCw
} from "lucide-react";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = React.useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const projectTypes = [
    {
      key: "biochar",
      name: "Biochar",
      icon: <Flame className="w-6 h-6" />,
      color: "#8B4513",
      bgColor: "rgba(139, 69, 19, 0.1)",
      image: "https://images.unsplash.com/photo-1666987570506-f8c3e05b6c58?w=400"
    },
    {
      key: "varri",
      name: "Varri",
      icon: <Sprout className="w-6 h-6" />,
      color: "#059669",
      bgColor: "rgba(5, 150, 105, 0.1)",
      image: "https://images.unsplash.com/photo-1763397929062-eb0582008877?w=400"
    },
    {
      key: "agroforestry",
      name: "Agroforestry",
      icon: <Trees className="w-6 h-6" />,
      color: "#1A4D2E",
      bgColor: "rgba(26, 77, 46, 0.1)",
      image: "https://images.unsplash.com/photo-1698150098242-cc61d0df20eb?w=400"
    },
    {
      key: "biodigester",
      name: "Biodigester",
      icon: <Droplets className="w-6 h-6" />,
      color: "#7C3AED",
      bgColor: "rgba(124, 58, 237, 0.1)",
      image: "https://images.pexels.com/photos/2371970/pexels-photo-2371970.jpeg?auto=compress&w=400"
    }
  ];

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/stats/overview`, {
        withCredentials: true
      });
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
      if (error.response?.status === 401) {
        navigate("/login");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSeedData = async () => {
    setSeeding(true);
    try {
      await axios.post(`${API}/seed-data`, {}, { withCredentials: true });
      toast.success("Sample data seeded successfully!");
      fetchStats();
    } catch (error) {
      console.error("Error seeding data:", error);
      toast.error("Failed to seed data");
    } finally {
      setSeeding(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleProjectClick = (projectType) => {
    navigate(`/map/${projectType}`);
  };

  const handleViewAllMap = () => {
    navigate("/map");
  };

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
              <p className="text-xs text-slate-500">Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button
              onClick={handleViewAllMap}
              data-testid="view-map-btn"
              className="bg-[#1A4D2E] hover:bg-[#163D26] text-white rounded-xl flex items-center gap-2"
            >
              <Map className="w-4 h-4" />
              View Map
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="rounded-xl flex items-center gap-2" data-testid="user-menu-btn">
                  {user?.picture ? (
                    <img src={user.picture} alt={user.name} className="w-6 h-6 rounded-full" />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">{user?.name || "User"}</span>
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
            Here's an overview of your agricultural sustainability projects across India.
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {loading ? (
            Array(4).fill(0).map((_, i) => (
              <Card key={i} className="p-6 rounded-2xl">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-16" />
              </Card>
            ))
          ) : (
            <>
              <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6] lift-hover">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-[#E1F2E6] rounded-xl flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 text-[#1A4D2E]" />
                  </div>
                  <span className="text-sm text-slate-500">Total Projects</span>
                </div>
                <div className="text-3xl font-bold text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {stats?.total_projects || 0}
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
                  <span className="text-sm font-normal text-slate-500 ml-1">acres</span>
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
                  {stats?.farmer_count || 0}
                </div>
              </Card>

              <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6] lift-hover">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-[#ECFDF5] rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <span className="text-sm text-slate-500">Active</span>
                </div>
                <div className="text-3xl font-bold text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {stats?.by_status?.active || 0}
                </div>
              </Card>
            </>
          )}
        </div>

        {/* Seed Data Button (if no data) */}
        {!loading && stats?.total_projects === 0 && (
          <div className="mb-8 p-6 bg-[#FFFBEB] border border-[#F59E0B]/20 rounded-2xl text-center">
            <p className="text-[#92400E] mb-4">
              No project data found. Would you like to seed sample data for demonstration?
            </p>
            <Button
              onClick={handleSeedData}
              disabled={seeding}
              data-testid="seed-data-btn"
              className="bg-[#D97706] hover:bg-[#B45309] text-white rounded-xl"
            >
              {seeding ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Seeding...
                </>
              ) : (
                "Seed Sample Data"
              )}
            </Button>
          </div>
        )}

        {/* Project Cards */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Projects by Type
            </h3>
            <Button
              variant="ghost"
              onClick={handleViewAllMap}
              className="text-[#3F8F5E] hover:text-[#1A4D2E] hover:bg-[#E1F2E6]"
            >
              View All on Map
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {projectTypes.map((project) => (
              <Card
                key={project.key}
                onClick={() => handleProjectClick(project.key)}
                data-testid={`project-card-${project.key}`}
                className="overflow-hidden rounded-2xl border border-[#E1F2E6] bg-white lift-hover cursor-pointer group"
              >
                <div className="relative h-36 overflow-hidden">
                  <img
                    src={project.image}
                    alt={project.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                  <div
                    className="absolute top-3 left-3 w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: project.bgColor }}
                  >
                    <span style={{ color: project.color }}>{project.icon}</span>
                  </div>
                </div>
                <div className="p-4">
                  <h4 className="font-semibold text-[#123220] mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    {project.name}
                  </h4>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold" style={{ color: project.color }}>
                      {loading ? (
                        <Skeleton className="h-8 w-12" />
                      ) : (
                        stats?.by_project_type?.[project.key] || 0
                      )}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      Projects
                    </Badge>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Status Overview */}
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-3 h-3 rounded-full bg-[#10B981]"></div>
              <span className="font-medium text-[#123220]">Active Projects</span>
            </div>
            <div className="text-4xl font-bold text-[#10B981]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              {loading ? <Skeleton className="h-10 w-16" /> : stats?.by_status?.active || 0}
            </div>
            <p className="text-sm text-slate-500 mt-2">Currently in progress</p>
          </Card>

          <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-3 h-3 rounded-full bg-[#3B82F6]"></div>
              <span className="font-medium text-[#123220]">Completed</span>
            </div>
            <div className="text-4xl font-bold text-[#3B82F6]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              {loading ? <Skeleton className="h-10 w-16" /> : stats?.by_status?.completed || 0}
            </div>
            <p className="text-sm text-slate-500 mt-2">Successfully finished</p>
          </Card>

          <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-3 h-3 rounded-full bg-[#F59E0B]"></div>
              <span className="font-medium text-[#123220]">Pending</span>
            </div>
            <div className="text-4xl font-bold text-[#F59E0B]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              {loading ? <Skeleton className="h-10 w-16" /> : stats?.by_status?.pending || 0}
            </div>
            <p className="text-sm text-slate-500 mt-2">Awaiting start</p>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
