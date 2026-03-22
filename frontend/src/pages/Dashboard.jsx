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
  Trees,
  Flame,
  User,
  LogOut,
  Map,
  BarChart3,
  Users,
  Layers,
  ChevronRight,
  Wheat,
  Lock
} from "lucide-react";
import { getOverviewStats, PROJECT_TYPES } from "@/data/supabaseApi";

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, isLoggedIn, logout } = React.useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const projectCards = [
    {
      key: "varri",
      name: "Varri",
      subtitle: "Rice Cultivation",
      icon: <Wheat className="w-6 h-6" />,
      color: "#059669",
      bgColor: "rgba(5, 150, 105, 0.1)",
      image: "https://images.unsplash.com/photo-1536054337653-84a6c770de0f?w=600",
      state: "Telangana",
      districts: "6 Districts"
    },
    {
      key: "agroforestry",
      name: "Agroforestry",
      subtitle: "Coconut Plantation",
      icon: <Trees className="w-6 h-6" />,
      color: "#1A4D2E",
      bgColor: "rgba(26, 77, 46, 0.1)",
      image: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?w=600",
      state: "Karnataka",
      districts: "3+ Districts"
    },
    {
      key: "biochar",
      name: "Biochar",
      subtitle: "Carbon Sequestration",
      icon: <Flame className="w-6 h-6" />,
      color: "#8B4513",
      bgColor: "rgba(139, 69, 19, 0.1)",
      image: "https://images.unsplash.com/photo-1666987570506-f8c3e05b6c58?w=600",
      state: "Various",
      districts: "Coming Soon",
      locked: true
    }
  ];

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

  const handleProjectClick = (projectKey) => {
    if (projectKey === 'biochar') return; // Locked
    navigate(`/map/${projectKey}`);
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
              <p className="text-xs text-slate-500">Multi-Project Dashboard</p>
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
            Track agricultural sustainability projects across India with geo-drilldown capabilities.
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
                  {stats?.total_projects?.toLocaleString() || '77,572'}
                </div>
              </Card>

              <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6] lift-hover">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                    <Wheat className="w-5 h-5 text-green-700" />
                  </div>
                  <span className="text-sm text-slate-500">Varri Records</span>
                </div>
                <div className="text-3xl font-bold text-green-700" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {stats?.varri_count?.toLocaleString() || '62,194'}
                </div>
              </Card>

              <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6] lift-hover">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                    <Trees className="w-5 h-5 text-emerald-800" />
                  </div>
                  <span className="text-sm text-slate-500">Agroforestry</span>
                </div>
                <div className="text-3xl font-bold text-emerald-800" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {stats?.agroforestry_count?.toLocaleString() || '15,378'}
                </div>
              </Card>

              <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6] lift-hover">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
                    <Layers className="w-5 h-5 text-amber-700" />
                  </div>
                  <span className="text-sm text-slate-500">States Covered</span>
                </div>
                <div className="text-3xl font-bold text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  2
                </div>
              </Card>
            </>
          )}
        </div>

        {/* Project Cards */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-[#123220]" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Projects by Type
            </h3>
            <Button
              variant="ghost"
              onClick={handleViewMap}
              className="text-[#3F8F5E] hover:text-[#1A4D2E] hover:bg-[#E1F2E6]"
            >
              View All on Map
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {projectCards.map((project) => (
              <Card
                key={project.key}
                onClick={() => handleProjectClick(project.key)}
                data-testid={`project-card-${project.key}`}
                className={`overflow-hidden rounded-2xl border border-[#E1F2E6] bg-white lift-hover group ${project.locked ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={project.image}
                    alt={project.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                  <div
                    className="absolute top-3 left-3 w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: project.bgColor }}
                  >
                    <span style={{ color: project.color }}>{project.icon}</span>
                  </div>
                  {project.locked && (
                    <div className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-black/50 flex items-center justify-center">
                      <Lock className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 right-3">
                    <Badge className="bg-white/90 text-slate-700 text-xs">
                      {project.state}
                    </Badge>
                  </div>
                </div>
                <div className="p-5">
                  <h4 className="font-semibold text-lg text-[#123220] mb-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    {project.name}
                  </h4>
                  <p className="text-sm text-slate-500 mb-3">{project.subtitle}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold" style={{ color: project.color }}>
                      {loading ? (
                        <Skeleton className="h-8 w-16" />
                      ) : project.locked ? (
                        '—'
                      ) : (
                        (stats?.by_project_type?.[project.key] || 0).toLocaleString()
                      )}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {project.districts}
                    </Badge>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Region Overview */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                <MapPin className="w-5 h-5 text-green-700" />
              </div>
              <div>
                <h4 className="font-semibold text-[#123220]">Telangana</h4>
                <p className="text-xs text-slate-500">Varri (Rice) Project</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-500">Districts:</span>
                <span className="font-medium ml-2">6</span>
              </div>
              <div>
                <span className="text-slate-500">Mandals:</span>
                <span className="font-medium ml-2">14</span>
              </div>
            </div>
            <Button 
              variant="outline" 
              className="w-full mt-4 text-green-700 border-green-200 hover:bg-green-50"
              onClick={() => navigate('/map/varri')}
            >
              Explore Varri Data
            </Button>
          </Card>

          <Card className="p-6 rounded-2xl bg-white border border-[#E1F2E6]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                <MapPin className="w-5 h-5 text-emerald-800" />
              </div>
              <div>
                <h4 className="font-semibold text-[#123220]">Karnataka</h4>
                <p className="text-xs text-slate-500">Agroforestry (Coconut) Project</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-500">Districts:</span>
                <span className="font-medium ml-2">3+</span>
              </div>
              <div>
                <span className="text-slate-500">Blocks:</span>
                <span className="font-medium ml-2">Multiple</span>
              </div>
            </div>
            <Button 
              variant="outline" 
              className="w-full mt-4 text-emerald-800 border-emerald-200 hover:bg-emerald-50"
              onClick={() => navigate('/map/agroforestry')}
            >
              Explore Agroforestry Data
            </Button>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
