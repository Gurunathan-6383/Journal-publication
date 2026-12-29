-- S3 Publications schema (MySQL / TiDB compatible)
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role_id INT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  last_login_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_admins_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  perm_key VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(255) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id INT NOT NULL,
  permission_id INT NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_rp_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  CONSTRAINT fk_rp_perm FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS website_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(120) NOT NULL UNIQUE,
  setting_value LONGTEXT NULL,
  setting_type VARCHAR(30) NOT NULL DEFAULT 'text',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS navigation_menus (
  id INT AUTO_INCREMENT PRIMARY KEY,
  label VARCHAR(120) NOT NULL,
  path VARCHAR(255) NOT NULL,
  parent_id INT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  open_in_new_tab TINYINT(1) NOT NULL DEFAULT 0,
  location VARCHAR(30) NOT NULL DEFAULT 'header',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_nav_parent FOREIGN KEY (parent_id) REFERENCES navigation_menus(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS home_sections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  section_key VARCHAR(80) NOT NULL UNIQUE,
  title VARCHAR(255) NULL,
  subtitle VARCHAR(255) NULL,
  content LONGTEXT NULL,
  image_path VARCHAR(500) NULL,
  button_text VARCHAR(120) NULL,
  button_link VARCHAR(255) NULL,
  extra_json JSON NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS seo_metadata (
  id INT AUTO_INCREMENT PRIMARY KEY,
  page_key VARCHAR(120) NULL,
  page_type VARCHAR(60) NOT NULL DEFAULT 'page',
  reference_id INT NULL,
  title VARCHAR(255) NULL,
  description TEXT NULL,
  keywords TEXT NULL,
  og_image VARCHAR(500) NULL,
  canonical_url VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_seo_page (page_type, page_key),
  KEY idx_seo_ref (page_type, reference_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS journals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  issn_print VARCHAR(50) NULL,
  issn_online VARCHAR(50) NULL,
  short_description TEXT NULL,
  description LONGTEXT NULL,
  cover_image VARCHAR(500) NULL,
  subject_area VARCHAR(255) NULL,
  publisher VARCHAR(255) NULL DEFAULT 'S3 Publications',
  language VARCHAR(80) NULL DEFAULT 'English',
  year_started VARCHAR(20) NULL,
  publication_frequency VARCHAR(120) NULL,
  publication_format VARCHAR(120) NULL,
  review_process VARCHAR(255) NULL,
  contact_email VARCHAR(190) NULL,
  aims_scope LONGTEXT NULL,
  author_guidelines LONGTEXT NULL,
  reviewer_guidelines LONGTEXT NULL,
  editor_guidelines LONGTEXT NULL,
  publication_ethics LONGTEXT NULL,
  open_access_policy LONGTEXT NULL,
  plagiarism_policy LONGTEXT NULL,
  publication_charges LONGTEXT NULL,
  indexing_info LONGTEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS journal_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  journal_id INT NOT NULL,
  meta_key VARCHAR(120) NOT NULL,
  meta_value LONGTEXT NULL,
  UNIQUE KEY uniq_journal_setting (journal_id, meta_key),
  CONSTRAINT fk_js_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS journal_menu_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  journal_id INT NOT NULL,
  parent_id INT NULL,
  label VARCHAR(150) NOT NULL,
  slug VARCHAR(180) NOT NULL,
  menu_type ENUM('built_in','page','link') NOT NULL DEFAULT 'page',
  content LONGTEXT NULL,
  link_url VARCHAR(500) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  show_in_sidebar TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_jmi_journal (journal_id),
  CONSTRAINT fk_jmi_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE,
  CONSTRAINT fk_jmi_parent FOREIGN KEY (parent_id) REFERENCES journal_menu_items(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS journal_pages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  journal_id INT NOT NULL,
  menu_item_id INT NULL,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  content LONGTEXT NULL,
  meta_title VARCHAR(255) NULL,
  meta_description TEXT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_journal_page (journal_id, slug),
  CONSTRAINT fk_jp_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE,
  CONSTRAINT fk_jp_menu FOREIGN KEY (menu_item_id) REFERENCES journal_menu_items(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS editorial_board (
  id INT AUTO_INCREMENT PRIMARY KEY,
  journal_id INT NOT NULL,
  name VARCHAR(180) NOT NULL,
  photo VARCHAR(500) NULL,
  designation VARCHAR(180) NULL,
  department VARCHAR(180) NULL,
  institution VARCHAR(255) NULL,
  country VARCHAR(120) NULL,
  bio LONGTEXT NULL,
  email VARCHAR(190) NULL,
  research_interests TEXT NULL,
  member_role VARCHAR(120) NULL DEFAULT 'Editorial Board Member',
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_eb_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS volumes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  journal_id INT NOT NULL,
  volume_number VARCHAR(50) NOT NULL,
  year INT NULL,
  display_name VARCHAR(255) NULL,
  title VARCHAR(255) NULL,
  cover_image VARCHAR(500) NULL,
  description TEXT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_vol_journal (journal_id),
  CONSTRAINT fk_vol_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS issues (
  id INT AUTO_INCREMENT PRIMARY KEY,
  journal_id INT NOT NULL,
  volume_id INT NOT NULL,
  issue_number VARCHAR(50) NOT NULL,
  title VARCHAR(255) NULL,
  period VARCHAR(120) NULL,
  year INT NULL,
  publish_date DATE NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_issue_volume (volume_id),
  CONSTRAINT fk_issue_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE,
  CONSTRAINT fk_issue_volume FOREIGN KEY (volume_id) REFERENCES volumes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS articles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  journal_id INT NOT NULL,
  volume_id INT NULL,
  issue_id INT NULL,
  title VARCHAR(500) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  article_type VARCHAR(80) NOT NULL DEFAULT 'Research Article',
  abstract LONGTEXT NULL,
  keywords TEXT NULL,
  doi VARCHAR(255) NULL,
  pages VARCHAR(50) NULL,
  received_date DATE NULL,
  revised_date DATE NULL,
  accepted_date DATE NULL,
  published_date DATE NULL,
  doi_url VARCHAR(500) NULL,
  content LONGTEXT NULL,
  pdf_path VARCHAR(500) NULL,
  status ENUM('draft','published','archived') NOT NULL DEFAULT 'published',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  allow_export TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  views INT NOT NULL DEFAULT 0,
  submission_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_article_slug (journal_id, slug),
  UNIQUE KEY uniq_article_submission (submission_id),
  KEY idx_article_journal (journal_id),
  KEY idx_article_issue (issue_id),
  CONSTRAINT fk_article_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE,
  CONSTRAINT fk_article_volume FOREIGN KEY (volume_id) REFERENCES volumes(id) ON DELETE SET NULL,
  CONSTRAINT fk_article_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS article_authors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  article_id INT NOT NULL,
  name VARCHAR(200) NOT NULL,
  affiliation VARCHAR(500) NULL,
  is_corresponding TINYINT(1) NOT NULL DEFAULT 0,
  email VARCHAR(190) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_aa_article FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS article_submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference_id VARCHAR(60) NOT NULL UNIQUE,
  journal_id INT NULL,
  manuscript_title VARCHAR(500) NOT NULL,
  article_type VARCHAR(80) NOT NULL DEFAULT 'Research Article',
  author_name VARCHAR(200) NOT NULL,
  author_email VARCHAR(190) NOT NULL,
  author_phone VARCHAR(60) NULL,
  institution VARCHAR(255) NULL,
  co_authors TEXT NULL,
  abstract LONGTEXT NULL,
  keywords TEXT NULL,
  manuscript_file VARCHAR(500) NULL,
  cover_letter TEXT NULL,
  declaration TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('Submitted','Under Initial Review','Under Peer Review','Revision Required','Accepted','Rejected','Published') NOT NULL DEFAULT 'Submitted',
  admin_notes TEXT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_sub_journal (journal_id),
  CONSTRAINT fk_sub_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reviewers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(60) NULL,
  institution VARCHAR(255) NULL,
  designation VARCHAR(180) NULL,
  country VARCHAR(120) NULL,
  expertise TEXT NULL,
  bio TEXT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_reviewer_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS review_assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  submission_id INT NOT NULL,
  reviewer_id INT NOT NULL,
  status ENUM('Assigned','In Progress','Completed','Declined') NOT NULL DEFAULT 'Assigned',
  assigned_date DATE NULL,
  due_date DATE NULL,
  decision VARCHAR(80) NULL,
  comments_to_editor TEXT NULL,
  comments_to_author TEXT NULL,
  completed_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ra_submission FOREIGN KEY (submission_id) REFERENCES article_submissions(id) ON DELETE CASCADE,
  CONSTRAINT fk_ra_reviewer FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS review_comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assignment_id INT NOT NULL,
  reviewer_id INT NULL,
  comment TEXT NOT NULL,
  visibility ENUM('editor','author','internal') NOT NULL DEFAULT 'editor',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rc_assignment FOREIGN KEY (assignment_id) REFERENCES review_assignments(id) ON DELETE CASCADE,
  CONSTRAINT fk_rc_reviewer FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS publisher_policies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  journal_id INT NULL,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  short_description TEXT NULL,
  content LONGTEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_policy_slug (slug),
  CONSTRAINT fk_policy_journal FOREIGN KEY (journal_id) REFERENCES journals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS editor_applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(180) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(60) NULL,
  qualification VARCHAR(255) NULL,
  institution VARCHAR(255) NULL,
  designation VARCHAR(180) NULL,
  research_interests TEXT NULL,
  experience TEXT NULL,
  cv_file VARCHAR(500) NULL,
  status ENUM('Pending','Under Review','Approved','Rejected') NOT NULL DEFAULT 'Pending',
  admin_notes TEXT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS contact_enquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(60) NULL,
  subject VARCHAR(255) NULL,
  message TEXT NOT NULL,
  status ENUM('New','Read','Replied','Closed') NOT NULL DEFAULT 'New',
  admin_notes TEXT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS announcements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  excerpt TEXT NULL,
  content LONGTEXT NULL,
  image_path VARCHAR(500) NULL,
  publish_date DATE NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS media (
  id INT AUTO_INCREMENT PRIMARY KEY,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_type VARCHAR(60) NULL,
  mime_type VARCHAR(120) NULL,
  size_bytes INT NULL,
  alt_text VARCHAR(255) NULL,
  uploaded_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_media_admin FOREIGN KEY (uploaded_by) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;
