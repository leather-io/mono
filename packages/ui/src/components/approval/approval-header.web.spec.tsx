import type { ComponentProps } from 'react';

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, expectTypeOf, test, vi } from 'vitest';

import { ApprovalHeader } from './approval-header.web';
import { longUnbroken, textShorteningStyles } from './approval.test-utils.web';

type HeaderProps = ComponentProps<typeof ApprovalHeader>;
type Requester = HeaderProps['requester'];
type Account = NonNullable<HeaderProps['account']>;

const address = 'SP2J6ZY48GV1EZ5V2V5RB9MP66SW86PYKKNRV9EJ7';
const mainnet: HeaderProps['network'] = { id: 'mainnet', name: 'Mainnet' };
const shortAddress = 'SP2J…9EJ7';
const account: Account = { icon: 'pizza', signer: 'software', name: 'Account 1', address };
const site = {
  origin: 'https://app.bitflow.finance',
  connection: 'connected',
} satisfies Requester;
const context: NonNullable<Requester['context']> = {
  status: 'blocked',
  label: 'Reported site',
  description: 'This example site is reported for stealing funds.',
};
const leatherMark = 'leather-lettermark';
const globe = 'globe';
const networkWords: [HeaderProps['network']['id'], string][] = [
  ['mainnet', 'Mainnet'],
  ['testnet', 'Testnet'],
  ['testnet4', 'Testnet4'],
  ['signet', 'Signet'],
  ['devnet', 'Devnet'],
];

interface InternalRequesterWithSite {
  source: 'internal';
  origin: string;
  connection: 'connected';
}

function header(props: Partial<HeaderProps> = {}) {
  return render(<ApprovalHeader requester={site} network={mainnet} {...props} />);
}

function detailsButton() {
  return screen.queryByRole('button', {
    name: /Connection details|Reported site|Started in Leather|Lookalike/,
  });
}

function showDetails() {
  fireEvent.click(
    screen.getByRole('button', {
      name: /Connection details|Reported site|Started in Leather|Lookalike/,
    })
  );
  return screen.getByRole('tooltip');
}

afterEach(cleanup);

