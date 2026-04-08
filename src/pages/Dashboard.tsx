import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  Satellite, 
  Droplets, 
  Thermometer, 
  Wind, 
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Activity,
  Map,
  Calendar,
  Download,
  Settings,
  RefreshCw
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import dashboardPreview from "@/assets/dashboard-preview.jpg";
import LiveAlertsComponent from "@/components/LiveAlerts";
import WeatherStatus from "../components/WeatherStatus";
import EnvironmentalConditions from "@/components/EnvironmentalConditions";
import EnvironmentalMetrics from "@/components/EnvironmentalMetrics";
import { getCurrentSession } from "@/lib/auth";
import { useFarmData } from "@/hooks/useFarmData";

const Dashboard = () => {
  const [selectedTimeRange, setSelectedTimeRange] = useState("7d");
  const [userId, setUserId] = useState<number | null>(null);
  const { farmDataList } = useFarmData(userId);
  
  // Fetch session on mount
  useEffect(() => {
    const session = getCurrentSession();
    if (session && session.userId) {
      setUserId(session.userId);
    }
  }, []);

  // Sample data for charts
  const vegetationData = [
    { date: "2024-01-01", ndvi: 0.65, moisture: 45 },
    { date: "2024-01-02", ndvi: 0.67, moisture: 42 },
    { date: "2024-01-03", ndvi: 0.69, moisture: 38 },
    { date: "2024-01-04", ndvi: 0.71, moisture: 35 },
    { date: "2024-01-05", ndvi: 0.68, moisture: 40 },
    { date: "2024-01-06", ndvi: 0.72, moisture: 33 },
    { date: "2024-01-07", ndvi: 0.74, moisture: 30 }
  ];

  const temperatureData = [
    { date: "2024-01-01", temp: 22, humidity: 65 },
    { date: "2024-01-02", temp: 24, humidity: 62 },
    { date: "2024-01-03", temp: 26, humidity: 58 },
    { date: "2024-01-04", temp: 25, humidity: 60 },
    { date: "2024-01-05", temp: 23, humidity: 64 },
    { date: "2024-01-06", temp: 27, humidity: 55 },
    { date: "2024-01-07", temp: 28, humidity: 52 }
  ];

  return (
    <div className="min-h-screen bg-secondary/30 p-4 md:p-6 mt-[10vh]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">
              Agricultural Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">
              Real-time insights for your precision agriculture operations
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex border rounded-lg bg-background">
              {["7d"].map((range) => (
                <Button
                  key={range}
                  variant={selectedTimeRange === range ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setSelectedTimeRange(range)}
                  className="rounded-none first:rounded-l-lg last:rounded-r-lg"
                >
                  {range}
                </Button>
              ))}
            </div>
            <Button variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>
        {/* Metrics Grid */}
        <EnvironmentalMetrics latestData={farmDataList.length > 0 ? farmDataList[0] : null} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <LiveAlertsComponent latestData={farmDataList.length > 0 ? farmDataList[0] : null} />
          <WeatherStatus />
        </div>

        <EnvironmentalConditions latestData={farmDataList.length > 0 ? farmDataList[0] : null} />

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Vegetation Trends */}
          <Card className="card-gradient border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-success" />
                Vegetation Stress Trends
              </CardTitle>
              <CardDescription>
                NDVI and moisture levels over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={vegetationData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px",
                        color: "hsl(var(--card-foreground))"
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="ndvi" 
                      stroke="hsl(var(--success))" 
                      strokeWidth={2}
                      name="NDVI"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="moisture" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      name="Moisture %"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Temperature Trends */}
          <Card className="card-gradient border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Thermometer className="h-5 w-5 text-warning" />
                Temperature & Humidity
              </CardTitle>
              <CardDescription>
                Environmental conditions monitoring
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={temperatureData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      stroke="hsl(var(--muted-foreground))"
                      fontSize={12}
                    />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip 
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "6px",
                        color: "hsl(var(--card-foreground))"
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="temp" 
                      stroke="hsl(var(--warning))" 
                      fill="hsl(var(--warning) / 0.2)"
                      name="Temperature (°C)"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="humidity" 
                      stroke="hsl(var(--accent))" 
                      fill="hsl(var(--accent) / 0.2)"
                      name="Humidity (%)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;