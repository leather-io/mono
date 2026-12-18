import type { PsbtApprovalPolicyUse } from '@leather.io/bitcoin';

import type { BitcoinApprovalPolicy } from './bitcoin-psbt-approval.types';

export function toApprovalPolicy(
  policy: PsbtApprovalPolicyUse,
  broadcastRequested: boolean
): BitcoinApprovalPolicy {
  const shownInputs = policy.targets.length > 0 ? policy.targets : policy.inputs;
  const thresholdKeys = new Set(
    policy.keys.filter(key => key.role === 'signer').map(key => key.publicKey)
  );
  const signatureCounts = shownInputs.map(
    input => input.validSigners.filter(signer => thresholdKeys.has(signer)).length
  );
  return {
    address: policy.address,
    script: policy.script,
    trust: policy.trust,
    signaturesPresent: signatureCounts.length > 0 ? Math.min(...signatureCounts) : 0,
    signers: policy.keys.map(({ publicKey, role }) => ({
      publicKey,
      role,
      isAccount: publicKey === policy.accountPublicKey,
      hasSigned:
        shownInputs.length > 0 &&
        shownInputs.every(input => input.validSigners.includes(publicKey)),
    })),
    completion: policy.completion,
    totals: policy.totals,
    broadcastRequested,
  };
}
