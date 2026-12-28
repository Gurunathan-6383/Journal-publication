import Seo from '../components/Seo';

const POLICIES = [
  {
    id: 'ethical-principles',
    title: '1. Ethical Principles and Publication Policy',
    paragraphs: [
      'IJCTM is committed to promoting ethical research and responsible scholarly publishing. Authors must ensure that submitted manuscripts represent original research, contain accurate information, and follow appropriate ethical standards.',
      'The journal does not tolerate plagiarism, data fabrication, data falsification, duplicate publication, or other forms of research misconduct. All reported ethical concerns are subject to editorial examination and appropriate action.',
    ],
  },
  {
    id: 'open-access',
    title: '2. Open Access Policy',
    paragraphs: [
      'IJCTM follows an open access publishing approach to support the wider availability and dissemination of scholarly research.',
      'Published articles are made available to readers without subscription barriers. The journal supports the sharing and reuse of academic work under the applicable Creative Commons licensing terms.',
      "The journal's open access and licensing conditions are explained in detail in its Open Access Policy.",
    ],
  },
  {
    id: 'plagiarism-policy',
    title: '3. Plagiarism Policy',
    paragraphs: [
      'IJCTM considers originality an essential requirement for academic publication. All submitted manuscripts may be examined using plagiarism detection tools to identify copied content, inappropriate paraphrasing, duplicate publication, and other forms of unacceptable text reuse.',
      'Authors are responsible for ensuring that all borrowed ideas, quotations, figures, tables, and other materials are properly acknowledged and cited.',
      "Manuscripts that violate the journal's originality requirements may be rejected or subjected to further editorial action.",
    ],
  },
  {
    id: 'peer-review',
    title: '4. Peer Review Policy',
    paragraphs: [
      'IJCTM follows a peer-review process to evaluate the academic quality, originality, relevance, and technical contribution of submitted manuscripts.',
      'Manuscripts are assessed by the editorial team and may be sent to qualified reviewers with relevant subject expertise. Reviewers are expected to provide objective, confidential, and constructive feedback.',
      "Editorial decisions are based on the quality of the manuscript, reviewer comments, and the journal's publication standards.",
    ],
  },
  {
    id: 'authorship-contribution',
    title: '5. Authorship and Contribution Policy',
    paragraphs: [
      'All listed authors must have made meaningful academic or technical contributions to the submitted research. Authors should take responsibility for the accuracy and integrity of their contributions.',
      'The corresponding author is responsible for ensuring that all authors have approved the final manuscript and agreed to its submission to IJCTM.',
      'Any changes to authorship after submission must be communicated to the editorial team with appropriate justification and agreement from the relevant authors.',
    ],
  },
  {
    id: 'conflict-of-interest',
    title: '6. Conflict of Interest Policy',
    paragraphs: [
      'Authors, reviewers, and editors must disclose any financial, professional, personal, or institutional relationships that could influence, or appear to influence, the research or editorial process.',
      'The journal expects all participants to maintain transparency and impartiality. Individuals with relevant conflicts of interest may be excluded from particular editorial or review decisions where necessary.',
    ],
  },
  {
    id: 'research-ethics',
    title: '7. Research Ethics Policy',
    paragraphs: [
      'Research involving human participants, animals, personal information, or sensitive data must follow applicable ethical standards and institutional requirements.',
      'Where applicable, authors must provide details of ethical approval, informed consent, permissions, and other relevant documentation within the manuscript.',
      'Authors are responsible for ensuring that their research has been conducted responsibly and in accordance with applicable ethical requirements.',
    ],
  },
  {
    id: 'data-availability',
    title: '8. Data Availability and Research Transparency',
    paragraphs: [
      'IJCTM encourages authors to maintain accurate research records and provide sufficient methodological information to support transparency and reproducibility.',
      'Authors should clearly explain the availability of research data, software, code, datasets, and other materials where relevant and permitted.',
      'Any restrictions relating to data access, privacy, confidentiality, or legal requirements should be clearly stated.',
    ],
  },
  {
    id: 'ai-use',
    title: '9. Use of Artificial Intelligence',
    paragraphs: [
      'Authors must disclose the use of artificial intelligence tools when such tools have contributed materially to manuscript preparation, research analysis, or content generation, where applicable.',
      'AI tools cannot be listed as authors. Authors remain fully responsible for the accuracy, originality, references, and integrity of all submitted content.',
      'The use of AI must not replace appropriate human responsibility, research validation, or ethical decision-making.',
    ],
  },
  {
    id: 'copyright-licensing',
    title: '10. Copyright and Licensing Policy',
    paragraphs: [
      'Authors must ensure that submitted work does not violate the copyright or intellectual property rights of others.',
      "The journal's copyright and licensing conditions are explained in its Open Access Policy. Authors are responsible for obtaining permission to reproduce copyrighted materials wherever required.",
    ],
  },
  {
    id: 'corrections-retractions-withdrawal',
    title: '11. Corrections, Retractions, and Withdrawal Policy',
    paragraphs: [
      'IJCTM aims to maintain the accuracy and integrity of its published academic record.',
      'If significant errors, ethical concerns, or research misconduct are identified before or after publication, the editorial team may investigate the matter and take appropriate action.',
      'Depending on the circumstances, actions may include corrections, withdrawal of manuscripts, expressions of concern, or retraction of published articles.',
    ],
  },
  {
    id: 'complaints-appeals',
    title: '12. Complaints and Appeals Policy',
    paragraphs: [
      'IJCTM welcomes genuine concerns regarding editorial decisions, peer-review procedures, publication ethics, and journal practices.',
      'Authors may submit complaints or appeals to the editorial team with relevant explanations and supporting information. All concerns will be considered fairly and reviewed according to the nature of the issue.',
      'The journal aims to maintain transparency, confidentiality, and impartiality while addressing complaints and appeals.',
    ],
  },
];

