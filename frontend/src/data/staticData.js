// Static mock data for AgriGeo Dashboard

export const STATIC_PROJECTS = [
  // Andhra Pradesh
  { project_id: "proj_001", project_type: "biochar", farmer_name: "Ramesh Kumar", farmer_phone: "9876543210", land_area: 5.5, status: "active", season: "kharif", state: "Andhra Pradesh", district: "Guntur", sub_district: "Tenali", village: "Kolluru", lat: 16.2426, lng: 80.6400, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[16.2376, 80.6350], [16.2376, 80.6450], [16.2476, 80.6450], [16.2476, 80.6350], [16.2376, 80.6350]], images: ["https://images.unsplash.com/photo-1695129761854-989e227b0684?w=400"], metadata: { soil_type: "Loamy", water_source: "Borewell", crop_grown: "Rice" } },
  { project_id: "proj_002", project_type: "agroforestry", farmer_name: "Lakshmi Devi", farmer_phone: "9876543211", land_area: 3.2, status: "completed", season: "rabi", state: "Andhra Pradesh", district: "Guntur", sub_district: "Tenali", village: "Duggirala", lat: 16.3200, lng: 80.5800, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[16.3150, 80.5750], [16.3150, 80.5850], [16.3250, 80.5850], [16.3250, 80.5750], [16.3150, 80.5750]], images: ["https://images.unsplash.com/photo-1698150098242-cc61d0df20eb?w=400"], metadata: { soil_type: "Clay", water_source: "Canal", crop_grown: "Wheat" } },
  { project_id: "proj_003", project_type: "biodigester", farmer_name: "Venkat Rao", farmer_phone: "9876543212", land_area: 8.0, status: "active", season: "both", state: "Andhra Pradesh", district: "Krishna", sub_district: "Vijayawada", village: "Kanchikacharla", lat: 16.5062, lng: 80.6480, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[16.5012, 80.6430], [16.5012, 80.6530], [16.5112, 80.6530], [16.5112, 80.6430], [16.5012, 80.6430]], images: ["https://images.pexels.com/photos/2371970/pexels-photo-2371970.jpeg?w=400"], metadata: { soil_type: "Sandy", water_source: "River", crop_grown: "Rice" } },
  { project_id: "proj_004", project_type: "varri", farmer_name: "Suresh Reddy", farmer_phone: "9876543213", land_area: 4.5, status: "pending", season: "kharif", state: "Andhra Pradesh", district: "Krishna", sub_district: "Vijayawada", village: "Gudivada", lat: 16.4356, lng: 81.1021, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[16.4306, 81.0971], [16.4306, 81.1071], [16.4406, 81.1071], [16.4406, 81.0971], [16.4306, 81.0971]], images: ["https://images.unsplash.com/photo-1763397929062-eb0582008877?w=400"], metadata: { soil_type: "Loamy", water_source: "Borewell", crop_grown: "Millet" } },
  
  // Telangana
  { project_id: "proj_005", project_type: "biochar", farmer_name: "Raju Naidu", farmer_phone: "9876543214", land_area: 6.0, status: "active", season: "rabi", state: "Telangana", district: "Warangal", sub_district: "Hanamkonda", village: "Elkathurthi", lat: 17.9689, lng: 79.5941, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[17.9639, 79.5891], [17.9639, 79.5991], [17.9739, 79.5991], [17.9739, 79.5891], [17.9639, 79.5891]], images: ["https://images.unsplash.com/photo-1695129761854-989e227b0684?w=400"], metadata: { soil_type: "Red", water_source: "Tank", crop_grown: "Cotton" } },
  { project_id: "proj_006", project_type: "agroforestry", farmer_name: "Padma Rani", farmer_phone: "9876543215", land_area: 4.8, status: "completed", season: "kharif", state: "Telangana", district: "Warangal", sub_district: "Hanamkonda", village: "Kazipet", lat: 17.9550, lng: 79.5480, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[17.9500, 79.5430], [17.9500, 79.5530], [17.9600, 79.5530], [17.9600, 79.5430], [17.9500, 79.5430]], images: ["https://images.unsplash.com/photo-1698150098242-cc61d0df20eb?w=400"], metadata: { soil_type: "Black", water_source: "Canal", crop_grown: "Rice" } },
  { project_id: "proj_007", project_type: "biodigester", farmer_name: "Krishna Murthy", farmer_phone: "9876543216", land_area: 7.5, status: "active", season: "both", state: "Telangana", district: "Karimnagar", sub_district: "Huzurabad", village: "Jammikunta", lat: 18.2880, lng: 79.4680, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[18.2830, 79.4630], [18.2830, 79.4730], [18.2930, 79.4730], [18.2930, 79.4630], [18.2830, 79.4630]], images: ["https://images.pexels.com/photos/2371970/pexels-photo-2371970.jpeg?w=400"], metadata: { soil_type: "Red", water_source: "Borewell", crop_grown: "Turmeric" } },
  { project_id: "proj_008", project_type: "varri", farmer_name: "Anjali Kumari", farmer_phone: "9876543217", land_area: 3.0, status: "pending", season: "rabi", state: "Telangana", district: "Karimnagar", sub_district: "Huzurabad", village: "Saidapur", lat: 18.3200, lng: 79.4100, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[18.3150, 79.4050], [18.3150, 79.4150], [18.3250, 79.4150], [18.3250, 79.4050], [18.3150, 79.4050]], images: ["https://images.unsplash.com/photo-1763397929062-eb0582008877?w=400"], metadata: { soil_type: "Sandy", water_source: "Well", crop_grown: "Millet" } },
  
  // Karnataka
  { project_id: "proj_009", project_type: "biochar", farmer_name: "Manjunath Gowda", farmer_phone: "9876543218", land_area: 5.0, status: "active", season: "kharif", state: "Karnataka", district: "Mysore", sub_district: "Nanjangud", village: "Chamarajanagar", lat: 12.2958, lng: 76.6394, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[12.2908, 76.6344], [12.2908, 76.6444], [12.3008, 76.6444], [12.3008, 76.6344], [12.2908, 76.6344]], images: ["https://images.unsplash.com/photo-1695129761854-989e227b0684?w=400"], metadata: { soil_type: "Red", water_source: "River", crop_grown: "Sugarcane" } },
  { project_id: "proj_010", project_type: "agroforestry", farmer_name: "Shanti Bai", farmer_phone: "9876543219", land_area: 6.2, status: "completed", season: "rabi", state: "Karnataka", district: "Mysore", sub_district: "Nanjangud", village: "Hullahalli", lat: 12.1206, lng: 76.6823, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[12.1156, 76.6773], [12.1156, 76.6873], [12.1256, 76.6873], [12.1256, 76.6773], [12.1156, 76.6773]], images: ["https://images.unsplash.com/photo-1698150098242-cc61d0df20eb?w=400"], metadata: { soil_type: "Loamy", water_source: "Canal", crop_grown: "Coconut" } },
  { project_id: "proj_011", project_type: "biodigester", farmer_name: "Ravi Kumar", farmer_phone: "9876543220", land_area: 9.0, status: "active", season: "both", state: "Karnataka", district: "Belgaum", sub_district: "Chikodi", village: "Nipani", lat: 16.4003, lng: 74.3830, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[16.3953, 74.3780], [16.3953, 74.3880], [16.4053, 74.3880], [16.4053, 74.3780], [16.3953, 74.3780]], images: ["https://images.pexels.com/photos/2371970/pexels-photo-2371970.jpeg?w=400"], metadata: { soil_type: "Black", water_source: "Borewell", crop_grown: "Jowar" } },
  { project_id: "proj_012", project_type: "varri", farmer_name: "Suma Patil", farmer_phone: "9876543221", land_area: 4.0, status: "pending", season: "kharif", state: "Karnataka", district: "Belgaum", sub_district: "Chikodi", village: "Athani", lat: 16.7260, lng: 75.0640, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[16.7210, 75.0590], [16.7210, 75.0690], [16.7310, 75.0690], [16.7310, 75.0590], [16.7210, 75.0590]], images: ["https://images.unsplash.com/photo-1763397929062-eb0582008877?w=400"], metadata: { soil_type: "Red", water_source: "Tank", crop_grown: "Millet" } },
  
  // Maharashtra
  { project_id: "proj_013", project_type: "biochar", farmer_name: "Ganesh Patil", farmer_phone: "9876543222", land_area: 7.0, status: "active", season: "kharif", state: "Maharashtra", district: "Pune", sub_district: "Haveli", village: "Wagholi", lat: 18.5867, lng: 73.9770, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[18.5817, 73.9720], [18.5817, 73.9820], [18.5917, 73.9820], [18.5917, 73.9720], [18.5817, 73.9720]], images: ["https://images.unsplash.com/photo-1695129761854-989e227b0684?w=400"], metadata: { soil_type: "Black", water_source: "Well", crop_grown: "Onion" } },
  { project_id: "proj_014", project_type: "agroforestry", farmer_name: "Sunita Jadhav", farmer_phone: "9876543223", land_area: 4.5, status: "completed", season: "rabi", state: "Maharashtra", district: "Pune", sub_district: "Haveli", village: "Loni Kalbhor", lat: 18.4796, lng: 74.0341, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[18.4746, 74.0291], [18.4746, 74.0391], [18.4846, 74.0391], [18.4846, 74.0291], [18.4746, 74.0291]], images: ["https://images.unsplash.com/photo-1698150098242-cc61d0df20eb?w=400"], metadata: { soil_type: "Loamy", water_source: "Canal", crop_grown: "Grapes" } },
  { project_id: "proj_015", project_type: "biodigester", farmer_name: "Prakash Shinde", farmer_phone: "9876543224", land_area: 10.0, status: "active", season: "both", state: "Maharashtra", district: "Nashik", sub_district: "Sinnar", village: "Shirdi", lat: 19.7668, lng: 74.4771, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[19.7618, 74.4721], [19.7618, 74.4821], [19.7718, 74.4821], [19.7718, 74.4721], [19.7618, 74.4721]], images: ["https://images.pexels.com/photos/2371970/pexels-photo-2371970.jpeg?w=400"], metadata: { soil_type: "Red", water_source: "River", crop_grown: "Pomegranate" } },
  { project_id: "proj_016", project_type: "varri", farmer_name: "Kavita More", farmer_phone: "9876543225", land_area: 3.5, status: "pending", season: "kharif", state: "Maharashtra", district: "Nashik", sub_district: "Sinnar", village: "Niphad", lat: 20.0791, lng: 74.1091, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[20.0741, 74.1041], [20.0741, 74.1141], [20.0841, 74.1141], [20.0841, 74.1041], [20.0741, 74.1041]], images: ["https://images.unsplash.com/photo-1763397929062-eb0582008877?w=400"], metadata: { soil_type: "Black", water_source: "Borewell", crop_grown: "Bajra" } },
  
  // Tamil Nadu
  { project_id: "proj_017", project_type: "biochar", farmer_name: "Murugan Pillai", farmer_phone: "9876543226", land_area: 4.2, status: "active", season: "kharif", state: "Tamil Nadu", district: "Coimbatore", sub_district: "Pollachi", village: "Udumalpet", lat: 10.5873, lng: 77.2479, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[10.5823, 77.2429], [10.5823, 77.2529], [10.5923, 77.2529], [10.5923, 77.2429], [10.5823, 77.2429]], images: ["https://images.unsplash.com/photo-1695129761854-989e227b0684?w=400"], metadata: { soil_type: "Red", water_source: "Tank", crop_grown: "Banana" } },
  { project_id: "proj_018", project_type: "agroforestry", farmer_name: "Lakshmi Ammal", farmer_phone: "9876543227", land_area: 5.8, status: "completed", season: "rabi", state: "Tamil Nadu", district: "Coimbatore", sub_district: "Pollachi", village: "Kinathukadavu", lat: 10.6815, lng: 76.9900, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[10.6765, 76.9850], [10.6765, 76.9950], [10.6865, 76.9950], [10.6865, 76.9850], [10.6765, 76.9850]], images: ["https://images.unsplash.com/photo-1698150098242-cc61d0df20eb?w=400"], metadata: { soil_type: "Loamy", water_source: "Well", crop_grown: "Coconut" } },
  { project_id: "proj_019", project_type: "biodigester", farmer_name: "Selvam Rajan", farmer_phone: "9876543228", land_area: 6.5, status: "active", season: "both", state: "Tamil Nadu", district: "Salem", sub_district: "Attur", village: "Gangavalli", lat: 11.5942, lng: 78.5973, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[11.5892, 78.5923], [11.5892, 78.6023], [11.5992, 78.6023], [11.5992, 78.5923], [11.5892, 78.5923]], images: ["https://images.pexels.com/photos/2371970/pexels-photo-2371970.jpeg?w=400"], metadata: { soil_type: "Sandy", water_source: "Borewell", crop_grown: "Tapioca" } },
  { project_id: "proj_020", project_type: "varri", farmer_name: "Meena Kumari", farmer_phone: "9876543229", land_area: 2.8, status: "pending", season: "kharif", state: "Tamil Nadu", district: "Salem", sub_district: "Attur", village: "Thalaivasal", lat: 11.6126, lng: 78.5660, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[11.6076, 78.5610], [11.6076, 78.5710], [11.6176, 78.5710], [11.6176, 78.5610], [11.6076, 78.5610]], images: ["https://images.unsplash.com/photo-1763397929062-eb0582008877?w=400"], metadata: { soil_type: "Red", water_source: "Tank", crop_grown: "Ragi" } },
  
  // Madhya Pradesh
  { project_id: "proj_021", project_type: "biochar", farmer_name: "Ram Singh", farmer_phone: "9876543230", land_area: 8.5, status: "active", season: "kharif", state: "Madhya Pradesh", district: "Indore", sub_district: "Mhow", village: "Manpur", lat: 22.5518, lng: 75.7580, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[22.5468, 75.7530], [22.5468, 75.7630], [22.5568, 75.7630], [22.5568, 75.7530], [22.5468, 75.7530]], images: ["https://images.unsplash.com/photo-1695129761854-989e227b0684?w=400"], metadata: { soil_type: "Black", water_source: "Canal", crop_grown: "Soybean" } },
  { project_id: "proj_022", project_type: "agroforestry", farmer_name: "Geeta Bai", farmer_phone: "9876543231", land_area: 5.0, status: "completed", season: "rabi", state: "Madhya Pradesh", district: "Indore", sub_district: "Mhow", village: "Betma", lat: 22.6350, lng: 75.6320, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[22.6300, 75.6270], [22.6300, 75.6370], [22.6400, 75.6370], [22.6400, 75.6270], [22.6300, 75.6270]], images: ["https://images.unsplash.com/photo-1698150098242-cc61d0df20eb?w=400"], metadata: { soil_type: "Loamy", water_source: "Well", crop_grown: "Wheat" } },
  { project_id: "proj_023", project_type: "biodigester", farmer_name: "Mohan Yadav", farmer_phone: "9876543232", land_area: 11.0, status: "active", season: "both", state: "Madhya Pradesh", district: "Bhopal", sub_district: "Huzur", village: "Kolar", lat: 23.1860, lng: 77.4410, farmer_picture: "https://images.unsplash.com/photo-1608876537010-ac56d8731614?w=200", polygon_coords: [[23.1810, 77.4360], [23.1810, 77.4460], [23.1910, 77.4460], [23.1910, 77.4360], [23.1810, 77.4360]], images: ["https://images.pexels.com/photos/2371970/pexels-photo-2371970.jpeg?w=400"], metadata: { soil_type: "Black", water_source: "River", crop_grown: "Chickpea" } },
  { project_id: "proj_024", project_type: "varri", farmer_name: "Savita Sharma", farmer_phone: "9876543233", land_area: 4.2, status: "pending", season: "kharif", state: "Madhya Pradesh", district: "Bhopal", sub_district: "Huzur", village: "Berasia", lat: 23.6330, lng: 77.4310, farmer_picture: "https://images.unsplash.com/photo-1606203452426-f5af98e6f96e?w=200", polygon_coords: [[23.6280, 77.4260], [23.6280, 77.4360], [23.6380, 77.4360], [23.6380, 77.4260], [23.6280, 77.4260]], images: ["https://images.unsplash.com/photo-1763397929062-eb0582008877?w=400"], metadata: { soil_type: "Sandy", water_source: "Borewell", crop_grown: "Millet" } }
];