describe('ApprovalHeader requester', () => {
  test('shows the origin through the origin name, with the site strong', () => {
    const view = header();
    expect(view.container.textContent).toContain('app.bitflow.finance');
    expect(screen.getByText('bitflow.finance').className).not.toContain('ink.text-subdued');
    expect(screen.getByText('app.').className).toContain('ink.text-subdued');
  });

  test('a request started in Leather shows Leather and no site', () => {
    const view = header({ requester: { source: 'internal' } });
    expect(view.container.textContent).toContain('Leather');
    expect(view.container.textContent).not.toContain('leather.io');
    expect(view.container.querySelector('img')).toBeNull();
    expect(detailsButton()).toBeNull();
  });

  test('a framed request shows the frame as the requester and names the page around it', () => {
    const view = header({
      requester: {
        origin: 'https://stx.asigna.io',
        frameOrigin: 'https://app.velar.com',
        connection: 'connected',
      },
    });
    expect(view.container.textContent).toContain('app.velar.com');
    expect(view.container.textContent).not.toContain('asigna');
    expect(showDetails().textContent).toBe('This request came from a frame inside stx.asigna.io.');
  });

  test('a page around the frame that cannot be shown is named Unknown site', () => {
    header({
      requester: {
        origin: 'https://leather.io/evil',
        frameOrigin: 'https://app.velar.com',
        connection: 'connected',
      },
    });
    expect(showDetails().textContent).toBe('This request came from a frame inside Unknown site.');
  });

  test.each<[string, Partial<HeaderProps>, string | undefined]>([
    ['connected', { requester: site }, undefined],
    [
      'not connected',
      { requester: { ...site, connection: 'not-connected' } },
      'You’re not connected to this site.',
    ],
    [
      'WalletConnect',
      { requester: { ...site, connection: 'not-connected', transport: 'walletconnect' } },
      'This request came through WalletConnect.',
    ],
    [
      'connecting',
      { requester: { ...site, connection: 'not-connected' }, account, isConnecting: true },
      undefined,
    ],
    [
      'connecting through WalletConnect',
      {
        requester: { ...site, connection: 'not-connected', transport: 'walletconnect' },
        account,
        isConnecting: true,
      },
      'This request came through WalletConnect.',
    ],
  ])('names the connection when %s', (_, props, label) => {
    header(props);
    if (label === undefined) {
      expect(detailsButton()).toBeNull();
    } else {
      expect(showDetails().textContent).toBe(label);
    }
  });

  test('a new site groups its warning and connection details under one chip', () => {
    header({
      requester: {
        ...site,
        connection: 'not-connected',
        context: {
          kind: 'new-site',
          status: 'caution',
          label: 'New site',
          description: 'First request from this site.',
        },
      },
    });

    const chip = screen.getByRole('button', { name: 'New' });
    expect(detailsButton()).toBeNull();
    expect(screen.queryByRole('img', { name: /^New site/ })).toBeNull();
    fireEvent.focus(chip);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toBe(
      'First request from this site. You’re not connected to this site.'
    );
    expect(chip.getAttribute('aria-describedby')).toBe(tooltip.id);
  });

  test('other cautions retain their own warning mark', () => {
    header({
      requester: {
        ...site,
        context: { status: 'caution', label: 'Lookalike', description: 'Check the address.' },
      },
    });
    expect(showDetails().textContent).toBe('Check the address.');
    expect(screen.queryByRole('button', { name: 'New' })).toBeNull();
  });

  test('a reported site groups the name and warning into one trigger', () => {
    header({ requester: { ...site, context } });
    const trigger = screen.getByRole('button', { name: 'app.bitflow.finance, Reported site' });
    expect(trigger.contains(screen.getByText('bitflow.finance'))).toBe(true);
    expect(trigger.hasAttribute('data-reported')).toBe(true);
    expect(trigger.querySelector('button')).toBeNull();
    expect(showDetails().textContent).toBe(context.description);
  });

  test('the context description can be opened when there is a connection note', () => {
    header({ requester: { ...site, connection: 'not-connected', context } });
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(showDetails().textContent).toContain(
      'This example site is reported for stealing funds.'
    );
  });

  test('a neutral context draws no second info mark and is named by the details button', () => {
    header({
      requester: {
        source: 'internal',
        context: { status: 'neutral', label: 'Started in Leather', description: 'You started it.' },
      },
    });
    expect(screen.queryByRole('img')).toBeNull();
    expect(showDetails().textContent).toBe('You started it.');
  });

  test('the details are shown as text, never as markup', () => {
    const description = '<b>bold</b> \u202Eevil';
    header({
      requester: { ...site, connection: 'not-connected', context: { ...context, description } },
    });
    showDetails();
    expect(screen.getByText(description).querySelector('b')).toBeNull();
    expect(screen.getByText(description).className).toContain('isolate');
  });
});

