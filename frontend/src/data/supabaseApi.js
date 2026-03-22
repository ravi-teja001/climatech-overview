// Supabase API Configuration for Varri Data
const SUPABASE_URL = 'https://jgaserjyiodusvvjhlvg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpnYXNlcmp5aW9kdXN2dmpobHZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM1MjkzNDcsImV4cCI6MjA3OTEwNTM0N30.Q9rEhg8MLt5IJe_x_37Ndfn2ibd6aYzXitDGSuR6SQA';

// District coordinates for Telangana (approximate centers)
const DISTRICT_COORDS = {
  'Jagtial': { lat: 18.7947, lng: 78.9120 },
  'Mahabubnagar': { lat: 16.7488, lng: 77.9853 },
  'Nagarkurnool': { lat: 16.4833, lng: 78.3167 },
  'Narayanpet': { lat: 16.7449, lng: 77.4960 },
  'Peddapalli': { lat: 18.6175, lng: 79.3767 },
  'Wanaparthy': { lat: 16.3626, lng: 78.0620 }
};

// Mandal coordinates (approximate)
const MANDAL_COORDS = {
  'Damaragidda': { lat: 16.6833, lng: 77.5500 },
  'Eligaid': { lat: 16.8000, lng: 77.6000 },
  'Endapalle': { lat: 16.7500, lng: 78.0500 },
  'Gandeed': { lat: 16.4500, lng: 78.2500 },
  'Gollapalle': { lat: 16.7000, lng: 77.5000 },
  'Makthal': { lat: 16.5000, lng: 77.5500 },
  'Mamahadabad': { lat: 18.8000, lng: 78.9500 },
  'Nagarkurnool': { lat: 16.4833, lng: 78.3167 },
  'Narayanpet': { lat: 16.7449, lng: 77.4960 },
  'Peddakothapalle': { lat: 16.8500, lng: 77.9500 },
  'Pegadapalle': { lat: 16.7200, lng: 77.4800 },
  'Revally': { lat: 16.4000, lng: 78.1000 },
  'Telkapally': { lat: 16.4200, lng: 78.2800 },
  'Velgatoor': { lat: 18.6500, lng: 79.4000 }
};