// Computed Stats
export const getOverviewStats = (projects = STATIC_PROJECTS) => {
  const uniqueFarmers = new Set(projects.map(p => p.farmer_name));
  const byType = {};
  const byStatus = {};
  
  projects.forEach(p => {
    byType[p.project_type] = (byType[p.project_type] || 0) + 1;
    byStatus[p.status] = (byStatus[p.status] || 0) + 1;
  });
  
  return {
    total_projects: projects.length,
    total_land_area: parseFloat(projects.reduce((sum, p) => sum + p.land_area, 0).toFixed(2)),
    farmer_count: uniqueFarmers.size,
    by_project_type: byType,
    by_status: byStatus
  };
};

export const getStatsByState = (projects = STATIC_PROJECTS, filters = {}) => {
  let filtered = [...projects];
  if (filters.project_type && filters.project_type !== 'all') {
    filtered = filtered.filter(p => p.project_type === filters.project_type);
  }
  if (filters.season && filters.season !== 'all') {
    filtered = filtered.filter(p => p.season === filters.season || p.season === 'both');
  }
  
  const stateMap = {};
  filtered.forEach(p => {
    if (!stateMap[p.state]) {
      stateMap[p.state] = { state: p.state, projects: [], lats: [], lngs: [] };
    }
    stateMap[p.state].projects.push(p);
    stateMap[p.state].lats.push(p.lat);
    stateMap[p.state].lngs.push(p.lng);
  });
  
  return Object.values(stateMap).map(s => ({
    state: s.state,
    total_projects: s.projects.length,
    total_land_area: parseFloat(s.projects.reduce((sum, p) => sum + p.land_area, 0).toFixed(2)),
    farmer_count: new Set(s.projects.map(p => p.farmer_name)).size,
    active: s.projects.filter(p => p.status === 'active').length,
    completed: s.projects.filter(p => p.status === 'completed').length,
    center_lat: s.lats.reduce((a, b) => a + b, 0) / s.lats.length,
    center_lng: s.lngs.reduce((a, b) => a + b, 0) / s.lngs.length
  }));
};