describe('ApprovalHeader account', () => {
  test('shows the name and the short form of the address', () => {
    const view = header({ account });
    expect(screen.getByText('Account 1')).not.toBeNull();
    expect(screen.getByText(shortAddress)).not.toBeNull();
    expect(view.container.textContent).not.toContain(address);
  });

  test('names a Ledger account in text for screen readers only', () => {
    const view = header({ account: { ...account, signer: 'ledger' } });
    expect(view.container.textContent).toContain(`Account 1 · ${shortAddress} · Ledger`);
    expect(screen.getByText(/Ledger/).className).toContain('sr_true');
    view.unmount();
    const vault = header({
      account: { ...account, signer: 'ledger', vault: { name: 'Team Treasury' } },
    });
    expect(vault.container.textContent).toContain('Team Treasury · as Account 1 · Ledger');
    vault.unmount();
    expect(header({ account }).container.textContent).not.toContain('Ledger');
  });

  test('an address too short to shorten is shown whole', () => {
    const view = header({ account: { ...account, address: 'SP2J9EJ7A' } });
    expect(view.container.textContent).toContain('Account 1 · SP2J9EJ7A');
  });

  test('a vault shows its name and the signing account', () => {
    const view = header({ account: { ...account, vault: { name: 'Team Treasury' } } });
    expect(view.container.textContent).toContain('Team Treasury · as Account 1');
    expect(view.container.textContent).not.toContain(address);
    expect(view.container.innerHTML).toContain('vault');
  });

  test('a vault with a blank name shows the fixed label, not a gap', () => {
    const view = header({ account: { ...account, vault: { name: ' \u200B' } } });
    expect(view.container.textContent).toContain('Unnamed account · as Account 1');
  });

  test.each([
    ['blank', ''],
    ['white space', ' \n\t'],
    ['invisible', '\u200B\u2060'],
  ])('a %s name shows the fixed label', (_, name) => {
    const view = header({ account: { ...account, name } });
    expect(view.container.textContent).toContain('Unnamed account');
  });

  test.each([
    ['blank', ''],
    ['a direction override', `${address}\u202Eevil`],
    ['a space', `${address} evil`],
  ])('an address with %s shows the fixed label', (_, value) => {
    const view = header({ account: { ...account, address: value } });
    expect(view.container.textContent).toContain('No address');
    expect(view.container.textContent).not.toContain('evil');
  });

  test('isolates the name and the address', () => {
    header({ account: { ...account, name: `\u202E${longUnbroken}` } });
    expect(screen.getByText(`\u202E${longUnbroken}`).className).toContain('isolate');
    expect(screen.getByText(shortAddress).className).toContain('isolate');
  });

  test('draws no account without one', () => {
    const view = header();
    expect(view.container.textContent).not.toContain('Account');
    expect(view.container.textContent).not.toContain('No address');
  });

  test('a connecting account is drawn like a signing one', () => {
    const view = header({ account, isConnecting: true });
    expect(view.container.textContent).toContain(`Account 1 · ${shortAddress}`);
  });
});

describe('ApprovalHeader requester icon', () => {
  test.each<[string, Partial<HeaderProps>]>([
    ['alone', {}],
    ['beside an account', { account }],
    ['beside a connecting account', { account, isConnecting: true }],
  ])('a site %s shows its own favicon, not the Leather mark', (_, props) => {
    const view = header(props);
    expect(
      screen.getByRole('img', { name: 'Favicon of https://app.bitflow.finance' })
    ).toBeTruthy();
    expect(view.container.innerHTML).not.toContain(leatherMark);
  });

  test('a framed request shows the favicon of the frame, not of the page around it', () => {
    header({
      requester: {
        origin: 'https://stx.asigna.io',
        frameOrigin: 'https://app.velar.com',
        connection: 'connected',
      },
    });
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Favicon of https://app.velar.com' })).toBeTruthy();
  });

  test('only a request started in Leather shows the Leather mark', () => {
    const view = header({ requester: { source: 'internal' }, account });
    expect(view.container.innerHTML).toContain(leatherMark);
    expect(view.container.innerHTML).not.toContain(globe);
    expect(screen.queryByRole('img')).toBeNull();
  });

  test('a site that cannot be shown gets the globe and loads nothing', () => {
    const view = header({
      requester: { origin: 'https://leather.io/evil', connection: 'connected' },
    });
    expect(view.container.innerHTML).toContain(globe);
    expect(view.container.innerHTML).not.toContain(leatherMark);
    expect(screen.queryByRole('img')).toBeNull();
  });

  test('a request started in Leather cannot carry the fields of a site', () => {
    expectTypeOf<InternalRequesterWithSite>().not.toMatchTypeOf<Requester>();
    expectTypeOf<{ source: 'internal' }>().toMatchTypeOf<Requester>();
  });
});

