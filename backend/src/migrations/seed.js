const bcrypt = require('bcryptjs');
const { pool, query } = require('../config/db');

async function seed() {
  console.log('Seeding database (safe mode: no overwrite)...');

  // Roles
  const roles = ['Super Admin', 'Admin', 'Editor', 'Reviewer'];
  for (const name of roles) {
    await query('INSERT IGNORE INTO roles (name, description) VALUES (?, ?)', [name, `${name} role`]);
  }
  const roleRows = await query('SELECT id, name FROM roles');
  const roleMap = Object.fromEntries(roleRows.map((r) => [r.name, r.id]));

  // Default super admin only if no admins exist
  const admins = await query('SELECT id FROM admins LIMIT 1');
  if (admins.length === 0) {
    const email = process.env.SUPER_ADMIN_EMAIL || 'admin@s3technologies.in';
    const password = process.env.SUPER_ADMIN_PASSWORD || 'Admin@123';
    const name = process.env.SUPER_ADMIN_NAME || 'Super Admin';
    const hash = await bcrypt.hash(password, 10);
    await query(
      'INSERT INTO admins (name, email, password_hash, role_id, status) VALUES (?, ?, ?, ?, ?)',
      [name, email, hash, roleMap['Super Admin'] || null, 'active']
    );
    console.log(`Created default super admin: ${email}`);
  } else {
    console.log('Admins already exist; skipping default admin creation.');
  }

  // Navigation
  const navCount = await query('SELECT COUNT(*) AS c FROM navigation_menus');
  if (Number(navCount[0].c) === 0) {
    const nav = [
      ['HOME', '/', 1],
      ['JOURNALS', '/journals', 2],
      ['ARTICLE SUBMISSION', '/submit-article', 3],
      ['PUBLISHER POLICIES', '/policies', 4],
      ['JOIN AS EDITOR', '/join-as-editor', 5],
      ['CONTACT', '/contact', 6],
    ];
    for (const [label, path, sort] of nav) {
      await query(
        'INSERT INTO navigation_menus (label, path, sort_order, is_active, location) VALUES (?, ?, ?, 1, ?)',
        [label, path, sort, 'header']
      );
    }
    console.log('Inserted default navigation.');
  }

  // Website settings defaults (only if missing)
  const defaults = {
    site_name: 'S3 Publications',
    tagline: 'Advancing Knowledge Through Quality Research Publishing',
    logo_text: 'S3 Publications',
    logo_path: '',
    favicon_path: '',
    primary_color: '#0B1F3A',
    contact_email: 'info@s3publications.com',
    contact_phone: '+1 (000) 000-0000',
    contact_address: 'S3 Publications, Academic Publishing House, City, Country',
    contact_map_embed: 'https://www.google.com/maps?q=New+York&output=embed',
    footer_about: 'S3 Publications is a professional academic publishing platform dedicated to disseminating high-quality research across disciplines with integrity, transparency, and global reach.',
    footer_copyright: '© ' + new Date().getFullYear() + ' S3 Publications. All rights reserved.',
    social_facebook: '',
    social_twitter: '',
    social_linkedin: '',
    social_instagram: '',
    hero_title: 'Publish Your Research With Confidence',
    hero_subtitle: 'S3 Publications provides a trusted platform for researchers, scholars, and professionals to publish impactful work through a transparent and rigorous editorial process.',
    hero_image: '',
    hero_button_text: 'Explore Journals',
    hero_button_link: '/journals',
    hero_secondary_button_text: 'Submit Article',
    hero_secondary_button_link: '/submit-article',
    about_title: 'About S3 Publications',
    about_content: 'S3 Publications is committed to advancing scholarly communication by providing an accessible, ethical, and high-quality publishing platform. We support researchers worldwide with a streamlined submission process, rigorous peer review, and broad visibility for published work.',
    about_image: '',
    why_title: 'Why Publish With Us',
    process_title: 'Our Publication Process',
  };
  for (const [key, value] of Object.entries(defaults)) {
    await query(
      'INSERT IGNORE INTO website_settings (setting_key, setting_value, setting_type) VALUES (?, ?, ?)',
      [key, value, 'text']
    );
  }

  // Home sections
  const sectionCount = await query('SELECT COUNT(*) AS c FROM home_sections');
  if (Number(sectionCount[0].c) === 0) {
    const sections = [
      ['hero', 'Publish Your Research With Confidence', 'A trusted platform for quality academic publishing.', JSON.stringify({ secondaryButtonText: 'Submit Article', secondaryButtonLink: '/submit-article', highlights: ['Peer-Reviewed Journals', 'Global Reach', 'Transparent Process'] }), null, 'Explore Journals', '/journals', 1],
      ['about', 'About S3 Publications', 'Dedicated to advancing scholarly communication.', JSON.stringify({ body: 'S3 Publications supports researchers with an ethical, transparent, and professional publishing experience. Our journals span diverse disciplines and are managed by experienced editorial teams committed to quality.' }), null, 'Learn More', '/journals', 2],
      ['journals', 'Our Journals', 'Explore our peer-reviewed academic journals.', JSON.stringify({ body: 'Discover journals across multiple disciplines and find the right home for your research.' }), null, 'View All Journals', '/journals', 3],
      ['latest_articles', 'Latest Published Articles', 'Recent research from our journals.', JSON.stringify({ body: 'Stay up to date with the latest peer-reviewed articles published across S3 Publications journals.' }), null, 'Browse Journals', '/journals', 4],
      ['why_publish', 'Why Publish With Us', 'A publishing experience built around researchers.', JSON.stringify({ items: [
        { title: 'Rigorous Peer Review', description: 'Every submission undergoes a thorough and fair peer review process.' },
        { title: 'Global Visibility', description: 'Your research reaches a worldwide audience of scholars and practitioners.' },
        { title: 'Ethical Publishing', description: 'We uphold the highest standards of publication ethics and integrity.' },
        { title: 'Author Support', description: 'Our editorial team supports authors at every step of the publication journey.' }
      ] }), null, '', '', 5],
      ['process', 'Publication Process', 'A clear path from submission to publication.', JSON.stringify({ steps: [
        { title: 'Submit Manuscript', description: 'Submit your manuscript through our online submission system.' },
        { title: 'Initial Review', description: 'Our editorial team checks the manuscript for scope and quality.' },
        { title: 'Peer Review', description: 'Experts in the field evaluate your work and provide feedback.' },
        { title: 'Publication', description: 'Accepted articles are published and made accessible to readers.' }
      ] }), null, 'Submit Your Article', '/submit-article', 6],
      ['join_editor', 'Join Our Editorial Community', 'Contribute to scholarly publishing as an editor or reviewer.', JSON.stringify({ body: 'We welcome experienced researchers and academics to join our editorial boards and help shape the future of research publishing.' }), null, 'Join as Editor', '/join-as-editor', 7],
      ['announcements', 'Latest News & Announcements', 'Updates from S3 Publications.', JSON.stringify({ body: 'Read the latest news, calls for papers, and announcements.' }), null, '', '', 8],
      ['contact', 'Get In Touch', 'We are here to help with your publishing questions.', JSON.stringify({ body: 'Reach out to our team for support with submissions, journals, or general enquiries.' }), null, 'Contact Us', '/contact', 9],
    ];
    for (const [key, title, subtitle, content, image, btnText, btnLink, sort] of sections) {
      await query(
        `INSERT INTO home_sections (section_key, title, subtitle, content, image_path, button_text, button_link, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [key, title, subtitle, content, image, btnText, btnLink, sort]
      );
    }
    console.log('Inserted default home sections.');
  }

  // Default policies (only if none)
  const policyCount = await query('SELECT COUNT(*) AS c FROM publisher_policies');
  if (Number(policyCount[0].c) === 0) {
    const policies = [
      ['Publication Ethics', 'publication-ethics', 'Our commitment to ethical publishing standards.', '<h2>Publication Ethics</h2><p>S3 Publications is committed to upholding the highest standards of publication ethics. Authors, editors, and reviewers are expected to follow ethical guidelines that ensure integrity, transparency, and fairness in scholarly publishing.</p><ul><li>Originality and proper citation of sources.</li><li>Accurate reporting of research findings.</li><li>Disclosure of conflicts of interest.</li><li>Responsible authorship and acknowledgment.</li></ul>'],
      ['Peer Review Policy', 'peer-review-policy', 'How we ensure quality through peer review.', '<h2>Peer Review Policy</h2><p>All submissions undergo a rigorous peer review process to ensure quality, validity, and relevance. Our review process is fair, timely, and constructive.</p><p>Manuscripts are evaluated by qualified reviewers with expertise in the relevant field. Editorial decisions are based on the reviewers\' recommendations and the manuscript\'s merit.</p>'],
      ['Open Access Policy', 'open-access-policy', 'Making research accessible to all.', '<h2>Open Access Policy</h2><p>S3 Publications supports open access to scholarly research. We strive to make published work widely accessible to researchers, practitioners, and the public, promoting knowledge sharing and impact.</p>'],
      ['Plagiarism Policy', 'plagiarism-policy', 'Zero tolerance for plagiarism.', '<h2>Plagiarism Policy</h2><p>S3 Publications maintains a strict zero-tolerance policy toward plagiarism. All submissions are screened for originality. Manuscripts found to contain plagiarized content will be rejected or retracted.</p>'],
      ['Copyright Policy', 'copyright-policy', 'Copyright and licensing information.', '<h2>Copyright Policy</h2><p>Authors retain rights as specified by the journal\'s licensing terms. Authors are responsible for ensuring that their submissions do not infringe on existing copyrights.</p>'],
      ['Article Processing Charges', 'article-processing-charges', 'Transparent information about publication fees.', '<h2>Article Processing Charges</h2><p>Any applicable article processing charges (APCs) are communicated transparently. Please refer to the specific journal page or contact the editorial office for details.</p>'],
      ['Retraction Policy', 'retraction-policy', 'How we handle corrections and retractions.', '<h2>Retraction Policy</h2><p>S3 Publications follows established guidelines for corrections, retractions, and expressions of concern. When serious issues are identified in published work, we act promptly to maintain the integrity of the scholarly record.</p>'],
      ['Conflict of Interest Policy', 'conflict-of-interest-policy', 'Disclosure and management of conflicts.', '<h2>Conflict of Interest Policy</h2><p>Authors, reviewers, and editors must disclose any potential conflicts of interest that could influence their work or decisions. Transparency helps maintain trust in the publication process.</p>'],
      ['Research Misconduct Policy', 'research-misconduct-policy', 'Addressing research misconduct.', '<h2>Research Misconduct Policy</h2><p>S3 Publications takes allegations of research misconduct seriously, including fabrication, falsification, and plagiarism. All allegations are investigated fairly and confidentially.</p>'],
      ['Publication Malpractice Statement', 'publication-malpractice-statement', 'Our stance against malpractice.', '<h2>Publication Malpractice Statement</h2><p>S3 Publications is dedicated to preventing publication malpractice. We follow best-practice guidelines and work with editors, reviewers, and authors to uphold ethical standards.</p>'],
    ];
    for (let i = 0; i < policies.length; i++) {
      const [title, slug, short, content] = policies[i];
      await query(
        'INSERT INTO publisher_policies (title, slug, short_description, content, sort_order, is_published) VALUES (?, ?, ?, ?, ?, 1)',
        [title, slug, short, content, i + 1]
      );
    }
    console.log('Inserted default policies.');
  }

  // Default announcement (only if none)
  const annCount = await query('SELECT COUNT(*) AS c FROM announcements');
  if (Number(annCount[0].c) === 0) {
    await query(
      `INSERT INTO announcements (title, slug, excerpt, content, publish_date, is_published)
       VALUES (?, ?, ?, ?, CURDATE(), 1)`,
      [
        'Welcome to S3 Publications',
        'welcome-to-s3-publications',
        'We are pleased to launch our academic publishing platform.',
        '<p>Welcome to S3 Publications. Our platform is dedicated to supporting researchers and scholars with a professional, transparent, and ethical publishing experience. Explore our journals and submit your manuscript today.</p>'
      ]
    );
  }

  // SEO defaults
  const seoDefaults = [
    ['home', 'page', 'S3 Publications - Academic Journal Publishing', 'S3 Publications is a professional academic publishing platform for peer-reviewed journals and quality research.'],
    ['journals', 'page', 'Journals - S3 Publications', 'Browse peer-reviewed journals published by S3 Publications.'],
    ['submit-article', 'page', 'Submit Article - S3 Publications', 'Submit your manuscript to S3 Publications through our online submission system.'],
    ['policies', 'page', 'Publisher Policies - S3 Publications', 'Read the publisher policies of S3 Publications including ethics, peer review, and open access.'],
    ['join-as-editor', 'page', 'Join as Editor - S3 Publications', 'Apply to join the editorial board of S3 Publications journals.'],
    ['contact', 'page', 'Contact Us - S3 Publications', 'Contact S3 Publications for enquiries, support, and publishing information.'],
  ];
  for (const [key, type, title, desc] of seoDefaults) {
    await query(
      `INSERT IGNORE INTO seo_metadata (page_key, page_type, title, description) VALUES (?, ?, ?, ?)`,
      [key, type, title, desc]
    );
  }

  console.log('Seed completed safely.');
  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
