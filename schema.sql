CREATE DATABASE IF NOT EXISTS community_support
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE community_support;

CREATE TABLE IF NOT EXISTS applicants (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  state VARCHAR(100) NULL,
  lga VARCHAR(100) NULL,
  reason TEXT NOT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  admin_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX applicants_status_created (status, created_at),
  INDEX applicants_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS site_content (
  content_key VARCHAR(80) NOT NULL PRIMARY KEY,
  content_value TEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO site_content (content_key, content_value) VALUES
('headline', 'Support that helps people move forward.'),
('subheadline', 'Read the programme information and application requirements.'),
('flyer_url', ''),
('announcement', '')
ON DUPLICATE KEY UPDATE content_key=VALUES(content_key);
