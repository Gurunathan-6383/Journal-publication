const path = require('path');
const fs = require('fs');
const PDFDocument = require('pdfkit');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ImageRun,
} = require('docx');
const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

const BRAND_PRIMARY = '#0B1F3A';
const BRAND_ACCENT = '#24558A';
const BRAND_DARK = '#1B2638';
const BRAND_MUTED = '#4B5563';

function sanitizeFilename(name) {
  return String(name || 'Journal_Details')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 100) || 'Journal_Details';
}

function htmlToText(html) {
  if (!html) return '';
  return String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function loadImageBuffer(imagePath) {
  if (!imagePath) return null;
  try {
    if (/^https?:\/\//i.test(imagePath)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(imagePath, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      return Buffer.from(arr);
    }
    const localPath = path.join(__dirname, '..', '..', imagePath.replace(/^\/+/, ''));
    if (fs.existsSync(localPath)) {
      return fs.readFileSync(localPath);
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchJournalExportData(slug) {
  const rows = await query('SELECT * FROM journals WHERE slug = ? AND is_active = 1 LIMIT 1', [slug]);
  if (!rows.length) throw new AppError('Journal not found.', 404);
  const journal = rows[0];

  const editorialBoard = await query(
    'SELECT * FROM editorial_board WHERE journal_id = ? AND is_active = 1 ORDER BY sort_order ASC, id ASC',
    [journal.id]
  );

  const menuItems = await query(
    `SELECT id, label, page_title, slug, content
     FROM journal_menu_items
     WHERE journal_id = ? AND is_active = 1 AND (status IS NULL OR status = 'published')
     ORDER BY sort_order ASC, id ASC`,
    [journal.id]
  );

  const pages = await query(
    'SELECT menu_item_id, slug, title, content FROM journal_pages WHERE journal_id = ? AND is_published = 1',
    [journal.id]
  );

  const pageBySlug = new Map(pages.map((p) => [p.slug, p]));
  const customPages = [];
  for (const item of menuItems) {
    const page = pageBySlug.get(item.slug);
    const rawContent = page?.content || item.content || '';
    const text = htmlToText(rawContent);
    if (text) {
      customPages.push({
        title: page?.title || item.page_title || item.label,
        content: text,
      });
    }
  }

  return { journal, editorialBoard, customPages };
}

function buildJournalSections({ journal, editorialBoard, customPages }) {
  const sections = [];
  const add = (title, raw) => {
    const text = htmlToText(raw);
    if (text) sections.push({ title, text });
  };

  add('About the Journal', journal.description || journal.short_description);
  add('Aims and Scope', journal.aims_scope);

  if (editorialBoard.length > 0) {
    const boardLines = editorialBoard.map((m) => {
      const parts = [m.name];
      const memberRole = m.designation || m.role || m.position;
      if (memberRole) parts.push(`(${memberRole})`);
      if (m.affiliation) parts.push(`— ${m.affiliation}`);
      if (m.country) parts.push(`, ${m.country}`);
      return `• ${parts.join(' ')}`;
    });
    sections.push({ title: 'Editorial Board', text: boardLines.join('\n') });
  }

  add('Author Guidelines', journal.author_guidelines);
  add('Reviewer Guidelines', journal.reviewer_guidelines);
  add('Editor Guidelines', journal.editor_guidelines);
  add('Ethical Principles and Publication Policy', journal.publication_ethics);
  add('Open Access Policy', journal.open_access_policy);
  add('Plagiarism Policy', journal.plagiarism_policy);
  add('Article Processing Charges', journal.publication_charges);
  add('Indexing', journal.indexing_info);

  for (const cp of customPages) {
    sections.push({ title: cp.title, text: cp.content });
  }

  const contactParts = [];
  if (journal.contact_email) contactParts.push(`Email: ${journal.contact_email}`);
  if (journal.contact_phone) contactParts.push(`Phone: ${journal.contact_phone}`);
  if (journal.contact_address) contactParts.push(`Address: ${htmlToText(journal.contact_address)}`);
  if (contactParts.length > 0) {
    sections.push({ title: 'Contact Information', text: contactParts.join('\n') });
  }

  return sections;
}

exports.exportJournalPdf = asyncHandler(async (req, res) => {
  const data = await fetchJournalExportData(req.params.slug);
  const { journal } = data;
  const sections = buildJournalSections(data);
  const coverBuffer = await loadImageBuffer(journal.cover_image);

  const filename = `${sanitizeFilename(journal.name)}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 55, bottom: 55, left: 50, right: 50 },
    bufferPages: true,
    info: {
      Title: journal.name,
      Author: 'S3 Publications',
      Subject: journal.subject_area || 'Academic Journal Details',
    },
  });

  doc.pipe(res);

  // Header Banner
  doc.rect(0, 0, doc.page.width, 72).fill(BRAND_PRIMARY);
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11).text('S3 PUBLICATIONS', 50, 20);
  doc.font('Helvetica').fontSize(9).text('Academic Journal Information & Guidelines', 50, 36);

  doc.y = 92;

  // Title & Cover
  const startY = doc.y;
  if (coverBuffer) {
    try {
      doc.image(coverBuffer, 50, startY, { fit: [100, 130] });
    } catch {
      // Ignore unsupported image format
    }
  }

  const textX = coverBuffer ? 168 : 50;
  const textWidth = doc.page.width - textX - 50;

  if (journal.subject_area) {
    doc.fillColor(BRAND_PRIMARY).font('Helvetica-Bold').fontSize(9.5)
      .text(journal.subject_area.toUpperCase(), textX, startY, { width: textWidth });
  }
  doc.fillColor(BRAND_DARK).font('Helvetica-Bold').fontSize(18)
    .text(journal.name, textX, doc.y + 4, { width: textWidth });

  const metaLines = [
    journal.issn_print ? `Print ISSN: ${journal.issn_print}` : null,
    journal.issn_online ? `Online ISSN: ${journal.issn_online}` : null,
    journal.publication_frequency ? `Frequency: ${journal.publication_frequency}` : null,
    journal.language ? `Language: ${journal.language}` : null,
    journal.review_process ? `Review Process: ${journal.review_process}` : null,
    journal.year_started ? `Year Started: ${journal.year_started}` : null,
  ].filter(Boolean);

  if (metaLines.length) {
    doc.moveDown(0.5);
    doc.fillColor(BRAND_MUTED).font('Helvetica').fontSize(10)
      .text(metaLines.join('  |  '), textX, doc.y, { width: textWidth });
  }

  doc.y = Math.max(doc.y + 18, coverBuffer ? startY + 145 : doc.y + 18);
  doc.x = 50;

  // Divider
  doc.moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).strokeColor('#B9D2E8').lineWidth(1).stroke();
  doc.moveDown(1);

  // Sections
  for (let idx = 0; idx < sections.length; idx++) {
    const sec = sections[idx];
    if (doc.y > doc.page.height - doc.page.margins.bottom - 50) doc.addPage();
    doc.fillColor(BRAND_PRIMARY).font('Helvetica-Bold').fontSize(13).text(sec.title, 50, doc.y);
    doc.moveDown(0.35);
    doc.fillColor(BRAND_DARK).font('Helvetica').fontSize(10.5)
      .text(sec.text, 50, doc.y, { width: doc.page.width - 100, lineGap: 3, align: 'left' });
    if (idx < sections.length - 1) doc.moveDown(1);
  }

  // Page numbers (temporarily zero bottom margin so PDFKit does not auto-add blank pages)
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const savedBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.fillColor('#9CA3AF').font('Helvetica').fontSize(8.5)
      .text(
        `S3 Publications — ${journal.name}   |   Page ${i + 1} of ${range.count}`,
        50,
        doc.page.height - 35,
        { width: doc.page.width - 100, align: 'center', lineBreak: false }
      );
    doc.page.margins.bottom = savedBottom;
  }

  doc.end();
});

exports.exportJournalDocx = asyncHandler(async (req, res) => {
  const data = await fetchJournalExportData(req.params.slug);
  const { journal } = data;
  const sections = buildJournalSections(data);
  const coverBuffer = await loadImageBuffer(journal.cover_image);

  const children = [
    new Paragraph({
      children: [
        new TextRun({ text: 'S3 PUBLICATIONS', bold: true, color: '163A63', size: 22 }),
      ],
      spacing: { after: 80 },
    }),
    new Paragraph({
      text: journal.name,
      heading: HeadingLevel.TITLE,
      spacing: { after: 120 },
    }),
  ];

  if (journal.subject_area) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: journal.subject_area, bold: true, color: '163A63', size: 22 })],
        spacing: { after: 200 },
      })
    );
  }

  if (coverBuffer) {
    try {
      children.push(
        new Paragraph({
          children: [
            new ImageRun({
              data: coverBuffer,
              transformation: { width: 140, height: 185 },
            }),
          ],
          spacing: { after: 200 },
        })
      );
    } catch {
      // Ignore unsupported image format
    }
  }

  const metaPairs = [
    ['Print ISSN', journal.issn_print],
    ['Online ISSN', journal.issn_online],
    ['Subject Area', journal.subject_area],
    ['Publication Frequency', journal.publication_frequency],
    ['Publication Format', journal.publication_format],
    ['Language', journal.language],
    ['Review Process', journal.review_process],
    ['Year Started', journal.year_started ? String(journal.year_started) : null],
    ['Contact Email', journal.contact_email],
  ].filter(([, val]) => Boolean(val));

  if (metaPairs.length > 0) {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: metaPairs.map(([label, val]) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: 32, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 1, color: 'E5E7EB' },
                  bottom: { style: BorderStyle.SINGLE, size: 1, color: 'E5E7EB' },
                  left: { style: BorderStyle.SINGLE, size: 1, color: 'E5E7EB' },
                  right: { style: BorderStyle.SINGLE, size: 1, color: 'E5E7EB' },
                },
                children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, size: 20 })] })],
              }),
              new TableCell({
                width: { size: 68, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 1, color: 'E5E7EB' },
                  bottom: { style: BorderStyle.SINGLE, size: 1, color: 'E5E7EB' },
                  left: { style: BorderStyle.SINGLE, size: 1, color: 'E5E7EB' },
                  right: { style: BorderStyle.SINGLE, size: 1, color: 'E5E7EB' },
                },
                children: [new Paragraph({ children: [new TextRun({ text: String(val), size: 20 })] })],
              }),
            ],
          })
        ),
      }),
      new Paragraph({ text: '', spacing: { after: 200 } })
    );
  }

  for (const sec of sections) {
    children.push(
      new Paragraph({
        text: sec.title,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 100 },
      })
    );
    const paragraphs = sec.text.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
    for (const p of paragraphs) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: p, size: 22 })],
          spacing: { after: 120 },
          alignment: AlignmentType.LEFT,
        })
      );
    }
  }

  const wordDoc = new Document({
    sections: [{ properties: {}, children }],
  });

  const buffer = await Packer.toBuffer(wordDoc);
  const filename = `${sanitizeFilename(journal.name)}.docx`;
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buffer);
});

exports.exportArticlePdf = asyncHandler(async (req, res) => {
  const idOrSlug = req.params.id;
  const isNumeric = /^\d+$/.test(String(idOrSlug));
  const articles = await query(
    `SELECT a.*, j.name AS journal_name, j.short_name AS journal_short_name, j.issn_print, j.issn_online,
            v.volume_number, v.year AS volume_year, i.issue_number, i.title AS issue_title
     FROM articles a
     JOIN journals j ON j.id = a.journal_id
     LEFT JOIN volumes v ON v.id = a.volume_id
     LEFT JOIN issues i ON i.id = a.issue_id
     WHERE ${isNumeric ? 'a.id = ?' : 'a.slug = ?'} AND a.status = 'published'
     LIMIT 1`,
    [idOrSlug]
  );

  if (!articles.length) {
    throw new AppError('Article not found.', 404);
  }

  const article = articles[0];
  const settingRows = await query(
    "SELECT setting_value FROM website_settings WHERE setting_key = 'allow_export' LIMIT 1"
  );
  const globalAllowExport = settingRows.length > 0 && (settingRows[0].setting_value === 'true' || settingRows[0].setting_value === '1');
  if (!globalAllowExport) {
    throw new AppError('Export is disabled.', 403);
  }

  const authors = await query(
    'SELECT * FROM article_authors WHERE article_id = ? ORDER BY sort_order ASC, id ASC',
    [article.id]
  );

  const stripHtml = (val) =>
    String(val || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();

  const filename = `${sanitizeFilename(article.slug || article.title || `article_${article.id}`)}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  doc.pipe(res);

  // Journal Header
  doc
    .fontSize(10)
    .fillColor(BRAND_PRIMARY)
    .text(article.journal_name || 'S3 Publications', { align: 'left' });
  const issnParts = [
    article.issn_print ? `ISSN (Print): ${article.issn_print}` : null,
    article.issn_online ? `ISSN (Online): ${article.issn_online}` : null,
  ].filter(Boolean);
  if (issnParts.length) {
    doc.fontSize(8.5).fillColor(BRAND_MUTED).text(issnParts.join('  |  '));
  }
  doc.moveDown(0.5);
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#E5E7EB').stroke();
  doc.moveDown(0.8);

  // Article Type & Title
  if (article.article_type) {
    doc.fontSize(9.5).fillColor(BRAND_PRIMARY).text(article.article_type.toUpperCase());
    doc.moveDown(0.25);
  }
  doc.fontSize(16).fillColor(BRAND_DARK).text(article.title || 'Untitled Article');
  doc.moveDown(0.6);

  // Authors
  if (authors.length) {
    const authorNames = authors
      .map((a) => `${a.name}${a.is_corresponding ? '*' : ''}`)
      .join(', ');
    doc.fontSize(10.5).fillColor(BRAND_DARK).text(authorNames);
    const affiliations = authors
      .filter((a) => a.affiliation || (a.is_corresponding && a.email))
      .map((a) => {
        const parts = [a.name, a.affiliation, a.is_corresponding && a.email ? `Email: ${a.email}` : null].filter(Boolean);
        return parts.join(' — ');
      });
    if (affiliations.length) {
      doc.moveDown(0.2);
      doc.fontSize(8.5).fillColor(BRAND_MUTED).text(affiliations.join('\n'));
    }
    doc.moveDown(0.6);
  }

  // Publication Details
  const pubMeta = [
    article.volume_number ? `Volume ${article.volume_number}${article.volume_year ? ` (${article.volume_year})` : ''}` : null,
    article.issue_number ? `Issue ${article.issue_number}` : null,
    article.pages ? `Pages: ${article.pages}` : null,
    article.published_date ? `Published: ${String(article.published_date).slice(0, 10)}` : null,
    article.doi ? `DOI: ${article.doi}` : null,
  ].filter(Boolean);
  if (pubMeta.length) {
    doc.fontSize(9).fillColor(BRAND_MUTED).text(pubMeta.join('  |  '));
    doc.moveDown(0.8);
  }

  // Abstract / Content
  if (article.abstract) {
    doc.fontSize(11).fillColor(BRAND_PRIMARY).text('Abstract');
    doc.moveDown(0.25);
    doc.fontSize(10).fillColor(BRAND_DARK).text(stripHtml(article.abstract), { align: 'justify', lineGap: 2 });
    doc.moveDown(0.7);
  }

  // Keywords
  if (article.keywords) {
    doc.fontSize(10).fillColor(BRAND_PRIMARY).text('Keywords: ', { continued: true });
    doc.fillColor(BRAND_DARK).text(article.keywords);
    doc.moveDown(0.6);
  }

  doc.end();
});