export const getStatsByDistrict = (state, projects = STATIC_PROJECTS, filters = {}) => {
  let filtered = projects.filter(p => p.state === state);
  if (filters.project_type && filters.project_type !== 'all') {
    filtered = filtered.filter(p => p.project_type === filters.project_type);
  }
  if (filters.season && filters.season !== 'all') {
    filtered = filtered.filter(p => p.season === filters.season || p.season === 'both');
  }
  
  const districtMap = {};
  filtered.forEach(p => {
    if (!districtMap[p.district]) {
      districtMap[p.district] = { district: p.district, projects: [], lats: [], lngs: [] };
    }
    districtMap[p.district].projects.push(p);
    districtMap[p.district].lats.push(p.lat);
    districtMap[p.district].lngs.push(p.lng);
  });
  
  return Object.values(districtMap).map(d => ({
    district: d.district,
    total_projects: d.projects.length,
    total_land_area: parseFloat(d.projects.reduce((sum, p) => sum + p.land_area, 0).toFixed(2)),
    farmer_count: new Set(d.projects.map(p => p.farmer_name)).size,
    active: d.projects.filter(p => p.status === 'active').length,
    completed: d.projects.filter(p => p.status === 'completed').length,
    center_lat: d.lats.reduce((a, b) => a + b, 0) / d.lats.length,
    center_lng: d.lngs.reduce((a, b) => a + b, 0) / d.lngs.length
  }));
};

