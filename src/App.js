import React, { useEffect, useState, useCallback } from "react";
import { MapContainer, TileLayer, LayersControl } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./App.css";

function App() {
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [radarTimestamp, setRadarTimestamp] = useState(null);

  const backendBase = "https://weather-radar-system-backend.onrender.com";
  const OPENWEATHER_API_KEY = "cd00bce1e4a11a4e93166538413f72d3"; // api of openweathermap for rain view radar

  // ✅ Latest RainViewer radar
  const fetchRadarTimestamp = useCallback(async () => {
    try {
      const res = await fetch("https://api.rainviewer.com/public/weather-maps.json");
      const data = await res.json();
      const latest =
        data?.radar?.past?.length > 0
          ? data.radar.past[data.radar.past.length - 1].time
          : null;
      if (latest) {
        setRadarTimestamp(latest);
        setStatusMsg("✅ Showing live global radar, clouds & precipitation");
      } else {
        setStatusMsg("⚠️ No radar data found");
      }
    } catch (err) {
      console.error(err);
      setStatusMsg("⚠️ Unable to load radar data (RainViewer API issue)");
    }
  }, []); // ✅ Stable function for dependency use

  // ✅ Ping backend and load radar
  const fetchBackendPing = useCallback(async () => {
    setLoading(true);
    setStatusMsg("Checking backend and weather data...");
    try {
      const res = await fetch(`${backendBase}/ping`);
      if (res.ok) {
        setStatusMsg("✅ Backend reachable, loading radar & weather overlays...");
      } else {
        setStatusMsg("⚠️ Backend not responding — loading radar directly");
      }
    } catch {
      setStatusMsg("⚠️ Backend unavailable — loading radar directly");
    } finally {
      await fetchRadarTimestamp();
      setLoading(false);
      setLastUpdated(new Date().toLocaleString());
    }
  }, [backendBase, fetchRadarTimestamp]); // ✅ Proper dependencies

  useEffect(() => {
    fetchBackendPing();
    const interval = setInterval(fetchBackendPing, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchBackendPing]);

  const initialCenter = [20, 0];

  return (
    <div className="app-root">
      <header className="topbar">
        <h1>🌎 Global Live Weather & Radar Viewer</h1>
        <div className="controls">
          <button onClick={fetchBackendPing} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </button>
          <div className="timestamp">
            {lastUpdated ? `Updated: ${lastUpdated}` : "—"}
          </div>
        </div>
      </header>

      <MapContainer
        center={initialCenter}
        zoom={3}
        minZoom={2}
        maxZoom={8}
        style={{ height: "calc(100vh - 80px)" }}
      >
        <LayersControl position="topright">
          {/* 🗺️ Base Map */}
          <LayersControl.BaseLayer checked name="OpenStreetMap">
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              zIndex={1}
            />
          </LayersControl.BaseLayer>

          {/* ☁️ Clouds (OpenWeatherMap) */}
          <LayersControl.Overlay checked name="Clouds (OpenWeatherMap)">
            <TileLayer
              url={`https://tile.openweathermap.org/map/clouds_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`}
              opacity={0.6}
              zIndex={3}
              attribution="&copy; OpenWeatherMap Clouds"
            />
          </LayersControl.Overlay>

          {/* 💧 Precipitation (OpenWeatherMap) */}
          <LayersControl.Overlay checked name="Precipitation (OpenWeatherMap)">
            <TileLayer
              url={`https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${OPENWEATHER_API_KEY}`}
              opacity={0.7}
              zIndex={4}
              attribution="&copy; OpenWeatherMap Precipitation"
            />
          </LayersControl.Overlay>

          {/* 🌦️ RainViewer Global Radar */}
          {radarTimestamp && (
            <LayersControl.Overlay checked name="RainViewer Radar">
              <TileLayer
                url={`https://tilecache.rainviewer.com/v2/radar/${radarTimestamp}/256/{z}/{x}/{y}/2/1_1.png`}
                opacity={0.8}
                zIndex={5}
                maxZoom={8}
                attribution="&copy; RainViewer Global Radar"
              />
            </LayersControl.Overlay>
          )}
        </LayersControl>
      </MapContainer>

      <footer className="footer">
        <small>
          {statusMsg} <br />
          Data sources: RainViewer + OpenWeatherMap + OpenStreetMap
        </small>
      </footer>
    </div>
  );
}

export default App;
