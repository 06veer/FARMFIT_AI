import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Droplets, Thermometer, Wind, Activity } from "lucide-react";
import EnvironmentalConditions from "@/components/EnvironmentalConditions";
import EnvironmentalMetrics from "@/components/EnvironmentalMetrics";
import { getCurrentSession } from "@/lib/auth";
import { useFarmData } from "@/hooks/useFarmData";

const EnvironmentalPage = () => {
  const [userId, setUserId] = useState<number | null>(null);
  const { farmDataList } = useFarmData(userId);
  
  // Fetch session on mount
  useEffect(() => {
    const session = getCurrentSession();
    if (session && session.userId) {
      setUserId(session.userId);
    }
  }, []);

  return (
    <div className="min-h-screen bg-secondary/30 p-4 md:p-6 mt-[10vh]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">
              Environmental Conditions
            </h1>
            <p className="text-muted-foreground mt-1">
              Detailed environmental metrics and conditions
            </p>
          </div>
        </div>

        {/* Metrics Grid */}
        <EnvironmentalMetrics latestData={farmDataList.length > 0 ? farmDataList[0] : null} />

        {/* Environmental Conditions Component */}
        <EnvironmentalConditions latestData={farmDataList.length > 0 ? farmDataList[0] : null} />
      </div>
    </div>
  );
};

export default EnvironmentalPage;