export const getStatsBySubDistrict = (state, district, projects = STATIC_PROJECTS, filters = {}) => {
  let filtered = projects.filter(p => p.state === state && p.district === district);
  if (filters.project_type && filters.project_type !== 'all') {
    filtered = filtered.filter(p => p.project_type === filters.project_type);
  }
  if (filters.season && filters.season !== 'all') {
    filtered = filtered.filter(p => p.season === filters.season || p.season === 'both');
  }
  
  const subDistrictMap = {};
  filtered.forEach(p => {
    if (!subDistrictMap[p.sub_district]) {
      subDistrictMap[p.sub_district] = { sub_district: p.sub_district, projects: [], lats: [], lngs: [] };
    }
    subDistrictMap[p.sub_district].projects.push(p);
    subDistrictMap[p.sub_district].lats.push(p.lat);
    subDistrictMap[p.sub_district].lngs.push(p.lng);
  });
  
  return Object.values(subDistrictMap).map(s => ({
    sub_district: s.sub_district,
    total_projects: s.projects.length,
    total_land_area: parseFloat(s.projects.reduce((sum, p) => sum + p.land_area, 0).toFixed(2)),
    farmer_count: new Set(s.projects.map(p => p.farmer_name)).size,
    active: s.projects.filter(p => p.status === 'active').length,
    completed: s.projects.filter(p => p.status === 'completed').length,
    center_lat: s.lats.reduce((a, b) => a + b, 0) / s.lats.length,
    center_lng: s.lngs.reduce((a, b) => a + b, 0) / s.lngs.length
  }));
};

