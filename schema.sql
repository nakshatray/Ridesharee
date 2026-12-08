-- Create Database if not exists
CREATE DATABASE IF NOT EXISTS smartmove_db;
USE smartmove_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'user', -- 'user', 'admin'
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    gender VARCHAR(50),
    profile_photo_url VARCHAR(1024),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Emergency Contacts Table
CREATE TABLE IF NOT EXISTS emergency_contacts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    relationship VARCHAR(100),
    email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Trust Scores Table
CREATE TABLE IF NOT EXISTS trust_scores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    current_score INT NOT NULL DEFAULT 50, -- Starting score 50 (Range 0 - 100)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. Rides Table
CREATE TABLE IF NOT EXISTS rides (
    id INT AUTO_INCREMENT PRIMARY KEY,
    driver_id INT NOT NULL,
    source_name VARCHAR(255) NOT NULL,
    source_lat DOUBLE NOT NULL,
    source_lng DOUBLE NOT NULL,
    dest_name VARCHAR(255) NOT NULL,
    dest_lat DOUBLE NOT NULL,
    dest_lng DOUBLE NOT NULL,
    ride_date DATE NOT NULL,
    ride_time TIME NOT NULL,
    vehicle_type VARCHAR(100) NOT NULL, -- 'Car', 'Bike', 'EV'
    vehicle_number VARCHAR(50) NOT NULL,
    vehicle_name VARCHAR(100) NULL,
    vehicle_color VARCHAR(50) NULL,
    total_seats INT NOT NULL,
    available_seats INT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'offered', -- 'offered', 'matching', 'active', 'completed', 'cancelled'
    route_geometry TEXT NULL,
    distance_km DOUBLE NULL,
    duration_minutes DOUBLE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (driver_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 6. Ride Requests Table
CREATE TABLE IF NOT EXISTS ride_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ride_id INT NOT NULL,
    passenger_id INT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending', -- 'pending', 'accepted', 'rejected'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE,
    FOREIGN KEY (passenger_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_ride_passenger (ride_id, passenger_id)
);

-- 7. Ride Participants Table
CREATE TABLE IF NOT EXISTS ride_participants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ride_id INT NOT NULL,
    passenger_id INT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'joined', -- 'joined', 'picked_up', 'completed'
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE,
    FOREIGN KEY (passenger_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. Ride Sessions Table (Lifecycle management and OTP)
CREATE TABLE IF NOT EXISTS ride_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ride_id INT NOT NULL UNIQUE,
    otp_code VARCHAR(10) NOT NULL,
    start_time TIMESTAMP NULL,
    end_time TIMESTAMP NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'completed'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE
);

-- 9. Chat Rooms Table
CREATE TABLE IF NOT EXISTS chat_rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ride_id INT NOT NULL UNIQUE,
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'closed'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE
);

-- 10. Messages Table
CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    chat_room_id INT NOT NULL,
    sender_id INT NOT NULL,
    message_text TEXT,
    message_type VARCHAR(50) NOT NULL DEFAULT 'text', -- 'text', 'location'
    latitude DOUBLE NULL,
    longitude DOUBLE NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (chat_room_id) REFERENCES chat_rooms(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 11. Location Logs Table (Continuous tracking)
CREATE TABLE IF NOT EXISTS location_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ride_id INT NOT NULL,
    user_id INT NOT NULL,
    latitude DOUBLE NOT NULL,
    longitude DOUBLE NOT NULL,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 12. Route History Table (TransitSync Searches)
CREATE TABLE IF NOT EXISTS route_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    source_name VARCHAR(255) NOT NULL,
    source_lat DOUBLE NOT NULL,
    source_lng DOUBLE NOT NULL,
    dest_name VARCHAR(255) NOT NULL,
    dest_lat DOUBLE NOT NULL,
    dest_lng DOUBLE NOT NULL,
    distance_km DOUBLE NOT NULL,
    duration_mins DOUBLE NOT NULL,
    estimated_cost DOUBLE NOT NULL,
    route_type VARCHAR(100) NOT NULL, -- 'Metro', 'Bus', 'Cab', 'RideShare', 'Bike', 'Car', 'Walking'
    route_geometry TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 13. Travel History Table (Completed rides/travels)
CREATE TABLE IF NOT EXISTS travel_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    source_name VARCHAR(255) NOT NULL,
    dest_name VARCHAR(255) NOT NULL,
    distance_km DOUBLE NOT NULL,
    duration_mins DOUBLE NOT NULL,
    cost DOUBLE NOT NULL,
    carbon_co2_kg DOUBLE NOT NULL,
    travel_mode VARCHAR(100) NOT NULL,
    route_geometry TEXT NULL,
    source_lat DOUBLE NULL,
    source_lng DOUBLE NULL,
    dest_lat DOUBLE NULL,
    dest_lng DOUBLE NULL,
    duration_minutes DOUBLE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 14. Ratings Table
CREATE TABLE IF NOT EXISTS ratings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ride_id INT NOT NULL,
    reviewer_id INT NOT NULL,
    reviewee_id INT NOT NULL,
    rating_val INT NOT NULL, -- 1 to 5
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewee_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 15. Reports Table (For Trust Score adjustments)
CREATE TABLE IF NOT EXISTS reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reporter_id INT NOT NULL,
    reported_id INT NOT NULL,
    ride_id INT NOT NULL,
    report_type VARCHAR(50) NOT NULL, -- 'minor', 'serious'
    description TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending', -- 'pending', 'resolved', 'dismissed'
    action_taken_desc VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reported_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE
);

-- 16. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    category VARCHAR(100) NOT NULL, -- 'Ride Request', 'Ride Accepted', 'SOS Alerts', etc.
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 17. TravelTwin Reports Table
CREATE TABLE IF NOT EXISTS traveltwin_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    monthly_income DOUBLE NOT NULL,
    monthly_expenses DOUBLE NOT NULL,
    current_travel_cost DOUBLE NOT NULL,
    daily_distance DOUBLE NOT NULL,
    report_data_json TEXT NOT NULL, -- Detailed simulator statistics (monthly, yearly, 3yr, 5yr comparisons)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 18. Analytics Table (For Admin aggregate stats)
CREATE TABLE IF NOT EXISTS analytics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    metric_name VARCHAR(100) NOT NULL,
    metric_value DOUBLE NOT NULL,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 19. Carbon Reports Table (Sustainability dashboards)
CREATE TABLE IF NOT EXISTS carbon_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    fuel_saved_liters DOUBLE NOT NULL DEFAULT 0.0,
    co2_saved_kg DOUBLE NOT NULL DEFAULT 0.0,
    eco_score INT NOT NULL DEFAULT 100,
    badges_json TEXT, -- List of earned badges (Eco Traveler, Green Commuter, etc.)
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 20. Saved Locations Table
CREATE TABLE IF NOT EXISTS saved_locations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    label VARCHAR(100) NOT NULL, -- 'Home', 'College', 'Hostel', 'Office', 'Favorite'
    address VARCHAR(255) NOT NULL,
    latitude DOUBLE NOT NULL,
    longitude DOUBLE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 21. Scheduled Rides Table
CREATE TABLE IF NOT EXISTS scheduled_rides (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    source_name VARCHAR(255) NOT NULL,
    source_lat DOUBLE NOT NULL,
    source_lng DOUBLE NOT NULL,
    dest_name VARCHAR(255) NOT NULL,
    dest_lat DOUBLE NOT NULL,
    dest_lng DOUBLE NOT NULL,
    preferred_time TIME NOT NULL,
    frequency VARCHAR(50) NOT NULL DEFAULT 'one-time', -- 'one-time', 'daily', 'weekly', 'recurring'
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 22. AI Recommendations Table (Recommendation cache)
CREATE TABLE IF NOT EXISTS ai_recommendations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    recommendation_text TEXT NOT NULL,
    rec_type VARCHAR(100) NOT NULL, -- 'route', 'savings', 'rideshare', 'vehicle', 'tip'
    is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 23. Emergency Emails Table
CREATE TABLE IF NOT EXISTS emergency_emails (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    email VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 24. Ride Tracking Table
CREATE TABLE IF NOT EXISTS ride_tracking (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ride_id INT NOT NULL,
    user_id INT NOT NULL,
    latitude DOUBLE NOT NULL,
    longitude DOUBLE NOT NULL,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ride_id) REFERENCES rides(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 25. Vehicles Table
CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
    brand VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    variant VARCHAR(100) NULL,
    vehicle_type VARCHAR(50) NOT NULL,
    fuel_type VARCHAR(50) NOT NULL,
    transmission VARCHAR(50) NULL,
    body_type VARCHAR(50) NULL,
    engine VARCHAR(100) NULL,
    power VARCHAR(100) NULL,
    torque VARCHAR(100) NULL,
    mileage DOUBLE NULL,
    fuel_tank DOUBLE NULL,
    battery_capacity DOUBLE NULL,
    ground_clearance DOUBLE NULL,
    weight DOUBLE NULL,
    warranty VARCHAR(200) NULL,
    safety_features TEXT NULL,
    description TEXT NULL,
    ex_showroom_price DOUBLE NOT NULL,
    on_road_price DOUBLE NULL,
    image_keyword VARCHAR(255) NULL,
    image_url VARCHAR(1024) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_vehicle_type (vehicle_type),
    INDEX idx_brand (brand),
    INDEX idx_ex_price (ex_showroom_price)
);

-- 26. Saved Vehicles Table
CREATE TABLE IF NOT EXISTS saved_vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
    CONSTRAINT unique_user_saved_vehicle UNIQUE (user_id, vehicle_id)
);

-- 27. Compare History Table
CREATE TABLE IF NOT EXISTS compare_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle1_id INT NOT NULL,
    vehicle2_id INT NOT NULL,
    comparison_result TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle1_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle2_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE
);

-- 28. User Preferences Table
CREATE TABLE IF NOT EXISTS user_preferences (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    preferred_vehicle_type VARCHAR(50) NULL,
    preferred_budget DOUBLE NULL,
    preferred_fuel VARCHAR(50) NULL,
    preferred_mileage DOUBLE NULL,
    preferred_body_type VARCHAR(50) NULL,
    daily_distance DOUBLE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 29. Vehicle Search History Table
CREATE TABLE IF NOT EXISTS vehicle_search_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle_type VARCHAR(50) NULL,
    budget DOUBLE NULL,
    fuel_type VARCHAR(50) NULL,
    mileage DOUBLE NULL,
    body_type VARCHAR(50) NULL,
    model_name VARCHAR(100) NULL,
    searched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
