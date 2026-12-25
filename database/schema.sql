
CREATE DATABASE IF NOT EXISTS job_portal
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE job_portal;

-- =========================================
-- 1. USERS
-- =========================================

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('seeker','employer','admin') NOT NULL DEFAULT 'seeker',
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);

-- =========================================
-- 2. SEEKER PROFILES
-- =========================================

CREATE TABLE IF NOT EXISTS seeker_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    phone VARCHAR(30),
    location VARCHAR(150),
    skills TEXT,
    resume_url VARCHAR(255),
    bio TEXT,
    education TEXT,
    experience TEXT,
    profile_photo VARCHAR(255),
    FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
);

-- =========================================
-- 3. EMPLOYER PROFILES
-- =========================================

CREATE TABLE IF NOT EXISTS employer_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    company_name VARCHAR(150),
    company_description TEXT,
    company_website VARCHAR(255),
    location VARCHAR(150),
    company_logo VARCHAR(255),
    FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
);

-- =========================================
-- 4. JOBS
-- =========================================

CREATE TABLE IF NOT EXISTS jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employer_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    company VARCHAR(150) NOT NULL,
    location VARCHAR(150) NOT NULL,
    job_type ENUM(
        'Full-time',
        'Part-time',
        'Internship',
        'Contract',
        'Remote'
    ) DEFAULT 'Full-time',
    salary VARCHAR(100),
    description TEXT NOT NULL,
    requirements TEXT,
    category VARCHAR(100),
    experience_level VARCHAR(60),
    expires_at DATE NULL,
    status ENUM(
        'Pending',
        'Approved',
        'Rejected',
        'Closed'
    ) NOT NULL DEFAULT 'Approved',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employer_id)
        REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_jobs_title(title),
    INDEX idx_jobs_location(location),
    INDEX idx_jobs_status(status),
    INDEX idx_jobs_created(created_at)
);

-- =========================================
-- 5. APPLICATIONS
-- =========================================

CREATE TABLE IF NOT EXISTS applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    seeker_id INT NOT NULL,
    cover_letter TEXT,
    status ENUM(
        'Pending',
        'Reviewed',
        'Shortlisted',
        'Rejected',
        'Accepted',
        'Withdrawn'
    ) DEFAULT 'Pending',
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_application(job_id, seeker_id),
    INDEX idx_applications_status(status),
    FOREIGN KEY (job_id)
        REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (seeker_id)
        REFERENCES users(id) ON DELETE CASCADE
);

-- =========================================
-- 6. SAVED JOBS
-- =========================================

CREATE TABLE IF NOT EXISTS saved_jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    job_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_saved_job(user_id, job_id),
    FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (job_id)
        REFERENCES jobs(id) ON DELETE CASCADE
);

-- =========================================
-- 7. NOTIFICATIONS
-- =========================================

CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    link VARCHAR(255),
    is_read TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notifications_user(user_id, is_read)
);

-- =========================================
-- 8. PASSWORD RESETS
-- =========================================

CREATE TABLE IF NOT EXISTS password_resets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expires_at DATETIME NOT NULL,
    used_at DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)
        REFERENCES users(id) ON DELETE CASCADE
);

-- =========================================
-- 9. JOB REPORTS
-- =========================================

CREATE TABLE IF NOT EXISTS job_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    reporter_id INT NOT NULL,
    reason VARCHAR(500) NOT NULL,
    status ENUM(
        'Open',
        'Reviewed',
        'Resolved'
    ) DEFAULT 'Open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id)
        REFERENCES jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (reporter_id)
        REFERENCES users(id) ON DELETE CASCADE
);

-- =========================================
-- 10. ADMIN ACTIVITY LOGS
-- =========================================

CREATE TABLE IF NOT EXISTS admin_activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT NOT NULL,
    action VARCHAR(180) NOT NULL,
    details TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id)
        REFERENCES users(id) ON DELETE CASCADE
);

-- =========================================
-- 11. UPGRADE EXISTING DATABASES
-- Add missing columns only
-- =========================================

DELIMITER $$

DROP PROCEDURE IF EXISTS upgrade_careerconnect_database$$

CREATE PROCEDURE upgrade_careerconnect_database()
BEGIN

    -- USERS

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'users'
        AND column_name = 'is_active'
    ) THEN
        ALTER TABLE users
        ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'users'
        AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE users
        ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP;
    END IF;

    -- SEEKER PROFILES

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'seeker_profiles'
        AND column_name = 'education'
    ) THEN
        ALTER TABLE seeker_profiles ADD COLUMN education TEXT NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'seeker_profiles'
        AND column_name = 'experience'
    ) THEN
        ALTER TABLE seeker_profiles ADD COLUMN experience TEXT NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'seeker_profiles'
        AND column_name = 'profile_photo'
    ) THEN
        ALTER TABLE seeker_profiles ADD COLUMN profile_photo VARCHAR(255) NULL;
    END IF;

    -- EMPLOYER PROFILES

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'employer_profiles'
        AND column_name = 'company_logo'
    ) THEN
        ALTER TABLE employer_profiles ADD COLUMN company_logo VARCHAR(255) NULL;
    END IF;

    -- JOBS

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'jobs'
        AND column_name = 'category'
    ) THEN
        ALTER TABLE jobs ADD COLUMN category VARCHAR(100) NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'jobs'
        AND column_name = 'experience_level'
    ) THEN
        ALTER TABLE jobs ADD COLUMN experience_level VARCHAR(60) NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'jobs'
        AND column_name = 'expires_at'
    ) THEN
        ALTER TABLE jobs ADD COLUMN expires_at DATE NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'jobs'
        AND column_name = 'status'
    ) THEN
        ALTER TABLE jobs
        ADD COLUMN status ENUM(
            'Pending',
            'Approved',
            'Rejected',
            'Closed'
        ) NOT NULL DEFAULT 'Approved';
    END IF;

    -- APPLICATIONS

    ALTER TABLE applications
    MODIFY COLUMN status ENUM(
        'Pending',
        'Reviewed',
        'Shortlisted',
        'Rejected',
        'Accepted',
        'Withdrawn'
    ) DEFAULT 'Pending';

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
        AND table_name = 'applications'
        AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE applications
        ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP;
    END IF;

END$$

CALL upgrade_careerconnect_database()$$

DROP PROCEDURE upgrade_careerconnect_database$$

DELIMITER ;

-- =========================================
-- DATABASE SETUP COMPLETED
-- =========================================

SELECT 'CareerConnect database setup completed successfully!'
AS message;