export const getStatsByVillage = (state, district, subDistrict, projects = STATIC_PROJECTS, filters = {}) => {
  let filtered = projects.filter(p => p.state === state && p.district === district && p.sub_district === subDistrict);
  if (filters.project_type && filters.project_type !== 'all') {
    filtered = filtered.filter(p => p.project_type === filters.project_type);
  }
  if (filters.season && filters.season !== 'all') {
    filtered = filtered.filter(p => p.season === filters.season || p.season === 'both');
  }
  
  const villageMap = {};
  filtered.forEach(p => {
    if (!villageMap[p.village]) {
      villageMap[p.village] = { village: p.village, projects: [], lats: [], lngs: [] };
    }
    villageMap[p.village].projects.push(p);
    villageMap[p.village].lats.push(p.lat);
    villageMap[p.village].lngs.push(p.lng);
  });
  
  return Object.values(villageMap).map(v => ({
    village: v.village,
    total_projects: v.projects.length,
    total_land_area: parseFloat(v.projects.reduce((sum, p) => sum + p.land_area, 0).toFixed(2)),
    farmer_count: new Set(v.projects.map(p => p.farmer_name)).size,
    active: v.projects.filter(p => p.status === 'active').length,
    completed: v.projects.filter(p => p.status === 'completed').length,
    center_lat: v.lats.reduce((a, b) => a + b, 0) / v.lats.length,
    center_lng: v.lngs.reduce((a, b) => a + b, 0) / v.lngs.length
  }));
};

