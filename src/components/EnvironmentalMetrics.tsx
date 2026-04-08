import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Droplets, Thermometer, Wind, Activity } from "lucide-react";
import { FarmData } from "@/services/farmService";

interface EnvironmentalMetricsProps {
  latestData?: FarmData | null;
}

const EnvironmentalMetrics: React.FC<EnvironmentalMetricsProps> = ({ latestData }) => {
  // Get metric status with smart thresholds
  const getMetricStatus = (label: string, value: number | null | undefined): string => {
    if (value === null || value === undefined) return "normal";

    switch (label) {
      case "Soil Moisture":
        if (value < 30) return "low";
        if (value > 80) return "high";
        return "normal";
      case "Air Temperature":
        if (value < 15) return "low";
        if (value > 35) return "high";
        return "normal";
      case "Humidity":
        if (value < 30) return "low";
        if (value > 80) return "high";
        return "normal";
      case "Leaf Wetness":
        if (value < 10) return "low";
        if (value > 50) return "high";
        return "normal";
      default:
        return "normal";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "high":
        return "text-orange-600";
      case "low":
        return "text-orange-600";
      default:
        return "text-green-600";
    }
  };

  const getAlertVariant = (status: string) => {
    switch (status) {
      case "high":
        return "destructive";
      case "low":
        return "destructive";
      default:
        return "default";
    }
  };

  const soilMetrics = (() => {
    // Use real data if available, otherwise use default values
    const soilMoisture = latestData?.soil_moisture_pct ? latestData.soil_moisture_pct / 10 : 32;
    const airTemp = latestData?.air_temperature_C ?? 28;
    const humidity = latestData?.relative_humidity_pct ?? 52;
    const leafWetness = latestData?.leaf_wetness_pct ?? 15;

    return [
      {
        label: "Soil Moisture",
        value: soilMoisture,
        unit: "%",
        status: getMetricStatus("Soil Moisture", soilMoisture),
        icon: Droplets,
      },
      {
        label: "Air Temperature",
        value: airTemp,
        unit: "°C",
        status: getMetricStatus("Air Temperature", airTemp),
        icon: Thermometer,
      },
      {
        label: "Humidity",
        value: humidity,
        unit: "%",
        status: getMetricStatus("Humidity", humidity),
        icon: Wind,
      },
      {
        label: "Leaf Wetness",
        value: leafWetness,
        unit: "%",
        status: getMetricStatus("Leaf Wetness", leafWetness),
        icon: Activity,
      },
    ];
  })();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {soilMetrics.map((metric, index) => (
        <Card key={index} className="card-gradient hover-lift border-0">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <metric.icon className={`h-5 w-5 ${getStatusColor(metric.status)}`} />
              <Badge variant={getAlertVariant(metric.status) as "destructive" | "default"}>
                {metric.status}
              </Badge>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                {metric.label}
              </p>
              <p className="text-2xl font-bold text-foreground">
                {typeof metric.value === 'number' ? metric.value.toFixed(2) : metric.value}
                {metric.unit}
              </p>
            </div>
            <Progress value={metric.value} className="mt-3" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default EnvironmentalMetrics;
