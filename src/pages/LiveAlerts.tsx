import { useState, useEffect } from "react";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Bell, AlertTriangle, Info } from 'lucide-react';
import { FarmData } from '@/services/farmService';
import { getCurrentSession } from "@/lib/auth";
import { useFarmData } from "@/hooks/useFarmData";

interface AlertItem {
  id: number;
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  time: string;
}

const getAlertIcon = (severity: string) => {
  switch (severity) {
    case 'high':
      return <AlertTriangle className="h-5 w-5 text-destructive" />;
    case 'medium':
      return <Bell className="h-5 w-5 text-warning" />;
    default:
      return <Info className="h-5 w-5 text-info" />;
  }
};

const getAlertVariant = (severity: string): "default" | "destructive" | "outline" | null | undefined => {
  switch (severity) {
    case 'high':
      return 'destructive';
    case 'medium':
      return 'default';
    default:
      return 'outline';
  }
};

const LiveAlertsPage = () => {
  const [userId, setUserId] = useState<number | null>(null);
  const { farmDataList } = useFarmData(userId);

  // Fetch session on mount
  useEffect(() => {
    const session = getCurrentSession();
    if (session && session.userId) {
      setUserId(session.userId);
    }
  }, []);

  // Generate alerts based on farm data thresholds
  const generateAlerts = (): AlertItem[] => {
    const alerts: AlertItem[] = [];
    const latestData = farmDataList.length > 0 ? farmDataList[0] : null;

    if (!latestData) {
      return [{
        id: 0,
        severity: 'low',
        title: 'No Data Available',
        description: 'Waiting for farm data to generate alerts.',
        time: 'Just now',
      }];
    }

    // Check Soil Moisture
    const soilMoisture = latestData.soil_moisture_pct ? Number(latestData.soil_moisture_pct) / 10 : null;
    if (soilMoisture !== null) {
      if (soilMoisture < 30) {
        alerts.push({
          id: 1,
          severity: 'high',
          title: 'Low Soil Moisture',
          description: `Soil moisture is ${soilMoisture.toFixed(2)}%. Consider activating the irrigation system.`,
          time: 'Just now',
        });
      } else if (soilMoisture > 80) {
        alerts.push({
          id: 2,
          severity: 'medium',
          title: 'High Soil Moisture',
          description: `Soil moisture is ${soilMoisture.toFixed(2)}%. Risk of waterlogging detected.`,
          time: 'Just now',
        });
      }
    }

    // Check Air Temperature
    const airTemp = latestData.air_temperature_C ? Number(latestData.air_temperature_C) : null;
    if (airTemp !== null) {
      if (airTemp < 15) {
        alerts.push({
          id: 3,
          severity: 'high',
          title: 'Low Temperature Alert',
          description: `Air temperature is ${airTemp.toFixed(2)}°C. Consider frost protection measures.`,
          time: 'Just now',
        });
      } else if (airTemp > 35) {
        alerts.push({
          id: 4,
          severity: 'high',
          title: 'High Temperature Alert',
          description: `Air temperature is ${airTemp.toFixed(2)}°C. Risk of heat stress on plants.`,
          time: 'Just now',
        });
      }
    }

    // Check Humidity
    const humidity = latestData.relative_humidity_pct ? Number(latestData.relative_humidity_pct) : null;
    if (humidity !== null) {
      if (humidity < 30) {
        alerts.push({
          id: 5,
          severity: 'medium',
          title: 'Low Humidity Alert',
          description: `Humidity is ${humidity.toFixed(2)}%. Air is too dry for optimal plant growth.`,
          time: 'Just now',
        });
      } else if (humidity > 80) {
        alerts.push({
          id: 6,
          severity: 'high',
          title: 'High Humidity Alert',
          description: `Humidity is ${humidity.toFixed(2)}%. High risk of fungal diseases.`,
          time: 'Just now',
        });
      }
    }

    // Check Disease Risk
    const diseaseRisk = latestData.disease_risk_score ? Number(latestData.disease_risk_score) : null;
    if (diseaseRisk !== null && diseaseRisk > 0.7) {
      alerts.push({
        id: 7,
        severity: 'high',
        title: 'Disease Risk Alert',
        description: `Disease risk score is ${(diseaseRisk * 100).toFixed(0)}%. Increase monitoring and consider preventive sprays.`,
        time: 'Just now',
      });
    }

    // Check Pesticide Level
    const pesticideLevel = latestData.pesticide_level_ppm ? Number(latestData.pesticide_level_ppm) : null;
    if (pesticideLevel !== null && pesticideLevel > 0.1) {
      alerts.push({
        id: 8,
        severity: 'low',
        title: 'Pesticide Level Notice',
        description: `Current pesticide level: ${pesticideLevel.toFixed(2)} PPM.`,
        time: 'Just now',
      });
    }

    return alerts.length > 0 ? alerts : [{
      id: 99,
      severity: 'low',
      title: 'All Systems Normal',
      description: 'All environmental parameters are within optimal ranges.',
      time: 'Just now',
    }];
  };

  const alerts = generateAlerts();

  return (
    <div className="min-h-screen bg-secondary/30 p-4 md:p-6 mt-[10vh]">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
              <Bell className="h-8 w-8 text-primary" />
              Live Alerts
            </h1>
            <p className="text-muted-foreground mt-1">
              Real-time monitoring alerts for your farm
            </p>
          </div>
        </div>

        {/* Alerts Grid */}
        <Card className="card-gradient border-0">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Active Alerts</span>
              <Badge variant="outline" className="ml-auto">
                {alerts.filter(a => a.severity !== 'low').length} Active
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {alerts.map((alert) => (
                <Alert key={alert.id} variant={getAlertVariant(alert.severity) as "destructive" | "default"} className="flex items-start gap-4">
                  <div className="pt-0.5">
                    {getAlertIcon(alert.severity)}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <AlertTitle className="font-semibold">{alert.title}</AlertTitle>
                      <Badge variant={getAlertVariant(alert.severity)} className="capitalize">
                        {alert.severity}
                      </Badge>
                    </div>
                    <AlertDescription className="text-muted-foreground">
                      {alert.description}
                    </AlertDescription>
                    <p className="text-xs text-muted-foreground mt-1">{alert.time}</p>
                  </div>
                </Alert>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LiveAlertsPage;