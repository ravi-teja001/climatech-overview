import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AuthContext } from "@/App";
import { MapContainer, TileLayer, Marker, Popup, useMap, CircleMarker, Polygon } from "react-leaflet";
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
  Wheat,
  Trees,
  User,
  LogOut,
  Home,
  Search,
  Filter,
  ChevronRight,
  Layers,
  Phone,
  Calendar,
  RefreshCw,
  Loader2,
  Sprout
} from "lucide-react";
import {
  getVarriStatsByDistrict,
  getVarriStatsByMandal,
  getVarriStatsByVillage,
  getVarriFarmersByVillage,
  getAgroforestryStatsByDistrict,
  getAgroforestryStatsByBlock,
  getAgroforestryStatsByVillage,
  getAgroforestryFarmersByVillage,
  searchLocations,
  PROJECT_TYPES
} from "@/data/supabaseApi";

// Fix Leaflet default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const createCustomIcon = (color) => {
  return L.divIcon({
    className: "custom-div-icon",
    html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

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
  const { projectType: urlProjectType } = useParams();
  const { user, isLoggedIn, logout } = React.useContext(AuthContext);
  
  // Project type state
  const [projectType, setProjectType] = useState(urlProjectType || 'varri');
  
  // Map centers for different project types
  const MAP_CENTERS = {
    varri: { lat: 17.1232, lng: 78.0500, zoom: 7, state: 'Telangana' },
    agroforestry: { lat: 12.9716, lng: 76.5, zoom: 8, state: 'Karnataka' }
  };
  
  const [mapCenter, setMapCenter] = useState([MAP_CENTERS[projectType].lat, MAP_CENTERS[projectType].lng]);
  const [mapZoom, setMapZoom] = useState(MAP_CENTERS[projectType].zoom);
  
  // Drilldown state
  const [drillLevel, setDrillLevel] = useState(0);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedMandal, setSelectedMandal] = useState(null);
  const [selectedVillage, setSelectedVillage] = useState(null);
  
  // Data state
  const [markers, setMarkers] = useState([]);
  const [farmers, setFarmers] = useState([]);
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const projectConfig = PROJECT_TYPES[projectType];
  const projectColor = projectConfig?.color || '#1A4D2E';

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
    }
  }, [isLoggedIn, navigate]);

  // Load initial data when project type changes
  useEffect(() => {
    const center = MAP_CENTERS[projectType];
    setMapCenter([center.lat, center.lng]);
    setMapZoom(center.zoom);
    setDrillLevel(0);
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setFarmers([]);
    loadDistricts();
  }, [projectType]);

  // Load districts
  const loadDistricts = async () => {
    setLoading(true);
    try {
      let data;
      if (projectType === 'varri') {
        data = await getVarriStatsByDistrict();
      } else if (projectType === 'agroforestry') {
        data = await getAgroforestryStatsByDistrict();
      }
      setMarkers(data || []);
    } catch (error) {
      console.error('Error loading districts:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle search
  useEffect(() => {
    const doSearch = async () => {
      if (searchQuery.length < 2) {
        setSearchResults([]);
        return;
      }
      setSearching(true);
      try {
        const results = await searchLocations(searchQuery, projectType);
        setSearchResults(results);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setSearching(false);
      }
    };
    const timer = setTimeout(doSearch, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, projectType]);

  // Handle district click
  const handleDistrictClick = async (item) => {
    setLoading(true);
    setSelectedDistrict(item.district || item.name);
    setDrillLevel(1);
    setMapCenter([item.center_lat, item.center_lng]);
    setMapZoom(9);
    
    try {
      let data;
      if (projectType === 'varri') {
        data = await getVarriStatsByMandal(item.district || item.name);
      } else if (projectType === 'agroforestry') {
        data = await getAgroforestryStatsByBlock(item.district || item.name);
      }
      setMarkers(data || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle mandal/block click
  const handleMandalClick = async (item) => {
    setLoading(true);
    setSelectedMandal(item.mandal || item.block || item.name);
    setDrillLevel(2);
    setMapCenter([item.center_lat, item.center_lng]);
    setMapZoom(11);
    
    try {
      let data;
      if (projectType === 'varri') {
        data = await getVarriStatsByVillage(selectedDistrict, item.mandal || item.name);
      } else if (projectType === 'agroforestry') {
        data = await getAgroforestryStatsByVillage(selectedDistrict, item.block || item.name);
      }
      setMarkers(data || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle village click
  const handleVillageClick = async (item) => {
    setLoading(true);
    setSelectedVillage(item.village || item.name);
    setDrillLevel(3);
    setMapCenter([item.center_lat, item.center_lng]);
    setMapZoom(13);
    
    try {
      let data;
      if (projectType === 'varri') {
        data = await getVarriFarmersByVillage(selectedDistrict, selectedMandal, item.village || item.name);
      } else if (projectType === 'agroforestry') {
        data = await getAgroforestryFarmersByVillage(selectedDistrict, selectedMandal, item.village || item.name);
      }
      setFarmers(data || []);
      setMarkers([]);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle search result click
  const handleSearchResultClick = async (result) => {
    setSearchQuery("");
    setSearchResults([]);
    
    if (result.project_type && result.project_type !== projectType) {
      setProjectType(result.project_type);
    }
    
    if (result.type === 'district') {
      handleDistrictClick(result);
    } else if (result.type === 'mandal') {
      setMapCenter([result.lat, result.lng]);
      setMapZoom(11);
    } else if (result.type === 'village') {
      setSelectedDistrict(result.district);
      setSelectedMandal(result.mandal || result.block);
      setSelectedVillage(result.village);
      setDrillLevel(3);
      if (result.lat && result.lng) {
        setMapCenter([result.lat, result.lng]);
        setMapZoom(13);
      }
    }
  };

  // Reset view
  const handleResetView = () => {
    const center = MAP_CENTERS[projectType];
    setDrillLevel(0);
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setMapCenter([center.lat, center.lng]);
    setMapZoom(center.zoom);
    setFarmers([]);
    loadDistricts();
  };

  // Breadcrumb navigation
  const handleBreadcrumbClick = async (level) => {
    if (level === 0) {
      handleResetView();
    } else if (level === 1) {
      setDrillLevel(1);
      setSelectedMandal(null);
      setSelectedVillage(null);
      setFarmers([]);
      
      let data;
      if (projectType === 'varri') {
        data = await getVarriStatsByMandal(selectedDistrict);
      } else if (projectType === 'agroforestry') {
        data = await getAgroforestryStatsByBlock(selectedDistrict);
      }
      setMarkers(data || []);
    } else if (level === 2) {
      setDrillLevel(2);
      setSelectedVillage(null);
      setFarmers([]);
      
      let data;
      if (projectType === 'varri') {
        data = await getVarriStatsByVillage(selectedDistrict, selectedMandal);
      } else if (projectType === 'agroforestry') {
        data = await getAgroforestryStatsByVillage(selectedDistrict, selectedMandal);
      }
      setMarkers(data || []);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  if (!isLoggedIn) return null;

  const stateName = MAP_CENTERS[projectType]?.state || 'India';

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
                className="font-medium hover:text-[#1A4D2E]"
                style={{ color: projectColor }}
              >
                {stateName}
              </button>
              {selectedDistrict && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400" />
                  <button
                    onClick={() => handleBreadcrumbClick(1)}
                    className="font-medium hover:text-[#1A4D2E]"
                    style={{ color: projectColor }}
                  >
                    {selectedDistrict}
                  </button>
                </>
              )}
              {selectedMandal && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400" />
                  <button
                    onClick={() => handleBreadcrumbClick(2)}
                    className="font-medium hover:text-[#1A4D2E]"
                    style={{ color: projectColor }}
                  >
                    {selectedMandal}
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
                <Button variant="outline" className="rounded-xl" data-testid="user-menu-map">
                  <User className="w-4 h-4" />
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
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          className="w-full h-full z-0"
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapController center={mapCenter} zoom={mapZoom} />
          
          {drillLevel < 3 ? (
            <MarkerClusterGroup
              chunkedLoading
              maxClusterRadius={60}
              iconCreateFunction={(cluster) => {
                const count = cluster.getChildCount();
                return L.divIcon({
                  html: `<div class="cluster-marker" style="background:${projectColor};width:${Math.min(40+count*2,60)}px;height:${Math.min(40+count*2,60)}px;">${count}</div>`,
                  className: "",
                  iconSize: [40, 40],
                });
              }}
            >
              {markers.map((item, index) => {
                const lat = item.center_lat;
                const lng = item.center_lng;
                if (!lat || !lng) return null;
                
                const name = item.name || item.district || item.mandal || item.village;
                
                return (
                  <Marker
                    key={`${name}-${index}`}
                    position={[lat, lng]}
                    icon={createCustomIcon(projectColor)}
                    eventHandlers={{
                      click: () => {
                        if (drillLevel === 0) handleDistrictClick(item);
                        else if (drillLevel === 1) handleMandalClick(item);
                        else if (drillLevel === 2) handleVillageClick(item);
                      }
                    }}
                  >
                    <Popup>
                      <div className="p-2 min-w-[200px]">
                        <h4 className="font-semibold text-[#123220] mb-2">{name}</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Records:</span>
                            <span className="font-medium">{item.total_projects?.toLocaleString()}</span>
                          </div>
                          {item.farmer_count > 0 && (
                            <div className="flex justify-between">
                              <span className="text-slate-500">Farmers:</span>
                              <span className="font-medium">{item.farmer_count}</span>
                            </div>
                          )}
                          {item.total_area > 0 && (
                            <div className="flex justify-between">
                              <span className="text-slate-500">Area:</span>
                              <span className="font-medium">{item.total_area} ha</span>
                            </div>
                          )}
                        </div>
                        <Button
                          size="sm"
                          className="w-full mt-3 text-xs"
                          style={{ backgroundColor: projectColor }}
                          onClick={() => {
                            if (drillLevel === 0) handleDistrictClick(item);
                            else if (drillLevel === 1) handleMandalClick(item);
                            else if (drillLevel === 2) handleVillageClick(item);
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
            // Farmer level
            <>
              {farmers.map((farmer, index) => (
                <React.Fragment key={farmer.id || index}>
                  {/* Polygon for agroforestry */}
                  {farmer.polygon?.coordinates && (
                    <Polygon
                      positions={farmer.polygon.coordinates[0].map(c => [c[1], c[0]])}
                      pathOptions={{
                        color: projectColor,
                        fillColor: projectColor,
                        fillOpacity: 0.3,
                        weight: 2
                      }}
                      eventHandlers={{ click: () => setSelectedFarmer(farmer) }}
                    />
                  )}
                  <CircleMarker
                    center={[farmer.lat, farmer.lng]}
                    radius={8}
                    pathOptions={{
                      color: projectColor,
                      fillColor: projectColor,
                      fillOpacity: 0.7,
                      weight: 2
                    }}
                    eventHandlers={{ click: () => setSelectedFarmer(farmer) }}
                  >
                    <Popup>
                      <div className="p-2 min-w-[200px]">
                        <h4 className="font-semibold text-[#123220] mb-1">{farmer.farmer_name}</h4>
                        <p className="text-sm text-slate-500 mb-2">
                          {projectType === 'varri' ? farmer.seed_variety : 'Coconut Plantation'}
                        </p>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Area:</span>
                            <span className="font-medium">{farmer.land_area} ha</span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          className="w-full mt-3 text-xs"
                          style={{ backgroundColor: projectColor }}
                          onClick={() => setSelectedFarmer(farmer)}
                        >
                          View Details
                        </Button>
                      </div>
                    </Popup>
                  </CircleMarker>
                </React.Fragment>
              ))}
            </>
          )}
        </MapContainer>

        {/* Search & Filters Panel */}
        <div className="absolute top-4 left-4 z-10 w-80">
          <Card className="glass-panel rounded-2xl p-4 shadow-xl">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search district, block, village..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 rounded-xl bg-white/80"
                data-testid="map-search-input"
              />
              {searching && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />
              )}
              {searchResults.length > 0 && (
                <Card className="absolute top-full left-0 right-0 mt-2 rounded-xl overflow-hidden shadow-lg z-[100] bg-white">
                  <ScrollArea className="max-h-60">
                    {searchResults.map((result, index) => (
                      <button
                        key={index}
                        onClick={() => handleSearchResultClick(result)}
                        className="w-full px-4 py-3 text-left hover:bg-[#E1F2E6] flex items-center gap-3 border-b last:border-0"
                      >
                        <MapPin className="w-4 h-4" style={{ color: projectColor }} />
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

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-medium text-[#123220]">Project Type</span>
              </div>

              <Select value={projectType} onValueChange={(v) => setProjectType(v)}>
                <SelectTrigger className="rounded-xl" data-testid="project-type-filter">
                  <SelectValue placeholder="Select Project" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="varri">
                    <div className="flex items-center gap-2">
                      <Wheat className="w-4 h-4 text-green-600" />
                      Varri (Rice) - Telangana
                    </div>
                  </SelectItem>
                  <SelectItem value="agroforestry">
                    <div className="flex items-center gap-2">
                      <Trees className="w-4 h-4 text-emerald-700" />
                      Agroforestry - Karnataka
                    </div>
                  </SelectItem>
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
              Reset to {stateName}
            </Button>
          </div>
        )}

        {/* Legend */}
        <div className="absolute bottom-4 right-4 z-10">
          <Card className="glass-panel rounded-2xl p-4 shadow-xl">
            <div className="flex items-center gap-2 mb-2">
              {projectType === 'varri' ? (
                <Wheat className="w-5 h-5 text-green-600" />
              ) : (
                <Trees className="w-5 h-5 text-emerald-700" />
              )}
              <span className="text-sm font-semibold text-[#123220]">
                {projectConfig?.fullName || 'Project'}
              </span>
            </div>
            <p className="text-xs text-slate-500">{stateName}</p>
          </Card>
        </div>

        {/* Stats Panel */}
        <div className="absolute bottom-4 left-4 z-10">
          <Card className="glass-panel rounded-2xl p-4 shadow-xl min-w-[200px]">
            <h4 className="text-sm font-semibold text-[#123220] mb-3">
              {drillLevel === 0 && stateName}
              {drillLevel === 1 && selectedDistrict}
              {drillLevel === 2 && selectedMandal}
              {drillLevel === 3 && selectedVillage}
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {drillLevel === 0 ? "Districts:" : drillLevel === 1 ? "Blocks:" : drillLevel === 2 ? "Villages:" : "Farmers:"}
                </span>
                <span className="font-semibold" style={{ color: projectColor }}>
                  {drillLevel < 3 ? markers.length : farmers.length}
                </span>
              </div>
              {drillLevel < 3 && markers.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Records:</span>
                  <span className="font-semibold" style={{ color: projectColor }}>
                    {markers.reduce((sum, m) => sum + (m.total_projects || 0), 0).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
            {loading && (
              <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-3 h-3 animate-spin" />
                Loading...
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Farmer Detail Sheet */}
      <Sheet open={!!selectedFarmer} onOpenChange={() => setSelectedFarmer(null)}>
        <SheetContent className="w-[400px] sm:w-[500px] overflow-y-auto">
          {selectedFarmer && (
            <div className="space-y-6">
              <SheetHeader>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${projectColor}20` }}>
                    {projectType === 'varri' ? (
                      <Wheat className="w-6 h-6" style={{ color: projectColor }} />
                    ) : (
                      <Trees className="w-6 h-6" style={{ color: projectColor }} />
                    )}
                  </div>
                  <div>
                    <SheetTitle className="text-[#123220]">
                      {selectedFarmer.farmer_name}
                    </SheetTitle>
                    <Badge variant="outline" style={{ color: projectColor, borderColor: projectColor }}>
                      {projectType === 'varri' ? selectedFarmer.season : 'Coconut Plantation'}
                    </Badge>
                  </div>
                </div>
              </SheetHeader>

              {/* Contact Info */}
              <div className="bg-[#F5F7F2] rounded-xl p-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${projectColor}20` }}>
                    <User className="w-6 h-6" style={{ color: projectColor }} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#123220]">{selectedFarmer.farmer_name}</h4>
                    {selectedFarmer.farmer_phone && (
                      <p className="text-sm text-slate-500 flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {selectedFarmer.farmer_phone}
                      </p>
                    )}
                    {selectedFarmer.farmer_id && (
                      <p className="text-xs text-slate-400">ID: {selectedFarmer.farmer_id}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Details Grid */}
              <div className="space-y-4">
                <h4 className="font-semibold text-[#123220]">Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                    <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                      <Layers className="w-3 h-3" />
                      Land Area
                    </div>
                    <p className="font-semibold text-[#123220]">{selectedFarmer.land_area} ha</p>
                  </div>
                  
                  {projectType === 'varri' && (
                    <>
                      <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                        <div className="text-slate-500 text-xs mb-1">Seed Variety</div>
                        <p className="font-semibold text-[#123220]">{selectedFarmer.seed_variety}</p>
                      </div>
                      <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                        <div className="text-slate-500 text-xs mb-1">Current Yield</div>
                        <p className="font-semibold text-green-700">{selectedFarmer.current_yield?.toLocaleString()} kg</p>
                      </div>
                      <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                        <div className="text-slate-500 text-xs mb-1">Yield Diff</div>
                        <p className={`font-semibold ${selectedFarmer.yield_difference >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                          {selectedFarmer.yield_difference >= 0 ? '+' : ''}{selectedFarmer.yield_difference?.toLocaleString()} kg
                        </p>
                      </div>
                    </>
                  )}
                  
                  {projectType === 'agroforestry' && (
                    <>
                      <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                        <div className="text-slate-500 text-xs mb-1">Seedlings Planted</div>
                        <p className="font-semibold text-[#123220]">{selectedFarmer.seedlings_planted}</p>
                      </div>
                      <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                        <div className="text-slate-500 text-xs mb-1">Seedlings Survived</div>
                        <p className="font-semibold text-green-700">{selectedFarmer.seedlings_survived}</p>
                      </div>
                      <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                        <div className="text-slate-500 text-xs mb-1">Spacing</div>
                        <p className="font-semibold text-[#123220]">{selectedFarmer.spacing}</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Location */}
              <div className="space-y-3">
                <h4 className="font-semibold text-[#123220]">Location</h4>
                <div className="text-sm space-y-1">
                  <p><span className="text-slate-500">Village:</span> {selectedFarmer.village}</p>
                  <p><span className="text-slate-500">{projectType === 'varri' ? 'Mandal' : 'Block'}:</span> {selectedFarmer.mandal || selectedFarmer.block}</p>
                  <p><span className="text-slate-500">District:</span> {selectedFarmer.district}</p>
                  <p><span className="text-slate-500">State:</span> {selectedFarmer.state}</p>
                </div>
              </div>

              {/* Dates */}
              {(selectedFarmer.sowing_date || selectedFarmer.date_of_plantation) && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-[#123220]">Timeline</h4>
                  <div className="text-sm space-y-1">
                    {selectedFarmer.sowing_date && (
                      <p><span className="text-slate-500">Sowing:</span> {selectedFarmer.sowing_date}</p>
                    )}
                    {selectedFarmer.harvest_date && (
                      <p><span className="text-slate-500">Harvest:</span> {selectedFarmer.harvest_date}</p>
                    )}
                    {selectedFarmer.date_of_plantation && (
                      <p><span className="text-slate-500">Plantation:</span> {selectedFarmer.date_of_plantation}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Agent Info */}
              {selectedFarmer.agent_name && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-[#123220]">Agent</h4>
                  <div className="bg-[#F5F7F2] rounded-xl p-4 text-sm space-y-1">
                    <p><span className="text-slate-500">Name:</span> {selectedFarmer.agent_name}</p>
                    {selectedFarmer.agent_number && (
                      <p><span className="text-slate-500">Contact:</span> {selectedFarmer.agent_number}</p>
                    )}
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
