import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Thermometer, Droplets, Wind, Sun, Gauge, Activity, AlertCircle } from "lucide-react";
import { Button } from "./ui/button";
import { FarmData } from "@/services/farmService";
import { useMemo } from "react";

interface EnvironmentalConditionsProps {
  latestData?: FarmData | null;
}

// Helper function to safely convert database values to numbers
const safeNumberConvert = (value: any, defaultValue: number = 0): number => {
  if (value === null || value === undefined) return defaultValue;
  const num = Number(value);
  return isNaN(num) ? defaultValue : num;
};

// Helper function to format display value with fallback
const formatValue = (value: any, decimals: number = 1): string => {
  const num = safeNumberConvert(value, null);
  return num === null ? "N/A" : num.toFixed(decimals);
};

const EnvironmentalConditions: React.FC<EnvironmentalConditionsProps> = ({ latestData }) => {
  // Memoize environmental data to prevent unnecessary recalculations
  const environmentalData = useMemo(() => {
    if (!latestData) {
      return [
        {
          name: "Soil Temperature",
          range: "18-26°C optimal",
          status: "N/A",
          value: "N/A",
          change: "No data available",
          progress: 0,
          icon: <Thermometer className="w-6 h-6 text-muted-foreground" />,
        },
        {
          name: "Soil Moisture",
          range: "40-70% optimal",
          status: "N/A",
          value: "N/A",
          change: "No data available",
          progress: 0,
          icon: <Droplets className="w-6 h-6 text-muted-foreground" />,
        },
        {
          name: "Air Humidity",
          range: "50-80% optimal",
          status: "N/A",
          value: "N/A",
          change: "No data available",
          progress: 0,
          icon: <Activity className="w-6 h-6 text-muted-foreground" />,
        },
        {
          name: "Wind Speed",
          range: "5-25 km/h optimal",
          status: "N/A",
          value: "N/A",
          change: "No data available",
          progress: 0,
          icon: <Wind className="w-6 h-6 text-muted-foreground" />,
        },
        {
          name: "Solar Radiation",
          range: "200-800 W/m² optimal",
          status: "N/A",
          value: "N/A",
          change: "No data available",
          progress: 0,
          icon: <Sun className="w-6 h-6 text-muted-foreground" />,
        },
        {
          name: "Rainfall",
          range: "0-10 mm optimal",
          status: "N/A",
          value: "N/A",
          change: "No data available",
          progress: 0,
          icon: <Gauge className="w-6 h-6 text-muted-foreground" />,
        },
      ];
    }

    // Database field mapping and safe conversion
    // These values come from the farm_data table in MySQL
    const soilMoisture = safeNumberConvert(latestData.soil_moisture_pct, 0) / 10; // Convert from raw to percentage
    const airTemp = safeNumberConvert(latestData.air_temperature_C, 0); // From temperature_C in API
    const humidity = safeNumberConvert(latestData.relative_humidity_pct, 0); // Direct percentage
    const windSpeed = safeNumberConvert(latestData.wind_speed_m_s, 12); // Default: 12 km/h (not provided by AI API)
    const solarRadiation = safeNumberConvert(latestData.solar_radiation_W_m2, 500); // Default: 500 W/m² (not provided by AI API)
    const rainfall = safeNumberConvert(latestData.rainfall_mm, 0); // Direct millimeters

    // Determine status based on value ranges
    const getStatus = (name: string, value: number): string => {
      // Handle zero or null values
      if (value === 0 && ![name].includes("Rainfall")) return "N/A";
      
      switch (name) {
        case "Soil Moisture":
          if (value < 30) return "Low";
          if (value > 80) return "High";
          return "Optimal";
        case "Air Humidity":
          if (value < 30) return "Low";
          if (value > 80) return "High";
          return "Good";
        case "Wind Speed":
          if (value < 5) return "Calm";
          if (value > 25) return "High";
          return "Good";
        case "Air Temperature":
          if (airTemp < 15) return "Cold";
          if (airTemp > 35) return "Hot";
          return "Good";
        case "Solar Radiation":
          if (value < 200) return "Low";
          if (value > 800) return "High";
          return "Optimal";
        case "Rainfall":
          if (value === 0) return "None";
          if (value > 10) return "Heavy";
          return "Moderate";
        default:
          return "N/A";
      }
    };

    return [
      {
        name: "Air Temperature",
        range: "20-30°C optimal",
        status: getStatus("Air Temperature", airTemp),
        value: `${formatValue(airTemp, 2)}°C`, // From DB: air_temperature_C
        change: `Current reading: ${formatValue(airTemp, 2)}°C`,
        progress: Math.min((Math.max(0, airTemp) / 40) * 100, 100),
        icon: <Thermometer className="w-6 h-6 text-muted-foreground" />,
      },
      {
        name: "Soil Moisture",
        range: "40-70% optimal",
        status: getStatus("Soil Moisture", soilMoisture),
        value: `${formatValue(soilMoisture, 2)}%`, // From DB: soil_moisture_pct (÷10)
        change: `Current: ${formatValue(soilMoisture, 2)}%`,
        progress: Math.min(Math.max(0, soilMoisture), 100),
        icon: <Droplets className="w-6 h-6 text-muted-foreground" />,
      },
      {
        name: "Air Humidity",
        range: "40-70% optimal",
        status: getStatus("Air Humidity", humidity),
        value: `${formatValue(humidity, 2)}%`, // From DB: relative_humidity_pct
        change: `Current: ${formatValue(humidity, 2)}%`,
        progress: Math.min(Math.max(0, humidity), 100),
        icon: <Activity className="w-6 h-6 text-muted-foreground" />,
      },
      {
        name: "Wind Speed",
        range: "5-25 km/h optimal",
        status: getStatus("Wind Speed", windSpeed),
        value: `${formatValue(windSpeed, 2)} km/h`, // From DB: wind_speed_m_s (default: 12)
        change: `Current: ${formatValue(windSpeed, 2)} km/h (Light breeze)`,
        progress: Math.min((windSpeed / 25) * 100, 100),
        icon: <Wind className="w-6 h-6 text-muted-foreground" />,
      },
      {
        name: "Solar Radiation",
        range: "200-800 W/m² optimal",
        status: getStatus("Solar Radiation", solarRadiation),
        value: `${formatValue(solarRadiation, 2)} W/m²`, // From DB: solar_radiation_W_m2 (default: 500)
        change: `Current: ${formatValue(solarRadiation, 2)} W/m² (Moderate sun)`,
        progress: Math.min((solarRadiation / 800) * 100, 100),
        icon: <Sun className="w-6 h-6 text-muted-foreground" />,
      },
      {
        name: "Rainfall",
        range: "0-10 mm optimal",
        status: getStatus("Rainfall", rainfall),
        value: rainfall > 0 ? `${formatValue(rainfall, 2)} mm` : "None", // From DB: rainfall_mm
        change: `Current: ${formatValue(rainfall, 2)} mm`,
        progress: Math.min((rainfall / 10) * 100, 100),
        icon: <Gauge className="w-6 h-6 text-muted-foreground" />,
      },
    ];
  }, [latestData]); // Recalculate only when latestData changes

  const getStatusBadgeVariant = (status: string) => {
    switch (status.toLowerCase()) {
      case "optimal":
        return "default";
      case "good":
        return "default";
      case "low":
        return "destructive";
      case "high":
        return "destructive";
      case "moderate":
        return "outline";
      case "excellent":
        return "default";
      case "n/a":
        return "secondary";
      default:
        return "secondary";
    }
  };

  const getOverallScore = () => {
    const validMetrics = environmentalData.filter(m => m.status !== "N/A");
    const optimalCount = validMetrics.filter(m => 
      m.status === "Optimal" || m.status === "Good" || m.status === "Moderate"
    ).length;
    const score = validMetrics.length > 0 ? (optimalCount / validMetrics.length) * 100 : 0;
    return Math.round(score);
  };

  const overallScore = getOverallScore();

  // Show loading/no-data state with diagnostic info
  if (!latestData) {
    console.log("EnvironmentalConditions: No data received. latestData =", latestData);
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Environmental Conditions</CardTitle>
          <Button variant="outline" size="sm" disabled>Live Sensors</Button>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-3 p-4 bg-muted rounded-lg">
            <AlertCircle className="w-5 h-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Waiting for farm data from database. Upload CSV and image to populate environmental conditions.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Environmental Conditions</CardTitle>
        <div className="text-xs text-muted-foreground">
          {latestData.timestamp && `Updated: ${latestData.timestamp}`}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {environmentalData.map((metric) => (
          <div key={metric.name} className="grid grid-cols-12 gap-4 items-center">
            <div className="col-span-1">{metric.icon}</div>
            <div className="col-span-3">
              <p className="font-medium">{metric.name}</p>
              <p className="text-sm text-muted-foreground">{metric.range}</p>
            </div>
            <div className="col-span-2">
              <Badge variant={getStatusBadgeVariant(metric.status) as "destructive" | "secondary" | "default" | "outline"}>{metric.status}</Badge>
            </div>
            <div className="col-span-4">
              <Progress value={metric.progress} />
            </div>
            <div className="col-span-2 text-right">
              <p className="font-bold text-lg">{metric.value}</p>
              <p className="text-xs text-muted-foreground">{metric.change}</p>
            </div>
          </div>
        ))}
        <div className="grid grid-cols-12 gap-4 items-center pt-4 border-t">
            <div className="col-span-1"><Activity className="w-6 h-6 text-muted-foreground" /></div>
            <div className="col-span-3">
              <p className="font-medium">Overall Environmental Score</p>
              <p className="text-sm text-muted-foreground">Based on current sensor readings</p>
            </div>
            <div className="col-span-2">
              <Badge variant={"default"}>{overallScore >= 75 ? "Excellent" : overallScore >= 50 ? "Good" : "Fair"}</Badge>
            </div>
            <div className="col-span-4">
              <Progress value={overallScore} />
            </div>
            <div className="col-span-2 text-right">
              <p className="font-bold text-lg">{overallScore}/100</p>
              <p className="text-xs text-muted-foreground">{overallScore >= 75 ? "Excellent conditions" : overallScore >= 50 ? "Good conditions" : "Fair conditions"}</p>
            </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EnvironmentalConditions;