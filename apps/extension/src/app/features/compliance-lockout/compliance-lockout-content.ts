export const lockoutCopy = {
  title: 'Leather is locked',
  body: 'An address in one of your wallets is restricted, so Leather can’t show balances or make transactions.',
  whyCta: 'Why am I seeing this?',
  disputeCta: 'Dispute this',
};

export const whyLockedCopy = {
  title: 'Why Leather is locked',
  paragraphs: [
    'Leather checks wallet addresses against sanctions and risk data. One of yours matched, so we can’t provide service in this app.',
    'Your funds stay on the blockchain and remain under your control.',
  ],
  backupLink(walletName: string) {
    return `Back up ${walletName} Secret Key`;
  },
};

const complianceEmail = 'compliance@leather.io';
const disputeSubject = 'Dispute: Leather account restricted';
const supportSubject = 'Transaction couldn’t be completed';

function createComplianceMailto(subject: string, message: string) {
  const body = [
    'Hi Leather team,',
    '',
    message,
    '',
    'Anything else we should know? (optional)',
    '',
    '',
    '— Filled in by Leather —',
    `App version: Leather ${VERSION} (extension)`,
    `Time: ${new Date().toISOString()}`,
  ].join('\n');
  return `mailto:${complianceEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function getDisputeMailto() {
  return createComplianceMailto(
    disputeSubject,
    'Leather says one of my addresses is restricted, and I think this is a mistake.'
  );
}

export function getSupportMailto() {
  return createComplianceMailto(supportSubject, 'A transaction couldn’t be completed.');
}