export const getProjectsByVillage = (state, district, subDistrict, village, projects = STATIC_PROJECTS, filters = {}) => {
  let filtered = projects.filter(p => 
    p.state === state && 
    p.district === district && 
    p.sub_district === subDistrict && 
    p.village === village
  );
  if (filters.project_type && filters.project_type !== 'all') {
    filtered = filtered.filter(p => p.project_type === filters.project_type);
  }
  if (filters.season && filters.season !== 'all') {
    filtered = filtered.filter(p => p.season === filters.season || p.season === 'both');
  }
  return filtered;
};

export const searchLocations = (query, projects = STATIC_PROJECTS) => {
  if (!query || query.length < 2) return [];
  const q = query.toLowerCase();
  const results = [];
  
  // Search states
  const states = [...new Set(projects.map(p => p.state))];
  states.filter(s => s.toLowerCase().includes(q)).slice(0, 3).forEach(s => {
    results.push({ type: 'state', name: s, state: s });
  });
  
  // Search districts
  const districts = [...new Set(projects.map(p => `${p.state}|${p.district}`))];
  districts.filter(d => d.split('|')[1].toLowerCase().includes(q)).slice(0, 3).forEach(d => {
    const [state, district] = d.split('|');
    results.push({ type: 'district', name: district, state, district });
  });
  
  // Search villages
  projects.filter(p => p.village.toLowerCase().includes(q)).slice(0, 3).forEach(p => {
    results.push({
      type: 'village',
      name: p.village,
      state: p.state,
      district: p.district,
      sub_district: p.sub_district,
      village: p.village,
      lat: p.lat,
      lng: p.lng
    });
  });
  
  return results.slice(0, 10);
};
