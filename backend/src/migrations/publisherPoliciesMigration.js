const { query } = require('../config/db');

async function columnExists(table, column) {
  const rows = await query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return Number(rows[0].c) > 0;
}

async function tableExists(table) {
  const rows = await query(
    `SELECT COUNT(*) AS c FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [table]
  );
  return Number(rows[0].c) > 0;
}

async function ensureColumn(table, column, ddl) {
  if (!(await columnExists(table, column))) {
    await query(`ALTER TABLE \`${table}\` ADD COLUMN ${ddl}`);
    console.log(`Added column ${table}.${column}`);
  }
}

async function runPublisherPoliciesMigration() {
  console.log('Running publisher policies migration...');

  // Extend existing publisher_policies table (keep backward compatibility)
  await ensureColumn('publisher_policies', 'status', "`status` ENUM('draft','published') NOT NULL DEFAULT 'published' AFTER is_published");
  // Sync existing rows: is_published -> status
  await query("UPDATE publisher_policies SET status = CASE WHEN is_published = 1 THEN 'published' ELSE 'draft' END WHERE status IS NULL OR status = ''");

  await query(`
    CREATE TABLE IF NOT EXISTS publisher_policy_settings (
      id INT PRIMARY KEY,
      page_title VARCHAR(255) NOT NULL DEFAULT 'Publisher Policies',
      page_subtitle VARCHAR(255) NULL,
      intro_heading VARCHAR(255) NULL,
      intro_description TEXT NULL,
      seo_title VARCHAR(255) NULL,
      seo_description TEXT NULL,
      page_enabled TINYINT(1) NOT NULL DEFAULT 1,
      publisher_name VARCHAR(255) NULL,
      publisher_address TEXT NULL,
      contact_email VARCHAR(190) NULL,
      website_url VARCHAR(500) NULL,
      footer_info TEXT NULL,
      last_updated_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS publisher_policy_captcha_settings (
      id INT PRIMARY KEY,
      enabled TINYINT(1) NOT NULL DEFAULT 1,
      captcha_type VARCHAR(30) NOT NULL DEFAULT 'math',
      expiry_seconds INT NOT NULL DEFAULT 300,
      refresh_enabled TINYINT(1) NOT NULL DEFAULT 1,
      max_attempts INT NOT NULL DEFAULT 5,
      rate_limit_window_seconds INT NOT NULL DEFAULT 600,
      rate_limit_max INT NOT NULL DEFAULT 20,
      enable_for_enquiry TINYINT(1) NOT NULL DEFAULT 1,
      accessibility_enabled TINYINT(1) NOT NULL DEFAULT 1,
      form_enabled TINYINT(1) NOT NULL DEFAULT 1,
      instruction_text VARCHAR(255) NULL,
      success_message VARCHAR(255) NULL,
      error_message VARCHAR(255) NULL,
      expired_message VARCHAR(255) NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS publisher_policy_captcha_challenges (
      id INT AUTO_INCREMENT PRIMARY KEY,
      challenge_id VARCHAR(64) NOT NULL UNIQUE,
      answer_hash VARCHAR(255) NOT NULL,
      challenge_type VARCHAR(30) NOT NULL DEFAULT 'math',
      expires_at DATETIME NOT NULL,
      used_at DATETIME NULL,
      attempts INT NOT NULL DEFAULT 0,
      max_attempts INT NOT NULL DEFAULT 5,
      ip_address VARCHAR(80) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      KEY idx_ppcc_expires (expires_at),
      KEY idx_ppcc_ip (ip_address)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS publisher_policy_form_settings (
      id INT PRIMARY KEY,
      enabled TINYINT(1) NOT NULL DEFAULT 1,
      heading VARCHAR(255) NULL,
      description TEXT NULL,
      submit_text VARCHAR(120) NULL,
      success_message VARCHAR(255) NULL,
      error_message VARCHAR(255) NULL,
      notification_email VARCHAR(190) NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS publisher_policy_form_fields (
      id INT AUTO_INCREMENT PRIMARY KEY,
      field_key VARCHAR(80) NOT NULL,
      label VARCHAR(180) NOT NULL,
      placeholder VARCHAR(255) NULL,
      field_type ENUM('text','email','textarea','dropdown') NOT NULL DEFAULT 'text',
      options_json JSON NULL,
      required TINYINT(1) NOT NULL DEFAULT 0,
      sort_order INT NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      is_system TINYINT(1) NOT NULL DEFAULT 0,
      width VARCHAR(20) NOT NULL DEFAULT 'full',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_ppff_key (field_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS publisher_policy_enquiries (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(180) NULL,
      email VARCHAR(190) NULL,
      subject VARCHAR(255) NULL,
      message TEXT NULL,
      form_data_json JSON NULL,
      status ENUM('New','Read','Replied','Closed') NOT NULL DEFAULT 'New',
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      admin_notes TEXT NULL,
      ip_address VARCHAR(80) NULL,
      user_agent VARCHAR(500) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      KEY idx_ppe_status (status),
      KEY idx_ppe_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  // Seed singleton settings
  const settingsCount = await query('SELECT COUNT(*) AS c FROM publisher_policy_settings');
  if (Number(settingsCount[0].c) === 0) {
    await query(
      `INSERT INTO publisher_policy_settings (id, page_title, page_subtitle, intro_heading, intro_description, seo_title, seo_description, page_enabled, publisher_name, publisher_address, contact_email, website_url, footer_info, last_updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, NOW())`,
      [
        'Publisher Policies',
        'Our Commitment to Transparent and Ethical Scholarly Publishing',
        'Publishing with Integrity, Clarity, and Responsibility',
        'S3 Publications is dedicated to maintaining trustworthy publishing practices that support authors, reviewers, editors, and readers. The policies below explain how we manage editorial decisions, ethics, openness, and communication across our journals.',
        'Publisher Policies | S3 Publications',
        'Read the publisher policies of S3 Publications, including editorial standards, peer review, ethics, open access, copyright, privacy, and complaints procedures.',
        'S3 Publications',
        'S3 Publications, Academic Publishing House, City, Country',
        'info@s3publications.com',
        'https://www.s3publications.com',
        'S3 Publications is committed to responsible scholarly publishing and welcomes policy-related questions through the contact details provided on this page.'
      ]
    );
    console.log('Inserted publisher policy page settings.');
  }

  const captchaCount = await query('SELECT COUNT(*) AS c FROM publisher_policy_captcha_settings');
  if (Number(captchaCount[0].c) === 0) {
    await query(
      `INSERT INTO publisher_policy_captcha_settings
        (id, enabled, captcha_type, expiry_seconds, refresh_enabled, max_attempts, rate_limit_window_seconds, rate_limit_max, enable_for_enquiry, accessibility_enabled, form_enabled, instruction_text, success_message, error_message, expired_message)
       VALUES (1, 1, 'math', 300, 1, 5, 600, 20, 1, 1, 1, ?, ?, ?, ?)`,
      [
        'Please solve the verification challenge before submitting the form.',
        'Verification successful.',
        'The verification answer is incorrect. Please try again.',
        'The verification challenge has expired. Please refresh and try again.'
      ]
    );
    console.log('Inserted publisher policy CAPTCHA settings.');
  }

  const formCount = await query('SELECT COUNT(*) AS c FROM publisher_policy_form_settings');
  if (Number(formCount[0].c) === 0) {
    await query(
      `INSERT INTO publisher_policy_form_settings (id, enabled, heading, description, submit_text, success_message, error_message, notification_email)
       VALUES (1, 1, ?, ?, ?, ?, ?, ?)`,
      [
        'Publisher Policy Enquiry',
        'If you have a question about our publishing policies, ethics procedures, or editorial practices, please send us a message using the form below.',
        'Submit Enquiry',
        'Thank you. Your enquiry has been received and our team will respond as soon as possible.',
        'We could not submit your enquiry at this time. Please review your details and try again.',
        'info@s3publications.com'
      ]
    );
    console.log('Inserted publisher policy form settings.');
  }

  const fieldCount = await query('SELECT COUNT(*) AS c FROM publisher_policy_form_fields');
  if (Number(fieldCount[0].c) === 0) {
    const fields = [
      ['full_name', 'Full Name', 'Enter your full name', 'text', null, 1, 1, 1, 1, 'half'],
      ['email', 'Email Address', 'Enter your email address', 'email', null, 1, 2, 1, 1, 'half'],
      ['subject', 'Subject', 'Enter the subject of your enquiry', 'text', null, 1, 3, 1, 1, 'full'],
      ['message', 'Message', 'Write your enquiry here', 'textarea', null, 1, 4, 1, 1, 'full'],
    ];
    for (const f of fields) {
      await query(
        `INSERT INTO publisher_policy_form_fields (field_key, label, placeholder, field_type, options_json, required, sort_order, is_active, is_system, width)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        f
      );
    }
    console.log('Inserted default publisher enquiry form fields.');
  }

  // Seed default policy sections only when there are no publisher policies at all
  const policyCount = await query('SELECT COUNT(*) AS c FROM publisher_policies');
  if (Number(policyCount[0].c) === 0) {
    const defaults = defaultPolicySections();
    for (let i = 0; i < defaults.length; i++) {
      const p = defaults[i];
      await query(
        `INSERT INTO publisher_policies (journal_id, title, slug, short_description, content, sort_order, is_published, status)
         VALUES (NULL, ?, ?, ?, ?, ?, 1, 'published')`,
        [p.title, p.slug, p.shortDescription, p.content, i + 1]
      );
    }
    console.log(`Inserted ${defaults.length} default publisher policy sections.`);
  } else {
    console.log('Publisher policy sections already exist; skipping default section seed.');
  }

  console.log('Publisher policies migration completed.');
}

