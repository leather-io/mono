const proposalIdSeparator = '-';

export function splitProposalId(proposalId: string): [string, string] {
  const evenSplitIndex = Math.ceil(proposalId.length / 2);
  const splitIndex =
    proposalId.charAt(evenSplitIndex) === proposalIdSeparator ? evenSplitIndex + 1 : evenSplitIndex;
  return [proposalId.slice(0, splitIndex), proposalId.slice(splitIndex)];
}
