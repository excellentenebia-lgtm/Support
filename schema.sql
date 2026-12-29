CREATE DATABASE IF NOT EXISTS community_support CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE community_support;
-- Restricted application-processing records. No admin dashboard API exposes these rows.
CREATE TABLE IF NOT EXISTS applicants (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 full_name VARCHAR(160) NOT NULL,email VARCHAR(190) NOT NULL,phone VARCHAR(40) NOT NULL,
 state VARCHAR(100) NOT NULL,lga VARCHAR(100) NOT NULL,bank_name VARCHAR(100) NOT NULL,account_name VARCHAR(160) NOT NULL,account_number CHAR(10) NOT NULL,reason TEXT NOT NULL,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,INDEX applicants_created(created_at)
) ENGINE=InnoDB;
-- Anonymous daily aggregate metrics only: no IP address, visitor ID or personal details.
CREATE TABLE IF NOT EXISTS daily_analytics (
 metric_date DATE NOT NULL,metric_key VARCHAR(120) NOT NULL,metric_value BIGINT UNSIGNED NOT NULL DEFAULT 0,
 PRIMARY KEY(metric_date,metric_key)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS site_content (
 content_key VARCHAR(80) NOT NULL PRIMARY KEY,content_value TEXT NOT NULL,
 updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
INSERT INTO site_content(content_key,content_value) VALUES
('headline','Support that helps people move forward.'),
('subheadline','Read the programme information and application requirements.'),
('flyer_url',''),('announcement','')
ON DUPLICATE KEY UPDATE content_key=VALUES(content_key);