function defaultPolicySections() {
  return [
    {
      title: 'Publisher Overview and Publishing Principles',
      slug: 'publisher-overview-and-publishing-principles',
      shortDescription: 'The principles that guide S3 Publications in delivering responsible and transparent scholarly publishing.',
      content: `
        <p>S3 Publications is an academic publishing platform committed to supporting the responsible communication of scholarly work. Our publishing approach is built on transparency, editorial care, and respect for the research community.</p>
        <h3>Our Core Principles</h3>
        <ul>
          <li><strong>Integrity:</strong> We promote honest reporting, fair evaluation, and accountable publishing decisions.</li>
          <li><strong>Quality:</strong> We prioritize clear scholarship, careful editorial handling, and meaningful review.</li>
          <li><strong>Transparency:</strong> We communicate policies, processes, and expectations in a clear and accessible manner.</li>
          <li><strong>Respect:</strong> We value the contributions of authors, reviewers, editors, and readers across disciplines.</li>
        </ul>
        <p>These principles apply to all journals, editorial workflows, and publishing services managed under S3 Publications.</p>
      `
    },
    {
      title: 'Editorial Policy',
      slug: 'editorial-policy',
      shortDescription: 'How editorial decisions are made and how manuscripts are handled at S3 Publications.',
      content: `
        <p>S3 Publications follows an editorial process designed to evaluate submissions fairly and consistently. Editorial decisions are based on scholarly merit, relevance to the journal's scope, methodological soundness, and ethical compliance.</p>
        <h3>Editorial Decision Process</h3>
        <ol>
          <li><strong>Initial Screening:</strong> Submissions are checked for completeness, scope, and basic quality requirements.</li>
          <li><strong>Peer Evaluation:</strong> Manuscripts that pass screening are sent for expert review when appropriate.</li>
          <li><strong>Editorial Assessment:</strong> Editors consider reviewer feedback and the manuscript's overall contribution.</li>
          <li><strong>Final Decision:</strong> A decision is communicated to the corresponding author with clear next steps.</li>
        </ol>
        <p>Editors may request revisions, seek additional review, or decline submissions that do not meet the journal's standards.</p>
      `
    },
    {
      title: 'Editorial Independence',
      slug: 'editorial-independence',
      shortDescription: 'Our commitment to independent editorial decisions free from improper commercial or personal influence.',
      content: `
        <p>Editorial independence is central to the credibility of S3 Publications. Editorial decisions are made by editors and reviewers based on academic and ethical considerations, not on commercial pressure.</p>
        <h3>Independence Safeguards</h3>
        <ul>
          <li>Editorial teams have authority over manuscript decisions within the journal's scope and policies.</li>
          <li>Advertising, sponsorship, or business relationships do not determine acceptance or rejection.</li>
          <li>Editors are expected to recuse themselves when a conflict of interest may affect judgment.</li>
          <li>Concerns about undue influence can be reported to the publisher for review.</li>
        </ul>
      `
    },
    {
      title: 'Peer Review Policy',
      slug: 'peer-review-policy',
      shortDescription: 'The standards used to evaluate manuscripts through a fair and constructive peer review process.',
      content: `
        <p>Peer review helps S3 Publications maintain the quality and reliability of published research. Reviewers are selected for subject expertise and are asked to provide objective, constructive feedback.</p>
        <h3>Reviewer Expectations</h3>
        <ul>
          <li>Evaluate manuscripts confidentially and professionally.</li>
          <li>Comment on originality, clarity, methods, evidence, and ethical considerations.</li>
          <li>Declare any conflict of interest before accepting a review invitation.</li>
          <li>Provide timely and respectful recommendations to the editorial team.</li>
        </ul>
        <p>The final publication decision rests with the journal editor, informed by reviewer reports and editorial assessment.</p>
      `
    },
    {
      title: 'Advertising and Sponsorship Policy',
      slug: 'advertising-and-sponsorship-policy',
      shortDescription: 'Rules for separating advertising or sponsorship from editorial decision-making.',
      content: `
        <p>S3 Publications may accept advertising or sponsorship where appropriate, but such arrangements must never compromise editorial integrity.</p>
        <h3>Advertising Standards</h3>
        <ul>
          <li>Advertisements must be clearly distinguishable from editorial content.</li>
          <li>Advertisers and sponsors have no control over editorial decisions or peer review outcomes.</li>
          <li>Content that is misleading, harmful, or inconsistent with academic publishing values may be refused.</li>
          <li>Sponsored materials, when present, will be labeled transparently.</li>
        </ul>
      `
    },
    {
      title: 'Marketing and Communication Policy',
      slug: 'marketing-and-communication-policy',
      shortDescription: 'How S3 Publications communicates about journals, articles, and publishing services.',
      content: `
        <p>S3 Publications communicates with authors, reviewers, editors, and readers in a professional and accurate manner. Marketing and service messages must reflect the actual nature of our journals and publishing processes.</p>
        <h3>Communication Commitments</h3>
        <ul>
          <li>We avoid misleading claims about indexing, impact, acceptance, or publication timelines.</li>
          <li>Calls for papers and announcements must be clear, relevant, and factual.</li>
          <li>We respect communication preferences and applicable privacy requirements.</li>
          <li>Official communication channels should be used for submission and policy-related matters.</li>
        </ul>
      `
    },
    {
      title: 'Commercial Independence',
      slug: 'commercial-independence',
      shortDescription: 'How S3 Publications maintains separation between business activities and scholarly decisions.',
      content: `
        <p>Business operations support the sustainability of publishing services, but they do not override scholarly judgment. S3 Publications maintains a clear separation between commercial activities and editorial evaluation.</p>
        <p>Fees, partnerships, or service arrangements do not guarantee manuscript acceptance. All submissions are assessed on their academic quality, ethical compliance, and suitability for the journal.</p>
      `
    },
    {
      title: 'Research Ethics Policy',
      slug: 'research-ethics-policy',
      shortDescription: 'Expectations for ethical research conduct and responsible publication practices.',
      content: `
        <p>S3 Publications expects all submitted work to follow recognized standards of research integrity. Authors, editors, and reviewers share responsibility for maintaining ethical publishing practices.</p>
        <h3>Ethical Expectations</h3>
        <ul>
          <li>Research should be conducted responsibly and reported accurately.</li>
          <li>Data, methods, and sources must be presented honestly.</li>
          <li>Appropriate approvals should be obtained for studies involving humans, animals, or sensitive data where required.</li>
          <li>Authorship should reflect meaningful scholarly contribution.</li>
        </ul>
        <p>Suspected ethics concerns may be reviewed and addressed according to the seriousness of the issue.</p>
      `
    },
    {
      title: 'Informed Consent Policy',
      slug: 'informed-consent-policy',
      shortDescription: 'Requirements for consent, privacy, and respectful treatment of research participants.',
      content: `
        <p>When research involves human participants, authors should ensure that appropriate informed consent has been obtained in line with applicable ethical standards and institutional requirements.</p>
        <h3>Consent and Privacy</h3>
        <ul>
          <li>Participants should be informed about the purpose and use of the research where applicable.</li>
          <li>Personal or identifying information should be protected and published only when necessary and lawful.</li>
          <li>Written permission may be required for identifiable images, case details, or personal data.</li>
          <li>Editors may request evidence of consent or ethics approval during review.</li>
        </ul>
      `
    },
    {
      title: 'Corrections, Retractions and Expressions of Concern',
      slug: 'corrections-retractions-and-expressions-of-concern',
      shortDescription: 'How S3 Publications addresses post-publication errors and serious concerns.',
      content: `
        <p>S3 Publications takes post-publication concerns seriously. When errors or ethical issues are identified, we aim to respond promptly, fairly, and transparently.</p>
        <h3>Post-Publication Actions</h3>
        <ul>
          <li><strong>Corrections:</strong> Issued for honest errors that affect clarity but do not invalidate the work.</li>
          <li><strong>Expressions of Concern:</strong> May be used when a serious issue is under investigation.</li>
          <li><strong>Retractions:</strong> May be issued when findings are unreliable or publication ethics were seriously breached.</li>
        </ul>
        <p>Decisions are based on available evidence and may involve authors, editors, institutions, or other relevant parties.</p>
      `
    },
    {
      title: 'Conflict of Interest Policy',
      slug: 'conflict-of-interest-policy',
      shortDescription: 'Disclosure and management of financial, personal, or professional conflicts.',
      content: `
        <p>Conflicts of interest can affect, or appear to affect, judgment in research and publication. S3 Publications requires relevant conflicts to be disclosed and managed appropriately.</p>
        <h3>Who Must Disclose</h3>
        <ul>
          <li><strong>Authors:</strong> Disclose financial, institutional, or personal relationships related to the work.</li>
          <li><strong>Reviewers:</strong> Decline reviews when conflicts may compromise objectivity.</li>
          <li><strong>Editors:</strong> Step aside from handling manuscripts where a conflict exists.</li>
        </ul>
        <p>Disclosure does not automatically prevent publication, but undisclosed conflicts may lead to editorial action.</p>
      `
    },
    {
      title: 'Plagiarism and Research Misconduct Policy',
      slug: 'plagiarism-and-research-misconduct-policy',
      shortDescription: 'Our approach to plagiarism, data fabrication, falsification, and other misconduct.',
      content: `
        <p>S3 Publications does not tolerate plagiarism or research misconduct. Submitted manuscripts should be original and properly acknowledge the work and ideas of others.</p>
        <h3>Examples of Misconduct</h3>
        <ul>
          <li>Plagiarism, including unattributed copying of text, ideas, images, or data.</li>
          <li>Fabrication or falsification of data, results, or citations.</li>
          <li>Duplicate submission or redundant publication without proper disclosure.</li>
          <li>Misrepresentation of authorship or research contributions.</li>
        </ul>
        <p>When concerns arise, the editorial team may investigate and take appropriate action, including rejection, correction, or retraction.</p>
      `
    },
    {
      title: 'Open Access Policy',
      slug: 'open-access-policy',
      shortDescription: 'How S3 Publications supports access to scholarly research and responsible sharing.',
      content: `
        <p>S3 Publications supports the broad dissemination of scholarly knowledge. Where journals operate under open access models, published content is made available in accordance with the journal's stated access and licensing terms.</p>
        <h3>Open Access Commitments</h3>
        <ul>
          <li>Clear communication of access terms for readers and authors.</li>
          <li>Transparent licensing information on published articles.</li>
          <li>Support for responsible sharing and citation of scholarly work.</li>
          <li>Alignment with journal-specific publishing and archiving practices.</li>
        </ul>
      `
    },
    {
      title: 'Copyright and Licensing Policy',
      slug: 'copyright-and-licensing-policy',
      shortDescription: 'Information about copyright ownership, author rights, and licensing terms.',
      content: `
        <p>Copyright and licensing terms are communicated to authors during submission and publication. S3 Publications aims to make rights and reuse conditions clear for authors and readers.</p>
        <h3>Copyright Practices</h3>
        <ul>
          <li>Authors should confirm they hold the rights to submit the work and any third-party material included.</li>
          <li>Licensing terms, when applicable, will be displayed on the published article or journal pages.</li>
          <li>Reuse permissions depend on the applicable license and copyright notice.</li>
          <li>Requests related to permissions can be directed to the publisher contact details.</li>
        </ul>
      `
    },
    {
      title: 'Complaints and Appeals Policy',
      slug: 'complaints-and-appeals-policy',
      shortDescription: 'How to raise concerns or appeal editorial decisions in a fair and respectful manner.',
      content: `
        <p>S3 Publications welcomes feedback and takes complaints seriously. We aim to handle concerns fairly, confidentially where appropriate, and within a reasonable timeframe.</p>
        <h3>Submitting a Complaint or Appeal</h3>
        <ol>
          <li>Provide clear details, relevant references (such as manuscript ID or article title), and supporting information.</li>
          <li>Send the concern through the official contact channel listed on this page.</li>
          <li>The publisher or editorial office will acknowledge and review the matter.</li>
          <li>A response or outcome will be communicated after appropriate assessment.</li>
        </ol>
        <p>Appeals against editorial decisions should be based on clear scholarly or procedural grounds.</p>
      `
    },
    {
      title: 'Reviewer Confidentiality Policy',
      slug: 'reviewer-confidentiality-policy',
      shortDescription: 'Expectations for confidentiality and responsible handling of manuscripts under review.',
      content: `
        <p>Manuscripts received for review are confidential documents. Reviewers and editors must handle submission materials responsibly and use them only for evaluation purposes.</p>
        <h3>Confidentiality Requirements</h3>
        <ul>
          <li>Do not share manuscripts or review details with unauthorized persons.</li>
          <li>Do not use unpublished material for personal or professional advantage.</li>
          <li>Maintain discretion regarding reviewer identities where the review model requires it.</li>
          <li>Report potential conflicts or confidentiality concerns to the editor promptly.</li>
        </ul>
      `
    },
    {
      title: 'Data Protection and Privacy Policy',
      slug: 'data-protection-and-privacy-policy',
      shortDescription: 'How personal information is collected, used, and protected by S3 Publications.',
      content: `
        <p>S3 Publications respects the privacy of authors, reviewers, editors, and website users. Personal information is handled for legitimate publishing and communication purposes.</p>
        <h3>Privacy Practices</h3>
        <ul>
          <li>We collect information needed for submissions, editorial communication, enquiries, and website operations.</li>
          <li>We do not sell personal data to third parties.</li>
          <li>Access to personal information is limited to authorized personnel and service needs.</li>
          <li>Reasonable technical and administrative measures are used to protect stored data.</li>
        </ul>
        <p>For privacy-related requests or questions, please contact the publisher using the details provided below.</p>
      `
    },
    {
      title: 'Publisher Information and Contact Details',
      slug: 'publisher-information-and-contact-details',
      shortDescription: 'Official publisher information and channels for policy-related communication.',
      content: `
        <p>For questions about publisher policies, editorial practices, or publication ethics, please contact S3 Publications through the official channels below.</p>
        <h3>Contact Information</h3>
        <ul>
          <li><strong>Publisher:</strong> S3 Publications</li>
          <li><strong>Email:</strong> info@s3publications.com</li>
          <li><strong>Website:</strong> https://www.s3publications.com</li>
          <li><strong>Address:</strong> S3 Publications, Academic Publishing House, City, Country</li>
        </ul>
        <p>We aim to respond to legitimate enquiries in a timely and professional manner.</p>
      `
    }
  ];
}

module.exports = { runPublisherPoliciesMigration };
