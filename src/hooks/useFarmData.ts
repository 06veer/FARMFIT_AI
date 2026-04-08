import { useState, useCallback, useEffect } from "react";
import { FarmData, farmService } from "@/services/farmService";
import { useToast } from "@/hooks/use-toast";

export const useFarmData = (userId: number | null) => {
  const [farmDataList, setFarmDataList] = useState<FarmData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchFarmData = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await farmService.getFarmData(userId);
      if (response.ok && Array.isArray(response.data)) {
        setFarmDataList(response.data as FarmData[]);
        console.log("Farm data fetched successfully:", response.data);
      } else {
        setError(response.message);
        console.error("Error fetching data:", response.message);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Failed to fetch farm data";
      setError(errorMsg);
      console.error("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Auto-fetch when userId becomes available
  useEffect(() => {
    if (userId) {
      fetchFarmData();
    }
  }, [userId, fetchFarmData]);

  const addFarmData = useCallback(
    async (data: FarmData) => {
      try {
        const response = await farmService.saveFarmData(data);
        if (response.ok) {
          toast({
            title: "Success",
            description: "Farm data saved successfully",
          });
          await fetchFarmData();
          return true;
        } else {
          setError(response.message);
          toast({
            title: "Error",
            description: response.message,
            variant: "destructive",
          });
          return false;
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Failed to save data";
        setError(errorMsg);
        toast({
          title: "Error",
          description: errorMsg,
          variant: "destructive",
        });
        return false;
      }
    },
    [fetchFarmData, toast]
  );

  const updateData = useCallback(
    async (id: number, updates: Partial<FarmData>) => {
      try {
        const response = await farmService.updateFarmData(id, updates);
        if (response.ok) {
          toast({
            title: "Success",
            description: "Farm data updated successfully",
          });
          await fetchFarmData();
          return true;
        } else {
          setError(response.message);
          toast({
            title: "Error",
            description: response.message,
            variant: "destructive",
          });
          return false;
        }
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Failed to update data";
        setError(errorMsg);
        toast({
          title: "Error",
          description: errorMsg,
          variant: "destructive",
        });
        return false;
      }
    },
    [fetchFarmData, toast]
  );

  return {
    farmDataList,
    fetchFarmData,
    addFarmData,
    updateData,
    loading,
    error,
  };
};
