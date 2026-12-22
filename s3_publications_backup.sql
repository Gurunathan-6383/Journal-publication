-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: s3_publications
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `admins`
--

DROP TABLE IF EXISTS `admins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admins` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `email` varchar(190) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role_id` int(11) DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `last_login_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `fk_admins_role` (`role_id`),
  CONSTRAINT `fk_admins_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admins`
--

LOCK TABLES `admins` WRITE;
/*!40000 ALTER TABLE `admins` DISABLE KEYS */;
INSERT INTO `admins` VALUES (1,'Super Admin','admin@s3technologies.in','$2a$10$wX3Fg7X6sKGwdHq1xi9RCePV.6o3q.LI9luQ4NRE0JQhFgqQU8K4i',1,'active','2026-12-22 15:05:14','2026-12-22 08:36:33','2026-12-22 09:35:14');
/*!40000 ALTER TABLE `admins` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `announcements`
--

DROP TABLE IF EXISTS `announcements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `announcements` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `excerpt` text DEFAULT NULL,
  `content` longtext DEFAULT NULL,
  `image_path` varchar(500) DEFAULT NULL,
  `publish_date` date DEFAULT NULL,
  `is_published` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `announcements`
--

LOCK TABLES `announcements` WRITE;
/*!40000 ALTER TABLE `announcements` DISABLE KEYS */;
INSERT INTO `announcements` VALUES (1,'Welcome to S3 Publications','welcome-to-s3-publications','We are pleased to launch our academic publishing platform.','<p>Welcome to S3 Publications. Our platform is dedicated to supporting researchers and scholars with a professional, transparent, and ethical publishing experience. Explore our journals and submit your manuscript today.</p>',NULL,'2026-12-22',1,'2026-12-22 08:36:33','2026-12-22 08:36:33');
/*!40000 ALTER TABLE `announcements` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `article_authors`
--

DROP TABLE IF EXISTS `article_authors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `article_authors` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `article_id` int(11) NOT NULL,
  `name` varchar(200) NOT NULL,
  `affiliation` varchar(500) DEFAULT NULL,
  `is_corresponding` tinyint(1) NOT NULL DEFAULT 0,
  `email` varchar(190) DEFAULT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `fk_aa_article` (`article_id`),
  CONSTRAINT `fk_aa_article` FOREIGN KEY (`article_id`) REFERENCES `articles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `article_authors`
--

LOCK TABLES `article_authors` WRITE;
/*!40000 ALTER TABLE `article_authors` DISABLE KEYS */;
INSERT INTO `article_authors` VALUES (1,1,'Dr. Arun Kumar','Department of Computer Science, ABC Institute of Technology',1,'arun.kumar@example.com',0);
/*!40000 ALTER TABLE `article_authors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `article_submissions`
--

DROP TABLE IF EXISTS `article_submissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `article_submissions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `reference_id` varchar(60) NOT NULL,
  `journal_id` int(11) DEFAULT NULL,
  `manuscript_title` varchar(500) NOT NULL,
  `article_type` varchar(80) NOT NULL DEFAULT 'Research Article',
  `author_name` varchar(200) NOT NULL,
  `author_email` varchar(190) NOT NULL,
  `author_phone` varchar(60) DEFAULT NULL,
  `institution` varchar(255) DEFAULT NULL,
  `co_authors` text DEFAULT NULL,
  `abstract` longtext DEFAULT NULL,
  `keywords` text DEFAULT NULL,
  `manuscript_file` varchar(500) DEFAULT NULL,
  `cover_letter` text DEFAULT NULL,
  `declaration` tinyint(1) NOT NULL DEFAULT 0,
  `status` enum('Submitted','Under Initial Review','Under Peer Review','Revision Required','Accepted','Rejected','Published') NOT NULL DEFAULT 'Submitted',
  `admin_notes` text DEFAULT NULL,
  `submitted_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `reference_id` (`reference_id`),
  KEY `idx_sub_journal` (`journal_id`),
  CONSTRAINT `fk_sub_journal` FOREIGN KEY (`journal_id`) REFERENCES `journals` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `article_submissions`
--

LOCK TABLES `article_submissions` WRITE;
/*!40000 ALTER TABLE `article_submissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `article_submissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `articles`
--

DROP TABLE IF EXISTS `articles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `articles` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `journal_id` int(11) NOT NULL,
  `volume_id` int(11) DEFAULT NULL,
  `issue_id` int(11) DEFAULT NULL,
  `title` varchar(500) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `article_type` varchar(80) NOT NULL DEFAULT 'Research Article',
  `abstract` longtext DEFAULT NULL,
  `keywords` text DEFAULT NULL,
  `doi` varchar(255) DEFAULT NULL,
  `pages` varchar(50) DEFAULT NULL,
  `received_date` date DEFAULT NULL,
  `accepted_date` date DEFAULT NULL,
  `published_date` date DEFAULT NULL,
  `pdf_path` varchar(500) DEFAULT NULL,
  `status` enum('draft','published','archived') NOT NULL DEFAULT 'published',
  `is_featured` tinyint(1) NOT NULL DEFAULT 0,
  `views` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_article_slug` (`journal_id`,`slug`),
  KEY `idx_article_journal` (`journal_id`),
  KEY `idx_article_issue` (`issue_id`),
  KEY `fk_article_volume` (`volume_id`),
  CONSTRAINT `fk_article_issue` FOREIGN KEY (`issue_id`) REFERENCES `issues` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_article_journal` FOREIGN KEY (`journal_id`) REFERENCES `journals` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_article_volume` FOREIGN KEY (`volume_id`) REFERENCES `volumes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `articles`
--

LOCK TABLES `articles` WRITE;
/*!40000 ALTER TABLE `articles` DISABLE KEYS */;
INSERT INTO `articles` VALUES (1,1,NULL,NULL,'Artificial Intelligence and Machine Learning Applications in Modern Computing','artificial-intelligence-and-machine-learning-applications-in-modern-computing','Research Article','<p><strong>Abstract</strong></p><p>Artificial Intelligence (AI) and Machine Learning (ML) are transforming modern computing by enabling systems to analyse complex data, identify patterns, and support intelligent decision-making. This article explores the applications of AI and ML across different computing environments, including automation, predictive analytics, natural language processing, and intelligent information systems. It also discusses key opportunities and challenges associated with implementing these technologies, such as data quality, computational requirements, security, and ethical considerations. The study highlights the growing importance of intelligent computing solutions and their potential to improve efficiency and innovation across multiple industries.</p><p><strong>Conclusion</strong></p><p>AI and ML offer significant opportunities to advance modern computing. Responsible implementation, reliable data management, and continuous research are essential for developing effective and trustworthy intelligent systems.</p>','Artificial Intelligence, Machine Learning, Deep Learning, Computer Science',NULL,'1ΓÇô10','2026-12-09','2026-12-10','2026-12-22',NULL,'published',1,2,'2026-12-22 08:56:29','2026-12-22 09:04:52');
/*!40000 ALTER TABLE `articles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contact_enquiries`
--

DROP TABLE IF EXISTS `contact_enquiries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `contact_enquiries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(180) NOT NULL,
  `email` varchar(190) NOT NULL,
  `phone` varchar(60) DEFAULT NULL,
  `subject` varchar(255) DEFAULT NULL,
  `message` text NOT NULL,
  `status` enum('New','Read','Replied','Closed') NOT NULL DEFAULT 'New',
  `admin_notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contact_enquiries`
--

LOCK TABLES `contact_enquiries` WRITE;
/*!40000 ALTER TABLE `contact_enquiries` DISABLE KEYS */;
/*!40000 ALTER TABLE `contact_enquiries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `editor_applications`
--

DROP TABLE IF EXISTS `editor_applications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `editor_applications` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `full_name` varchar(180) NOT NULL,
  `email` varchar(190) NOT NULL,
  `phone` varchar(60) DEFAULT NULL,
  `qualification` varchar(255) DEFAULT NULL,
  `institution` varchar(255) DEFAULT NULL,
  `designation` varchar(180) DEFAULT NULL,
  `research_interests` text DEFAULT NULL,
  `experience` text DEFAULT NULL,
  `cv_file` varchar(500) DEFAULT NULL,
  `status` enum('Pending','Under Review','Approved','Rejected') NOT NULL DEFAULT 'Pending',
  `admin_notes` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `editor_applications`
--

LOCK TABLES `editor_applications` WRITE;
/*!40000 ALTER TABLE `editor_applications` DISABLE KEYS */;
/*!40000 ALTER TABLE `editor_applications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `editorial_board`
--

DROP TABLE IF EXISTS `editorial_board`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `editorial_board` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `journal_id` int(11) NOT NULL,
  `name` varchar(180) NOT NULL,
  `photo` varchar(500) DEFAULT NULL,
  `designation` varchar(180) DEFAULT NULL,
  `department` varchar(180) DEFAULT NULL,
  `institution` varchar(255) DEFAULT NULL,
  `country` varchar(120) DEFAULT NULL,
  `bio` longtext DEFAULT NULL,
  `email` varchar(190) DEFAULT NULL,
  `research_interests` text DEFAULT NULL,
  `member_role` varchar(120) DEFAULT 'Editorial Board Member',
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_eb_journal` (`journal_id`),
  CONSTRAINT `fk_eb_journal` FOREIGN KEY (`journal_id`) REFERENCES `journals` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `editorial_board`
--

LOCK TABLES `editorial_board` WRITE;
/*!40000 ALTER TABLE `editorial_board` DISABLE KEYS */;
/*!40000 ALTER TABLE `editorial_board` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `home_sections`
--

DROP TABLE IF EXISTS `home_sections`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `home_sections` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `section_key` varchar(80) NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `subtitle` varchar(255) DEFAULT NULL,
  `content` longtext DEFAULT NULL,
  `image_path` varchar(500) DEFAULT NULL,
  `button_text` varchar(120) DEFAULT NULL,
  `button_link` varchar(255) DEFAULT NULL,
  `extra_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`extra_json`)),
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `section_key` (`section_key`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `home_sections`
--

LOCK TABLES `home_sections` WRITE;
/*!40000 ALTER TABLE `home_sections` DISABLE KEYS */;
INSERT INTO `home_sections` VALUES (1,'hero','Publish Your Research With Confidence','A trusted platform for quality academic publishing.','{\"secondaryButtonText\":\"Submit Article\",\"secondaryButtonLink\":\"/submit-article\",\"highlights\":[\"Peer-Reviewed Journals\",\"Global Reach\",\"Transparent Process\"]}',NULL,'Explore Journals','/journals',NULL,1,1,'2026-12-22 08:36:33'),(2,'about','About S3 Publications','Dedicated to advancing scholarly communication.','{\"body\":\"S3 Publications supports researchers with an ethical, transparent, and professional publishing experience. Our journals span diverse disciplines and are managed by experienced editorial teams committed to quality.\"}',NULL,'Learn More','/journals',NULL,2,1,'2026-12-22 08:36:33'),(3,'journals','Our Journals','Explore our peer-reviewed academic journals.','{\"body\":\"Discover journals across multiple disciplines and find the right home for your research.\"}',NULL,'View All Journals','/journals',NULL,3,1,'2026-12-22 08:36:33'),(4,'latest_articles','Latest Published Articles','Recent research from our journals.','{\"body\":\"Stay up to date with the latest peer-reviewed articles published across S3 Publications journals.\"}',NULL,'Browse Journals','/journals',NULL,4,1,'2026-12-22 08:36:33'),(5,'why_publish','Why Publish With Us','A publishing experience built around researchers.','{\"items\":[{\"title\":\"Rigorous Peer Review\",\"description\":\"Every submission undergoes a thorough and fair peer review process.\"},{\"title\":\"Global Visibility\",\"description\":\"Your research reaches a worldwide audience of scholars and practitioners.\"},{\"title\":\"Ethical Publishing\",\"description\":\"We uphold the highest standards of publication ethics and integrity.\"},{\"title\":\"Author Support\",\"description\":\"Our editorial team supports authors at every step of the publication journey.\"}]}',NULL,'','',NULL,5,1,'2026-12-22 08:36:33'),(6,'process','Publication Process','A clear path from submission to publication.','{\"steps\":[{\"title\":\"Submit Manuscript\",\"description\":\"Submit your manuscript through our online submission system.\"},{\"title\":\"Initial Review\",\"description\":\"Our editorial team checks the manuscript for scope and quality.\"},{\"title\":\"Peer Review\",\"description\":\"Experts in the field evaluate your work and provide feedback.\"},{\"title\":\"Publication\",\"description\":\"Accepted articles are published and made accessible to readers.\"}]}',NULL,'Submit Your Article','/submit-article',NULL,6,1,'2026-12-22 08:36:33'),(7,'join_editor','Join Our Editorial Community','Contribute to scholarly publishing as an editor or reviewer.','{\"body\":\"We welcome experienced researchers and academics to join our editorial boards and help shape the future of research publishing.\"}',NULL,'Join as Editor','/join-as-editor',NULL,7,1,'2026-12-22 08:36:33'),(8,'announcements','Latest News & Announcements','Updates from S3 Publications.','{\"body\":\"Read the latest news, calls for papers, and announcements.\"}',NULL,'','',NULL,8,1,'2026-12-22 08:36:33'),(9,'contact','Get In Touch','We are here to help with your publishing questions.','{\"body\":\"Reach out to our team for support with submissions, journals, or general enquiries.\"}',NULL,'Contact Us','/contact',NULL,9,1,'2026-12-22 08:36:33');
/*!40000 ALTER TABLE `home_sections` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `issues`
--

DROP TABLE IF EXISTS `issues`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `issues` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `journal_id` int(11) NOT NULL,
  `volume_id` int(11) NOT NULL,
  `issue_number` varchar(50) NOT NULL,
  `title` varchar(255) DEFAULT NULL,
  `publish_date` date DEFAULT NULL,
  `is_published` tinyint(1) NOT NULL DEFAULT 1,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_issue_volume` (`volume_id`),
  KEY `fk_issue_journal` (`journal_id`),
  CONSTRAINT `fk_issue_journal` FOREIGN KEY (`journal_id`) REFERENCES `journals` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_issue_volume` FOREIGN KEY (`volume_id`) REFERENCES `volumes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `issues`
--

LOCK TABLES `issues` WRITE;
/*!40000 ALTER TABLE `issues` DISABLE KEYS */;
/*!40000 ALTER TABLE `issues` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `journal_menu_items`
--

DROP TABLE IF EXISTS `journal_menu_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `journal_menu_items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `journal_id` int(11) NOT NULL,
  `parent_id` int(11) DEFAULT NULL,
  `label` varchar(150) NOT NULL,
  `page_title` varchar(255) DEFAULT NULL,
  `page_heading` varchar(255) DEFAULT NULL,
  `page_description` text DEFAULT NULL,
  `slug` varchar(180) NOT NULL,
  `menu_type` enum('built_in','page','link') NOT NULL DEFAULT 'page',
  `content` longtext DEFAULT NULL,
  `seo_title` varchar(255) DEFAULT NULL,
  `seo_description` text DEFAULT NULL,
  `link_url` varchar(500) DEFAULT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `status` enum('draft','published') NOT NULL DEFAULT 'published',
  `show_in_sidebar` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_jmi_journal` (`journal_id`),
  KEY `fk_jmi_parent` (`parent_id`),
  CONSTRAINT `fk_jmi_journal` FOREIGN KEY (`journal_id`) REFERENCES `journals` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_jmi_parent` FOREIGN KEY (`parent_id`) REFERENCES `journal_menu_items` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `journal_menu_items`
--

LOCK TABLES `journal_menu_items` WRITE;
/*!40000 ALTER TABLE `journal_menu_items` DISABLE KEYS */;
INSERT INTO `journal_menu_items` VALUES (1,1,NULL,'Journal Home',NULL,NULL,NULL,'journal-home','page','<h1>International Journal of Advanced Computing and Engineering (IJACE)</h1><h2>About the Journal</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) is an academic publication platform dedicated to sharing research findings, technical developments, and innovative ideas in computer science, information technology, and engineering disciplines.</p><p>The journal welcomes original research articles, review papers, and scholarly contributions that address current challenges and emerging developments in computing and engineering.</p><h2>Aim of the Journal</h2><p>The primary aim of IJACE is to encourage research, promote knowledge exchange, and provide an academic platform for researchers, academicians, professionals, and students to communicate their scientific and technical contributions.</p><h2>Scope of the Journal</h2><p>The journal welcomes research contributions in areas including:</p><ul><li><p>Artificial Intelligence and Machine Learning</p></li><li><p>Deep Learning and Neural Networks</p></li><li><p>Data Science and Big Data Analytics</p></li><li><p>Cloud Computing and Distributed Systems</p></li><li><p>Internet of Things (IoT)</p></li><li><p>Cybersecurity and Network Technologies</p></li><li><p>Software Engineering and Web Technologies</p></li><li><p>Computer Networks and Communication Systems</p></li><li><p>Robotics and Automation</p></li><li><p>Electrical and Electronics Engineering</p></li><li><p>Embedded Systems and VLSI Design</p></li><li><p>Advanced Engineering Technologies</p></li></ul><h2>Types of Contributions</h2><p>IJACE considers the following categories of scholarly submissions:</p><ul><li><p>Original Research Articles</p></li><li><p>Review Articles</p></li><li><p>Technical Papers</p></li><li><p>Case Studies</p></li><li><p>Innovative Engineering Applications</p></li></ul><h2>Peer Review and Publication</h2><p>Submitted manuscripts are evaluated according to the journal\'s editorial and peer-review procedures. The editorial team considers the relevance, originality, technical quality, clarity, and contribution of each submission.</p><p>Publication decisions are made based on the applicable editorial evaluation process. Submission does not guarantee acceptance or publication.</p><h2>Who Can Submit?</h2><p>Researchers, faculty members, research scholars, postgraduate students, engineers, and industry professionals are welcome to submit relevant scholarly contributions.</p><h2>Submit Your Research</h2><p>Authors are encouraged to prepare manuscripts according to the journal\'s author guidelines and submit their research through the Article Submission section.</p><p>We welcome meaningful research contributions that support innovation and advancement in computing and engineering.</p><p><strong>International Journal of Advanced Computing and Engineering (IJACE)</strong><br>Published by S3 Publications</p>',NULL,NULL,'',1,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:15:03'),(2,1,NULL,'Aims and Scope',NULL,NULL,NULL,'aims-and-scope','page','<h1>Aims and Scope</h1><h2>Aim of the Journal</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) aims to provide an academic platform for researchers, academicians, engineers, research scholars, and industry professionals to share original research, innovative ideas, and technological advancements in computing and engineering.</p><p>The journal encourages high-quality scholarly contributions that address contemporary challenges, introduce new methodologies, and contribute to the development of science, technology, and engineering.</p><h2>Scope of the Journal</h2><p>IJACE welcomes original research articles, review papers, technical studies, and practical applications covering a broad range of computing and engineering disciplines.</p><h3>1. Computer Science and Information Technology</h3><ul><li><p>Software Engineering</p></li><li><p>Web and Mobile Application Development</p></li><li><p>Computer Networks</p></li><li><p>Database Management Systems</p></li><li><p>Distributed Computing</p></li><li><p>Information Systems</p></li></ul><h3>2. Artificial Intelligence and Intelligent Computing</h3><ul><li><p>Artificial Intelligence</p></li><li><p>Machine Learning</p></li><li><p>Deep Learning</p></li><li><p>Natural Language Processing</p></li><li><p>Computer Vision</p></li><li><p>Neural Networks</p></li><li><p>Generative AI</p></li></ul><h3>3. Data Science and Analytics</h3><ul><li><p>Big Data Analytics</p></li><li><p>Data Mining</p></li><li><p>Predictive Analytics</p></li><li><p>Statistical Computing</p></li><li><p>Business Intelligence</p></li><li><p>Data Visualization</p></li></ul><h3>4. Emerging Computing Technologies</h3><ul><li><p>Cloud Computing</p></li><li><p>Internet of Things (IoT)</p></li><li><p>Blockchain Technology</p></li><li><p>Edge Computing</p></li><li><p>Cybersecurity</p></li><li><p>High-Performance Computing</p></li></ul><h3>5. Electrical and Electronics Engineering</h3><ul><li><p>Power Electronics</p></li><li><p>Electrical Machines</p></li><li><p>Power Systems</p></li><li><p>VLSI Design</p></li><li><p>Embedded Systems</p></li><li><p>Digital Signal Processing</p></li><li><p>Communication Systems</p></li></ul><h3>6. Mechanical and Civil Engineering</h3><ul><li><p>Advanced Manufacturing</p></li><li><p>Robotics and Automation</p></li><li><p>Thermal Engineering</p></li><li><p>Structural Engineering</p></li><li><p>Construction Technology</p></li><li><p>Sustainable Engineering</p></li></ul><h3>7. Interdisciplinary Research</h3><ul><li><p>Smart Systems</p></li><li><p>Healthcare Technologies</p></li><li><p>Intelligent Automation</p></li><li><p>Renewable Energy Applications</p></li><li><p>Technology-Driven Industrial Solutions</p></li></ul><h2>Types of Manuscripts Accepted</h2><p>The journal welcomes:</p><ul><li><p>Original Research Articles</p></li><li><p>Review Papers</p></li><li><p>Technical Papers</p></li><li><p>Case Studies</p></li><li><p>Experimental Studies</p></li><li><p>Engineering Applications</p></li></ul><h2>Research Quality and Relevance</h2><p>All submitted manuscripts should demonstrate academic relevance, originality, technical clarity, and a meaningful contribution to their respective subject areas.</p><p>Submissions are considered according to the journal\'s editorial policies and applicable peer-review procedures.</p><h2>Our Objective</h2><p>IJACE seeks to encourage interdisciplinary collaboration, support research innovation, and promote the exchange of scientific and technological knowledge among the global academic and research community.</p>',NULL,NULL,'',2,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:16:00'),(3,1,NULL,'Editorial Board',NULL,NULL,NULL,'editorial-board','page','<h1>Editorial Board</h1><h2>About the Editorial Board</h2><p>The Editorial Board of the International Journal of Advanced Computing and Engineering (IJACE) supports the journal\'s academic direction, editorial quality, and publication standards.</p><p>The board brings together academic professionals and subject experts from computing, information technology, and engineering disciplines to support the development of a reliable scholarly publication platform.</p><h2>Editor-in-Chief</h2><p>The Editor-in-Chief provides overall academic and editorial leadership for the journal, oversees editorial decisions, and supports the implementation of publication policies.</p><p><strong>Responsibilities:</strong></p><ul><li><p>Providing academic and editorial direction.</p></li><li><p>Maintaining the journal\'s publication standards.</p></li><li><p>Supervising editorial activities.</p></li><li><p>Supporting fair and consistent manuscript evaluation.</p></li></ul><h2>Associate Editors</h2><p>Associate Editors assist in managing manuscripts within their respective subject areas and coordinate the editorial evaluation process.</p><p><strong>Responsibilities:</strong></p><ul><li><p>Assessing manuscript suitability.</p></li><li><p>Identifying appropriate reviewers.</p></li><li><p>Coordinating peer-review activities.</p></li><li><p>Providing recommendations to the Editor-in-Chief.</p></li></ul><h2>Editorial Board Members</h2><p>Editorial Board Members contribute subject expertise and support the journal\'s academic development.</p><p><strong>Responsibilities:</strong></p><ul><li><p>Advising on journal scope and academic standards.</p></li><li><p>Supporting manuscript evaluation when assigned.</p></li><li><p>Encouraging research quality and integrity.</p></li><li><p>Contributing to the journal\'s development.</p></li></ul><h2>Subject Expertise</h2><p>The editorial board covers research areas including:</p><ul><li><p>Computer Science and Information Technology</p></li><li><p>Artificial Intelligence and Machine Learning</p></li><li><p>Data Science and Big Data Analytics</p></li><li><p>Cloud Computing and Cybersecurity</p></li><li><p>Software Engineering</p></li><li><p>Internet of Things and Embedded Systems</p></li><li><p>Electrical and Electronics Engineering</p></li><li><p>Mechanical and Civil Engineering</p></li><li><p>Emerging Engineering Technologies</p></li></ul><h2>Editorial Independence</h2><p>Editorial decisions are expected to be based on academic merit, originality, relevance, research quality, and compliance with the journal\'s editorial policies.</p><p>Editorial responsibilities should be performed independently and transparently, with appropriate attention to potential conflicts of interest.</p><h2>Join Our Editorial Board</h2><p>Qualified academics, researchers, and professionals with relevant subject expertise and scholarly experience are welcome to express their interest in joining the IJACE Editorial Board.</p><p>Interested candidates may contact the publisher through the official contact channel or use the Join as Editor section of this journal.</p><h2>Contact</h2><p>For editorial-related enquiries, please contact the S3 Publications editorial team through the official contact details provided on this website.</p>',NULL,NULL,'',3,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:16:46'),(4,1,NULL,'Submit Article',NULL,NULL,NULL,'submit-article','link','',NULL,NULL,'http://localhost:5173/submit-article',4,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:17:41'),(5,1,NULL,'Archives',NULL,NULL,NULL,'archives','page','<h1>Journal Archives</h1><h2>Explore Our Published Research</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) provides access to its published research articles and journal issues through this archive section.</p><p>Readers, researchers, academicians, and students can explore previously published scholarly contributions across computing, information technology, and engineering disciplines.</p><h2>Browse Journal Issues</h2><p>The archive provides access to published articles organized by publication year, volume, and issue.</p><p>Each article record may include:</p><ul><li><p>Article title</p></li><li><p>Author information</p></li><li><p>Abstract</p></li><li><p>Keywords</p></li><li><p>Publication date</p></li><li><p>Volume and issue details</p></li><li><p>Page numbers</p></li><li><p>DOI, where assigned</p></li><li><p>Full-text PDF, where available</p></li></ul><h2>Access Published Articles</h2><p>Readers can select an available volume or issue to explore its published articles and access the corresponding article information.</p><h2>Publication Archive</h2><p>IJACE aims to maintain an organized and accessible record of its published scholarly contributions to support academic reading, research, and reference.</p><p><strong>Note:</strong> Only officially published articles and issues are displayed in the journal archive.</p>',NULL,NULL,'',5,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:20:55'),(6,1,NULL,'Join as Editor',NULL,NULL,NULL,'join-as-editor','page','<h1>Join as Editor</h1><h2>Become Part of Our Editorial Team</h2><p>The International Journal of Advanced Computing and Engineering (IJACE), published by S3 Publications, welcomes applications from qualified academicians, researchers, scientists, and industry professionals who are interested in contributing to scholarly publishing.</p><p>We invite individuals with relevant academic qualifications, research experience, and subject expertise to express their interest in joining our editorial team.</p><h2>Areas of Expertise</h2><p>We welcome applications from professionals working in:</p><ul><li><p>Computer Science and Information Technology</p></li><li><p>Artificial Intelligence and Machine Learning</p></li><li><p>Data Science and Analytics</p></li><li><p>Cloud Computing and Cybersecurity</p></li><li><p>Software Engineering</p></li><li><p>Internet of Things</p></li><li><p>Electrical and Electronics Engineering</p></li><li><p>Mechanical Engineering</p></li><li><p>Civil Engineering</p></li><li><p>Emerging Technologies</p></li></ul><h2>Eligibility and Qualifications</h2><p>Applicants are encouraged to have:</p><ul><li><p>Relevant postgraduate or doctoral qualifications.</p></li><li><p>Academic or professional experience in their subject area.</p></li><li><p>Research publications or scholarly contributions.</p></li><li><p>Knowledge of research ethics and publication standards.</p></li><li><p>Interest in academic reviewing and editorial activities.</p></li></ul><h2>Responsibilities</h2><p>Selected editorial members may be expected to:</p><ul><li><p>Support manuscript evaluation.</p></li><li><p>Provide subject-specific editorial recommendations.</p></li><li><p>Assist with reviewer identification.</p></li><li><p>Promote research quality and publication ethics.</p></li><li><p>Contribute to the academic development of the journal.</p></li></ul><h2>Application Process</h2><p>Interested candidates can submit their professional details through the Join as Editor application form.</p><p>Applicants may be asked to provide their academic profile, institutional affiliation, areas of expertise, and publication experience.</p><p>All applications will be reviewed by the appropriate editorial authority. Submission of an application does not guarantee appointment.</p><h2>Contact</h2><p>For further information, contact the S3 Publications editorial team through the official contact channel.</p>',NULL,NULL,'',6,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:21:20'),(7,1,NULL,'Author Guidelines',NULL,NULL,NULL,'author-guidelines','page','<h1>Author Guidelines</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) welcomes original scholarly contributions in computing, information technology, and engineering.</p><p>Authors are requested to follow these guidelines when preparing and submitting manuscripts.</p><h2>1. Manuscript Preparation</h2><p>Manuscripts should be prepared using clear academic language and an organized structure.</p><p>A research manuscript should generally contain:</p><ul><li><p>Title of the manuscript</p></li><li><p>Author names and affiliations</p></li><li><p>Corresponding author details</p></li><li><p>Abstract</p></li><li><p>Keywords</p></li><li><p>Introduction</p></li><li><p>Literature Review or Related Work</p></li><li><p>Research Methodology</p></li><li><p>Results and Discussion</p></li><li><p>Conclusion</p></li><li><p>References</p></li></ul><p>The exact structure may vary depending on the article type.</p><h2>2. Abstract and Keywords</h2><p>The abstract should briefly explain the research problem, objectives, methodology, major findings, and conclusion.</p><p>Authors should provide relevant keywords that accurately represent the subject of their manuscript.</p><h2>3. Figures and Tables</h2><p>All figures and tables should have appropriate numbering and descriptive captions.</p><p>Authors must ensure that submitted images, diagrams, and tables are clear and that permissions are obtained where required.</p><h2>4. References and Citations</h2><p>Authors should cite relevant academic sources and provide complete reference information.</p><p>References must be consistent throughout the manuscript and should accurately identify the original sources.</p><h2>5. Originality</h2><p>Submitted manuscripts must represent original scholarly work and must not contain plagiarized or improperly reused material.</p><p>Authors must disclose any relevant conflicts of interest.</p><h2>6. Authorship</h2><p>All listed authors should have made meaningful contributions to the research or manuscript preparation.</p><p>The corresponding author is responsible for communication with the journal during submission and editorial evaluation.</p><h2>7. Submission Requirements</h2><p>Authors should submit:</p><ul><li><p>Complete manuscript file.</p></li><li><p>Author and affiliation details.</p></li><li><p>Abstract and keywords.</p></li><li><p>Figures and supporting documents, where applicable.</p></li><li><p>Relevant declarations or permissions, where required.</p></li></ul><h2>8. Editorial Evaluation</h2><p>Submitted manuscripts are evaluated for relevance, completeness, originality, academic quality, and compliance with journal requirements.</p><p>Manuscripts may be returned for revision or rejected if they do not meet the applicable requirements.</p><h2>9. Publication</h2><p>Authors are responsible for reviewing the final manuscript information and responding to editorial queries before publication.</p><h2>Contact</h2><p>For submission-related assistance, contact the S3 Publications editorial team.</p>',NULL,NULL,'',7,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:21:41'),(8,1,NULL,'Reviewer Guidelines',NULL,NULL,NULL,'reviewer-guidelines','page','<h1>Reviewer Guidelines</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) recognizes the importance of responsible and constructive manuscript evaluation.</p><p>Reviewers play an important role in supporting academic quality, research integrity, and scholarly communication.</p><h2>1. Confidentiality</h2><p>Manuscripts received for evaluation must be treated as confidential documents.</p><p>Reviewers should not share, distribute, or use unpublished manuscript information for personal or professional advantage.</p><h2>2. Objectivity and Fairness</h2><p>Reviewers should provide impartial evaluations based on the quality and academic merit of the submitted work.</p><p>Personal opinions about authors should not influence the review.</p><h2>3. Evaluation Criteria</h2><p>Reviewers may consider the following aspects:</p><ul><li><p>Originality and research contribution.</p></li><li><p>Relevance to the journal\'s scope.</p></li><li><p>Clarity of research objectives.</p></li><li><p>Appropriateness of methodology.</p></li><li><p>Accuracy of results and interpretation.</p></li><li><p>Quality of references.</p></li><li><p>Organization and presentation.</p></li><li><p>Ethical considerations.</p></li></ul><h2>4. Constructive Feedback</h2><p>Review comments should be professional, specific, respectful, and useful.</p><p>Reviewers should explain identified concerns and provide recommendations that help authors improve their manuscripts.</p><h2>5. Conflicts of Interest</h2><p>Reviewers must disclose any personal, academic, financial, or professional relationships that could affect their impartiality.</p><p>If a significant conflict exists, reviewers should inform the editorial team.</p><h2>6. Research Ethics</h2><p>Reviewers should alert the editorial team to concerns involving plagiarism, duplicate publication, questionable research practices, or other possible ethical issues.</p><h2>7. Timely Review</h2><p>Reviewers should complete assigned evaluations within the agreed review period or notify the editorial team if additional time is required.</p><h2>8. Editorial Decisions</h2><p>Reviewers provide recommendations and comments to support editorial evaluation. Final publication decisions remain the responsibility of the authorized editorial authority.</p><h2>Acknowledgement</h2><p>IJACE appreciates the time, expertise, and professional contribution of reviewers who support responsible scholarly publishing.</p>',NULL,NULL,'',8,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:21:58'),(9,1,NULL,'Editor Guidelines',NULL,NULL,NULL,'editor-guidelines','page','<h1>Editor Guidelines</h1><h2>Introduction</h2><p>Editors of the International Journal of Advanced Computing and Engineering (IJACE) are responsible for supporting the academic quality, editorial consistency, and integrity of the journal.</p><p>Editorial activities should be conducted professionally, transparently, and independently.</p><h2>1. Manuscript Assessment</h2><p>Editors should initially assess submitted manuscripts based on:</p><ul><li><p>Relevance to the journal\'s scope.</p></li><li><p>Originality and academic contribution.</p></li><li><p>Research quality.</p></li><li><p>Completeness of submission.</p></li><li><p>Compliance with journal policies.</p></li></ul><h2>2. Reviewer Selection</h2><p>Editors should identify reviewers with relevant subject knowledge and research experience.</p><p>Potential conflicts of interest should be considered before assigning reviewers.</p><h2>3. Editorial Independence</h2><p>Editorial recommendations and decisions should be based on scholarly merit and applicable journal policies.</p><p>Commercial, personal, or unrelated external interests should not improperly influence editorial decisions.</p><h2>4. Confidentiality</h2><p>Editors must protect the confidentiality of submitted manuscripts, reviewer reports, author information, and editorial communications.</p><h2>5. Research Integrity</h2><p>Editors should appropriately investigate credible concerns involving plagiarism, duplicate submission, fabricated information, or other research misconduct.</p><h2>6. Communication with Authors</h2><p>Editorial communication should be clear, professional, and timely.</p><p>Authors should receive relevant information regarding revisions, editorial requirements, and manuscript decisions.</p><h2>7. Conflicts of Interest</h2><p>Editors must disclose relevant conflicts and arrange alternative editorial handling where necessary.</p><h2>8. Final Publication Decisions</h2><p>Publication decisions should consider the manuscript\'s academic quality, reviewer feedback where applicable, ethical compliance, and journal requirements.</p><h2>9. Continuous Improvement</h2><p>Editors are encouraged to support improvements in editorial processes, research standards, and publication quality.</p><h2>Commitment</h2><p>IJACE expects all editorial participants to maintain professional standards and contribute to trustworthy scholarly communication.</p>',NULL,NULL,'',9,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:22:28'),(10,1,NULL,'Ethical Principles and Publication Policy',NULL,NULL,NULL,'ethical-principles-and-publication-policy','page','<h1>Ethical Principles and Publication Policy</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) is committed to promoting responsible research practices and maintaining integrity throughout the scholarly publication process.</p><p>Authors, reviewers, editors, and the publisher are expected to follow appropriate ethical principles.</p><h2>1. Responsibilities of Authors</h2><p>Authors must:</p><ul><li><p>Submit original and genuine research.</p></li><li><p>Provide accurate research information.</p></li><li><p>Properly acknowledge sources and contributions.</p></li><li><p>Avoid plagiarism and duplicate submission.</p></li><li><p>Disclose relevant conflicts of interest.</p></li><li><p>Obtain necessary permissions and approvals.</p></li><li><p>Ensure that all listed authors meet authorship requirements.</p></li></ul><h2>2. Responsibilities of Editors</h2><p>Editors should:</p><ul><li><p>Evaluate manuscripts fairly.</p></li><li><p>Maintain editorial independence.</p></li><li><p>Protect confidential information.</p></li><li><p>Handle ethical concerns appropriately.</p></li><li><p>Disclose conflicts of interest.</p></li><li><p>Communicate editorial decisions professionally.</p></li></ul><h2>3. Responsibilities of Reviewers</h2><p>Reviewers should:</p><ul><li><p>Provide objective and constructive feedback.</p></li><li><p>Maintain manuscript confidentiality.</p></li><li><p>Identify potential ethical concerns.</p></li><li><p>Disclose conflicts of interest.</p></li><li><p>Complete reviews responsibly.</p></li></ul><h2>4. Originality and Duplicate Publication</h2><p>Manuscripts must represent original scholarly contributions.</p><p>Authors should not submit the same manuscript simultaneously to multiple journals unless permitted under clearly disclosed circumstances and applicable policies.</p><h2>5. Research Misconduct</h2><p>Concerns involving plagiarism, fabrication, falsification, authorship disputes, or inappropriate publication practices may be investigated.</p><p>Appropriate editorial action may be taken based on the findings.</p><h2>6. Conflicts of Interest</h2><p>Authors, reviewers, and editors should disclose relationships or interests that could influence their work or decisions.</p><h2>7. Corrections and Retractions</h2><p>Published articles containing significant errors or ethical concerns may be subject to corrections, expressions of concern, or retraction following appropriate evaluation.</p><h2>8. Human and Animal Research</h2><p>Research involving human participants or animals should comply with applicable ethical requirements and institutional approval procedures.</p><p>Authors should provide relevant ethical approval information where required.</p><h2>9. Fair Editorial Process</h2><p>Manuscripts should be evaluated based on their scholarly quality, relevance, originality, and compliance with journal requirements.</p><h2>10. Publisher Commitment</h2><p>S3 Publications supports responsible scholarly communication and expects all participants to respect the journal\'s ethical and publication standards.</p>',NULL,NULL,'',10,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:22:46'),(11,1,NULL,'Open Access Policy',NULL,NULL,NULL,'open-access-policy','page','<h1>Open Access Policy</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE), published by S3 Publications, supports the dissemination of scholarly research and academic knowledge.</p><p>This policy explains the journal\'s approach to access, distribution, and responsible use of published research.</p><h2>1. Access to Published Articles</h2><p>Readers may access published article information through the journal website.</p><p>The availability of full-text articles and downloadable files is determined by the publication and access arrangements applicable to each article.</p><h2>2. Research Visibility</h2><p>IJACE aims to make published scholarly contributions accessible to researchers, academicians, students, and professionals interested in computing and engineering.</p><h2>3. Author Rights</h2><p>Author rights, permitted distribution, and reuse conditions are governed by the applicable copyright and licensing terms associated with each published article.</p><h2>4. Article Distribution</h2><p>Readers and researchers should respect the applicable copyright, licensing, and attribution requirements when sharing or reusing published material.</p><h2>5. Copyright and Licensing</h2><p>Copyright ownership and reuse permissions are specified through the journal\'s applicable copyright and licensing arrangements.</p><h2>6. Policy Updates</h2><p>S3 Publications may review and update this policy to reflect changes in publishing practices and applicable requirements.</p><h2>Contact</h2><p>For questions regarding article access or reuse permissions, contact the S3 Publications editorial team.</p>',NULL,NULL,'',11,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:23:07'),(12,1,NULL,'Article Processing Charges',NULL,NULL,NULL,'article-processing-charges','page','<h1>Article Processing Charges</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) aims to maintain transparency regarding any fees associated with manuscript processing and publication.</p><p>Authors are encouraged to review the applicable fee information before submitting their manuscripts.</p><h2>1. Submission Charges</h2><p>Information regarding any manuscript submission charges, if applicable, should be confirmed through the official journal administration before submission.</p><h2>2. Article Processing Charges</h2><p>Any applicable article processing charges should be communicated clearly to authors by the authorized journal administration.</p><h2>3. Publication Charges</h2><p>Authors should receive relevant information about applicable publication-related fees before making payment.</p><h2>4. Payment Information</h2><p>Where fees apply, payment instructions and official payment details will be communicated through authorized S3 Publications channels.</p><p>Authors should avoid making payments to unofficial individuals or accounts.</p><h2>5. Fee Transparency</h2><p>Any applicable charges, payment terms, and related conditions should be communicated transparently.</p><h2>6. Enquiries</h2><p>For the latest information about submission and publication charges, authors should contact the S3 Publications administration through the official contact details.</p><p><strong>Important:</strong> Authors should confirm applicable charges directly with the publisher before submitting or making payments.</p>',NULL,NULL,'',12,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:23:26'),(13,1,NULL,'Indexing',NULL,NULL,NULL,'indexing','page','<h1>Indexing and Abstracting</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) recognizes the importance of research discoverability and academic visibility.</p><p>Indexing and abstracting services help readers, researchers, and academic professionals discover relevant scholarly publications.</p><h2>1. Research Discoverability</h2><p>IJACE aims to improve the visibility of its published research through appropriate online publication practices and accurate article metadata.</p><h2>2. Journal Information</h2><p>The journal maintains publication information such as:</p><ul><li><p>Journal title</p></li><li><p>ISSN information, where officially assigned</p></li><li><p>Publication frequency</p></li><li><p>Volume and issue details</p></li><li><p>Article titles</p></li><li><p>Author information</p></li><li><p>Abstracts and keywords</p></li><li><p>DOI information, where assigned</p></li></ul><h2>3. Indexing Information</h2><p>Information about indexing and abstracting services will be displayed only after the journal\'s inclusion has been officially confirmed.</p><h2>4. Indexing Applications</h2><p>The publisher may consider applying to suitable indexing and abstracting services in accordance with their eligibility criteria and application procedures.</p><h2>5. Verification</h2><p>Authors and readers are encouraged to verify indexing claims directly through the official websites of the respective indexing services.</p><h2>6. Updates</h2><p>Confirmed indexing information and relevant updates will be published on this page.</p><h2>Contact</h2><p>For indexing-related enquiries, contact S3 Publications through its official communication channels.</p>',NULL,NULL,'',13,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:23:58'),(14,1,NULL,'Plagiarism Policy',NULL,NULL,NULL,'plagiarism-policy','page','<h1>Plagiarism and Originality Policy</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) is committed to maintaining originality, academic honesty, and research integrity.</p><p>All manuscripts submitted to the journal must represent genuine scholarly work and appropriately acknowledge the contributions and ideas of other researchers.</p><h2>1. Definition of Plagiarism</h2><p>Plagiarism involves presenting another person\'s ideas, words, research findings, figures, or other intellectual contributions as one\'s own without appropriate acknowledgement.</p><p>It may include:</p><ul><li><p>Direct copying without proper citation.</p></li><li><p>Inadequate paraphrasing.</p></li><li><p>Reusing previously published content without appropriate disclosure.</p></li><li><p>Unacknowledged use of figures, tables, or illustrations.</p></li><li><p>Improper attribution of research contributions.</p></li></ul><h2>2. Author Responsibilities</h2><p>Authors are responsible for ensuring that their submissions:</p><ul><li><p>Contain original scholarly contributions.</p></li><li><p>Properly cite all relevant sources.</p></li><li><p>Acknowledge third-party material.</p></li><li><p>Obtain required permissions.</p></li><li><p>Disclose relevant previous publications.</p></li><li><p>Avoid duplicate or simultaneous submissions that violate journal requirements.</p></li></ul><h2>3. Plagiarism Screening</h2><p>Submitted manuscripts may be examined using appropriate similarity-checking methods or plagiarism detection tools as part of the editorial evaluation process.</p><p>Similarity results should be assessed in context rather than treated as the sole basis for an editorial decision.</p><h2>4. Editorial Evaluation</h2><p>The editorial team may examine suspected cases of plagiarism or inappropriate reuse of published material.</p><p>Authors may be requested to provide explanations, supporting documents, or revised manuscripts.</p><h2>5. Actions in Cases of Misconduct</h2><p>Depending on the nature and seriousness of the concern, possible actions may include:</p><ul><li><p>Requesting clarification from authors.</p></li><li><p>Returning the manuscript for correction.</p></li><li><p>Rejecting the submitted manuscript.</p></li><li><p>Issuing a correction to published material.</p></li><li><p>Retracting an affected publication where justified.</p></li><li><p>Restricting future submissions in serious cases.</p></li></ul><p>Any action should follow an appropriate evaluation process.</p><h2>6. Self-Plagiarism and Duplicate Publication</h2><p>Authors should disclose previously published or closely related work.</p><p>Reusing substantial portions of earlier publications without proper acknowledgement or justification may be considered inappropriate publication practice.</p><h2>7. Citation and Attribution</h2><p>All sources, research contributions, datasets, images, and other third-party materials must be acknowledged appropriately.</p><h2>8. Ethical Responsibility</h2><p>Authors, reviewers, and editors share responsibility for supporting originality and ethical scholarly communication.</p><h2>9. Reporting Concerns</h2><p>Readers and researchers who identify possible plagiarism or publication misconduct may contact the S3 Publications editorial team with relevant supporting information.</p><h2>Publisher Commitment</h2><p>S3 Publications is committed to addressing credible concerns about publication integrity and promoting responsible research practices.</p>',NULL,NULL,'',14,1,'published',1,'2026-12-22 08:52:35','2026-12-22 09:24:12');
/*!40000 ALTER TABLE `journal_menu_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `journal_pages`
--

DROP TABLE IF EXISTS `journal_pages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `journal_pages` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `journal_id` int(11) NOT NULL,
  `menu_item_id` int(11) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `content` longtext DEFAULT NULL,
  `meta_title` varchar(255) DEFAULT NULL,
  `meta_description` text DEFAULT NULL,
  `is_published` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_journal_page` (`journal_id`,`slug`),
  KEY `fk_jp_menu` (`menu_item_id`),
  CONSTRAINT `fk_jp_journal` FOREIGN KEY (`journal_id`) REFERENCES `journals` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_jp_menu` FOREIGN KEY (`menu_item_id`) REFERENCES `journal_menu_items` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `journal_pages`
--

LOCK TABLES `journal_pages` WRITE;
/*!40000 ALTER TABLE `journal_pages` DISABLE KEYS */;
INSERT INTO `journal_pages` VALUES (1,1,NULL,'Publication Ethics Updated','publication-ethics-updated','<p>Updated ethics content.</p>',NULL,NULL,1,'2026-12-22 09:06:18','2026-12-22 09:06:18'),(2,1,NULL,'IJACE Ethics','plagiarism-policy-test','<p>IJACE specific content</p>',NULL,NULL,1,'2026-12-22 09:12:08','2026-12-22 09:12:08'),(4,1,1,'Journal Home','journal-home','<h1>International Journal of Advanced Computing and Engineering (IJACE)</h1><h2>About the Journal</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) is an academic publication platform dedicated to sharing research findings, technical developments, and innovative ideas in computer science, information technology, and engineering disciplines.</p><p>The journal welcomes original research articles, review papers, and scholarly contributions that address current challenges and emerging developments in computing and engineering.</p><h2>Aim of the Journal</h2><p>The primary aim of IJACE is to encourage research, promote knowledge exchange, and provide an academic platform for researchers, academicians, professionals, and students to communicate their scientific and technical contributions.</p><h2>Scope of the Journal</h2><p>The journal welcomes research contributions in areas including:</p><ul><li><p>Artificial Intelligence and Machine Learning</p></li><li><p>Deep Learning and Neural Networks</p></li><li><p>Data Science and Big Data Analytics</p></li><li><p>Cloud Computing and Distributed Systems</p></li><li><p>Internet of Things (IoT)</p></li><li><p>Cybersecurity and Network Technologies</p></li><li><p>Software Engineering and Web Technologies</p></li><li><p>Computer Networks and Communication Systems</p></li><li><p>Robotics and Automation</p></li><li><p>Electrical and Electronics Engineering</p></li><li><p>Embedded Systems and VLSI Design</p></li><li><p>Advanced Engineering Technologies</p></li></ul><h2>Types of Contributions</h2><p>IJACE considers the following categories of scholarly submissions:</p><ul><li><p>Original Research Articles</p></li><li><p>Review Articles</p></li><li><p>Technical Papers</p></li><li><p>Case Studies</p></li><li><p>Innovative Engineering Applications</p></li></ul><h2>Peer Review and Publication</h2><p>Submitted manuscripts are evaluated according to the journal\'s editorial and peer-review procedures. The editorial team considers the relevance, originality, technical quality, clarity, and contribution of each submission.</p><p>Publication decisions are made based on the applicable editorial evaluation process. Submission does not guarantee acceptance or publication.</p><h2>Who Can Submit?</h2><p>Researchers, faculty members, research scholars, postgraduate students, engineers, and industry professionals are welcome to submit relevant scholarly contributions.</p><h2>Submit Your Research</h2><p>Authors are encouraged to prepare manuscripts according to the journal\'s author guidelines and submit their research through the Article Submission section.</p><p>We welcome meaningful research contributions that support innovation and advancement in computing and engineering.</p><p><strong>International Journal of Advanced Computing and Engineering (IJACE)</strong><br>Published by S3 Publications</p>',NULL,NULL,1,'2026-12-22 09:15:03','2026-12-22 09:15:03'),(5,1,2,'Aims and Scope','aims-and-scope','<h1>Aims and Scope</h1><h2>Aim of the Journal</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) aims to provide an academic platform for researchers, academicians, engineers, research scholars, and industry professionals to share original research, innovative ideas, and technological advancements in computing and engineering.</p><p>The journal encourages high-quality scholarly contributions that address contemporary challenges, introduce new methodologies, and contribute to the development of science, technology, and engineering.</p><h2>Scope of the Journal</h2><p>IJACE welcomes original research articles, review papers, technical studies, and practical applications covering a broad range of computing and engineering disciplines.</p><h3>1. Computer Science and Information Technology</h3><ul><li><p>Software Engineering</p></li><li><p>Web and Mobile Application Development</p></li><li><p>Computer Networks</p></li><li><p>Database Management Systems</p></li><li><p>Distributed Computing</p></li><li><p>Information Systems</p></li></ul><h3>2. Artificial Intelligence and Intelligent Computing</h3><ul><li><p>Artificial Intelligence</p></li><li><p>Machine Learning</p></li><li><p>Deep Learning</p></li><li><p>Natural Language Processing</p></li><li><p>Computer Vision</p></li><li><p>Neural Networks</p></li><li><p>Generative AI</p></li></ul><h3>3. Data Science and Analytics</h3><ul><li><p>Big Data Analytics</p></li><li><p>Data Mining</p></li><li><p>Predictive Analytics</p></li><li><p>Statistical Computing</p></li><li><p>Business Intelligence</p></li><li><p>Data Visualization</p></li></ul><h3>4. Emerging Computing Technologies</h3><ul><li><p>Cloud Computing</p></li><li><p>Internet of Things (IoT)</p></li><li><p>Blockchain Technology</p></li><li><p>Edge Computing</p></li><li><p>Cybersecurity</p></li><li><p>High-Performance Computing</p></li></ul><h3>5. Electrical and Electronics Engineering</h3><ul><li><p>Power Electronics</p></li><li><p>Electrical Machines</p></li><li><p>Power Systems</p></li><li><p>VLSI Design</p></li><li><p>Embedded Systems</p></li><li><p>Digital Signal Processing</p></li><li><p>Communication Systems</p></li></ul><h3>6. Mechanical and Civil Engineering</h3><ul><li><p>Advanced Manufacturing</p></li><li><p>Robotics and Automation</p></li><li><p>Thermal Engineering</p></li><li><p>Structural Engineering</p></li><li><p>Construction Technology</p></li><li><p>Sustainable Engineering</p></li></ul><h3>7. Interdisciplinary Research</h3><ul><li><p>Smart Systems</p></li><li><p>Healthcare Technologies</p></li><li><p>Intelligent Automation</p></li><li><p>Renewable Energy Applications</p></li><li><p>Technology-Driven Industrial Solutions</p></li></ul><h2>Types of Manuscripts Accepted</h2><p>The journal welcomes:</p><ul><li><p>Original Research Articles</p></li><li><p>Review Papers</p></li><li><p>Technical Papers</p></li><li><p>Case Studies</p></li><li><p>Experimental Studies</p></li><li><p>Engineering Applications</p></li></ul><h2>Research Quality and Relevance</h2><p>All submitted manuscripts should demonstrate academic relevance, originality, technical clarity, and a meaningful contribution to their respective subject areas.</p><p>Submissions are considered according to the journal\'s editorial policies and applicable peer-review procedures.</p><h2>Our Objective</h2><p>IJACE seeks to encourage interdisciplinary collaboration, support research innovation, and promote the exchange of scientific and technological knowledge among the global academic and research community.</p>',NULL,NULL,1,'2026-12-22 09:16:00','2026-12-22 09:16:00'),(6,1,3,'Editorial Board','editorial-board','<h1>Editorial Board</h1><h2>About the Editorial Board</h2><p>The Editorial Board of the International Journal of Advanced Computing and Engineering (IJACE) supports the journal\'s academic direction, editorial quality, and publication standards.</p><p>The board brings together academic professionals and subject experts from computing, information technology, and engineering disciplines to support the development of a reliable scholarly publication platform.</p><h2>Editor-in-Chief</h2><p>The Editor-in-Chief provides overall academic and editorial leadership for the journal, oversees editorial decisions, and supports the implementation of publication policies.</p><p><strong>Responsibilities:</strong></p><ul><li><p>Providing academic and editorial direction.</p></li><li><p>Maintaining the journal\'s publication standards.</p></li><li><p>Supervising editorial activities.</p></li><li><p>Supporting fair and consistent manuscript evaluation.</p></li></ul><h2>Associate Editors</h2><p>Associate Editors assist in managing manuscripts within their respective subject areas and coordinate the editorial evaluation process.</p><p><strong>Responsibilities:</strong></p><ul><li><p>Assessing manuscript suitability.</p></li><li><p>Identifying appropriate reviewers.</p></li><li><p>Coordinating peer-review activities.</p></li><li><p>Providing recommendations to the Editor-in-Chief.</p></li></ul><h2>Editorial Board Members</h2><p>Editorial Board Members contribute subject expertise and support the journal\'s academic development.</p><p><strong>Responsibilities:</strong></p><ul><li><p>Advising on journal scope and academic standards.</p></li><li><p>Supporting manuscript evaluation when assigned.</p></li><li><p>Encouraging research quality and integrity.</p></li><li><p>Contributing to the journal\'s development.</p></li></ul><h2>Subject Expertise</h2><p>The editorial board covers research areas including:</p><ul><li><p>Computer Science and Information Technology</p></li><li><p>Artificial Intelligence and Machine Learning</p></li><li><p>Data Science and Big Data Analytics</p></li><li><p>Cloud Computing and Cybersecurity</p></li><li><p>Software Engineering</p></li><li><p>Internet of Things and Embedded Systems</p></li><li><p>Electrical and Electronics Engineering</p></li><li><p>Mechanical and Civil Engineering</p></li><li><p>Emerging Engineering Technologies</p></li></ul><h2>Editorial Independence</h2><p>Editorial decisions are expected to be based on academic merit, originality, relevance, research quality, and compliance with the journal\'s editorial policies.</p><p>Editorial responsibilities should be performed independently and transparently, with appropriate attention to potential conflicts of interest.</p><h2>Join Our Editorial Board</h2><p>Qualified academics, researchers, and professionals with relevant subject expertise and scholarly experience are welcome to express their interest in joining the IJACE Editorial Board.</p><p>Interested candidates may contact the publisher through the official contact channel or use the Join as Editor section of this journal.</p><h2>Contact</h2><p>For editorial-related enquiries, please contact the S3 Publications editorial team through the official contact details provided on this website.</p>',NULL,NULL,1,'2026-12-22 09:16:46','2026-12-22 09:16:46'),(7,1,5,'Archives','archives','<h1>Journal Archives</h1><h2>Explore Our Published Research</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) provides access to its published research articles and journal issues through this archive section.</p><p>Readers, researchers, academicians, and students can explore previously published scholarly contributions across computing, information technology, and engineering disciplines.</p><h2>Browse Journal Issues</h2><p>The archive provides access to published articles organized by publication year, volume, and issue.</p><p>Each article record may include:</p><ul><li><p>Article title</p></li><li><p>Author information</p></li><li><p>Abstract</p></li><li><p>Keywords</p></li><li><p>Publication date</p></li><li><p>Volume and issue details</p></li><li><p>Page numbers</p></li><li><p>DOI, where assigned</p></li><li><p>Full-text PDF, where available</p></li></ul><h2>Access Published Articles</h2><p>Readers can select an available volume or issue to explore its published articles and access the corresponding article information.</p><h2>Publication Archive</h2><p>IJACE aims to maintain an organized and accessible record of its published scholarly contributions to support academic reading, research, and reference.</p><p><strong>Note:</strong> Only officially published articles and issues are displayed in the journal archive.</p>',NULL,NULL,1,'2026-12-22 09:20:55','2026-12-22 09:20:55'),(8,1,6,'Join as Editor','join-as-editor','<h1>Join as Editor</h1><h2>Become Part of Our Editorial Team</h2><p>The International Journal of Advanced Computing and Engineering (IJACE), published by S3 Publications, welcomes applications from qualified academicians, researchers, scientists, and industry professionals who are interested in contributing to scholarly publishing.</p><p>We invite individuals with relevant academic qualifications, research experience, and subject expertise to express their interest in joining our editorial team.</p><h2>Areas of Expertise</h2><p>We welcome applications from professionals working in:</p><ul><li><p>Computer Science and Information Technology</p></li><li><p>Artificial Intelligence and Machine Learning</p></li><li><p>Data Science and Analytics</p></li><li><p>Cloud Computing and Cybersecurity</p></li><li><p>Software Engineering</p></li><li><p>Internet of Things</p></li><li><p>Electrical and Electronics Engineering</p></li><li><p>Mechanical Engineering</p></li><li><p>Civil Engineering</p></li><li><p>Emerging Technologies</p></li></ul><h2>Eligibility and Qualifications</h2><p>Applicants are encouraged to have:</p><ul><li><p>Relevant postgraduate or doctoral qualifications.</p></li><li><p>Academic or professional experience in their subject area.</p></li><li><p>Research publications or scholarly contributions.</p></li><li><p>Knowledge of research ethics and publication standards.</p></li><li><p>Interest in academic reviewing and editorial activities.</p></li></ul><h2>Responsibilities</h2><p>Selected editorial members may be expected to:</p><ul><li><p>Support manuscript evaluation.</p></li><li><p>Provide subject-specific editorial recommendations.</p></li><li><p>Assist with reviewer identification.</p></li><li><p>Promote research quality and publication ethics.</p></li><li><p>Contribute to the academic development of the journal.</p></li></ul><h2>Application Process</h2><p>Interested candidates can submit their professional details through the Join as Editor application form.</p><p>Applicants may be asked to provide their academic profile, institutional affiliation, areas of expertise, and publication experience.</p><p>All applications will be reviewed by the appropriate editorial authority. Submission of an application does not guarantee appointment.</p><h2>Contact</h2><p>For further information, contact the S3 Publications editorial team through the official contact channel.</p>',NULL,NULL,1,'2026-12-22 09:21:20','2026-12-22 09:21:20'),(9,1,7,'Author Guidelines','author-guidelines','<h1>Author Guidelines</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) welcomes original scholarly contributions in computing, information technology, and engineering.</p><p>Authors are requested to follow these guidelines when preparing and submitting manuscripts.</p><h2>1. Manuscript Preparation</h2><p>Manuscripts should be prepared using clear academic language and an organized structure.</p><p>A research manuscript should generally contain:</p><ul><li><p>Title of the manuscript</p></li><li><p>Author names and affiliations</p></li><li><p>Corresponding author details</p></li><li><p>Abstract</p></li><li><p>Keywords</p></li><li><p>Introduction</p></li><li><p>Literature Review or Related Work</p></li><li><p>Research Methodology</p></li><li><p>Results and Discussion</p></li><li><p>Conclusion</p></li><li><p>References</p></li></ul><p>The exact structure may vary depending on the article type.</p><h2>2. Abstract and Keywords</h2><p>The abstract should briefly explain the research problem, objectives, methodology, major findings, and conclusion.</p><p>Authors should provide relevant keywords that accurately represent the subject of their manuscript.</p><h2>3. Figures and Tables</h2><p>All figures and tables should have appropriate numbering and descriptive captions.</p><p>Authors must ensure that submitted images, diagrams, and tables are clear and that permissions are obtained where required.</p><h2>4. References and Citations</h2><p>Authors should cite relevant academic sources and provide complete reference information.</p><p>References must be consistent throughout the manuscript and should accurately identify the original sources.</p><h2>5. Originality</h2><p>Submitted manuscripts must represent original scholarly work and must not contain plagiarized or improperly reused material.</p><p>Authors must disclose any relevant conflicts of interest.</p><h2>6. Authorship</h2><p>All listed authors should have made meaningful contributions to the research or manuscript preparation.</p><p>The corresponding author is responsible for communication with the journal during submission and editorial evaluation.</p><h2>7. Submission Requirements</h2><p>Authors should submit:</p><ul><li><p>Complete manuscript file.</p></li><li><p>Author and affiliation details.</p></li><li><p>Abstract and keywords.</p></li><li><p>Figures and supporting documents, where applicable.</p></li><li><p>Relevant declarations or permissions, where required.</p></li></ul><h2>8. Editorial Evaluation</h2><p>Submitted manuscripts are evaluated for relevance, completeness, originality, academic quality, and compliance with journal requirements.</p><p>Manuscripts may be returned for revision or rejected if they do not meet the applicable requirements.</p><h2>9. Publication</h2><p>Authors are responsible for reviewing the final manuscript information and responding to editorial queries before publication.</p><h2>Contact</h2><p>For submission-related assistance, contact the S3 Publications editorial team.</p>',NULL,NULL,1,'2026-12-22 09:21:41','2026-12-22 09:21:41'),(10,1,8,'Reviewer Guidelines','reviewer-guidelines','<h1>Reviewer Guidelines</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) recognizes the importance of responsible and constructive manuscript evaluation.</p><p>Reviewers play an important role in supporting academic quality, research integrity, and scholarly communication.</p><h2>1. Confidentiality</h2><p>Manuscripts received for evaluation must be treated as confidential documents.</p><p>Reviewers should not share, distribute, or use unpublished manuscript information for personal or professional advantage.</p><h2>2. Objectivity and Fairness</h2><p>Reviewers should provide impartial evaluations based on the quality and academic merit of the submitted work.</p><p>Personal opinions about authors should not influence the review.</p><h2>3. Evaluation Criteria</h2><p>Reviewers may consider the following aspects:</p><ul><li><p>Originality and research contribution.</p></li><li><p>Relevance to the journal\'s scope.</p></li><li><p>Clarity of research objectives.</p></li><li><p>Appropriateness of methodology.</p></li><li><p>Accuracy of results and interpretation.</p></li><li><p>Quality of references.</p></li><li><p>Organization and presentation.</p></li><li><p>Ethical considerations.</p></li></ul><h2>4. Constructive Feedback</h2><p>Review comments should be professional, specific, respectful, and useful.</p><p>Reviewers should explain identified concerns and provide recommendations that help authors improve their manuscripts.</p><h2>5. Conflicts of Interest</h2><p>Reviewers must disclose any personal, academic, financial, or professional relationships that could affect their impartiality.</p><p>If a significant conflict exists, reviewers should inform the editorial team.</p><h2>6. Research Ethics</h2><p>Reviewers should alert the editorial team to concerns involving plagiarism, duplicate publication, questionable research practices, or other possible ethical issues.</p><h2>7. Timely Review</h2><p>Reviewers should complete assigned evaluations within the agreed review period or notify the editorial team if additional time is required.</p><h2>8. Editorial Decisions</h2><p>Reviewers provide recommendations and comments to support editorial evaluation. Final publication decisions remain the responsibility of the authorized editorial authority.</p><h2>Acknowledgement</h2><p>IJACE appreciates the time, expertise, and professional contribution of reviewers who support responsible scholarly publishing.</p>',NULL,NULL,1,'2026-12-22 09:21:58','2026-12-22 09:21:58'),(11,1,9,'Editor Guidelines','editor-guidelines','<h1>Editor Guidelines</h1><h2>Introduction</h2><p>Editors of the International Journal of Advanced Computing and Engineering (IJACE) are responsible for supporting the academic quality, editorial consistency, and integrity of the journal.</p><p>Editorial activities should be conducted professionally, transparently, and independently.</p><h2>1. Manuscript Assessment</h2><p>Editors should initially assess submitted manuscripts based on:</p><ul><li><p>Relevance to the journal\'s scope.</p></li><li><p>Originality and academic contribution.</p></li><li><p>Research quality.</p></li><li><p>Completeness of submission.</p></li><li><p>Compliance with journal policies.</p></li></ul><h2>2. Reviewer Selection</h2><p>Editors should identify reviewers with relevant subject knowledge and research experience.</p><p>Potential conflicts of interest should be considered before assigning reviewers.</p><h2>3. Editorial Independence</h2><p>Editorial recommendations and decisions should be based on scholarly merit and applicable journal policies.</p><p>Commercial, personal, or unrelated external interests should not improperly influence editorial decisions.</p><h2>4. Confidentiality</h2><p>Editors must protect the confidentiality of submitted manuscripts, reviewer reports, author information, and editorial communications.</p><h2>5. Research Integrity</h2><p>Editors should appropriately investigate credible concerns involving plagiarism, duplicate submission, fabricated information, or other research misconduct.</p><h2>6. Communication with Authors</h2><p>Editorial communication should be clear, professional, and timely.</p><p>Authors should receive relevant information regarding revisions, editorial requirements, and manuscript decisions.</p><h2>7. Conflicts of Interest</h2><p>Editors must disclose relevant conflicts and arrange alternative editorial handling where necessary.</p><h2>8. Final Publication Decisions</h2><p>Publication decisions should consider the manuscript\'s academic quality, reviewer feedback where applicable, ethical compliance, and journal requirements.</p><h2>9. Continuous Improvement</h2><p>Editors are encouraged to support improvements in editorial processes, research standards, and publication quality.</p><h2>Commitment</h2><p>IJACE expects all editorial participants to maintain professional standards and contribute to trustworthy scholarly communication.</p>',NULL,NULL,1,'2026-12-22 09:22:28','2026-12-22 09:22:28'),(12,1,10,'Ethical Principles and Publication Policy','ethical-principles-and-publication-policy','<h1>Ethical Principles and Publication Policy</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) is committed to promoting responsible research practices and maintaining integrity throughout the scholarly publication process.</p><p>Authors, reviewers, editors, and the publisher are expected to follow appropriate ethical principles.</p><h2>1. Responsibilities of Authors</h2><p>Authors must:</p><ul><li><p>Submit original and genuine research.</p></li><li><p>Provide accurate research information.</p></li><li><p>Properly acknowledge sources and contributions.</p></li><li><p>Avoid plagiarism and duplicate submission.</p></li><li><p>Disclose relevant conflicts of interest.</p></li><li><p>Obtain necessary permissions and approvals.</p></li><li><p>Ensure that all listed authors meet authorship requirements.</p></li></ul><h2>2. Responsibilities of Editors</h2><p>Editors should:</p><ul><li><p>Evaluate manuscripts fairly.</p></li><li><p>Maintain editorial independence.</p></li><li><p>Protect confidential information.</p></li><li><p>Handle ethical concerns appropriately.</p></li><li><p>Disclose conflicts of interest.</p></li><li><p>Communicate editorial decisions professionally.</p></li></ul><h2>3. Responsibilities of Reviewers</h2><p>Reviewers should:</p><ul><li><p>Provide objective and constructive feedback.</p></li><li><p>Maintain manuscript confidentiality.</p></li><li><p>Identify potential ethical concerns.</p></li><li><p>Disclose conflicts of interest.</p></li><li><p>Complete reviews responsibly.</p></li></ul><h2>4. Originality and Duplicate Publication</h2><p>Manuscripts must represent original scholarly contributions.</p><p>Authors should not submit the same manuscript simultaneously to multiple journals unless permitted under clearly disclosed circumstances and applicable policies.</p><h2>5. Research Misconduct</h2><p>Concerns involving plagiarism, fabrication, falsification, authorship disputes, or inappropriate publication practices may be investigated.</p><p>Appropriate editorial action may be taken based on the findings.</p><h2>6. Conflicts of Interest</h2><p>Authors, reviewers, and editors should disclose relationships or interests that could influence their work or decisions.</p><h2>7. Corrections and Retractions</h2><p>Published articles containing significant errors or ethical concerns may be subject to corrections, expressions of concern, or retraction following appropriate evaluation.</p><h2>8. Human and Animal Research</h2><p>Research involving human participants or animals should comply with applicable ethical requirements and institutional approval procedures.</p><p>Authors should provide relevant ethical approval information where required.</p><h2>9. Fair Editorial Process</h2><p>Manuscripts should be evaluated based on their scholarly quality, relevance, originality, and compliance with journal requirements.</p><h2>10. Publisher Commitment</h2><p>S3 Publications supports responsible scholarly communication and expects all participants to respect the journal\'s ethical and publication standards.</p>',NULL,NULL,1,'2026-12-22 09:22:46','2026-12-22 09:22:46'),(13,1,11,'Open Access Policy','open-access-policy','<h1>Open Access Policy</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE), published by S3 Publications, supports the dissemination of scholarly research and academic knowledge.</p><p>This policy explains the journal\'s approach to access, distribution, and responsible use of published research.</p><h2>1. Access to Published Articles</h2><p>Readers may access published article information through the journal website.</p><p>The availability of full-text articles and downloadable files is determined by the publication and access arrangements applicable to each article.</p><h2>2. Research Visibility</h2><p>IJACE aims to make published scholarly contributions accessible to researchers, academicians, students, and professionals interested in computing and engineering.</p><h2>3. Author Rights</h2><p>Author rights, permitted distribution, and reuse conditions are governed by the applicable copyright and licensing terms associated with each published article.</p><h2>4. Article Distribution</h2><p>Readers and researchers should respect the applicable copyright, licensing, and attribution requirements when sharing or reusing published material.</p><h2>5. Copyright and Licensing</h2><p>Copyright ownership and reuse permissions are specified through the journal\'s applicable copyright and licensing arrangements.</p><h2>6. Policy Updates</h2><p>S3 Publications may review and update this policy to reflect changes in publishing practices and applicable requirements.</p><h2>Contact</h2><p>For questions regarding article access or reuse permissions, contact the S3 Publications editorial team.</p>',NULL,NULL,1,'2026-12-22 09:23:07','2026-12-22 09:23:07'),(14,1,12,'Article Processing Charges','article-processing-charges','<h1>Article Processing Charges</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) aims to maintain transparency regarding any fees associated with manuscript processing and publication.</p><p>Authors are encouraged to review the applicable fee information before submitting their manuscripts.</p><h2>1. Submission Charges</h2><p>Information regarding any manuscript submission charges, if applicable, should be confirmed through the official journal administration before submission.</p><h2>2. Article Processing Charges</h2><p>Any applicable article processing charges should be communicated clearly to authors by the authorized journal administration.</p><h2>3. Publication Charges</h2><p>Authors should receive relevant information about applicable publication-related fees before making payment.</p><h2>4. Payment Information</h2><p>Where fees apply, payment instructions and official payment details will be communicated through authorized S3 Publications channels.</p><p>Authors should avoid making payments to unofficial individuals or accounts.</p><h2>5. Fee Transparency</h2><p>Any applicable charges, payment terms, and related conditions should be communicated transparently.</p><h2>6. Enquiries</h2><p>For the latest information about submission and publication charges, authors should contact the S3 Publications administration through the official contact details.</p><p><strong>Important:</strong> Authors should confirm applicable charges directly with the publisher before submitting or making payments.</p>',NULL,NULL,1,'2026-12-22 09:23:26','2026-12-22 09:23:26'),(15,1,13,'Indexing','indexing','<h1>Indexing and Abstracting</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) recognizes the importance of research discoverability and academic visibility.</p><p>Indexing and abstracting services help readers, researchers, and academic professionals discover relevant scholarly publications.</p><h2>1. Research Discoverability</h2><p>IJACE aims to improve the visibility of its published research through appropriate online publication practices and accurate article metadata.</p><h2>2. Journal Information</h2><p>The journal maintains publication information such as:</p><ul><li><p>Journal title</p></li><li><p>ISSN information, where officially assigned</p></li><li><p>Publication frequency</p></li><li><p>Volume and issue details</p></li><li><p>Article titles</p></li><li><p>Author information</p></li><li><p>Abstracts and keywords</p></li><li><p>DOI information, where assigned</p></li></ul><h2>3. Indexing Information</h2><p>Information about indexing and abstracting services will be displayed only after the journal\'s inclusion has been officially confirmed.</p><h2>4. Indexing Applications</h2><p>The publisher may consider applying to suitable indexing and abstracting services in accordance with their eligibility criteria and application procedures.</p><h2>5. Verification</h2><p>Authors and readers are encouraged to verify indexing claims directly through the official websites of the respective indexing services.</p><h2>6. Updates</h2><p>Confirmed indexing information and relevant updates will be published on this page.</p><h2>Contact</h2><p>For indexing-related enquiries, contact S3 Publications through its official communication channels.</p>',NULL,NULL,1,'2026-12-22 09:23:58','2026-12-22 09:23:58'),(16,1,14,'Plagiarism Policy','plagiarism-policy','<h1>Plagiarism and Originality Policy</h1><h2>Introduction</h2><p>The International Journal of Advanced Computing and Engineering (IJACE) is committed to maintaining originality, academic honesty, and research integrity.</p><p>All manuscripts submitted to the journal must represent genuine scholarly work and appropriately acknowledge the contributions and ideas of other researchers.</p><h2>1. Definition of Plagiarism</h2><p>Plagiarism involves presenting another person\'s ideas, words, research findings, figures, or other intellectual contributions as one\'s own without appropriate acknowledgement.</p><p>It may include:</p><ul><li><p>Direct copying without proper citation.</p></li><li><p>Inadequate paraphrasing.</p></li><li><p>Reusing previously published content without appropriate disclosure.</p></li><li><p>Unacknowledged use of figures, tables, or illustrations.</p></li><li><p>Improper attribution of research contributions.</p></li></ul><h2>2. Author Responsibilities</h2><p>Authors are responsible for ensuring that their submissions:</p><ul><li><p>Contain original scholarly contributions.</p></li><li><p>Properly cite all relevant sources.</p></li><li><p>Acknowledge third-party material.</p></li><li><p>Obtain required permissions.</p></li><li><p>Disclose relevant previous publications.</p></li><li><p>Avoid duplicate or simultaneous submissions that violate journal requirements.</p></li></ul><h2>3. Plagiarism Screening</h2><p>Submitted manuscripts may be examined using appropriate similarity-checking methods or plagiarism detection tools as part of the editorial evaluation process.</p><p>Similarity results should be assessed in context rather than treated as the sole basis for an editorial decision.</p><h2>4. Editorial Evaluation</h2><p>The editorial team may examine suspected cases of plagiarism or inappropriate reuse of published material.</p><p>Authors may be requested to provide explanations, supporting documents, or revised manuscripts.</p><h2>5. Actions in Cases of Misconduct</h2><p>Depending on the nature and seriousness of the concern, possible actions may include:</p><ul><li><p>Requesting clarification from authors.</p></li><li><p>Returning the manuscript for correction.</p></li><li><p>Rejecting the submitted manuscript.</p></li><li><p>Issuing a correction to published material.</p></li><li><p>Retracting an affected publication where justified.</p></li><li><p>Restricting future submissions in serious cases.</p></li></ul><p>Any action should follow an appropriate evaluation process.</p><h2>6. Self-Plagiarism and Duplicate Publication</h2><p>Authors should disclose previously published or closely related work.</p><p>Reusing substantial portions of earlier publications without proper acknowledgement or justification may be considered inappropriate publication practice.</p><h2>7. Citation and Attribution</h2><p>All sources, research contributions, datasets, images, and other third-party materials must be acknowledged appropriately.</p><h2>8. Ethical Responsibility</h2><p>Authors, reviewers, and editors share responsibility for supporting originality and ethical scholarly communication.</p><h2>9. Reporting Concerns</h2><p>Readers and researchers who identify possible plagiarism or publication misconduct may contact the S3 Publications editorial team with relevant supporting information.</p><h2>Publisher Commitment</h2><p>S3 Publications is committed to addressing credible concerns about publication integrity and promoting responsible research practices.</p>',NULL,NULL,1,'2026-12-22 09:24:12','2026-12-22 09:24:12');
/*!40000 ALTER TABLE `journal_pages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `journal_settings`
--

DROP TABLE IF EXISTS `journal_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `journal_settings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `journal_id` int(11) NOT NULL,
  `meta_key` varchar(120) NOT NULL,
  `meta_value` longtext DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_journal_setting` (`journal_id`,`meta_key`),
  CONSTRAINT `fk_js_journal` FOREIGN KEY (`journal_id`) REFERENCES `journals` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `journal_settings`
--

LOCK TABLES `journal_settings` WRITE;
/*!40000 ALTER TABLE `journal_settings` DISABLE KEYS */;
/*!40000 ALTER TABLE `journal_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `journals`
--

DROP TABLE IF EXISTS `journals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `journals` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `issn_print` varchar(50) DEFAULT NULL,
  `issn_online` varchar(50) DEFAULT NULL,
  `short_description` text DEFAULT NULL,
  `description` longtext DEFAULT NULL,
  `cover_image` varchar(500) DEFAULT NULL,
  `subject_area` varchar(255) DEFAULT NULL,
  `publisher` varchar(255) DEFAULT 'S3 Publications',
  `language` varchar(80) DEFAULT 'English',
  `year_started` varchar(20) DEFAULT NULL,
  `publication_frequency` varchar(120) DEFAULT NULL,
  `publication_format` varchar(120) DEFAULT NULL,
  `review_process` varchar(255) DEFAULT NULL,
  `contact_email` varchar(190) DEFAULT NULL,
  `aims_scope` longtext DEFAULT NULL,
  `author_guidelines` longtext DEFAULT NULL,
  `reviewer_guidelines` longtext DEFAULT NULL,
  `editor_guidelines` longtext DEFAULT NULL,
  `publication_ethics` longtext DEFAULT NULL,
  `open_access_policy` longtext DEFAULT NULL,
  `plagiarism_policy` longtext DEFAULT NULL,
  `publication_charges` longtext DEFAULT NULL,
  `indexing_info` longtext DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `slug` (`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `journals`
--

LOCK TABLES `journals` WRITE;
/*!40000 ALTER TABLE `journals` DISABLE KEYS */;
INSERT INTO `journals` VALUES (1,'International Journal of Advanced Computing and Engineering (IJACE)','international-journal-advanced-computing-engineering','2456-7891 ','2456-789X ','An international academic journal dedicated to publishing original research articles, review papers, and innovative developments in computer science, information technology, artificial intelligence, and engineering.',NULL,'/uploads/images/1797929555604-b46abaf1.webp','Computer Science, Information Technology, Artificial Intelligence, Engineering','S3 Publications','English','2026','Quarterly','Online','Double-blind peer review','s3przwebdeveloper2026@gmail.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'2026-12-22 08:52:35','2026-12-22 08:52:35');
/*!40000 ALTER TABLE `journals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `media`
--

DROP TABLE IF EXISTS `media`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `media` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `file_name` varchar(255) NOT NULL,
  `file_path` varchar(500) NOT NULL,
  `file_type` varchar(60) DEFAULT NULL,
  `mime_type` varchar(120) DEFAULT NULL,
  `size_bytes` int(11) DEFAULT NULL,
  `alt_text` varchar(255) DEFAULT NULL,
  `uploaded_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_media_admin` (`uploaded_by`),
  CONSTRAINT `fk_media_admin` FOREIGN KEY (`uploaded_by`) REFERENCES `admins` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `media`
--

LOCK TABLES `media` WRITE;
/*!40000 ALTER TABLE `media` DISABLE KEYS */;
/*!40000 ALTER TABLE `media` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `navigation_menus`
--

DROP TABLE IF EXISTS `navigation_menus`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `navigation_menus` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `label` varchar(120) NOT NULL,
  `path` varchar(255) NOT NULL,
  `parent_id` int(11) DEFAULT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `open_in_new_tab` tinyint(1) NOT NULL DEFAULT 0,
  `location` varchar(30) NOT NULL DEFAULT 'header',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_nav_parent` (`parent_id`),
  CONSTRAINT `fk_nav_parent` FOREIGN KEY (`parent_id`) REFERENCES `navigation_menus` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `navigation_menus`
--

LOCK TABLES `navigation_menus` WRITE;
/*!40000 ALTER TABLE `navigation_menus` DISABLE KEYS */;
INSERT INTO `navigation_menus` VALUES (1,'HOME','/',NULL,1,1,0,'header','2026-12-22 08:36:33','2026-12-22 08:36:33'),(2,'JOURNALS','/journals',NULL,2,1,0,'header','2026-12-22 08:36:33','2026-12-22 08:36:33'),(3,'ARTICLE SUBMISSION','/submit-article',NULL,3,1,0,'header','2026-12-22 08:36:33','2026-12-22 08:36:33'),(4,'PUBLISHER POLICIES','/policies',NULL,4,1,0,'header','2026-12-22 08:36:33','2026-12-22 08:36:33'),(5,'JOIN AS EDITOR','/join-as-editor',NULL,5,1,0,'header','2026-12-22 08:36:33','2026-12-22 08:36:33'),(6,'CONTACT','/contact',NULL,6,1,0,'header','2026-12-22 08:36:33','2026-12-22 08:36:33');
/*!40000 ALTER TABLE `navigation_menus` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `permissions`
--

DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `permissions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `perm_key` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `perm_key` (`perm_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permissions`
--

LOCK TABLES `permissions` WRITE;
/*!40000 ALTER TABLE `permissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_policies`
--

DROP TABLE IF EXISTS `publisher_policies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `publisher_policies` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `journal_id` int(11) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `short_description` text DEFAULT NULL,
  `content` longtext DEFAULT NULL,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `is_published` tinyint(1) NOT NULL DEFAULT 1,
  `status` enum('draft','published') NOT NULL DEFAULT 'published',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_policy_slug` (`slug`),
  KEY `fk_policy_journal` (`journal_id`),
  CONSTRAINT `fk_policy_journal` FOREIGN KEY (`journal_id`) REFERENCES `journals` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_policies`
--

LOCK TABLES `publisher_policies` WRITE;
/*!40000 ALTER TABLE `publisher_policies` DISABLE KEYS */;
INSERT INTO `publisher_policies` VALUES (1,NULL,'Publisher Overview and Publishing Principles','publisher-overview-and-publishing-principles','The principles that guide S3 Publications in delivering responsible and transparent scholarly publishing.','\n        <p>S3 Publications is an academic publishing platform committed to supporting the responsible communication of scholarly work. Our publishing approach is built on transparency, editorial care, and respect for the research community.</p>\n        <h3>Our Core Principles</h3>\n        <ul>\n          <li><strong>Integrity:</strong> We promote honest reporting, fair evaluation, and accountable publishing decisions.</li>\n          <li><strong>Quality:</strong> We prioritize clear scholarship, careful editorial handling, and meaningful review.</li>\n          <li><strong>Transparency:</strong> We communicate policies, processes, and expectations in a clear and accessible manner.</li>\n          <li><strong>Respect:</strong> We value the contributions of authors, reviewers, editors, and readers across disciplines.</li>\n        </ul>\n        <p>These principles apply to all journals, editorial workflows, and publishing services managed under S3 Publications.</p>\n      ',1,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(2,NULL,'Editorial Policy','editorial-policy','How editorial decisions are made and how manuscripts are handled at S3 Publications.','\n        <p>S3 Publications follows an editorial process designed to evaluate submissions fairly and consistently. Editorial decisions are based on scholarly merit, relevance to the journal\'s scope, methodological soundness, and ethical compliance.</p>\n        <h3>Editorial Decision Process</h3>\n        <ol>\n          <li><strong>Initial Screening:</strong> Submissions are checked for completeness, scope, and basic quality requirements.</li>\n          <li><strong>Peer Evaluation:</strong> Manuscripts that pass screening are sent for expert review when appropriate.</li>\n          <li><strong>Editorial Assessment:</strong> Editors consider reviewer feedback and the manuscript\'s overall contribution.</li>\n          <li><strong>Final Decision:</strong> A decision is communicated to the corresponding author with clear next steps.</li>\n        </ol>\n        <p>Editors may request revisions, seek additional review, or decline submissions that do not meet the journal\'s standards.</p>\n      ',2,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(3,NULL,'Editorial Independence','editorial-independence','Our commitment to independent editorial decisions free from improper commercial or personal influence.','\n        <p>Editorial independence is central to the credibility of S3 Publications. Editorial decisions are made by editors and reviewers based on academic and ethical considerations, not on commercial pressure.</p>\n        <h3>Independence Safeguards</h3>\n        <ul>\n          <li>Editorial teams have authority over manuscript decisions within the journal\'s scope and policies.</li>\n          <li>Advertising, sponsorship, or business relationships do not determine acceptance or rejection.</li>\n          <li>Editors are expected to recuse themselves when a conflict of interest may affect judgment.</li>\n          <li>Concerns about undue influence can be reported to the publisher for review.</li>\n        </ul>\n      ',3,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(4,NULL,'Peer Review Policy','peer-review-policy','The standards used to evaluate manuscripts through a fair and constructive peer review process.','\n        <p>Peer review helps S3 Publications maintain the quality and reliability of published research. Reviewers are selected for subject expertise and are asked to provide objective, constructive feedback.</p>\n        <h3>Reviewer Expectations</h3>\n        <ul>\n          <li>Evaluate manuscripts confidentially and professionally.</li>\n          <li>Comment on originality, clarity, methods, evidence, and ethical considerations.</li>\n          <li>Declare any conflict of interest before accepting a review invitation.</li>\n          <li>Provide timely and respectful recommendations to the editorial team.</li>\n        </ul>\n        <p>The final publication decision rests with the journal editor, informed by reviewer reports and editorial assessment.</p>\n      ',4,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(5,NULL,'Advertising and Sponsorship Policy','advertising-and-sponsorship-policy','Rules for separating advertising or sponsorship from editorial decision-making.','\n        <p>S3 Publications may accept advertising or sponsorship where appropriate, but such arrangements must never compromise editorial integrity.</p>\n        <h3>Advertising Standards</h3>\n        <ul>\n          <li>Advertisements must be clearly distinguishable from editorial content.</li>\n          <li>Advertisers and sponsors have no control over editorial decisions or peer review outcomes.</li>\n          <li>Content that is misleading, harmful, or inconsistent with academic publishing values may be refused.</li>\n          <li>Sponsored materials, when present, will be labeled transparently.</li>\n        </ul>\n      ',5,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(6,NULL,'Marketing and Communication Policy','marketing-and-communication-policy','How S3 Publications communicates about journals, articles, and publishing services.','\n        <p>S3 Publications communicates with authors, reviewers, editors, and readers in a professional and accurate manner. Marketing and service messages must reflect the actual nature of our journals and publishing processes.</p>\n        <h3>Communication Commitments</h3>\n        <ul>\n          <li>We avoid misleading claims about indexing, impact, acceptance, or publication timelines.</li>\n          <li>Calls for papers and announcements must be clear, relevant, and factual.</li>\n          <li>We respect communication preferences and applicable privacy requirements.</li>\n          <li>Official communication channels should be used for submission and policy-related matters.</li>\n        </ul>\n      ',6,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(7,NULL,'Commercial Independence','commercial-independence','How S3 Publications maintains separation between business activities and scholarly decisions.','\n        <p>Business operations support the sustainability of publishing services, but they do not override scholarly judgment. S3 Publications maintains a clear separation between commercial activities and editorial evaluation.</p>\n        <p>Fees, partnerships, or service arrangements do not guarantee manuscript acceptance. All submissions are assessed on their academic quality, ethical compliance, and suitability for the journal.</p>\n      ',7,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(8,NULL,'Research Ethics Policy','research-ethics-policy','Expectations for ethical research conduct and responsible publication practices.','\n        <p>S3 Publications expects all submitted work to follow recognized standards of research integrity. Authors, editors, and reviewers share responsibility for maintaining ethical publishing practices.</p>\n        <h3>Ethical Expectations</h3>\n        <ul>\n          <li>Research should be conducted responsibly and reported accurately.</li>\n          <li>Data, methods, and sources must be presented honestly.</li>\n          <li>Appropriate approvals should be obtained for studies involving humans, animals, or sensitive data where required.</li>\n          <li>Authorship should reflect meaningful scholarly contribution.</li>\n        </ul>\n        <p>Suspected ethics concerns may be reviewed and addressed according to the seriousness of the issue.</p>\n      ',8,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(9,NULL,'Informed Consent Policy','informed-consent-policy','Requirements for consent, privacy, and respectful treatment of research participants.','\n        <p>When research involves human participants, authors should ensure that appropriate informed consent has been obtained in line with applicable ethical standards and institutional requirements.</p>\n        <h3>Consent and Privacy</h3>\n        <ul>\n          <li>Participants should be informed about the purpose and use of the research where applicable.</li>\n          <li>Personal or identifying information should be protected and published only when necessary and lawful.</li>\n          <li>Written permission may be required for identifiable images, case details, or personal data.</li>\n          <li>Editors may request evidence of consent or ethics approval during review.</li>\n        </ul>\n      ',9,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(10,NULL,'Corrections, Retractions and Expressions of Concern','corrections-retractions-and-expressions-of-concern','How S3 Publications addresses post-publication errors and serious concerns.','\n        <p>S3 Publications takes post-publication concerns seriously. When errors or ethical issues are identified, we aim to respond promptly, fairly, and transparently.</p>\n        <h3>Post-Publication Actions</h3>\n        <ul>\n          <li><strong>Corrections:</strong> Issued for honest errors that affect clarity but do not invalidate the work.</li>\n          <li><strong>Expressions of Concern:</strong> May be used when a serious issue is under investigation.</li>\n          <li><strong>Retractions:</strong> May be issued when findings are unreliable or publication ethics were seriously breached.</li>\n        </ul>\n        <p>Decisions are based on available evidence and may involve authors, editors, institutions, or other relevant parties.</p>\n      ',10,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(11,NULL,'Conflict of Interest Policy','conflict-of-interest-policy','Disclosure and management of financial, personal, or professional conflicts.','\n        <p>Conflicts of interest can affect, or appear to affect, judgment in research and publication. S3 Publications requires relevant conflicts to be disclosed and managed appropriately.</p>\n        <h3>Who Must Disclose</h3>\n        <ul>\n          <li><strong>Authors:</strong> Disclose financial, institutional, or personal relationships related to the work.</li>\n          <li><strong>Reviewers:</strong> Decline reviews when conflicts may compromise objectivity.</li>\n          <li><strong>Editors:</strong> Step aside from handling manuscripts where a conflict exists.</li>\n        </ul>\n        <p>Disclosure does not automatically prevent publication, but undisclosed conflicts may lead to editorial action.</p>\n      ',11,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(12,NULL,'Plagiarism and Research Misconduct Policy','plagiarism-and-research-misconduct-policy','Our approach to plagiarism, data fabrication, falsification, and other misconduct.','\n        <p>S3 Publications does not tolerate plagiarism or research misconduct. Submitted manuscripts should be original and properly acknowledge the work and ideas of others.</p>\n        <h3>Examples of Misconduct</h3>\n        <ul>\n          <li>Plagiarism, including unattributed copying of text, ideas, images, or data.</li>\n          <li>Fabrication or falsification of data, results, or citations.</li>\n          <li>Duplicate submission or redundant publication without proper disclosure.</li>\n          <li>Misrepresentation of authorship or research contributions.</li>\n        </ul>\n        <p>When concerns arise, the editorial team may investigate and take appropriate action, including rejection, correction, or retraction.</p>\n      ',12,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(13,NULL,'Open Access Policy','open-access-policy','How S3 Publications supports access to scholarly research and responsible sharing.','\n        <p>S3 Publications supports the broad dissemination of scholarly knowledge. Where journals operate under open access models, published content is made available in accordance with the journal\'s stated access and licensing terms.</p>\n        <h3>Open Access Commitments</h3>\n        <ul>\n          <li>Clear communication of access terms for readers and authors.</li>\n          <li>Transparent licensing information on published articles.</li>\n          <li>Support for responsible sharing and citation of scholarly work.</li>\n          <li>Alignment with journal-specific publishing and archiving practices.</li>\n        </ul>\n      ',13,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(14,NULL,'Copyright and Licensing Policy','copyright-and-licensing-policy','Information about copyright ownership, author rights, and licensing terms.','\n        <p>Copyright and licensing terms are communicated to authors during submission and publication. S3 Publications aims to make rights and reuse conditions clear for authors and readers.</p>\n        <h3>Copyright Practices</h3>\n        <ul>\n          <li>Authors should confirm they hold the rights to submit the work and any third-party material included.</li>\n          <li>Licensing terms, when applicable, will be displayed on the published article or journal pages.</li>\n          <li>Reuse permissions depend on the applicable license and copyright notice.</li>\n          <li>Requests related to permissions can be directed to the publisher contact details.</li>\n        </ul>\n      ',14,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(15,NULL,'Complaints and Appeals Policy','complaints-and-appeals-policy','How to raise concerns or appeal editorial decisions in a fair and respectful manner.','\n        <p>S3 Publications welcomes feedback and takes complaints seriously. We aim to handle concerns fairly, confidentially where appropriate, and within a reasonable timeframe.</p>\n        <h3>Submitting a Complaint or Appeal</h3>\n        <ol>\n          <li>Provide clear details, relevant references (such as manuscript ID or article title), and supporting information.</li>\n          <li>Send the concern through the official contact channel listed on this page.</li>\n          <li>The publisher or editorial office will acknowledge and review the matter.</li>\n          <li>A response or outcome will be communicated after appropriate assessment.</li>\n        </ol>\n        <p>Appeals against editorial decisions should be based on clear scholarly or procedural grounds.</p>\n      ',15,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(16,NULL,'Reviewer Confidentiality Policy','reviewer-confidentiality-policy','Expectations for confidentiality and responsible handling of manuscripts under review.','\n        <p>Manuscripts received for review are confidential documents. Reviewers and editors must handle submission materials responsibly and use them only for evaluation purposes.</p>\n        <h3>Confidentiality Requirements</h3>\n        <ul>\n          <li>Do not share manuscripts or review details with unauthorized persons.</li>\n          <li>Do not use unpublished material for personal or professional advantage.</li>\n          <li>Maintain discretion regarding reviewer identities where the review model requires it.</li>\n          <li>Report potential conflicts or confidentiality concerns to the editor promptly.</li>\n        </ul>\n      ',16,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(17,NULL,'Data Protection and Privacy Policy','data-protection-and-privacy-policy','How personal information is collected, used, and protected by S3 Publications.','\n        <p>S3 Publications respects the privacy of authors, reviewers, editors, and website users. Personal information is handled for legitimate publishing and communication purposes.</p>\n        <h3>Privacy Practices</h3>\n        <ul>\n          <li>We collect information needed for submissions, editorial communication, enquiries, and website operations.</li>\n          <li>We do not sell personal data to third parties.</li>\n          <li>Access to personal information is limited to authorized personnel and service needs.</li>\n          <li>Reasonable technical and administrative measures are used to protect stored data.</li>\n        </ul>\n        <p>For privacy-related requests or questions, please contact the publisher using the details provided below.</p>\n      ',17,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50'),(18,NULL,'Publisher Information and Contact Details','publisher-information-and-contact-details','Official publisher information and channels for policy-related communication.','\n        <p>For questions about publisher policies, editorial practices, or publication ethics, please contact S3 Publications through the official channels below.</p>\n        <h3>Contact Information</h3>\n        <ul>\n          <li><strong>Publisher:</strong> S3 Publications</li>\n          <li><strong>Email:</strong> info@s3publications.com</li>\n          <li><strong>Website:</strong> https://www.s3publications.com</li>\n          <li><strong>Address:</strong> S3 Publications, Academic Publishing House, City, Country</li>\n        </ul>\n        <p>We aim to respond to legitimate enquiries in a timely and professional manner.</p>\n      ',18,1,'published','2026-12-22 08:35:50','2026-12-22 08:35:50');
/*!40000 ALTER TABLE `publisher_policies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_policy_captcha_challenges`
--

DROP TABLE IF EXISTS `publisher_policy_captcha_challenges`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `publisher_policy_captcha_challenges` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `challenge_id` varchar(64) NOT NULL,
  `answer_hash` varchar(255) NOT NULL,
  `challenge_type` varchar(30) NOT NULL DEFAULT 'math',
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `attempts` int(11) NOT NULL DEFAULT 0,
  `max_attempts` int(11) NOT NULL DEFAULT 5,
  `ip_address` varchar(80) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `challenge_id` (`challenge_id`),
  KEY `idx_ppcc_expires` (`expires_at`),
  KEY `idx_ppcc_ip` (`ip_address`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_policy_captcha_challenges`
--

LOCK TABLES `publisher_policy_captcha_challenges` WRITE;
/*!40000 ALTER TABLE `publisher_policy_captcha_challenges` DISABLE KEYS */;
INSERT INTO `publisher_policy_captcha_challenges` VALUES (1,'6970b8784f471c70edfa777e0108421f','e5e6c7d47160ba0eb88bc730e921d520b0bc3130d5da9aea09b3962850cf422f','math','2026-12-22 14:11:46',NULL,0,5,'::1','2026-12-22 08:36:46'),(2,'70e4f5902ed690eca12ba0bc1b935403','b032a49fcd53f500ed94d948d4a30e93a41449a63a45b3e736153a9adf793784','math','2026-12-22 14:11:57',NULL,0,5,'::1','2026-12-22 08:36:57'),(3,'b5beda1b5f02ad2b21a354b0d4fc7c66','44ddf3878e71ad886e51191de35a3f8f2cb1878c1228293d6e06b460596cc772','math','2026-12-22 14:13:12',NULL,0,5,'::1','2026-12-22 08:38:12'),(4,'187069594d14a8a560cdc5ff724f3b70','f7553fe2f6201e5708b78a5d8a7d06f00cb669ed0561963f45408980c4045a1f','math','2026-12-22 14:14:17',NULL,0,5,'::1','2026-12-22 08:39:17'),(5,'341f16dc49e4e92ea8da8f064832e0b8','26936bcc4b7875fdc1d647150bebb1dd2ac2f190097931d1d00d7d17d70c67af','math','2026-12-22 14:14:30',NULL,0,5,'::1','2026-12-22 08:39:30'),(6,'9b5f0181787a729edd88fe29679bb9a0','b36917fae8b9113cbf52590b3fadc465ec05bd9b76eb3d61b7902c95aa5d31cd','math','2026-12-22 14:14:39','2026-12-22 14:09:39',0,5,'::1','2026-12-22 08:39:39'),(7,'7cabe4484ead74fd81b8d16ffd8287ae','c05ceea4cc0d74c02cbd25d7eee5af5b00d83b32993a798966c55f0c6ad144e5','math','2026-12-22 14:16:38',NULL,0,5,'::1','2026-12-22 08:41:38'),(8,'0176005c28d0c9d268dbbc0ad9578123','81ccd82b1907232b3c54d58c862572e85917968ec9d663bc70c00377c931cfcf','math','2026-12-22 14:17:05',NULL,0,5,'::1','2026-12-22 08:42:05'),(9,'b3c13b3c6875b3abf6620f059e234eb2','e1adc9e245439616ebdf0929cfb322cb8a0cc1b313c4f160f6e8e2c1f16eee6b','math','2026-12-22 14:17:06',NULL,0,5,'::1','2026-12-22 08:42:06'),(10,'0917767dc98cca023396cf26d7b49e72','195db229aa3cfe019c817d499ec221b05414d5c86c4eadcaf6362fbb418ea433','math','2026-12-22 14:17:06',NULL,0,5,'::1','2026-12-22 08:42:06'),(11,'4e6df438f043abdc8e9338acaee19593','c6176c775c782a383a00ff085926da68cffc49f4f644f93c1441b8309100c72c','math','2026-12-22 14:18:41',NULL,0,5,'::1','2026-12-22 08:43:41'),(12,'c50a96279f2279f704c529d70a7ca250','6212576a28626614f582fd8e0322e65b59b376558c69cc2a0cce2f0032817b79','math','2026-12-22 15:01:56',NULL,0,5,'::1','2026-12-22 09:26:56');
/*!40000 ALTER TABLE `publisher_policy_captcha_challenges` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_policy_captcha_settings`
--

DROP TABLE IF EXISTS `publisher_policy_captcha_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `publisher_policy_captcha_settings` (
  `id` int(11) NOT NULL,
  `enabled` tinyint(1) NOT NULL DEFAULT 1,
  `captcha_type` varchar(30) NOT NULL DEFAULT 'math',
  `expiry_seconds` int(11) NOT NULL DEFAULT 300,
  `refresh_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `max_attempts` int(11) NOT NULL DEFAULT 5,
  `rate_limit_window_seconds` int(11) NOT NULL DEFAULT 600,
  `rate_limit_max` int(11) NOT NULL DEFAULT 20,
  `enable_for_enquiry` tinyint(1) NOT NULL DEFAULT 1,
  `accessibility_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `form_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `instruction_text` varchar(255) DEFAULT NULL,
  `success_message` varchar(255) DEFAULT NULL,
  `error_message` varchar(255) DEFAULT NULL,
  `expired_message` varchar(255) DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_policy_captcha_settings`
--

LOCK TABLES `publisher_policy_captcha_settings` WRITE;
/*!40000 ALTER TABLE `publisher_policy_captcha_settings` DISABLE KEYS */;
INSERT INTO `publisher_policy_captcha_settings` VALUES (1,1,'math',300,1,5,600,20,1,1,1,'Please solve the verification challenge before submitting the form.','Verification successful.','The verification answer is incorrect. Please try again.','The verification challenge has expired. Please refresh and try again.','2026-12-22 08:35:50');
/*!40000 ALTER TABLE `publisher_policy_captcha_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_policy_enquiries`
--

DROP TABLE IF EXISTS `publisher_policy_enquiries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `publisher_policy_enquiries` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(180) DEFAULT NULL,
  `email` varchar(190) DEFAULT NULL,
  `subject` varchar(255) DEFAULT NULL,
  `message` text DEFAULT NULL,
  `form_data_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`form_data_json`)),
  `status` enum('New','Read','Replied','Closed') NOT NULL DEFAULT 'New',
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `admin_notes` text DEFAULT NULL,
  `ip_address` varchar(80) DEFAULT NULL,
  `user_agent` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_ppe_status` (`status`),
  KEY `idx_ppe_created` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_policy_enquiries`
--

LOCK TABLES `publisher_policy_enquiries` WRITE;
/*!40000 ALTER TABLE `publisher_policy_enquiries` DISABLE KEYS */;
/*!40000 ALTER TABLE `publisher_policy_enquiries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_policy_form_fields`
--

DROP TABLE IF EXISTS `publisher_policy_form_fields`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `publisher_policy_form_fields` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `field_key` varchar(80) NOT NULL,
  `label` varchar(180) NOT NULL,
  `placeholder` varchar(255) DEFAULT NULL,
  `field_type` enum('text','email','textarea','dropdown') NOT NULL DEFAULT 'text',
  `options_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`options_json`)),
  `required` tinyint(1) NOT NULL DEFAULT 0,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `is_system` tinyint(1) NOT NULL DEFAULT 0,
  `width` varchar(20) NOT NULL DEFAULT 'full',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_ppff_key` (`field_key`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_policy_form_fields`
--

LOCK TABLES `publisher_policy_form_fields` WRITE;
/*!40000 ALTER TABLE `publisher_policy_form_fields` DISABLE KEYS */;
INSERT INTO `publisher_policy_form_fields` VALUES (1,'full_name','Full Name','Enter your full name','text',NULL,1,1,1,1,'half','2026-12-22 08:35:50','2026-12-22 08:35:50'),(2,'email','Email Address','Enter your email address','email',NULL,1,2,1,1,'half','2026-12-22 08:35:50','2026-12-22 08:35:50'),(3,'subject','Subject','Enter the subject of your enquiry','text',NULL,1,3,1,1,'full','2026-12-22 08:35:50','2026-12-22 08:35:50'),(4,'message','Message','Write your enquiry here','textarea',NULL,1,4,1,1,'full','2026-12-22 08:35:50','2026-12-22 08:35:50');
/*!40000 ALTER TABLE `publisher_policy_form_fields` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_policy_form_settings`
--

DROP TABLE IF EXISTS `publisher_policy_form_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `publisher_policy_form_settings` (
  `id` int(11) NOT NULL,
  `enabled` tinyint(1) NOT NULL DEFAULT 1,
  `heading` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `submit_text` varchar(120) DEFAULT NULL,
  `success_message` varchar(255) DEFAULT NULL,
  `error_message` varchar(255) DEFAULT NULL,
  `notification_email` varchar(190) DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_policy_form_settings`
--

LOCK TABLES `publisher_policy_form_settings` WRITE;
/*!40000 ALTER TABLE `publisher_policy_form_settings` DISABLE KEYS */;
INSERT INTO `publisher_policy_form_settings` VALUES (1,1,'Publisher Policy Enquiry','If you have a question about our publishing policies, ethics procedures, or editorial practices, please send us a message using the form below.','Submit Enquiry','Thank you. Your enquiry has been received and our team will respond as soon as possible.','We could not submit your enquiry at this time. Please review your details and try again.','info@s3publications.com','2026-12-22 08:35:50');
/*!40000 ALTER TABLE `publisher_policy_form_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `publisher_policy_settings`
--

DROP TABLE IF EXISTS `publisher_policy_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `publisher_policy_settings` (
  `id` int(11) NOT NULL,
  `page_title` varchar(255) NOT NULL DEFAULT 'Publisher Policies',
  `page_subtitle` varchar(255) DEFAULT NULL,
  `intro_heading` varchar(255) DEFAULT NULL,
  `intro_description` text DEFAULT NULL,
  `seo_title` varchar(255) DEFAULT NULL,
  `seo_description` text DEFAULT NULL,
  `page_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `publisher_name` varchar(255) DEFAULT NULL,
  `publisher_address` text DEFAULT NULL,
  `contact_email` varchar(190) DEFAULT NULL,
  `website_url` varchar(500) DEFAULT NULL,
  `footer_info` text DEFAULT NULL,
  `last_updated_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `publisher_policy_settings`
--

LOCK TABLES `publisher_policy_settings` WRITE;
/*!40000 ALTER TABLE `publisher_policy_settings` DISABLE KEYS */;
INSERT INTO `publisher_policy_settings` VALUES (1,'Publisher Policies','Our Commitment to Transparent and Ethical Scholarly Publishing','Publishing with Integrity, Clarity, and Responsibility','S3 Publications is dedicated to maintaining trustworthy publishing practices that support authors, reviewers, editors, and readers. The policies below explain how we manage editorial decisions, ethics, openness, and communication across our journals.','Publisher Policies | S3 Publications','Read the publisher policies of S3 Publications, including editorial standards, peer review, ethics, open access, copyright, privacy, and complaints procedures.',1,'S3 Publications','S3 Publications, Academic Publishing House, City, Country','info@s3publications.com','https://www.s3publications.com','S3 Publications is committed to responsible scholarly publishing and welcomes policy-related questions through the contact details provided on this page.','2026-12-22 14:05:50','2026-12-22 08:35:50','2026-12-22 08:35:50');
/*!40000 ALTER TABLE `publisher_policy_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `review_assignments`
--

DROP TABLE IF EXISTS `review_assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `review_assignments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `submission_id` int(11) NOT NULL,
  `reviewer_id` int(11) NOT NULL,
  `status` enum('Assigned','In Progress','Completed','Declined') NOT NULL DEFAULT 'Assigned',
  `assigned_date` date DEFAULT NULL,
  `due_date` date DEFAULT NULL,
  `decision` varchar(80) DEFAULT NULL,
  `comments_to_editor` text DEFAULT NULL,
  `comments_to_author` text DEFAULT NULL,
  `completed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_ra_submission` (`submission_id`),
  KEY `fk_ra_reviewer` (`reviewer_id`),
  CONSTRAINT `fk_ra_reviewer` FOREIGN KEY (`reviewer_id`) REFERENCES `reviewers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ra_submission` FOREIGN KEY (`submission_id`) REFERENCES `article_submissions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `review_assignments`
--

LOCK TABLES `review_assignments` WRITE;
/*!40000 ALTER TABLE `review_assignments` DISABLE KEYS */;
/*!40000 ALTER TABLE `review_assignments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `review_comments`
--

DROP TABLE IF EXISTS `review_comments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `review_comments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `assignment_id` int(11) NOT NULL,
  `reviewer_id` int(11) DEFAULT NULL,
  `comment` text NOT NULL,
  `visibility` enum('editor','author','internal') NOT NULL DEFAULT 'editor',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `fk_rc_assignment` (`assignment_id`),
  KEY `fk_rc_reviewer` (`reviewer_id`),
  CONSTRAINT `fk_rc_assignment` FOREIGN KEY (`assignment_id`) REFERENCES `review_assignments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rc_reviewer` FOREIGN KEY (`reviewer_id`) REFERENCES `reviewers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `review_comments`
--

LOCK TABLES `review_comments` WRITE;
/*!40000 ALTER TABLE `review_comments` DISABLE KEYS */;
/*!40000 ALTER TABLE `review_comments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reviewers`
--

DROP TABLE IF EXISTS `reviewers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reviewers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(180) NOT NULL,
  `email` varchar(190) NOT NULL,
  `phone` varchar(60) DEFAULT NULL,
  `institution` varchar(255) DEFAULT NULL,
  `designation` varchar(180) DEFAULT NULL,
  `country` varchar(120) DEFAULT NULL,
  `expertise` text DEFAULT NULL,
  `bio` text DEFAULT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_reviewer_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reviewers`
--

LOCK TABLES `reviewers` WRITE;
/*!40000 ALTER TABLE `reviewers` DISABLE KEYS */;
INSERT INTO `reviewers` VALUES (1,'Dr. Gurunathan','s3przwebdeveloper2026@gmail.com','6383821705','ABC Institute of Technology','Associate Professor','INDIA','Artificial Intelligence, Machine Learning, Deep Learning, Data Science, Cloud Computing','Dr. Gurunathan is an academic researcher specializing in Artificial Intelligence and Machine Learning. Her research interests include intelligent computing systems, deep learning applications, data analytics, and emerging technologies. She is interested in reviewing research manuscripts related to computer science and engineering.','active','2026-12-22 08:58:29','2026-12-22 08:58:29');
/*!40000 ALTER TABLE `reviewers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_permissions`
--

DROP TABLE IF EXISTS `role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `role_permissions` (
  `role_id` int(11) NOT NULL,
  `permission_id` int(11) NOT NULL,
  PRIMARY KEY (`role_id`,`permission_id`),
  KEY `fk_rp_perm` (`permission_id`),
  CONSTRAINT `fk_rp_perm` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rp_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_permissions`
--

LOCK TABLES `role_permissions` WRITE;
/*!40000 ALTER TABLE `role_permissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `role_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `roles` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'Super Admin','Super Admin role','2026-12-22 08:36:33'),(2,'Admin','Admin role','2026-12-22 08:36:33'),(3,'Editor','Editor role','2026-12-22 08:36:33'),(4,'Reviewer','Reviewer role','2026-12-22 08:36:33');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `seo_metadata`
--

DROP TABLE IF EXISTS `seo_metadata`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `seo_metadata` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `page_key` varchar(120) DEFAULT NULL,
  `page_type` varchar(60) NOT NULL DEFAULT 'page',
  `reference_id` int(11) DEFAULT NULL,
  `title` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `keywords` text DEFAULT NULL,
  `og_image` varchar(500) DEFAULT NULL,
  `canonical_url` varchar(500) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_seo_page` (`page_type`,`page_key`),
  KEY `idx_seo_ref` (`page_type`,`reference_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `seo_metadata`
--

LOCK TABLES `seo_metadata` WRITE;
/*!40000 ALTER TABLE `seo_metadata` DISABLE KEYS */;
INSERT INTO `seo_metadata` VALUES (1,'home','page',NULL,'S3 Publications - Academic Journal Publishing','S3 Publications is a professional academic publishing platform for peer-reviewed journals and quality research.',NULL,NULL,NULL,'2026-12-22 08:36:33','2026-12-22 08:36:33'),(2,'journals','page',NULL,'Journals - S3 Publications','Browse peer-reviewed journals published by S3 Publications.',NULL,NULL,NULL,'2026-12-22 08:36:33','2026-12-22 08:36:33'),(3,'submit-article','page',NULL,'Submit Article - S3 Publications','Submit your manuscript to S3 Publications through our online submission system.',NULL,NULL,NULL,'2026-12-22 08:36:33','2026-12-22 08:36:33'),(4,'policies','page',NULL,'Publisher Policies - S3 Publications','Read the publisher policies of S3 Publications including ethics, peer review, and open access.',NULL,NULL,NULL,'2026-12-22 08:36:33','2026-12-22 08:36:33'),(5,'join-as-editor','page',NULL,'Join as Editor - S3 Publications','Apply to join the editorial board of S3 Publications journals.',NULL,NULL,NULL,'2026-12-22 08:36:33','2026-12-22 08:36:33'),(6,'contact','page',NULL,'Contact Us - S3 Publications','Contact S3 Publications for enquiries, support, and publishing information.',NULL,NULL,NULL,'2026-12-22 08:36:33','2026-12-22 08:36:33');
/*!40000 ALTER TABLE `seo_metadata` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `volumes`
--

DROP TABLE IF EXISTS `volumes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `volumes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `journal_id` int(11) NOT NULL,
  `volume_number` varchar(50) NOT NULL,
  `year` int(11) DEFAULT NULL,
  `title` varchar(255) DEFAULT NULL,
  `cover_image` varchar(500) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `is_published` tinyint(1) NOT NULL DEFAULT 1,
  `sort_order` int(11) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_vol_journal` (`journal_id`),
  CONSTRAINT `fk_vol_journal` FOREIGN KEY (`journal_id`) REFERENCES `journals` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `volumes`
--

LOCK TABLES `volumes` WRITE;
/*!40000 ALTER TABLE `volumes` DISABLE KEYS */;
/*!40000 ALTER TABLE `volumes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `website_settings`
--

DROP TABLE IF EXISTS `website_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `website_settings` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `setting_key` varchar(120) NOT NULL,
  `setting_value` longtext DEFAULT NULL,
  `setting_type` varchar(30) NOT NULL DEFAULT 'text',
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `setting_key` (`setting_key`)
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `website_settings`
--

LOCK TABLES `website_settings` WRITE;
/*!40000 ALTER TABLE `website_settings` DISABLE KEYS */;
INSERT INTO `website_settings` VALUES (1,'site_name','S3 Publications','text','2026-12-22 08:36:33'),(2,'tagline','Advancing Knowledge Through Quality Research Publishing','text','2026-12-22 08:36:33'),(3,'logo_text','S3 Publications','text','2026-12-22 08:36:33'),(4,'logo_path','','text','2026-12-22 08:36:33'),(5,'favicon_path','','text','2026-12-22 08:36:33'),(6,'primary_color','#F97316','text','2026-12-22 08:36:33'),(7,'contact_email','info@s3publications.com','text','2026-12-22 08:36:33'),(8,'contact_phone','+1 (000) 000-0000','text','2026-12-22 08:36:33'),(9,'contact_address','S3 Publications, Academic Publishing House, City, Country','text','2026-12-22 08:36:33'),(10,'contact_map_embed','https://www.google.com/maps?q=New+York&output=embed','text','2026-12-22 08:36:33'),(11,'footer_about','S3 Publications is a professional academic publishing platform dedicated to disseminating high-quality research across disciplines with integrity, transparency, and global reach.','text','2026-12-22 08:36:33'),(12,'footer_copyright','┬⌐ 2026 S3 Publications. All rights reserved.','text','2026-12-22 08:36:33'),(13,'social_facebook','','text','2026-12-22 08:36:33'),(14,'social_twitter','','text','2026-12-22 08:36:33'),(15,'social_linkedin','','text','2026-12-22 08:36:33'),(16,'social_instagram','','text','2026-12-22 08:36:33'),(17,'hero_title','Publish Your Research With Confidence','text','2026-12-22 08:36:33'),(18,'hero_subtitle','S3 Publications provides a trusted platform for researchers, scholars, and professionals to publish impactful work through a transparent and rigorous editorial process.','text','2026-12-22 08:36:33'),(19,'hero_image','','text','2026-12-22 08:36:33'),(20,'hero_button_text','Explore Journals','text','2026-12-22 08:36:33'),(21,'hero_button_link','/journals','text','2026-12-22 08:36:33'),(22,'hero_secondary_button_text','Submit Article','text','2026-12-22 08:36:33'),(23,'hero_secondary_button_link','/submit-article','text','2026-12-22 08:36:33'),(24,'about_title','About S3 Publications','text','2026-12-22 08:36:33'),(25,'about_content','S3 Publications is committed to advancing scholarly communication by providing an accessible, ethical, and high-quality publishing platform. We support researchers worldwide with a streamlined submission process, rigorous peer review, and broad visibility for published work.','text','2026-12-22 08:36:33'),(26,'about_image','','text','2026-12-22 08:36:33'),(27,'why_title','Why Publish With Us','text','2026-12-22 08:36:33'),(28,'process_title','Our Publication Process','text','2026-12-22 08:36:33');
/*!40000 ALTER TABLE `website_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 's3_publications'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-22 15:16:42
