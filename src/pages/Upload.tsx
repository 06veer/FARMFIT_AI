import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { getCurrentSession } from "@/lib/auth";
import { farmService } from "@/services/farmService";
import {
  Upload as UploadIcon,
  FileImage,
  FileSpreadsheet,
  AlertCircle,
  Loader2,
  X,
  TrendingUp,
  Shield,
  Check,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Alert, AlertDescription } from "../components/ui/alert";
import { Badge } from "../components/ui/badge";
import { useToast } from "@/hooks/use-toast";

const Upload: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [csvPreview, setCsvPreview] = useState<string[][]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [dragOver, setDragOver] = useState<"image" | "csv" | null>(null);
  
  const navigate = useNavigate();
  const { toast } = useToast();
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  // Handle drag & drop
  const handleDrag = useCallback(
    (e: React.DragEvent, type: "image" | "csv") => {
      e.preventDefault();
      e.stopPropagation();
      if (e.type === "dragenter" || e.type === "dragover") {
        setDragOver(type);
      } else if (e.type === "dragleave") {
        setDragOver(null);
      }
    },
    []
  );

  const handleDrop = useCallback((e: React.DragEvent, type: "image" | "csv") => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(null);

    const file = e.dataTransfer.files[0];
    if (!file) return;

    if (type === "image" && file.type.startsWith("image/")) {
      handleImageFile(file);
    } else if (type === "csv" && file.name.toLowerCase().endsWith(".csv")) {
      handleCsvFile(file);
    } else {
      setError("Invalid file type. Please upload correct format.");
    }
  }, []);

  // Handle files
  const handleImageFile = (file: File) => {
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleCsvFile = (file: File) => {
    setCsvFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const rows = text.split("\n").map((row) => row.split(","));
      setCsvPreview(rows.slice(0, 6)); // header + top 5 rows
    };
    reader.readAsText(file);
  };

  // Handle input change
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
    e.target.value = "";
  };

  const handleCsvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleCsvFile(file);
    e.target.value = "";
  };

  // Remove files
  const removeFile = (type: "image" | "csv") => {
    if (type === "image") {
      setImageFile(null);
      setImagePreview(null);
    } else {
      setCsvFile(null);
      setCsvPreview([]);
    }
  };

  // Submit form and auto-save to database
  const handleSubmit = async () => {
    if (!imageFile || !csvFile) {
      setError("Please select both an image and a CSV file.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file_img", imageFile);
      formData.append("file_csv", csvFile);

      const response = await axios.post(
        "http://localhost:8000/analyze_form",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      setResult(response.data);

      // Auto-save to database after analysis
      await saveAnalysisToDatabase(response.data);
    } catch (err: any) {
      setError(
        err.response?.data?.detail || "Failed to get analysis from server."
      );
    } finally {
      setLoading(false);
    }
  };

  // Save analysis data to database
  const saveAnalysisToDatabase = async (analysisResult: any) => {
    try {
      const session = getCurrentSession();
      if (!session || !session.userId) {
        toast({
          title: "Error",
          description: "Please log in to save data",
          variant: "destructive",
        });
        navigate("/login");
        return;
      }

      const userId = session.userId;
      const now = new Date();
      // Format timestamp as MySQL DATETIME: YYYY-MM-DD HH:MM:SS
      const timestamp = now.toISOString().slice(0, 19).replace('T', ' ');

      // Log the full analysis result to see all available fields
      console.log("=== FULL ANALYSIS RESULT ===");
      console.log("Full result:", JSON.stringify(analysisResult, null, 2));
      console.log("dataset_analysis:", JSON.stringify(analysisResult.dataset_analysis, null, 2));

      // Extract data from the analysis result - Only required attributes
      const farmData = {
        user_id: userId,
        timestamp,
        air_temperature_C: analysisResult.dataset_analysis?.temperature_C, // API provides temperature_C
        soil_temperature_C: null, // Not provided by API
        relative_humidity_pct: analysisResult.dataset_analysis?.relative_humidity_pct,
        soil_moisture_pct: analysisResult.dataset_analysis?.soil_moisture_pct,
        soil_pH: analysisResult.dataset_analysis?.soil_pH,
        soil_EC_dS_m: analysisResult.dataset_analysis?.soil_EC_dS_m,
        nitrate_ppm: analysisResult.dataset_analysis?.nitrate_ppm,
        phosphorus_ppm: analysisResult.dataset_analysis?.phosphorus_ppm,
        potassium_ppm: analysisResult.dataset_analysis?.potassium_ppm,
        leaf_wetness_pct: null, // Not provided by API
        solar_radiation_W_m2: null, // Not provided by API
        wind_speed_m_s: null, // Not provided by API
        rainfall_mm: analysisResult.dataset_analysis?.rainfall_mm,
        irrigation_event: analysisResult.dataset_analysis?.irrigation_event ? 1 : 0,
        fertilizer_event: analysisResult.dataset_analysis?.fertilizer_event ? 1 : 0,
        pesticide_level_ppm: analysisResult.dataset_analysis?.pesticide_level_ppm,
        disease_risk_score: analysisResult.dataset_analysis?.disease_risk_percentage / 100,
        disease_observed: analysisResult.dataset_analysis?.disease_observed ? 1 : 0,
        growth_stage_emergence: 0,
        growth_stage_grand_growth: analysisResult.dataset_analysis?.growth_stage === "grand_growth" ? 1 : 0,
        growth_stage_maturity: analysisResult.dataset_analysis?.growth_stage === "maturity" ? 1 : 0,
        growth_stage_tillering: analysisResult.dataset_analysis?.growth_stage === "tillering" ? 1 : 0,
      };

      console.log("=== EXTRACTED FARM DATA ===");
      console.log("Farm Data being sent:", JSON.stringify(farmData, null, 2));

      // Check if data already exists
      const checkResponse = await farmService.checkFarmData(
        userId,
        timestamp
      );

      let saveResponse;
      if (checkResponse.ok && checkResponse.exists && checkResponse.id) {
        // Update existing record
        saveResponse = await farmService.updateFarmData(checkResponse.id, farmData);
        if (saveResponse.ok) {
          toast({
            title: "Success",
            description: "Data saved to Dashboard",
          });
        }
      } else {
        // Save new record
        saveResponse = await farmService.saveFarmData(farmData);
        if (saveResponse.ok) {
          toast({
            title: "Success",
            description: "Data saved to Dashboard",
          });
        }
      }

      if (!saveResponse.ok) {
        console.error("Full error response:", saveResponse);
        toast({
          title: "Error",
          description: saveResponse.message || "Unknown error occurred",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error("Save error:", err);
      toast({
        title: "Error",
        description: "Failed to save data to database",
        variant: "destructive",
      });
    }
  };

  const getResultBgColor = (isHealthy: boolean) =>
    isHealthy ? "bg-green-50 border-green-200" : "bg-red-50 border-red-400";
  const getTextColor = (isHealthy: boolean) =>
    isHealthy ? "text-green-800" : "text-red-800";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="container mx-auto px-4 py-8 pt-24 max-w-7xl"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="text-center mb-10"
      >
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          Crop Disease & Dataset Analyzer
        </h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
          Upload your crop image and dataset (CSV) to get AI-powered predictions
          and insights.
        </p>
      </motion.div>

      {/* Error alert */}
      {error && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-8"
        >
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </motion.div>
      )}

      {/* Upload Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Image Upload */}
        <Card className="h-[60vh] transition-all hover:shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-xl">
              <FileImage className="h-6 w-6 text-green-600" />
              Crop Image
            </CardTitle>
            <CardDescription>Upload an image of your crop</CardDescription>
          </CardHeader>
          <CardContent>
            {!imageFile ? (
              <div
                className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer ${
                  dragOver === "image"
                    ? "border-green-500 bg-green-50"
                    : "border-gray-300"
                }`}
                onDragEnter={(e) => handleDrag(e, "image")}
                onDragLeave={(e) => handleDrag(e, "image")}
                onDragOver={(e) => handleDrag(e, "image")}
                onDrop={(e) => handleDrop(e, "image")}
                onClick={() => document.getElementById("image-input")?.click()}
              >
                <UploadIcon className="mx-auto h-[16vh] w-10 text-green-600 mb-3" />
                <p className="text-gray-600">Drop or click to upload image</p>
                <input
                  id="image-input"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="relative group">
                <img
                  src={imagePreview!}
                  alt="Preview"
                  className="w-full h-64 object-cover rounded-xl border"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition"
                  onClick={() => removeFile("image")}
                >
                  <X className="h-4 w-4" /> Remove
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* CSV Upload */}
        <Card className="h-full transition-all hover:shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-3 text-xl">
              <FileSpreadsheet className="h-6 w-6 text-blue-600" />
              Dataset CSV
            </CardTitle>
            <CardDescription>Upload CSV dataset</CardDescription>
          </CardHeader>
          <CardContent>
            {!csvFile ? (
              <div
                className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer ${
                  dragOver === "csv"
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-300"
                }`}
                onDragEnter={(e) => handleDrag(e, "csv")}
                onDragLeave={(e) => handleDrag(e, "csv")}
                onDragOver={(e) => handleDrag(e, "csv")}
                onDrop={(e) => handleDrop(e, "csv")}
                onClick={() => document.getElementById("csv-input")?.click()}
              >
                <UploadIcon className="mx-auto h-[16vh] w-10 text-blue-600 mb-3" />
                <p className="text-gray-600">Drop or click to upload CSV</p>
                <input
                  id="csv-input"
                  type="file"
                  accept=".csv"
                  onChange={handleCsvChange}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="relative group">
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition"
                  onClick={() => removeFile("csv")}
                >
                  <X className="h-4 w-4" />
                </Button>
                <div className="bg-gray-50 rounded-xl p-4 max-h-64 overflow-auto border">
                  <table className="w-full text-xs">
                    <tbody>
                      {csvPreview.map((row, i) => (
                        <tr
                          key={i}
                          className={i === 0 ? "font-semibold" : "text-gray-600"}
                        >
                          {row.map((cell, j) => (
                            <td key={j} className="border px-2 py-1 bg-white">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Submit */}
      <div className="text-center mt-8">
        <Button
          disabled={loading || !imageFile || !csvFile}
          size="lg"
          className="px-12 py-4 text-lg bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 shadow-lg"
          onClick={handleSubmit}
        >
          {loading ? (
            <>
              <Loader2 className="mr-3 h-5 w-5 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <TrendingUp className="mr-3 h-5 w-5" />
              Start AI Analysis
            </>
          )}
        </Button>
      </div>

      {/* Results */}
      {result && !loading && (
        <motion.div
          ref={resultsRef}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mt-12"
        >
          <h2 className="text-3xl font-bold text-center mb-8 text-green-700">
            Prediction Analysis Results
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Image analysis */}
            <Card
              className={`${getResultBgColor(
                result.image_analysis.prediction.includes("Healthy")
              )}`}
            >
              <CardHeader>
                <CardTitle
                  className={`flex items-center gap-3 text-2xl ${getTextColor(
                    result.image_analysis.prediction.includes("Healthy")
                  )}`}
                >
                  <Shield className="h-10 w-10" />
                  Image Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xl mb-[1vh]">
                  Prediction:{" "}
                  {result.image_analysis.prediction.map(
                    (item: string, index: number) => (
                      <Badge
                        key={index}
                        variant={item === "Healthy" ? "default" : "destructive"}
                        className="mr-2"
                      >
                        {item}
                      </Badge>
                    )
                  )}
                </p>
                <p className="text-xl mb-[1vh]">
                  Confidence: {result.image_analysis.confidence[0].toFixed(2)}%
                </p>
                <p className="text-xl mb-[1vh]">
                  Solution: {result.image_analysis.solution}
                </p>
              </CardContent>
            </Card>

            {/* Dataset analysis */}
            <Card className="bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-2xl text-blue-800">
                  <TrendingUp className="h-10 w-10" />
                  Dataset Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xl mb-[1vh]">
                  Disease Risk: {result.dataset_analysis.disease_risk_percentage}%
                </p>
                <p className="text-xl mb-[1vh]">
                  Status:{" "}
                  <Badge
                    variant={
                      result.dataset_analysis.disease_observed === 0
                        ? "default"
                        : "destructive"
                    }
                  >
                    {result.dataset_analysis.disease_observed === 0
                      ? "Not Detected"
                      : "Detected"}
                  </Badge>
                </p>
                <p className="text-xl mb-[1vh]">
                  Pesticide Level: {result.dataset_analysis.pesticide_level_ppm} PPM
                </p>
                <p className="text-xl mb-[1vh]">
                  Growth Stage: {result.dataset_analysis.growth_stage}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Auto-save success message */}
          <div className="mt-8 text-center">
            <div className="flex items-center justify-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
              <Check className="h-6 w-6 text-green-600" />
              <span className="text-lg font-semibold text-green-700">
                Data automatically saved to Dashboard!
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default Upload;