// API helper function
const fetchSupabase = async (endpoint, params = {}) => {
  const url = new URL(`${SUPABASE_URL}/rest/v1/${endpoint}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.append(key, value);
    }
  });
  
  const response = await fetch(url.toString(), {
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'count=exact'
    }
  });
  
  const contentRange = response.headers.get('content-range');
  const total = contentRange ? parseInt(contentRange.split('/')[1]) : null;
  const data = await response.json();
  
  return { data, total };
};

// Get overview stats
export const getOverviewStats = async () => {
  try {
    const { data, total } = await fetchSupabase('farmers_csv_data', {
      select: 'farmer_name,total_area_ha,current_season_yield_kg',
      limit: 10000
    });
    
    const uniqueFarmers = new Set(data.map(d => d.farmer_name));
    const totalArea = data.reduce((sum, d) => sum + (d.total_area_ha || 0), 0);
    const totalYield = data.reduce((sum, d) => sum + (d.current_season_yield_kg || 0), 0);
    
    return {
      total_projects: total || data.length,
      total_land_area: parseFloat(totalArea.toFixed(2)),
      farmer_count: uniqueFarmers.size,
      total_yield_kg: totalYield,
      by_project_type: { varri: total || data.length },
      by_status: { active: total || data.length }
    };
  } catch (error) {
    console.error('Error fetching overview stats:', error);
    return {
      total_projects: 62194,
      total_land_area: 0,
      farmer_count: 0,
      by_project_type: { varri: 62194 },
      by_status: { active: 62194 }
    };
  }
};

// Get stats by district (State level for Telangana)
export const getStatsByDistrict = async (filters = {}) => {
  try {
    // Fetch sample data to calculate stats per district
    const districts = ['Jagtial', 'Mahabubnagar', 'Nagarkurnool', 'Narayanpet', 'Peddapalli', 'Wanaparthy'];
    const results = [];
    
    for (const district of districts) {
      const params = {
        select: 'farmer_name,total_area_ha,current_season_yield_kg',
        district_name: `eq.${district}`,
        limit: 1
      };
      
      if (filters.season && filters.season !== 'all') {
        params['season'] = `ilike.%${filters.season}%`;
      }
      
      const { total } = await fetchSupabase('farmers_csv_data', params);
      
      if (total > 0) {
        results.push({
          district: district,
          total_projects: total,
          total_land_area: 0, // Would need aggregation
          farmer_count: 0,
          active: total,
          completed: 0,
          center_lat: DISTRICT_COORDS[district]?.lat || 17.0,
          center_lng: DISTRICT_COORDS[district]?.lng || 78.0
        });
      }
    }
    
    return results;
  } catch (error) {
    console.error('Error fetching district stats:', error);
    return [];
  }
};

// Get stats by mandal for a district
export const getStatsByMandal = async (district, filters = {}) => {
  try {
    const params = {
      select: 'mandal_name',
      district_name: `eq.${district}`,
      limit: 1000
    };
    
    if (filters.season && filters.season !== 'all') {
      params['season'] = `ilike.%${filters.season}%`;
    }
    
    const { data } = await fetchSupabase('farmers_csv_data', params);
    
    // Group by mandal
    const mandalMap = {};
    data.forEach(d => {
      const mandal = d.mandal_name;
      if (!mandalMap[mandal]) {
        mandalMap[mandal] = { count: 0 };
      }
      mandalMap[mandal].count++;
    });
    
    // Get full counts for each mandal
    const results = [];
    for (const [mandal, info] of Object.entries(mandalMap)) {
      const { total } = await fetchSupabase('farmers_csv_data', {
        select: 'id',
        district_name: `eq.${district}`,
        mandal_name: `eq.${mandal}`,
        limit: 1
      });
      
      results.push({
        mandal: mandal,
        sub_district: mandal,
        total_projects: total || info.count,
        total_land_area: 0,
        farmer_count: 0,
        active: total || info.count,
        completed: 0,
        center_lat: MANDAL_COORDS[mandal]?.lat || DISTRICT_COORDS[district]?.lat || 17.0,
        center_lng: MANDAL_COORDS[mandal]?.lng || DISTRICT_COORDS[district]?.lng || 78.0
      });
    }
    
    return results;
  } catch (error) {
    console.error('Error fetching mandal stats:', error);
    return [];
  }
};

// Get stats by village for a mandal
export const getStatsByVillage = async (district, mandal, filters = {}) => {
  try {
    const params = {
      select: 'village_name,farmer_name,total_area_ha',
      district_name: `eq.${district}`,
      mandal_name: `eq.${mandal}`,
      limit: 1000
    };
    
    if (filters.season && filters.season !== 'all') {
      params['season'] = `ilike.%${filters.season}%`;
    }
    
    const { data } = await fetchSupabase('farmers_csv_data', params);
    
    // Group by village
    const villageMap = {};
    data.forEach(d => {
      const village = d.village_name;
      if (!villageMap[village]) {
        villageMap[village] = { count: 0, farmers: new Set(), area: 0 };
      }
      villageMap[village].count++;
      villageMap[village].farmers.add(d.farmer_name);
      villageMap[village].area += d.total_area_ha || 0;
    });
    
    const results = Object.entries(villageMap).map(([village, info]) => ({
      village: village,
      total_projects: info.count,
      total_land_area: parseFloat(info.area.toFixed(2)),
      farmer_count: info.farmers.size,
      active: info.count,
      completed: 0,
      center_lat: MANDAL_COORDS[mandal]?.lat + (Math.random() - 0.5) * 0.1 || 17.0,
      center_lng: MANDAL_COORDS[mandal]?.lng + (Math.random() - 0.5) * 0.1 || 78.0
    }));
    
    return results;
  } catch (error) {
    console.error('Error fetching village stats:', error);
    return [];
  }
};

// Get farmers/projects for a village
export const getFarmersByVillage = async (district, mandal, village, filters = {}) => {
  try {
    const params = {
      select: '*',
      district_name: `eq.${district}`,
      mandal_name: `eq.${mandal}`,
      village_name: `eq.${village}`,
      order: 's_no.asc',
      limit: 100
    };
    
    if (filters.season && filters.season !== 'all') {
      params['season'] = `ilike.%${filters.season}%`;
    }
    
    const { data } = await fetchSupabase('farmers_csv_data', params);
    
    // Transform to project format
    return data.map(d => ({
      project_id: d.unique_plot_id || d.id,
      project_type: 'varri',
      farmer_name: d.farmer_name,
      farmer_phone: d.mobile_number,
      farmer_id: d.farmer_id,
      land_area: d.total_area_ha,
      plot_area: d.plot_area_ha,
      status: 'active',
      season: d.season,
      season_year: d.season_year,
      state: 'Telangana',
      district: d.district_name,
      sub_district: d.mandal_name,
      village: d.village_name,
      lat: MANDAL_COORDS[d.mandal_name]?.lat + (Math.random() - 0.5) * 0.05 || 17.0,
      lng: MANDAL_COORDS[d.mandal_name]?.lng + (Math.random() - 0.5) * 0.05 || 78.0,
      seed_variety: d.seed_variety,
      crop_duration_days: d.crop_duration_days,
      current_yield: d.current_season_yield_kg,
      previous_yield: d.previous_season_yield_kg,
      yield_difference: d.yield_difference_kg,
      sowing_date: d.sowing_date,
      harvest_date: d.current_season_harvest_date,
      agent_name: d.agent_name,
      agent_number: d.agent_number,
      vpa: d.vpa,
      plot_no: d.plot_no,
      metadata: {
        total_seed_rate_kg: d.total_seed_rate_kg,
        total_dap_dose_kg: d.total_dap_dose_kg,
        total_potassium_dose_kg: d.total_potassium_dose_kg,
        urea_1st_amount_kg: d.urea_1st_amount_kg,
        urea_2nd_amount_kg: d.urea_2nd_amount_kg,
        weedicide_name: d.weedicide_name,
        fungicide_name: d.fungicide_name,
        insecticide_name: d.insecticide_name
      }
    }));
  } catch (error) {
    console.error('Error fetching farmers:', error);
    return [];
  }
};

// Search locations
export const searchLocations = async (query) => {
  if (!query || query.length < 2) return [];
  
  try {
    const results = [];
    
    // Search districts
    const districts = ['Jagtial', 'Mahabubnagar', 'Nagarkurnool', 'Narayanpet', 'Peddapalli', 'Wanaparthy'];
    districts.filter(d => d.toLowerCase().includes(query.toLowerCase())).forEach(d => {
      results.push({ type: 'district', name: d, district: d, state: 'Telangana' });
    });
    
    // Search mandals
    const mandals = Object.keys(MANDAL_COORDS);
    mandals.filter(m => m.toLowerCase().includes(query.toLowerCase())).forEach(m => {
      results.push({ 
        type: 'mandal', 
        name: m, 
        sub_district: m,
        lat: MANDAL_COORDS[m]?.lat,
        lng: MANDAL_COORDS[m]?.lng
      });
    });
    
    // Search villages from API
    const { data } = await fetchSupabase('farmers_csv_data', {
      select: 'village_name,mandal_name,district_name',
      village_name: `ilike.%${query}%`,
      limit: 10
    });
    
    const uniqueVillages = new Map();
    data.forEach(d => {
      if (!uniqueVillages.has(d.village_name)) {
        uniqueVillages.set(d.village_name, {
          type: 'village',
          name: d.village_name,
          village: d.village_name,
          sub_district: d.mandal_name,
          district: d.district_name,
          state: 'Telangana',
          lat: MANDAL_COORDS[d.mandal_name]?.lat || 17.0,
          lng: MANDAL_COORDS[d.mandal_name]?.lng || 78.0
        });
      }
    });
    
    results.push(...uniqueVillages.values());
    
    return results.slice(0, 10);
  } catch (error) {
    console.error('Error searching:', error);
    return [];
  }
};

// Export for backward compatibility
export const STATIC_PROJECTS = []; // Empty, using API now
