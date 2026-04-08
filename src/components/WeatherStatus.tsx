import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Cloud, Sun, CloudRain, CloudSnow } from "lucide-react";
import config from "@/config";

interface ForecastDay {
  day: string;
  temp: number;
  condition: string;
}

interface WeatherPayload {
  current: {
    temp: number;
    condition: string;
    humidity: number;
    wind: number;
  };
  forecast: ForecastDay[];
}

const OPEN_WEATHER_API_KEY = config.weather.weatherApiKey;
const DEFAULT_LOCATION = "Belgaum, Karnataka";

const WeatherIcon = ({ condition, className }: { condition: string, className?: string }) => {
  switch (condition) {
    case "Sunny":
      return <Sun className={className} />;
    case "Partly Cloudy":
      return <Cloud className={className} />;
    case "Cloudy":
      return <Cloud className={className} />;
    case "Rainy":
      return <CloudRain className={className} />;
    case "Snowy":
        return <CloudSnow className={className} />;
    default:
      return <Cloud className={className} />;
  }
};

const WeatherStatus = () => {
  const [location] = useState(DEFAULT_LOCATION);
  const [weatherData, setWeatherData] = useState<WeatherPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const mapOpenWeatherToCondition = (main: string): string => {
    switch (main) {
      case "Clear":
        return "Sunny";
      case "Clouds":
        return "Cloudy";
      case "Rain":
      case "Drizzle":
      case "Thunderstorm":
        return "Rainy";
      case "Snow":
        return "Snowy";
      default:
        return "Partly Cloudy";
    }
  };

  const buildForecastFromList = (list: any[]): ForecastDay[] => {
    const grouped = new Map<string, { temp: number; condition: string }>();

    for (const item of list) {
      const date = new Date(item.dt * 1000);
      const day = date.toLocaleDateString("en-US", { weekday: "short" });
      const temp = Math.round(item.main.temp_max ?? item.main.temp);
      const condition = mapOpenWeatherToCondition(item.weather?.[0]?.main || "Clouds");

      const existing = grouped.get(day);
      if (!existing || temp > existing.temp) {
        grouped.set(day, { temp, condition });
      }
      if (grouped.size === 5) break;
    }

    return Array.from(grouped.entries()).map(([day, value]) => ({
      day,
      temp: value.temp,
      condition: value.condition,
    }));
  };

  const fetchWeather = async (targetLocation: string) => {
    if (!targetLocation.trim()) {
      setError("Please enter a location");
      return;
    }

    if (!OPEN_WEATHER_API_KEY) {
      setError("Missing API key. Set VITE_WEATHER_API_KEY in .env and restart the app.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const currentRes = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(targetLocation)}&appid=${OPEN_WEATHER_API_KEY}&units=metric`
      );
      const currentJson = await currentRes.json();

      if (!currentRes.ok || currentJson.cod !== 200) {
        setError(currentJson?.message || "Location not found.");
        setWeatherData(null);
        return;
      }

      const lat = currentJson.coord?.lat;
      const lon = currentJson.coord?.lon;

      if (typeof lat !== "number" || typeof lon !== "number") {
        throw new Error("Unable to resolve coordinates for this location.");
      }

      const forecastRes = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${OPEN_WEATHER_API_KEY}&units=metric`
      );
      const forecastJson = await forecastRes.json();

      if (!forecastRes.ok || forecastJson.cod !== "200") {
        throw new Error(forecastJson?.message || "Unable to fetch forecast");
      }

      const current = {
        temp: Math.round(currentJson.main.temp),
        condition: mapOpenWeatherToCondition(currentJson.weather?.[0]?.main || "Clouds"),
        humidity: Math.round(currentJson.main.humidity),
        wind: Math.round(currentJson.wind.speed * 3.6),
      };

      const forecast = buildForecastFromList(forecastJson.list || []);
      setWeatherData({ current, forecast });
    } catch (fetchError) {
      console.error(fetchError);
      setError("Failed to fetch weather data. Check API key, rate limits, and network.");
      setWeatherData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(DEFAULT_LOCATION);
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weather Status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">Location: {location}</p>

        {loading && <p className="text-sm text-muted-foreground">Loading weather...</p>}

        {error && <p className="text-red-600">{error}</p>}

        {weatherData && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <div className="flex flex-col items-center justify-center text-center col-span-1">
              <WeatherIcon condition={weatherData.current.condition} className="w-16 h-16 mb-2" />
              <p className="text-5xl font-bold">{weatherData.current.temp}°C</p>
              <p className="text-muted-foreground">{weatherData.current.condition}</p>
              <div className="flex gap-4 mt-4 text-sm text-muted-foreground">
                <span>Humidity: {weatherData.current.humidity}%</span>
                <span>Wind: {weatherData.current.wind} km/h</span>
              </div>
            </div>
            <div className="md:col-span-2 grid grid-cols-5 gap-2">
              {weatherData.forecast.map((day) => (
                <div key={day.day} className="flex flex-col items-center p-2 rounded-lg bg-accent/50">
                  <p className="font-semibold">{day.day}</p>
                  <WeatherIcon condition={day.condition} className="w-8 h-8 my-2" />
                  <p>{day.temp}°</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default WeatherStatus;