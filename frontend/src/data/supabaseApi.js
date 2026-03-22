// Multi-Project API Configuration
// Supports: Varri (Rice), Agroforestry (Coconut), Biochar

// ============ VARRI (Rice Cultivation) - Telangana ============
const VARRI_SUPABASE_URL = 'https://jgaserjyiodusvvjhlvg.supabase.co';
const VARRI_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpnYXNlcmp5aW9kdXN2dmpobHZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM1MjkzNDcsImV4cCI6MjA3OTEwNTM0N30.Q9rEhg8MLt5IJe_x_37Ndfn2ibd6aYzXitDGSuR6SQA';

// ============ AGROFORESTRY (Coconut Plantation) - Karnataka ============
const AGROFORESTRY_SUPABASE_URL = 'https://ahkkuzseckcrpjbdohth.supabase.co';
const AGROFORESTRY_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFoa2t1enNlY2tjcnBqYmRvaHRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU5NDI5NzAsImV4cCI6MjA3MTUxODk3MH0.uGsVzT_coQTaiByMTOhl91lvWj3T432pXl6vkc9swqQ';

// ============ BIOCHAR - Railway API ============
const BIOCHAR_API_URL = 'https://sowandreap-biochara-production.up.railway.app';
const BIOCHAR_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2ZDVjZTIyYy02NThhLTRjMmUtYjRhYy1lZTUwMTE1N2YxMDgiLCJlbWFpbCI6InJhdml0ZWphdWkwMUBnbWFpbC5jb20iLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NzQxOTA3MTUsImV4cCI6MTc3NDc5NTUxNX0.8msu205tIgLvUIy4D8-e6KXQwO3NPlpds_I8CPHX6bY';

// District coordinates
const DISTRICT_COORDS = {
  // Telangana (Varri & Biochar)
  'Jagtial': { lat: 18.7947, lng: 78.9120 },
  'Mahabubnagar': { lat: 16.7488, lng: 77.9853 },
  'Nagarkurnool': { lat: 16.4833, lng: 78.3167 },
  'Narayanpet': { lat: 16.7449, lng: 77.4960 },
  'Peddapalli': { lat: 18.6175, lng: 79.3767 },
  'Wanaparthy': { lat: 16.3626, lng: 78.0620 },
  'Suryapet': { lat: 17.1400, lng: 79.6200 },
  'Hyderabad': { lat: 17.3850, lng: 78.4867 },
  // Karnataka (Agroforestry)
  'Hassan': { lat: 13.0068, lng: 76.0996 },
  'Mysore': { lat: 12.2958, lng: 76.6394 },
  'Mysuru': { lat: 12.2958, lng: 76.6394 },
  'Mandya': { lat: 12.5218, lng: 76.8951 },
  // Andhra Pradesh (Biochar)
  'Guntur': { lat: 16.3067, lng: 80.4365 },
};

// Mandal/Block coordinates
const MANDAL_COORDS = {
  // Telangana Varri
  'Damaragidda': { lat: 16.6833, lng: 77.5500 },
  'Eligaid': { lat: 16.8000, lng: 77.6000 },
  'Revally': { lat: 16.4000, lng: 78.1000 },
  'Narayanpet': { lat: 16.7449, lng: 77.4960 },
  // Telangana Biochar
  'Mellacheruvu': { lat: 16.7755, lng: 79.9712 },
  'Thungathurthi': { lat: 17.0500, lng: 79.5500 },
  // Karnataka
  'Arkalgud': { lat: 12.7637, lng: 76.0615 },
  'Sakleshpur': { lat: 12.9408, lng: 75.7847 },
  'Belur': { lat: 13.1655, lng: 75.8654 },
  'Hassan': { lat: 13.0068, lng: 76.0996 },
  'Hunsur': { lat: 12.3034, lng: 76.2928 },
  'Nanjangud': { lat: 12.1206, lng: 76.6823 },
  // Andhra Pradesh Biochar
  'Sattenapalle': { lat: 16.3964, lng: 80.1514 },
};

