import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AuthContext } from "@/App";
import axios from "axios";
import { MapContainer, TileLayer, Marker, Popup, useMap, Polygon, CircleMarker } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Home,
  Search,
  Filter,
  X,
  ChevronRight,
  Layers,
  Users,
  Phone,
  Calendar,
  RefreshCw,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Fix Leaflet default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Custom marker icon
const createCustomIcon = (color) => {
  return L.divIcon({
    className: "custom-div-icon",
    html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

// Project type colors
const projectColors = {
  biochar: "#8B4513",
  varri: "#059669",
  agroforestry: "#1A4D2E",
  biodigester: "#7C3AED"
};

// Project type icons
const projectIcons = {
  biochar: <Flame className="w-4 h-4" />,
  varri: <Sprout className="w-4 h-4" />,
  agroforestry: <Trees className="w-4 h-4" />,
  biodigester: <Droplets className="w-4 h-4" />
};

// Map controller component
const MapController = ({ center, zoom }) => {
  const map = useMap();
  
  useEffect(() => {
    if (center && zoom) {
      map.flyTo(center, zoom, { duration: 1 });
    }
  }, [center, zoom, map]);
  
  return null;
};

const MapView = () => {
  const navigate = useNavigate();
  const { projectType: initialProjectType } = useParams();
  const { user, logout } = React.useContext(AuthContext);
  
  // Map state
  const [mapCenter, setMapCenter] = useState([20.5937, 78.9629]); // India center
  const [mapZoom, setMapZoom] = useState(5);
  
  // Drilldown state
  const [drillLevel, setDrillLevel] = useState(0); // 0: India, 1: State, 2: District, 3: Sub-District, 4: Village
  const [selectedState, setSelectedState] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedSubDistrict, setSelectedSubDistrict] = useState(null);
  const [selectedVillage, setSelectedVillage] = useState(null);
  
  // Data state
  const [stateStats, setStateStats] = useState([]);
  const [districtStats, setDistrictStats] = useState([]);
  const [subDistrictStats, setSubDistrictStats] = useState([]);
  const [villageStats, setVillageStats] = useState([]);
  const [villageProjects, setVillageProjects] = useState([]);
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  
  // Filters
  const [seasonFilter, setSeasonFilter] = useState("all");
  const [projectTypeFilter, setProjectTypeFilter] = useState(initialProjectType || "all");

  // Fetch state-level stats
  const fetchStateStats = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (projectTypeFilter !== "all") params.append("project_type", projectTypeFilter);
      if (seasonFilter !== "all") params.append("season", seasonFilter);
      
      const response = await axios.get(`${API}/stats/by-state?${params}`, {
        withCredentials: true
      });
      setStateStats(response.data);
    } catch (error) {
      console.error("Error fetching state stats:", error);
      if (error.response?.status === 401) navigate("/login");
    } finally {
      setLoading(false);
    }
  }, [projectTypeFilter, seasonFilter, navigate]);

  // Fetch district-level stats
  const fetchDistrictStats = useCallback(async (state) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (projectTypeFilter !== "all") params.append("project_type", projectTypeFilter);
      if (seasonFilter !== "all") params.append("season", seasonFilter);
      
      const response = await axios.get(`${API}/stats/by-district/${encodeURIComponent(state)}?${params}`, {
        withCredentials: true
      });
      setDistrictStats(response.data);
    } catch (error) {
      console.error("Error fetching district stats:", error);
    } finally {
      setLoading(false);
    }
  }, [projectTypeFilter, seasonFilter]);

  // Fetch sub-district-level stats
  const fetchSubDistrictStats = useCallback(async (state, district) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (projectTypeFilter !== "all") params.append("project_type", projectTypeFilter);
      if (seasonFilter !== "all") params.append("season", seasonFilter);
      
      const response = await axios.get(
        `${API}/stats/by-subdistrict/${encodeURIComponent(state)}/${encodeURIComponent(district)}?${params}`,
        { withCredentials: true }
      );
      setSubDistrictStats(response.data);
    } catch (error) {
      console.error("Error fetching sub-district stats:", error);
    } finally {
      setLoading(false);
    }
  }, [projectTypeFilter, seasonFilter]);

  // Fetch village-level stats
  const fetchVillageStats = useCallback(async (state, district, subDistrict) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (projectTypeFilter !== "all") params.append("project_type", projectTypeFilter);
      if (seasonFilter !== "all") params.append("season", seasonFilter);
      
      const response = await axios.get(
        `${API}/stats/by-village/${encodeURIComponent(state)}/${encodeURIComponent(district)}/${encodeURIComponent(subDistrict)}?${params}`,
        { withCredentials: true }
      );
      setVillageStats(response.data);
    } catch (error) {
      console.error("Error fetching village stats:", error);
    } finally {
      setLoading(false);
    }
  }, [projectTypeFilter, seasonFilter]);

  // Fetch projects for a village
  const fetchVillageProjects = useCallback(async (state, district, subDistrict, village) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (projectTypeFilter !== "all") params.append("project_type", projectTypeFilter);
      if (seasonFilter !== "all") params.append("season", seasonFilter);
      
      const response = await axios.get(
        `${API}/projects/by-village/${encodeURIComponent(state)}/${encodeURIComponent(district)}/${encodeURIComponent(subDistrict)}/${encodeURIComponent(village)}?${params}`,
        { withCredentials: true }
      );
      setVillageProjects(response.data);
    } catch (error) {
      console.error("Error fetching village projects:", error);
    } finally {
      setLoading(false);
    }
  }, [projectTypeFilter, seasonFilter]);

  // Search locations
  const searchLocations = useCallback(async (query) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const response = await axios.get(`${API}/search?q=${encodeURIComponent(query)}`, {
        withCredentials: true
      });
      setSearchResults(response.data);
    } catch (error) {
      console.error("Error searching:", error);
    }
  }, []);

  // Initial data load
  useEffect(() => {
    fetchStateStats();
  }, [fetchStateStats]);

  // Handle search
  useEffect(() => {
    const timer = setTimeout(() => {
      searchLocations(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, searchLocations]);

  // Handle state click
  const handleStateClick = (state) => {
    setSelectedState(state.state);
    setDrillLevel(1);
    setMapCenter([state.center_lat, state.center_lng]);
    setMapZoom(7);
    fetchDistrictStats(state.state);
  };

  // Handle district click
  const handleDistrictClick = (district) => {
    setSelectedDistrict(district.district);
    setDrillLevel(2);
    setMapCenter([district.center_lat, district.center_lng]);
    setMapZoom(9);
    fetchSubDistrictStats(selectedState, district.district);
  };

  // Handle sub-district click
  const handleSubDistrictClick = (subDistrict) => {
    setSelectedSubDistrict(subDistrict.sub_district);
    setDrillLevel(3);
    setMapCenter([subDistrict.center_lat, subDistrict.center_lng]);
    setMapZoom(11);
    fetchVillageStats(selectedState, selectedDistrict, subDistrict.sub_district);
  };

  // Handle village click
  const handleVillageClick = (village) => {
    setSelectedVillage(village.village);
    setDrillLevel(4);
    setMapCenter([village.center_lat, village.center_lng]);
    setMapZoom(14);
    fetchVillageProjects(selectedState, selectedDistrict, selectedSubDistrict, village.village);
  };

  // Handle search result click
  const handleSearchResultClick = (result) => {
    setSearchQuery("");
    setSearchResults([]);
    
    if (result.type === "state") {
      setSelectedState(result.state);
      setDrillLevel(1);
      fetchDistrictStats(result.state);
      // Find center from stateStats
      const stateData = stateStats.find(s => s.state === result.state);
      if (stateData) {
        setMapCenter([stateData.center_lat, stateData.center_lng]);
        setMapZoom(7);
      }
    } else if (result.type === "district") {
      setSelectedState(result.state);
      setSelectedDistrict(result.district);
      setDrillLevel(2);
      fetchSubDistrictStats(result.state, result.district);
    } else if (result.type === "village") {
      setSelectedState(result.state);
      setSelectedDistrict(result.district);
      setSelectedSubDistrict(result.sub_district);
      setSelectedVillage(result.village);
      setDrillLevel(4);
      setMapCenter([result.lat, result.lng]);
      setMapZoom(14);
      fetchVillageProjects(result.state, result.district, result.sub_district, result.village);
    }
  };

  // Reset to India level
  const handleResetView = () => {
    setDrillLevel(0);
    setSelectedState(null);
    setSelectedDistrict(null);
    setSelectedSubDistrict(null);
    setSelectedVillage(null);
    setMapCenter([20.5937, 78.9629]);
    setMapZoom(5);
    setVillageProjects([]);
  };

  // Navigate breadcrumb
  const handleBreadcrumbClick = (level) => {
    if (level === 0) {
      handleResetView();
    } else if (level === 1) {
      setDrillLevel(1);
      setSelectedDistrict(null);
      setSelectedSubDistrict(null);
      setSelectedVillage(null);
      setVillageProjects([]);
      fetchDistrictStats(selectedState);
      const stateData = stateStats.find(s => s.state === selectedState);
      if (stateData) {
        setMapCenter([stateData.center_lat, stateData.center_lng]);
        setMapZoom(7);
      }
    } else if (level === 2) {
      setDrillLevel(2);
      setSelectedSubDistrict(null);
      setSelectedVillage(null);
      setVillageProjects([]);
      fetchSubDistrictStats(selectedState, selectedDistrict);
    } else if (level === 3) {
      setDrillLevel(3);
      setSelectedVillage(null);
      setVillageProjects([]);
      fetchVillageStats(selectedState, selectedDistrict, selectedSubDistrict);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  // Get current markers based on drill level
  const getCurrentMarkers = () => {
    switch (drillLevel) {
      case 0:
        return stateStats;
      case 1:
        return districtStats;
      case 2:
        return subDistrictStats;
      case 3:
        return villageStats;
      case 4:
        return villageProjects;
      default:
        return [];
    }
  };

  const markers = getCurrentMarkers();

  return (
    <div className="h-screen flex flex-col bg-[#F5F7F2]" data-testid="map-view">
      {/* Header */}
      <header className="bg-white border-b border-[#E1F2E6] z-50">
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => navigate("/dashboard")}
              className="rounded-xl"
              data-testid="back-to-dashboard"
            >
              <Home className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            
            {/* Breadcrumb */}
            <div className="flex items-center text-sm">
              <button
                onClick={() => handleBreadcrumbClick(0)}
                className="text-[#3F8F5E] hover:text-[#1A4D2E] font-medium"
              >
                India
              </button>
              {selectedState && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400" />
                  <button
                    onClick={() => handleBreadcrumbClick(1)}
                    className="text-[#3F8F5E] hover:text-[#1A4D2E] font-medium"
                  >
                    {selectedState}
                  </button>
                </>
              )}
              {selectedDistrict && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400" />
                  <button
                    onClick={() => handleBreadcrumbClick(2)}
                    className="text-[#3F8F5E] hover:text-[#1A4D2E] font-medium"
                  >
                    {selectedDistrict}
                  </button>
                </>
              )}
              {selectedSubDistrict && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400" />
                  <button
                    onClick={() => handleBreadcrumbClick(3)}
                    className="text-[#3F8F5E] hover:text-[#1A4D2E] font-medium"
                  >
                    {selectedSubDistrict}
                  </button>
                </>
              )}
              {selectedVillage && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400" />
                  <span className="text-[#123220] font-medium">{selectedVillage}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="rounded-xl flex items-center gap-2" data-testid="user-menu-map">
                  {user?.picture ? (
                    <img src={user.picture} alt={user.name} className="w-6 h-6 rounded-full" />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Map Container */}
      <div className="flex-1 relative">
        {/* Map */}
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          className="w-full h-full z-0"
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapController center={mapCenter} zoom={mapZoom} />
          
          {/* Render markers based on drill level */}
          {drillLevel < 4 ? (
            <MarkerClusterGroup
              chunkedLoading
              maxClusterRadius={60}
              iconCreateFunction={(cluster) => {
                const count = cluster.getChildCount();
                return L.divIcon({
                  html: `<div class="cluster-marker" style="width: ${Math.min(40 + count * 2, 60)}px; height: ${Math.min(40 + count * 2, 60)}px;">${count}</div>`,
                  className: "",
                  iconSize: [40, 40],
                });
              }}
            >
              {markers.map((item, index) => {
                const lat = item.center_lat || item.lat;
                const lng = item.center_lng || item.lng;
                if (!lat || !lng) return null;
                
                const name = item.state || item.district || item.sub_district || item.village;
                
                return (
                  <Marker
                    key={`${name}-${index}`}
                    position={[lat, lng]}
                    icon={createCustomIcon("#1A4D2E")}
                    eventHandlers={{
                      click: () => {
                        if (drillLevel === 0) handleStateClick(item);
                        else if (drillLevel === 1) handleDistrictClick(item);
                        else if (drillLevel === 2) handleSubDistrictClick(item);
                        else if (drillLevel === 3) handleVillageClick(item);
                      }
                    }}
                  >
                    <Popup>
                      <div className="p-2 min-w-[200px]">
                        <h4 className="font-semibold text-[#123220] mb-2">{name}</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Projects:</span>
                            <span className="font-medium">{item.total_projects}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Land Area:</span>
                            <span className="font-medium">{item.total_land_area} acres</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Farmers:</span>
                            <span className="font-medium">{item.farmer_count}</span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          className="w-full mt-3 bg-[#1A4D2E] hover:bg-[#163D26] text-xs"
                          onClick={() => {
                            if (drillLevel === 0) handleStateClick(item);
                            else if (drillLevel === 1) handleDistrictClick(item);
                            else if (drillLevel === 2) handleSubDistrictClick(item);
                            else if (drillLevel === 3) handleVillageClick(item);
                          }}
                        >
                          Drill Down
                        </Button>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MarkerClusterGroup>
          ) : (
            // Village level - show project polygons
            <>
              {villageProjects.map((project, index) => (
                <React.Fragment key={project.project_id || index}>
                  {/* Polygon for land boundary */}
                  {project.polygon_coords && (
                    <Polygon
                      positions={project.polygon_coords}
                      pathOptions={{
                        color: projectColors[project.project_type] || "#1A4D2E",
                        fillColor: projectColors[project.project_type] || "#1A4D2E",
                        fillOpacity: 0.3,
                        weight: 2
                      }}
                      eventHandlers={{
                        click: () => setSelectedProject(project)
                      }}
                    />
                  )}
                  {/* Marker for project center */}
                  <Marker
                    position={[project.lat, project.lng]}
                    icon={createCustomIcon(projectColors[project.project_type] || "#1A4D2E")}
                    eventHandlers={{
                      click: () => setSelectedProject(project)
                    }}
                  >
                    <Popup>
                      <div className="p-2 min-w-[220px]">
                        <div className="flex items-center gap-2 mb-2">
                          <span style={{ color: projectColors[project.project_type] }}>
                            {projectIcons[project.project_type]}
                          </span>
                          <span className="font-semibold text-[#123220] capitalize">
                            {project.project_type}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mb-2">{project.farmer_name}</p>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Land Area:</span>
                            <span className="font-medium">{project.land_area} acres</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Status:</span>
                            <Badge variant="outline" className={`text-xs status-${project.status}`}>
                              {project.status}
                            </Badge>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          className="w-full mt-3 bg-[#1A4D2E] hover:bg-[#163D26] text-xs"
                          onClick={() => setSelectedProject(project)}
                        >
                          View Details
                        </Button>
                      </div>
                    </Popup>
                  </Marker>
                </React.Fragment>
              ))}
            </>
          )}
        </MapContainer>

        {/* Floating Controls */}
        {/* Search & Filters Panel */}
        <div className="absolute top-4 left-4 z-10 w-80">
          <Card className="glass-panel rounded-2xl p-4 shadow-xl">
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search state, district, village..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 rounded-xl bg-white/80"
                data-testid="map-search-input"
              />
              {searchResults.length > 0 && (
                <Card className="absolute top-full left-0 right-0 mt-2 rounded-xl overflow-hidden shadow-lg z-[100] bg-white" data-testid="search-results-dropdown">
                  <ScrollArea className="max-h-60">
                    {searchResults.map((result, index) => (
                      <button
                        key={index}
                        onClick={() => handleSearchResultClick(result)}
                        data-testid={`search-result-${result.type}-${index}`}
                        className="w-full px-4 py-3 text-left hover:bg-[#E1F2E6] flex items-center gap-3 border-b border-[#E1F2E6] last:border-0"
                      >
                        <MapPin className="w-4 h-4 text-[#3F8F5E]" />
                        <div>
                          <p className="font-medium text-[#123220]">{result.name}</p>
                          <p className="text-xs text-slate-500 capitalize">{result.type}</p>
                        </div>
                      </button>
                    ))}
                  </ScrollArea>
                </Card>
              )}
            </div>

            {/* Filters */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-medium text-[#123220]">Filters</span>
              </div>
              
              <Select value={projectTypeFilter} onValueChange={setProjectTypeFilter}>
                <SelectTrigger className="rounded-xl" data-testid="project-type-filter">
                  <SelectValue placeholder="Project Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  <SelectItem value="biochar">Biochar</SelectItem>
                  <SelectItem value="varri">Varri</SelectItem>
                  <SelectItem value="agroforestry">Agroforestry</SelectItem>
                  <SelectItem value="biodigester">Biodigester</SelectItem>
                </SelectContent>
              </Select>

              <Select value={seasonFilter} onValueChange={setSeasonFilter}>
                <SelectTrigger className="rounded-xl" data-testid="season-filter">
                  <SelectValue placeholder="Season" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Seasons</SelectItem>
                  <SelectItem value="kharif">Kharif</SelectItem>
                  <SelectItem value="rabi">Rabi</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>
        </div>

        {/* Reset View Button */}
        {drillLevel > 0 && (
          <div className="absolute top-4 right-4 z-10">
            <Button
              onClick={handleResetView}
              className="bg-white hover:bg-[#E1F2E6] text-[#1A4D2E] rounded-xl shadow-lg"
              data-testid="reset-view-btn"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset to India
            </Button>
          </div>
        )}

        {/* Legend */}
        <div className="absolute bottom-4 right-4 z-10">
          <Card className="glass-panel rounded-2xl p-4 shadow-xl">
            <h4 className="text-sm font-semibold text-[#123220] mb-3">Project Types</h4>
            <div className="space-y-2">
              {Object.entries(projectColors).map(([type, color]) => (
                <div key={type} className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: color }}
                  ></div>
                  <span className="text-sm text-slate-600 capitalize">{type}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Stats Panel */}
        <div className="absolute bottom-4 left-4 z-10">
          <Card className="glass-panel rounded-2xl p-4 shadow-xl min-w-[200px]">
            <h4 className="text-sm font-semibold text-[#123220] mb-3">
              {drillLevel === 0 && "India Overview"}
              {drillLevel === 1 && selectedState}
              {drillLevel === 2 && selectedDistrict}
              {drillLevel === 3 && selectedSubDistrict}
              {drillLevel === 4 && selectedVillage}
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {drillLevel < 4 ? "Locations:" : "Projects:"}
                </span>
                <span className="font-semibold text-[#1A4D2E]">{markers.length}</span>
              </div>
              {drillLevel < 4 && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Projects:</span>
                    <span className="font-semibold text-[#1A4D2E]">
                      {markers.reduce((sum, m) => sum + (m.total_projects || 0), 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Land Area:</span>
                    <span className="font-semibold text-[#1A4D2E]">
                      {markers.reduce((sum, m) => sum + (m.total_land_area || 0), 0).toFixed(1)} acres
                    </span>
                  </div>
                </>
              )}
            </div>
            {loading && (
              <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                <RefreshCw className="w-3 h-3 animate-spin" />
                Loading...
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Project Detail Sheet */}
      <Sheet open={!!selectedProject} onOpenChange={() => setSelectedProject(null)}>
        <SheetContent className="w-[400px] sm:w-[500px] overflow-y-auto">
          {selectedProject && (
            <div className="space-y-6">
              <SheetHeader>
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${projectColors[selectedProject.project_type]}20` }}
                  >
                    <span style={{ color: projectColors[selectedProject.project_type] }}>
                      {projectIcons[selectedProject.project_type]}
                    </span>
                  </div>
                  <div>
                    <SheetTitle className="text-[#123220] capitalize">
                      {selectedProject.project_type} Project
                    </SheetTitle>
                    <Badge variant="outline" className={`mt-1 status-${selectedProject.status}`}>
                      {selectedProject.status}
                    </Badge>
                  </div>
                </div>
              </SheetHeader>

              {/* Farmer Info */}
              <div className="bg-[#F5F7F2] rounded-xl p-4">
                <div className="flex items-center gap-4">
                  {selectedProject.farmer_picture ? (
                    <img
                      src={selectedProject.farmer_picture}
                      alt={selectedProject.farmer_name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[#E1F2E6] flex items-center justify-center">
                      <User className="w-8 h-8 text-[#3F8F5E]" />
                    </div>
                  )}
                  <div>
                    <h4 className="font-semibold text-[#123220]">{selectedProject.farmer_name}</h4>
                    {selectedProject.farmer_phone && (
                      <p className="text-sm text-slate-500 flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {selectedProject.farmer_phone}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Project Details */}
              <div className="space-y-4">
                <h4 className="font-semibold text-[#123220]">Project Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                    <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                      <Layers className="w-3 h-3" />
                      Land Area
                    </div>
                    <p className="font-semibold text-[#123220]">{selectedProject.land_area} acres</p>
                  </div>
                  <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                    <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                      <Calendar className="w-3 h-3" />
                      Season
                    </div>
                    <p className="font-semibold text-[#123220] capitalize">{selectedProject.season}</p>
                  </div>
                </div>
              </div>

              {/* Location */}
              <div className="space-y-3">
                <h4 className="font-semibold text-[#123220]">Location</h4>
                <div className="text-sm space-y-1">
                  <p><span className="text-slate-500">Village:</span> {selectedProject.village}</p>
                  <p><span className="text-slate-500">Sub-District:</span> {selectedProject.sub_district}</p>
                  <p><span className="text-slate-500">District:</span> {selectedProject.district}</p>
                  <p><span className="text-slate-500">State:</span> {selectedProject.state}</p>
                </div>
              </div>

              {/* Images */}
              {selectedProject.images && selectedProject.images.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-[#123220]">Project Images</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedProject.images.map((img, index) => (
                      <img
                        key={index}
                        src={img}
                        alt={`Project ${index + 1}`}
                        className="rounded-xl object-cover h-32 w-full"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata */}
              {selectedProject.metadata && Object.keys(selectedProject.metadata).length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-[#123220]">Additional Information</h4>
                  <div className="bg-[#F5F7F2] rounded-xl p-4 space-y-2">
                    {Object.entries(selectedProject.metadata).map(([key, value]) => (
                      <div key={key} className="flex justify-between text-sm">
                        <span className="text-slate-500 capitalize">{key.replace(/_/g, ' ')}:</span>
                        <span className="font-medium text-[#123220]">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default MapView;
