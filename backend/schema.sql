CREATE DATABASE IF NOT EXISTS farmfit_ai;
USE farmfit_ai;

CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS farm_data (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  timestamp DATETIME NOT NULL,
  air_temperature_C DECIMAL(10, 2),
  soil_temperature_C DECIMAL(10, 2),
  relative_humidity_pct DECIMAL(10, 2),
  soil_moisture_pct DECIMAL(10, 2),
  soil_pH DECIMAL(10, 2),
  soil_EC_dS_m DECIMAL(10, 4),
  nitrate_ppm DECIMAL(10, 2),
  phosphorus_ppm DECIMAL(10, 2),
  potassium_ppm DECIMAL(10, 2),
  leaf_wetness_pct DECIMAL(10, 2),
  solar_radiation_W_m2 DECIMAL(10, 2),
  wind_speed_m_s DECIMAL(10, 2),
  rainfall_mm DECIMAL(10, 2),
  irrigation_event INT DEFAULT 0,
  fertilizer_event INT DEFAULT 0,
  pesticide_level_ppm DECIMAL(10, 4),
  disease_risk_score DECIMAL(10, 4),
  disease_observed INT DEFAULT 0,
  growth_stage_emergence INT DEFAULT 0,
  growth_stage_grand_growth INT DEFAULT 0,
  growth_stage_maturity INT DEFAULT 0,
  growth_stage_tillering INT DEFAULT 0,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_user_id (user_id),
  INDEX idx_recorded_at (recorded_at)
);