const RESPONSIBILITIES = [
  'Submit original and unpublished research.',
  'Provide accurate research findings and supporting information.',
  'Acknowledge all relevant sources and contributions.',
  'Disclose conflicts of interest and applicable funding information.',
  'Obtain necessary ethical approvals and permissions.',
  "Follow the journal's submission and publication guidelines.",
  'Cooperate with the editorial team during review and publication.',
];

export default function PoliciesPage() {
  return (
    <div>
      <Seo
        title="Journal Policies"
        description="Policies of the International Journal of Computational Techniques and Methods (IJCTM), including publication ethics, open access, peer review, plagiarism, and editorial responsibilities."
      />

      <section className="bg-brand-50/60 border-b border-brand-100 py-8 md:py-10">
        <div className="container-page">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900">IJCTM – Journal Policies</h1>
          <p className="mt-4 text-lg text-gray-600 max-w-4xl leading-8">
            The International Journal of Computational Techniques and Methods (IJCTM) is committed to maintaining high standards of academic quality, publication integrity, transparency, and ethical research practices.
          </p>
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="container-page max-w-5xl space-y-6">
          <article className="bg-white border border-brand-100 rounded-xl p-6 md:p-8 shadow-sm">
            <h2 className="text-2xl font-bold text-gray-900">About Our Policies</h2>
            <p className="mt-4 text-gray-600 leading-7">
              The <span className="font-semibold text-gray-800">International Journal of Computational Techniques and Methods (IJCTM)</span> is committed to maintaining high standards of academic quality, publication integrity, transparency, and ethical research practices. The journal follows established scholarly publishing principles to ensure fairness, confidentiality, originality, and accountability throughout the publication process.
            </p>
            <p className="mt-4 text-gray-600 leading-7">
              These policies define the responsibilities of authors, reviewers, editors, and other participants involved in the publication process. All contributors are expected to understand and follow the journal&apos;s policies before submitting or reviewing a manuscript.
            </p>
          </article>

          {POLICIES.map((policy) => (
            <article
              key={policy.id}
              id={policy.id}
              className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm scroll-mt-24"
            >
              <h2 className="text-2xl font-bold text-gray-900">{policy.title}</h2>
              <div className="mt-4 space-y-4">
                {policy.paragraphs.map((text, idx) => (
                  <p key={idx} className="text-gray-600 leading-7">{text}</p>
                ))}
              </div>
            </article>
          ))}

          <article className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm">
            <h2 className="text-2xl font-bold text-gray-900">Responsibilities of Authors and Contributors</h2>
            <p className="mt-4 text-gray-600 leading-7">All authors and contributors submitting manuscripts to IJCTM are expected to:</p>
            <ul className="mt-4 list-disc pl-6 space-y-2 text-gray-700">
              {RESPONSIBILITIES.map((item) => (
                <li key={item} className="leading-7">{item}</li>
              ))}
            </ul>
          </article>

          <article className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm">
            <h2 className="text-2xl font-bold text-gray-900">Policy Compliance</h2>
            <p className="mt-4 text-gray-600 leading-7">
              Submission of a manuscript to IJCTM indicates that the authors agree to follow the journal&apos;s applicable publication policies and ethical requirements.
            </p>
            <p className="mt-4 text-gray-600 leading-7">
              IJCTM reserves the right to evaluate reported policy violations and take appropriate editorial action to protect the integrity of the scholarly publication record.
            </p>
            <p className="mt-4 text-gray-600 leading-7">
              For questions or clarification regarding any journal policy, authors and readers may contact the IJCTM editorial team through the journal&apos;s official contact details.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