describe('ApprovalHeader details', () => {
  test('a header with nothing to list draws no details button', () => {
    header({ requester: site });
    expect(detailsButton()).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('describes the focused trigger with context followed by connection details', () => {
    header({ requester: { ...site, connection: 'not-connected', context } });
    const trigger = screen.getByRole('button', {
      name: /Connection details|Reported site|Started in Leather|Lookalike/,
    });
    act(() => trigger.focus());

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip.textContent).toBe(
      'This example site is reported for stealing funds. You’re not connected to this site.'
    );
    expect(trigger.getAttribute('aria-describedby')).toBe(tooltip.id);
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  test('Escape closes the details and does not reach the page', () => {
    const onPageKeyDown = vi.fn();
    document.body.addEventListener('keydown', onPageKeyDown);
    header({ requester: { ...site, connection: 'not-connected', context } });
    const tooltip = showDetails();
    fireEvent.keyDown(tooltip, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(onPageKeyDown).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onPageKeyDown).toHaveBeenCalledOnce();
    document.body.removeEventListener('keydown', onPageKeyDown);
  });
});

describe('ApprovalHeader network', () => {
  test.each(networkWords)('%s shows the wallet’s word %s after a hidden label', (id, word) => {
    const view = header({ network: { id, name: word } });
    expect(view.container.textContent).toContain(`Network${word}`);
    expect(screen.getAllByText(word)).toHaveLength(1);
    expect(screen.getByText('Network').className).toContain('sr_true');
  });

  test('mainnet is a transparent neutral badge', () => {
    header();
    expect(screen.getByText('Mainnet').parentElement?.className).toContain('transparent');
    expect(screen.getByText('Mainnet').parentElement?.getAttribute('data-approval-badge')).toBe(
      'default'
    );
  });

  test.each(networkWords.slice(1))('%s is a warning badge', (id, word) => {
    header({ network: { id, name: word } });
    expect(screen.getByText(word).parentElement?.getAttribute('data-approval-badge')).toBe(
      'warning'
    );
  });

  test('a name cannot stand in for the word: a testnet named Mainnet still reads Testnet', () => {
    const view = header({ network: { id: 'testnet', name: 'Mainnet' } });
    expect(view.container.textContent).toContain('NetworkTestnetMainnet');
    expect(screen.getByText('Testnet').parentElement?.getAttribute('data-approval-badge')).toBe(
      'warning'
    );
    expect(screen.getByText('Mainnet').closest('[data-approval-badge]')).toBeNull();
  });

  test.each([
    ['blank', ' '],
    ['invisible', '\u200B'],
  ])('a %s name on mainnet shows Mainnet alone', (_, name) => {
    const view = header({ network: { id: 'mainnet', name } });
    expect(view.container.textContent).toContain('NetworkMainnet');
    expect(view.container.textContent).not.toContain('Unknown network');
  });

  test('a name is compared exactly with the word', () => {
    const view = header({ network: { id: 'mainnet', name: 'mainnet' } });
    expect(view.container.textContent).toContain('NetworkMainnetmainnet');
  });

  test('an id the wallet does not know shows the fixed label as a warning', () => {
    const network: HeaderProps['network'] = { id: 'mainnet', name: 'Mainnet' };
    Object.assign(network, { id: 'regtest' });
    header({ network });
    expect(
      screen.getByText('Unknown network').parentElement?.getAttribute('data-approval-badge')
    ).toBe('warning');
    expect(screen.getByText('Mainnet').closest('[data-approval-badge]')).toBeNull();
  });

  test('a long name is shown in full and isolated', () => {
    const name = `Mainnet \u202E${longUnbroken}`;
    const view = header({ network: { id: 'devnet', name } });
    expect(screen.getByText(name).className).toContain('isolate');
    expect(screen.getByText(name).className).toContain('anywhere');
    textShorteningStyles.forEach(style => expect(view.container.innerHTML).not.toContain(style));
  });
});