// Helper: Fetch from Supabase
const fetchSupabase = async (baseUrl, apiKey, endpoint, params = {}) => {
  const url = new URL(`${baseUrl}/rest/v1/${endpoint}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.append(key, value);
    }
  });
  
  const response = await fetch(url.toString(), {
    headers: {
      'apikey': apiKey,
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'count=exact'
    }
  });
  
  const contentRange = response.headers.get('content-range');
  const total = contentRange ? parseInt(contentRange.split('/')[1]) : null;
  const data = await response.json();
  
  return { data, total };
};

// Helper: Fetch from Biochar API
const fetchBiochar = async (endpoint) => {
  const response = await fetch(`${BIOCHAR_API_URL}${endpoint}`, {
    headers: {
      'Authorization': `Bearer ${BIOCHAR_TOKEN}`,
      'Content-Type': 'application/json'
    }
  });
  const data = await response.json();
  return data;
};

// ============ OVERVIEW STATS ============
export const getOverviewStats = async () => {
  try {
    // Varri count
    const varriResponse = await fetchSupabase(
      VARRI_SUPABASE_URL, VARRI_SUPABASE_KEY,
      'farmers_csv_data',
      { select: 'id', limit: 1 }
    );
    
    // Agroforestry count
    const agroResponse = await fetchSupabase(
      AGROFORESTRY_SUPABASE_URL, AGROFORESTRY_SUPABASE_KEY,
      'coconut_plantations',
      { select: 'id', limit: 1 }
    );
    
    // Biochar count
    let biocharCount = 0;
    try {
      const biocharData = await fetchBiochar('/api/raw-biomass-procurement');
      biocharCount = Array.isArray(biocharData) ? biocharData.length : 0;
    } catch (e) {
      console.error('Biochar API error:', e);
    }
    
    return {
      total_projects: (varriResponse.total || 0) + (agroResponse.total || 0) + biocharCount,
      varri_count: varriResponse.total || 62194,
      agroforestry_count: agroResponse.total || 15378,
      biochar_count: biocharCount,
      by_project_type: {
        varri: varriResponse.total || 62194,
        agroforestry: agroResponse.total || 15378,
        biochar: biocharCount
      }
    };
  } catch (error) {
    console.error('Error fetching overview:', error);
    return {
      total_projects: 79406,
      varri_count: 62194,
      agroforestry_count: 15378,
      biochar_count: 1834,
      by_project_type: { varri: 62194, agroforestry: 15378, biochar: 1834 }
    };
  }
};

// ============ VARRI API FUNCTIONS ============
export const getVarriStatsByDistrict = async (filters = {}) => {
  const districts = ['Jagtial', 'Mahabubnagar', 'Nagarkurnool', 'Narayanpet', 'Peddapalli', 'Wanaparthy'];
  const results = [];
  
  for (const district of districts) {
    try {
      const { total } = await fetchSupabase(
        VARRI_SUPABASE_URL, VARRI_SUPABASE_KEY,
        'farmers_csv_data',
        { select: 'id', district_name: `eq.${district}`, limit: 1 }
      );
      
      if (total > 0) {
        results.push({
          name: district,
          district: district,
          total_projects: total,
          center_lat: DISTRICT_COORDS[district]?.lat || 17.0,
          center_lng: DISTRICT_COORDS[district]?.lng || 78.0
        });
      }
    } catch (e) { console.error(e); }
  }
  return results;
};

export const getVarriStatsByMandal = async (district, filters = {}) => {
  try {
    const { data } = await fetchSupabase(
      VARRI_SUPABASE_URL, VARRI_SUPABASE_KEY,
      'farmers_csv_data',
      { select: 'mandal_name', district_name: `eq.${district}`, limit: 5000 }
    );
    
    const mandalMap = {};
    data.forEach(d => {
      const mandal = d.mandal_name;
      if (mandal) {
        mandalMap[mandal] = (mandalMap[mandal] || 0) + 1;
      }
    });
    
    return Object.entries(mandalMap).map(([mandal, count]) => ({
      name: mandal,
      mandal: mandal,
      total_projects: count,
      center_lat: MANDAL_COORDS[mandal]?.lat || DISTRICT_COORDS[district]?.lat || 17.0,
      center_lng: MANDAL_COORDS[mandal]?.lng || DISTRICT_COORDS[district]?.lng || 78.0
    }));
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

export const getVarriStatsByVillage = async (district, mandal, filters = {}) => {
  try {
    const { data } = await fetchSupabase(
      VARRI_SUPABASE_URL, VARRI_SUPABASE_KEY,
      'farmers_csv_data',
      { 
        select: 'village_name,farmer_name,total_area_ha',
        district_name: `eq.${district}`,
        mandal_name: `eq.${mandal}`,
        limit: 5000
      }
    );
    
    const villageMap = {};
    data.forEach(d => {
      const village = d.village_name;
      if (village) {
        if (!villageMap[village]) {
          villageMap[village] = { count: 0, farmers: new Set(), area: 0 };
        }
        villageMap[village].count++;
        villageMap[village].farmers.add(d.farmer_name);
        villageMap[village].area += d.total_area_ha || 0;
      }
    });
    
    return Object.entries(villageMap).map(([village, info]) => ({
      name: village,
      village: village,
      total_projects: info.count,
      farmer_count: info.farmers.size,
      total_area: info.area.toFixed(2),
      center_lat: MANDAL_COORDS[mandal]?.lat + (Math.random() - 0.5) * 0.05,
      center_lng: MANDAL_COORDS[mandal]?.lng + (Math.random() - 0.5) * 0.05
    }));
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

export const getVarriFarmersByVillage = async (district, mandal, village) => {
  try {
    const { data } = await fetchSupabase(
      VARRI_SUPABASE_URL, VARRI_SUPABASE_KEY,
      'farmers_csv_data',
      {
        select: '*',
        district_name: `eq.${district}`,
        mandal_name: `eq.${mandal}`,
        village_name: `eq.${village}`,
        limit: 100
      }
    );
    
    return data.map(d => ({
      id: d.id,
      project_type: 'varri',
      farmer_name: d.farmer_name,
      farmer_phone: d.mobile_number,
      farmer_id: d.farmer_id,
      land_area: d.total_area_ha,
      season: d.season,
      season_year: d.season_year,
      state: 'Telangana',
      district: d.district_name,
      mandal: d.mandal_name,
      village: d.village_name,
      lat: MANDAL_COORDS[d.mandal_name]?.lat + (Math.random() - 0.5) * 0.02,
      lng: MANDAL_COORDS[d.mandal_name]?.lng + (Math.random() - 0.5) * 0.02,
      seed_variety: d.seed_variety,
      current_yield: d.current_season_yield_kg,
      previous_yield: d.previous_season_yield_kg,
      yield_difference: d.yield_difference_kg,
      sowing_date: d.sowing_date,
      harvest_date: d.current_season_harvest_date,
      agent_name: d.agent_name,
      agent_number: d.agent_number
    }));
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

// ============ AGROFORESTRY API FUNCTIONS ============
export const getAgroforestryStatsByDistrict = async () => {
  try {
    const { data } = await fetchSupabase(
      AGROFORESTRY_SUPABASE_URL, AGROFORESTRY_SUPABASE_KEY,
      'coconut_plantations',
      { select: 'district', limit: 10000 }
    );
    
    const districtMap = {};
    data.forEach(d => {
      let district = (d.district || '').trim();
      if (district.toLowerCase().includes('hassan')) district = 'Hassan';
      else if (district.toLowerCase().includes('mysore') || district.toLowerCase().includes('mysur')) district = 'Mysuru';
      else if (district.toLowerCase().includes('mand')) district = 'Mandya';
      else if (!district || district.length < 3) return;
      
      districtMap[district] = (districtMap[district] || 0) + 1;
    });
    
    return Object.entries(districtMap)
      .filter(([d, c]) => c > 10)
      .map(([district, count]) => ({
        name: district,
        district: district,
        total_projects: count,
        center_lat: DISTRICT_COORDS[district]?.lat || 12.9,
        center_lng: DISTRICT_COORDS[district]?.lng || 76.5
      }));
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

export const getAgroforestryStatsByBlock = async (district) => {
  try {
    const { data } = await fetchSupabase(
      AGROFORESTRY_SUPABASE_URL, AGROFORESTRY_SUPABASE_KEY,
      'coconut_plantations',
      { 
        select: 'block_tehsil_mandal,village',
        district: `ilike.%${district}%`,
        limit: 5000
      }
    );
    
    const blockMap = {};
    data.forEach(d => {
      const block = (d.block_tehsil_mandal || '').trim();
      if (block && block.length > 2) {
        blockMap[block] = (blockMap[block] || 0) + 1;
      }
    });
    
    return Object.entries(blockMap).map(([block, count]) => ({
      name: block,
      block: block,
      mandal: block,
      total_projects: count,
      center_lat: MANDAL_COORDS[block]?.lat || DISTRICT_COORDS[district]?.lat || 12.9,
      center_lng: MANDAL_COORDS[block]?.lng || DISTRICT_COORDS[district]?.lng || 76.5
    }));
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

export const getAgroforestryStatsByVillage = async (district, block) => {
  try {
    const { data } = await fetchSupabase(
      AGROFORESTRY_SUPABASE_URL, AGROFORESTRY_SUPABASE_KEY,
      'coconut_plantations',
      {
        select: 'village,farmer_name,total_area_under_coconut',
        block_tehsil_mandal: `ilike.%${block}%`,
        limit: 5000
      }
    );
    
    const villageMap = {};
    data.forEach(d => {
      const village = (d.village || '').trim();
      if (village && village.length > 1) {
        if (!villageMap[village]) {
          villageMap[village] = { count: 0, farmers: new Set(), area: 0 };
        }
        villageMap[village].count++;
        villageMap[village].farmers.add(d.farmer_name);
        villageMap[village].area += d.total_area_under_coconut || 0;
      }
    });
    
    return Object.entries(villageMap).map(([village, info]) => ({
      name: village,
      village: village,
      total_projects: info.count,
      farmer_count: info.farmers.size,
      total_area: info.area.toFixed(2),
      center_lat: MANDAL_COORDS[block]?.lat + (Math.random() - 0.5) * 0.05,
      center_lng: MANDAL_COORDS[block]?.lng + (Math.random() - 0.5) * 0.05
    }));
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

export const getAgroforestryFarmersByVillage = async (district, block, village) => {
  try {
    const { data } = await fetchSupabase(
      AGROFORESTRY_SUPABASE_URL, AGROFORESTRY_SUPABASE_KEY,
      'coconut_plantations',
      {
        select: '*',
        village: `ilike.%${village}%`,
        limit: 100
      }
    );
    
    return data.map(d => {
      let lat = 12.9, lng = 76.5;
      if (d.geom?.coordinates?.[0]?.[0]) {
        lng = d.geom.coordinates[0][0][0];
        lat = d.geom.coordinates[0][0][1];
      }
      
      return {
        id: d.id,
        project_type: 'agroforestry',
        farmer_name: d.farmer_name,
        farmer_phone: d.phone_number,
        farmer_id: d.farmer_id,
        land_area: d.total_area_under_coconut,
        total_area_possessed: d.total_area_possessed,
        state: 'Karnataka',
        district: d.district,
        block: d.block_tehsil_mandal,
        village: d.village,
        lat: lat,
        lng: lng,
        polygon: d.geom,
        date_of_plantation: d.date_of_plantation,
        spacing: d.spacing,
        seedlings_planted: d.no_of_seedlings_planted,
        seedlings_survived: d.no_of_seedlings_survived,
        agent_name: d.agent_name,
        total_mapped_area: d.total_mapped_area
      };
    });
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

// ============ BIOCHAR API FUNCTIONS ============
let biocharCache = null;

const getBiocharData = async () => {
  if (biocharCache) return biocharCache;
  try {
    const data = await fetchBiochar('/api/raw-biomass-procurement');
    biocharCache = Array.isArray(data) ? data : [];
    return biocharCache;
  } catch (error) {
    console.error('Biochar API error:', error);
    return [];
  }
};

export const getBiocharStatsByState = async () => {
  const data = await getBiocharData();
  
  const stateMap = {};
  data.forEach(d => {
    const state = d.state;
    if (state) {
      if (!stateMap[state]) {
        stateMap[state] = { count: 0, lats: [], lngs: [] };
      }
      stateMap[state].count++;
      if (d.locationLatitude) stateMap[state].lats.push(parseFloat(d.locationLatitude));
      if (d.locationLongitude) stateMap[state].lngs.push(parseFloat(d.locationLongitude));
    }
  });
  
  return Object.entries(stateMap).map(([state, info]) => ({
    name: state,
    state: state,
    total_projects: info.count,
    center_lat: info.lats.length ? info.lats.reduce((a, b) => a + b) / info.lats.length : 17.0,
    center_lng: info.lngs.length ? info.lngs.reduce((a, b) => a + b) / info.lngs.length : 79.0
  }));
};

export const getBiocharStatsByDistrict = async (state) => {
  const data = await getBiocharData();
  const filtered = data.filter(d => d.state === state);
  
  const districtMap = {};
  filtered.forEach(d => {
    const district = d.district;
    if (district) {
      if (!districtMap[district]) {
        districtMap[district] = { count: 0, lats: [], lngs: [] };
      }
      districtMap[district].count++;
      if (d.locationLatitude) districtMap[district].lats.push(parseFloat(d.locationLatitude));
      if (d.locationLongitude) districtMap[district].lngs.push(parseFloat(d.locationLongitude));
    }
  });
  
  return Object.entries(districtMap).map(([district, info]) => ({
    name: district,
    district: district,
    total_projects: info.count,
    center_lat: info.lats.length ? info.lats.reduce((a, b) => a + b) / info.lats.length : DISTRICT_COORDS[district]?.lat || 17.0,
    center_lng: info.lngs.length ? info.lngs.reduce((a, b) => a + b) / info.lngs.length : DISTRICT_COORDS[district]?.lng || 79.0
  }));
};

export const getBiocharStatsBySubDistrict = async (state, district) => {
  const data = await getBiocharData();
  const filtered = data.filter(d => d.state === state && d.district === district);
  
  const subDistrictMap = {};
  filtered.forEach(d => {
    const subDistrict = d.subDistrict;
    if (subDistrict) {
      if (!subDistrictMap[subDistrict]) {
        subDistrictMap[subDistrict] = { count: 0, lats: [], lngs: [] };
      }
      subDistrictMap[subDistrict].count++;
      if (d.locationLatitude) subDistrictMap[subDistrict].lats.push(parseFloat(d.locationLatitude));
      if (d.locationLongitude) subDistrictMap[subDistrict].lngs.push(parseFloat(d.locationLongitude));
    }
  });
  
  return Object.entries(subDistrictMap).map(([subDistrict, info]) => ({
    name: subDistrict,
    subDistrict: subDistrict,
    mandal: subDistrict,
    total_projects: info.count,
    center_lat: info.lats.length ? info.lats.reduce((a, b) => a + b) / info.lats.length : 17.0,
    center_lng: info.lngs.length ? info.lngs.reduce((a, b) => a + b) / info.lngs.length : 79.0
  }));
};

export const getBiocharStatsByVillage = async (state, district, subDistrict) => {
  const data = await getBiocharData();
  const filtered = data.filter(d => d.state === state && d.district === district && d.subDistrict === subDistrict);
  
  const villageMap = {};
  filtered.forEach(d => {
    const village = d.village;
    if (village) {
      if (!villageMap[village]) {
        villageMap[village] = { count: 0, lats: [], lngs: [], names: new Set() };
      }
      villageMap[village].count++;
      villageMap[village].names.add(d.name);
      if (d.locationLatitude) villageMap[village].lats.push(parseFloat(d.locationLatitude));
      if (d.locationLongitude) villageMap[village].lngs.push(parseFloat(d.locationLongitude));
    }
  });
  
  return Object.entries(villageMap).map(([village, info]) => ({
    name: village,
    village: village,
    total_projects: info.count,
    farmer_count: info.names.size,
    center_lat: info.lats.length ? info.lats.reduce((a, b) => a + b) / info.lats.length : 17.0,
    center_lng: info.lngs.length ? info.lngs.reduce((a, b) => a + b) / info.lngs.length : 79.0
  }));
};

export const getBiocharRecordsByVillage = async (state, district, subDistrict, village) => {
  const data = await getBiocharData();
  const filtered = data.filter(d => 
    d.state === state && 
    d.district === district && 
    d.subDistrict === subDistrict && 
    d.village === village
  );
  
  return filtered.map(d => {
    // Parse vehicle photos
    let vehiclePhotos = [];
    try {
      vehiclePhotos = JSON.parse(d.vehiclePhoto || '[]');
    } catch (e) { vehiclePhotos = []; }
    
    // Parse unloading photos
    let unloadingPhotos = [];
    try {
      unloadingPhotos = JSON.parse(d.unloadingPhoto || '[]');
    } catch (e) { unloadingPhotos = []; }
    
    return {
      id: d.id,
      project_type: 'biochar',
      farmer_name: d.name,
      procurement_id: d.procurementId,
      serial_no: d.serialNo,
      state: d.state,
      district: d.district,
      subDistrict: d.subDistrict,
      mandal: d.subDistrict,
      village: d.village,
      lat: parseFloat(d.locationLatitude) || 17.0,
      lng: parseFloat(d.locationLongitude) || 79.0,
      source: d.source,
      vehicle_number: d.vehicleNumber,
      vehicle_type: d.vehicleType,
      vehicle_weight: parseFloat(d.vehicleWeight) || 0,
      gross_weight: parseFloat(d.grossWeight) || 0,
      net_weight: parseFloat(d.netWeight) || 0,
      moisture: d.moisture ? parseFloat(d.moisture) : null,
      procurement_date: d.procurementDate,
      created_at: d.createdAt,
      stock_point: d.stockPointName,
      plant_name: d.plantName,
      created_by: d.createdByName,
      vehicle_photos: vehiclePhotos,
      unloading_photos: unloadingPhotos,
      moisture_photo: d.moisturePhoto,
      weight_photos: JSON.parse(d.weightRecordPhoto || '[]')
    };
  });
};

// ============ SEARCH FUNCTION ============
export const searchLocations = async (query, projectType = 'all') => {
  if (!query || query.length < 2) return [];
  const results = [];
  const q = query.toLowerCase();
  
  // Search in coordinates
  Object.keys(DISTRICT_COORDS).forEach(name => {
    if (name.toLowerCase().includes(q)) {
      results.push({
        type: 'district',
        name: name,
        district: name,
        lat: DISTRICT_COORDS[name].lat,
        lng: DISTRICT_COORDS[name].lng
      });
    }
  });
  
  // Search Varri villages
  if (projectType === 'all' || projectType === 'varri') {
    try {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL, VARRI_SUPABASE_KEY,
        'farmers_csv_data',
        { select: 'village_name,mandal_name,district_name', village_name: `ilike.%${query}%`, limit: 5 }
      );
      
      data.forEach(d => {
        results.push({
          type: 'village',
          name: d.village_name,
          village: d.village_name,
          mandal: d.mandal_name,
          district: d.district_name,
          project_type: 'varri'
        });
      });
    } catch (e) { console.error(e); }
  }
  
  // Search Agroforestry villages
  if (projectType === 'all' || projectType === 'agroforestry') {
    try {
      const { data } = await fetchSupabase(
        AGROFORESTRY_SUPABASE_URL, AGROFORESTRY_SUPABASE_KEY,
        'coconut_plantations',
        { select: 'village,block_tehsil_mandal,district', village: `ilike.%${query}%`, limit: 5 }
      );
      
      data.forEach(d => {
        results.push({
          type: 'village',
          name: d.village,
          village: d.village,
          block: d.block_tehsil_mandal,
          district: d.district,
          project_type: 'agroforestry'
        });
      });
    } catch (e) { console.error(e); }
  }
  
  // Search Biochar villages
  if (projectType === 'all' || projectType === 'biochar') {
    const biocharData = await getBiocharData();
    const matchingVillages = biocharData
      .filter(d => d.village?.toLowerCase().includes(q))
      .slice(0, 5);
    
    const uniqueVillages = new Map();
    matchingVillages.forEach(d => {
      if (!uniqueVillages.has(d.village)) {
        uniqueVillages.set(d.village, {
          type: 'village',
          name: d.village,
          village: d.village,
          subDistrict: d.subDistrict,
          district: d.district,
          state: d.state,
          lat: parseFloat(d.locationLatitude),
          lng: parseFloat(d.locationLongitude),
          project_type: 'biochar'
        });
      }
    });
    results.push(...uniqueVillages.values());
  }
  
  return results.slice(0, 15);
};

// Export project type config
export const PROJECT_TYPES = {
  varri: {
    name: 'Varri',
    fullName: 'Varri (Rice Cultivation)',
    color: '#059669',
    bgColor: 'rgba(5, 150, 105, 0.1)',
    state: 'Telangana',
    icon: 'Wheat'
  },
  agroforestry: {
    name: 'Agroforestry',
    fullName: 'Agroforestry (Coconut Plantation)',
    color: '#1A4D2E',
    bgColor: 'rgba(26, 77, 46, 0.1)',
    state: 'Karnataka',
    icon: 'Trees'
  },
  biochar: {
    name: 'Biochar',
    fullName: 'Biochar (Biomass Procurement)',
    color: '#8B4513',
    bgColor: 'rgba(139, 69, 19, 0.1)',
    state: 'Telangana & AP',
    icon: 'Flame'
  }
};
