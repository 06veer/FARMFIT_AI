import config from "@/config";

export interface FarmData {
  id?: number;
  user_id: number;
  crop_name?: string;
  field_name?: string;
  timestamp?: string;
  air_temperature_C?: number;
  soil_temperature_C?: number;
  relative_humidity_pct?: number;
  soil_moisture_pct?: number;
  soil_pH?: number;
  soil_EC_dS_m?: number;
  nitrate_ppm?: number;
  phosphorus_ppm?: number;
  potassium_ppm?: number;
  leaf_wetness_pct?: number;
  solar_radiation_W_m2?: number;
  wind_speed_m_s?: number;
  rainfall_mm?: number;
  irrigation_event?: number;
  fertilizer_event?: number;
  pesticide_level_ppm?: number;
  disease_risk_score?: number;
  disease_observed?: number;
  growth_stage_emergence?: number;
  growth_stage_grand_growth?: number;
  growth_stage_maturity?: number;
  growth_stage_tillering?: number;
  notes?: string;
  recorded_at?: string;
  updated_at?: string;
}

export interface ApiResponse {
  ok: boolean;
  message: string;
  data?: FarmData | FarmData[];
  id?: number;
  exists?: boolean;
}

const API_BASE = config.api.baseURL;

export const saveFarmData = async (farmData: FarmData): Promise<ApiResponse> => {
  try {
    console.log("=== SAVING FARM DATA ===");
    console.log("API Base URL:", API_BASE);
    console.log("Data being sent:", JSON.stringify(farmData, null, 2));
    
    const response = await fetch(`${API_BASE}/api/farm-data`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(farmData),
    });

    console.log("Response Status:", response.status);

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Save failed with status:", response.status, errorData);
      return errorData || { ok: false, message: `HTTP Error: ${response.status}` };
    }

    const data = await response.json();
    console.log("Save response:", data);
    return data;
  } catch (error) {
    console.error("Error saving farm data:", error);
    return { ok: false, message: error instanceof Error ? error.message : "Failed to save farm data" };
  }
};

export const getFarmData = async (userId: number): Promise<ApiResponse> => {
  try {
    console.log("=== FETCHING FARM DATA ===");
    console.log("API Base URL:", API_BASE);
    console.log("Fetching data for userId:", userId);
    
    const response = await fetch(`${API_BASE}/api/farm-data?user_id=${userId}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    console.log("Response Status:", response.status);

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Fetch failed with status:", response.status, errorData);
      return errorData || { ok: false, message: `HTTP Error: ${response.status}` };
    }

    const data = await response.json();
    console.log("Farm data fetched:", JSON.stringify(data, null, 2));
    return data;
  } catch (error) {
    console.error("Error fetching farm data:", error);
    return { ok: false, message: error instanceof Error ? error.message : "Failed to fetch farm data" };
  }
};

export const checkFarmData = async (
  user_id: number,
  timestamp: string
): Promise<ApiResponse> => {
  try {
    const response = await fetch(`${API_BASE}/api/farm-data/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id,
        timestamp,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Check failed with status:", response.status, errorData);
      return errorData || { ok: false, message: `HTTP Error: ${response.status}` };
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error checking farm data:", error);
    return { ok: false, message: error instanceof Error ? error.message : "Failed to check farm data" };
  }
};

export const updateFarmData = async (dataId: number, updates: Partial<FarmData>): Promise<ApiResponse> => {
  try {
    const response = await fetch(`${API_BASE}/api/farm-data/${dataId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Update failed with status:", response.status, errorData);
      return errorData || { ok: false, message: `HTTP Error: ${response.status}` };
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error updating farm data:", error);
    return { ok: false, message: error instanceof Error ? error.message : "Failed to update farm data" };
  }
};

export const farmService = {
  saveFarmData,
  getFarmData,
  checkFarmData,
  updateFarmData,
};
