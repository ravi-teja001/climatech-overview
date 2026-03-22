import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "@/App";
import { MapContainer, TileLayer, Marker, Popup, useMap, CircleMarker } from "react-leaflet";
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
  Loader2
} from "lucide-react";
import {
  getStatsByDistrict,
  getStatsByMandal,
  getStatsByVillage,
  getFarmersByVillage,
  searchLocations
} from "@/data/supabaseApi";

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
  const { user, isLoggedIn, logout } = React.useContext(AuthContext);
  
  // Map state - centered on Telangana
  const [mapCenter, setMapCenter] = useState([17.1232, 78.0500]);
  const [mapZoom, setMapZoom] = useState(7);
  
  // Drilldown state: 0=Districts, 1=Mandals, 2=Villages, 3=Farmers
  const [drillLevel, setDrillLevel] = useState(0);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedMandal, setSelectedMandal] = useState(null);
  const [selectedVillage, setSelectedVillage] = useState(null);
  
  // Data state
  const [districtStats, setDistrictStats] = useState([]);
  const [mandalStats, setMandalStats] = useState([]);
  const [villageStats, setVillageStats] = useState([]);
  const [farmers, setFarmers] = useState([]);
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  
  // Filters
  const [seasonFilter, setSeasonFilter] = useState("all");

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
    }
  }, [isLoggedIn, navigate]);

  // Load district stats on mount
  useEffect(() => {
    const loadDistricts = async () => {
      setLoading(true);
      try {
        const stats = await getStatsByDistrict({ season: seasonFilter });
        setDistrictStats(stats);
      } catch (error) {
        console.error('Error loading districts:', error);
      } finally {
        setLoading(false);
      }
    };
    loadDistricts();
  }, [seasonFilter]);

  // Handle search
  useEffect(() => {
    const doSearch = async () => {
      if (searchQuery.length < 2) {
        setSearchResults([]);
        return;
      }
      setSearching(true);
      try {
        const results = await searchLocations(searchQuery);
        setSearchResults(results);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setSearching(false);
      }
    };
    
    const timer = setTimeout(doSearch, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Handle district click
  const handleDistrictClick = async (district) => {
    setLoading(true);
    setSelectedDistrict(district.district);
    setDrillLevel(1);
    setMapCenter([district.center_lat, district.center_lng]);
    setMapZoom(9);
    
    try {
      const stats = await getStatsByMandal(district.district, { season: seasonFilter });
      setMandalStats(stats);
    } catch (error) {
      console.error('Error loading mandals:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle mandal click
  const handleMandalClick = async (mandal) => {
    setLoading(true);
    setSelectedMandal(mandal.mandal || mandal.sub_district);
    setDrillLevel(2);
    setMapCenter([mandal.center_lat, mandal.center_lng]);
    setMapZoom(11);
    
    try {
      const stats = await getStatsByVillage(selectedDistrict, mandal.mandal || mandal.sub_district, { season: seasonFilter });
      setVillageStats(stats);
    } catch (error) {
      console.error('Error loading villages:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle village click
  const handleVillageClick = async (village) => {
    setLoading(true);
    setSelectedVillage(village.village);
    setDrillLevel(3);
    setMapCenter([village.center_lat, village.center_lng]);
    setMapZoom(13);
    
    try {
      const data = await getFarmersByVillage(selectedDistrict, selectedMandal, village.village, { season: seasonFilter });
      setFarmers(data);
    } catch (error) {
      console.error('Error loading farmers:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle search result click
  const handleSearchResultClick = async (result) => {
    setSearchQuery("");
    setSearchResults([]);
    
    if (result.type === 'district') {
      const district = districtStats.find(d => d.district === result.district);
      if (district) {
        handleDistrictClick(district);
      }
    } else if (result.type === 'mandal') {
      // Need to find the district first
      setMapCenter([result.lat, result.lng]);
      setMapZoom(11);
    } else if (result.type === 'village') {
      setSelectedDistrict(result.district);
      setSelectedMandal(result.sub_district);
      setSelectedVillage(result.village);
      setDrillLevel(3);
      setMapCenter([result.lat, result.lng]);
      setMapZoom(13);
      
      try {
        const data = await getFarmersByVillage(result.district, result.sub_district, result.village, { season: seasonFilter });
        setFarmers(data);
      } catch (error) {
        console.error('Error:', error);
      }
    }
  };

  // Reset to Telangana level
  const handleResetView = () => {
    setDrillLevel(0);
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setMapCenter([17.1232, 78.0500]);
    setMapZoom(7);
    setFarmers([]);
  };

  // Navigate breadcrumb
  const handleBreadcrumbClick = async (level) => {
    if (level === 0) {
      handleResetView();
    } else if (level === 1) {
      setDrillLevel(1);
      setSelectedMandal(null);
      setSelectedVillage(null);
      setFarmers([]);
      const district = districtStats.find(d => d.district === selectedDistrict);
      if (district) {
        setMapCenter([district.center_lat, district.center_lng]);
        setMapZoom(9);
        const stats = await getStatsByMandal(selectedDistrict, { season: seasonFilter });
        setMandalStats(stats);
      }
    } else if (level === 2) {
      setDrillLevel(2);
      setSelectedVillage(null);
      setFarmers([]);
      const stats = await getStatsByVillage(selectedDistrict, selectedMandal, { season: seasonFilter });
      setVillageStats(stats);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Get current markers based on drill level
  const getCurrentMarkers = () => {
    switch (drillLevel) {
      case 0: return districtStats;
      case 1: return mandalStats;
      case 2: return villageStats;
      case 3: return farmers;
      default: return [];
    }
  };

  const markers = getCurrentMarkers();

  if (!isLoggedIn) return null;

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
                Telangana
              </button>
              {selectedDistrict && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400" />
                  <button
                    onClick={() => handleBreadcrumbClick(1)}
                    className="text-[#3F8F5E] hover:text-[#1A4D2E] font-medium"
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
                    className="text-[#3F8F5E] hover:text-[#1A4D2E] font-medium"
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
                <Button variant="outline" className="rounded-xl flex items-center gap-2" data-testid="user-menu-map">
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
          
          {drillLevel < 3 ? (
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
                
                const name = item.district || item.mandal || item.sub_district || item.village;
                
                return (
                  <Marker
                    key={`${name}-${index}`}
                    position={[lat, lng]}
                    icon={createCustomIcon("#059669")}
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
                          {item.total_land_area > 0 && (
                            <div className="flex justify-between">
                              <span className="text-slate-500">Land Area:</span>
                              <span className="font-medium">{item.total_land_area} ha</span>
                            </div>
                          )}
                          {item.farmer_count > 0 && (
                            <div className="flex justify-between">
                              <span className="text-slate-500">Farmers:</span>
                              <span className="font-medium">{item.farmer_count}</span>
                            </div>
                          )}
                        </div>
                        <Button
                          size="sm"
                          className="w-full mt-3 bg-[#059669] hover:bg-[#047857] text-xs"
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
            // Village level - show farmer markers
            <>
              {farmers.map((farmer, index) => (
                <CircleMarker
                  key={farmer.project_id || index}
                  center={[farmer.lat, farmer.lng]}
                  radius={8}
                  pathOptions={{
                    color: "#059669",
                    fillColor: "#10B981",
                    fillOpacity: 0.7,
                    weight: 2
                  }}
                  eventHandlers={{
                    click: () => setSelectedFarmer(farmer)
                  }}
                >
                  <Popup>
                    <div className="p-2 min-w-[220px]">
                      <div className="flex items-center gap-2 mb-2">
                        <Wheat className="w-4 h-4 text-green-600" />
                        <span className="font-semibold text-[#123220]">
                          {farmer.farmer_name}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mb-2">{farmer.seed_variety}</p>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Area:</span>
                          <span className="font-medium">{farmer.land_area} ha</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Season:</span>
                          <span className="font-medium">{farmer.season}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Yield:</span>
                          <span className="font-medium">{farmer.current_yield} kg</span>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        className="w-full mt-3 bg-[#059669] hover:bg-[#047857] text-xs"
                        onClick={() => setSelectedFarmer(farmer)}
                      >
                        View Details
                      </Button>
                    </div>
                  </Popup>
                </CircleMarker>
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
                placeholder="Search district, mandal, village..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 rounded-xl bg-white/80"
                data-testid="map-search-input"
              />
              {searching && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />
              )}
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
                        <MapPin className="w-4 h-4 text-[#059669]" />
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
                <span className="text-sm font-medium text-[#123220]">Filters</span>
              </div>

              <Select value={seasonFilter} onValueChange={setSeasonFilter}>
                <SelectTrigger className="rounded-xl" data-testid="season-filter">
                  <SelectValue placeholder="Season" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Seasons</SelectItem>
                  <SelectItem value="kharif">Kharif</SelectItem>
                  <SelectItem value="rabi">Rabi</SelectItem>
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
              className="bg-white hover:bg-[#E1F2E6] text-[#059669] rounded-xl shadow-lg"
              data-testid="reset-view-btn"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset to Telangana
            </Button>
          </div>
        )}

        {/* Legend */}
        <div className="absolute bottom-4 right-4 z-10">
          <Card className="glass-panel rounded-2xl p-4 shadow-xl">
            <h4 className="text-sm font-semibold text-[#123220] mb-3">Varri Project</h4>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full bg-[#059669]"></div>
              <span className="text-sm text-slate-600">Rice Cultivation</span>
            </div>
          </Card>
        </div>

        {/* Stats Panel */}
        <div className="absolute bottom-4 left-4 z-10">
          <Card className="glass-panel rounded-2xl p-4 shadow-xl min-w-[200px]">
            <h4 className="text-sm font-semibold text-[#123220] mb-3">
              {drillLevel === 0 && "Telangana Overview"}
              {drillLevel === 1 && selectedDistrict}
              {drillLevel === 2 && selectedMandal}
              {drillLevel === 3 && selectedVillage}
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {drillLevel === 0 ? "Districts:" : drillLevel === 1 ? "Mandals:" : drillLevel === 2 ? "Villages:" : "Farmers:"}
                </span>
                <span className="font-semibold text-[#059669]">{markers.length}</span>
              </div>
              {drillLevel < 3 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Records:</span>
                  <span className="font-semibold text-[#059669]">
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
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-green-100">
                    <Wheat className="w-6 h-6 text-green-700" />
                  </div>
                  <div>
                    <SheetTitle className="text-[#123220]">
                      {selectedFarmer.farmer_name}
                    </SheetTitle>
                    <Badge variant="outline" className="mt-1 bg-green-50 text-green-700">
                      {selectedFarmer.season}
                    </Badge>
                  </div>
                </div>
              </SheetHeader>

              {/* Contact Info */}
              <div className="bg-[#F5F7F2] rounded-xl p-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                    <User className="w-6 h-6 text-green-700" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-[#123220]">{selectedFarmer.farmer_name}</h4>
                    {selectedFarmer.farmer_phone && (
                      <p className="text-sm text-slate-500 flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {selectedFarmer.farmer_phone}
                      </p>
                    )}
                    <p className="text-xs text-slate-400">ID: {selectedFarmer.farmer_id}</p>
                  </div>
                </div>
              </div>

              {/* Crop Details */}
              <div className="space-y-4">
                <h4 className="font-semibold text-[#123220]">Crop Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                    <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                      <Layers className="w-3 h-3" />
                      Land Area
                    </div>
                    <p className="font-semibold text-[#123220]">{selectedFarmer.land_area} ha</p>
                  </div>
                  <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                    <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                      <Wheat className="w-3 h-3" />
                      Seed Variety
                    </div>
                    <p className="font-semibold text-[#123220]">{selectedFarmer.seed_variety}</p>
                  </div>
                  <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                    <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                      <Calendar className="w-3 h-3" />
                      Duration
                    </div>
                    <p className="font-semibold text-[#123220]">{selectedFarmer.crop_duration_days} days</p>
                  </div>
                  <div className="bg-white border border-[#E1F2E6] rounded-xl p-3">
                    <div className="flex items-center gap-2 text-slate-500 text-xs mb-1">
                      Season
                    </div>
                    <p className="font-semibold text-[#123220]">{selectedFarmer.season}</p>
                  </div>
                </div>
              </div>

              {/* Yield Info */}
              <div className="space-y-3">
                <h4 className="font-semibold text-[#123220]">Yield Information</h4>
                <div className="bg-green-50 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Current Yield:</span>
                    <span className="font-bold text-green-700">{selectedFarmer.current_yield?.toLocaleString()} kg</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Previous Yield:</span>
                    <span className="font-medium text-slate-700">{selectedFarmer.previous_yield?.toLocaleString()} kg</span>
                  </div>
                  <div className="flex justify-between border-t border-green-200 pt-2">
                    <span className="text-slate-600">Difference:</span>
                    <span className={`font-bold ${selectedFarmer.yield_difference >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                      {selectedFarmer.yield_difference >= 0 ? '+' : ''}{selectedFarmer.yield_difference?.toLocaleString()} kg
                    </span>
                  </div>
                </div>
              </div>

              {/* Location */}
              <div className="space-y-3">
                <h4 className="font-semibold text-[#123220]">Location</h4>
                <div className="text-sm space-y-1">
                  <p><span className="text-slate-500">Village:</span> {selectedFarmer.village}</p>
                  <p><span className="text-slate-500">Mandal:</span> {selectedFarmer.sub_district}</p>
                  <p><span className="text-slate-500">District:</span> {selectedFarmer.district}</p>
                  <p><span className="text-slate-500">State:</span> Telangana</p>
                </div>
              </div>

              {/* Dates */}
              <div className="space-y-3">
                <h4 className="font-semibold text-[#123220]">Timeline</h4>
                <div className="text-sm space-y-1">
                  <p><span className="text-slate-500">Sowing:</span> {selectedFarmer.sowing_date}</p>
                  <p><span className="text-slate-500">Harvest:</span> {selectedFarmer.harvest_date}</p>
                </div>
              </div>

              {/* Agent Info */}
              {selectedFarmer.agent_name && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-[#123220]">Agent Information</h4>
                  <div className="bg-[#F5F7F2] rounded-xl p-4 text-sm space-y-1">
                    <p><span className="text-slate-500">Agent:</span> {selectedFarmer.agent_name}</p>
                    <p><span className="text-slate-500">Contact:</span> {selectedFarmer.agent_number}</p>
                    <p><span className="text-slate-500">VPA:</span> {selectedFarmer.vpa}</p>
                  </div>
                </div>
              )}

              {/* Metadata */}
              {selectedFarmer.metadata && Object.keys(selectedFarmer.metadata).length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-[#123220]">Additional Info</h4>
                  <div className="bg-[#F5F7F2] rounded-xl p-4 space-y-2 text-sm">
                    {Object.entries(selectedFarmer.metadata).map(([key, value]) => (
                      value && (
                        <div key={key} className="flex justify-between">
                          <span className="text-slate-500 capitalize">{key.replace(/_/g, ' ')}:</span>
                          <span className="font-medium text-[#123220]">{value}</span>
                        </div>
                      )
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
