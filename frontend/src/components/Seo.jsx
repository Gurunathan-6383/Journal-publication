import { Helmet } from 'react-helmet-async';

export default function Seo({ title, description }) {
  const fullTitle = title ? `${title} | S3 Publications` : 'S3 Publications - Academic Journal Publishing';
  const desc = description || 'S3 Publications is a professional academic publishing platform for peer-reviewed journals and quality research.';
  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content="website" />
    </Helmet>
  );
}
