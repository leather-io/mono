import type { ComponentProps } from 'react';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
const longestLabel = 'a'.repeat(63);
const longestHost = `${[longestLabel, longestLabel, longestLabel].join('.')}.${'b'.repeat(48)}.evil.example`;
const overlongHost = longestHost.replace('evil', 'evils');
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
  return screen.queryByRole('button', { name: /^Connection details/ });
}

afterEach(cleanup);

describe('ApprovalHeader requester', () => {
  test('shows the origin through the origin name, with the site strong', () => {
    const view = header();
    expect(view.container.textContent).toContain('app.bitflow.finance');
    expect(screen.getByText('bitflow.finance').className).not.toContain('ink.text-subdued');
    expect(screen.getByText('app.').className).toContain('ink.text-subdued');
  });

  test.each([
    ['a path', 'https://leather.io/evil'],
    ['user info', 'https://leather.io@evil.example'],
    ['a direction override', 'https://app.bitflow.finance\u202Emoc.live'],
    ['no scheme', 'leather.io'],
    ['blank text', ''],
  ])('shows the fixed label and none of the input for %s', (_, origin) => {
    const view = header({ requester: { origin, connection: 'connected' } });
    expect(view.container.textContent).toContain('Unknown site');
    expect(view.container.textContent).not.toContain('leather.io');
    expect(view.container.textContent).not.toContain('evil');
    expect(view.container.textContent).not.toContain('moc.live');
    expect(view.container.querySelector('img')).toBeNull();
  });

  test('shows a long host in full', () => {
    const origin = `https://${'leather.io.'.repeat(8)}evil.example`;
    const view = header({ requester: { origin, connection: 'connected' } });
    expect(view.container.textContent).toContain(`${'leather.io.'.repeat(8)}evil.example`);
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
    expect(detailsButton()?.getAttribute('aria-label')).toBe(
      'Connection details · Inside stx.asigna.io'
    );
  });

  test('a page around the frame that cannot be shown is named Unknown site', () => {
    header({
      requester: {
        origin: 'https://leather.io/evil',
        frameOrigin: 'https://app.velar.com',
        connection: 'connected',
      },
    });
    expect(detailsButton()?.getAttribute('aria-label')).toBe(
      'Connection details · Inside Unknown site'
    );
  });

  test.each<[string, Partial<HeaderProps>, string | undefined]>([
    ['connected', { requester: site }, undefined],
    [
      'not connected',
      { requester: { ...site, connection: 'not-connected' } },
      'Connection details · Not connected to this site',
    ],
    [
      'WalletConnect',
      { requester: { ...site, connection: 'not-connected', transport: 'walletconnect' } },
      'Connection details · Through WalletConnect',
    ],
    [
      'connecting',
      { requester: { ...site, connection: 'not-connected' }, connecting: account },
      undefined,
    ],
    [
      'connecting through WalletConnect',
      {
        requester: { ...site, connection: 'not-connected', transport: 'walletconnect' },
        connecting: account,
      },
      'Connection details · Through WalletConnect',
    ],
  ])('names the connection when %s', (_, props, label) => {
    header(props);
    expect(detailsButton()?.getAttribute('aria-label')).toBe(label);
  });

  test('the context alone is a named mark with no details button', () => {
    header({ requester: { ...site, context } });
    const mark = screen.getByRole('img', {
      name: 'Reported site. This example site is reported for stealing funds.',
    });
    expect(mark.hasAttribute('title')).toBe(false);
    expect(detailsButton()).toBeNull();
  });

  test('the context description can be opened when there is a connection note', () => {
    header({ requester: { ...site, connection: 'not-connected', context } });
    expect(screen.getByRole('img', { name: /^Reported site/ })).not.toBeNull();
    const button = detailsButton();
    expect(button).not.toBeNull();
    if (button) fireEvent.click(button);
    const dialog = screen.getByRole('dialog', { name: 'Connection details' });
    expect(dialog.textContent).toContain('Reported site');
    expect(dialog.textContent).toContain('This example site is reported for stealing funds.');
    expect(screen.getByRole('button', { name: 'Close' })).not.toBeNull();
  });

  test('a neutral context draws no second info mark and is named by the details button', () => {
    header({
      requester: {
        source: 'internal',
        context: { status: 'neutral', label: 'Started in Leather', description: 'You started it.' },
      },
    });
    expect(screen.queryByRole('img')).toBeNull();
    expect(detailsButton()?.getAttribute('aria-label')).toBe(
      'Connection details · Started in Leather · You started it.'
    );
  });

  test('the details are shown as text, never as markup', () => {
    const description = '<b>bold</b> \u202Eevil';
    header({
      requester: { ...site, connection: 'not-connected', context: { ...context, description } },
    });
    const button = detailsButton();
    if (button) fireEvent.click(button);
    const dialog = screen.getByRole('dialog', { name: 'Connection details' });
    expect(dialog.querySelector('b')).toBeNull();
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
    const view = header({ connecting: account });
    expect(view.container.textContent).toContain(`Account 1 · ${shortAddress}`);
  });
});

describe('ApprovalHeader requester icon', () => {
  test.each<[string, Partial<HeaderProps>]>([
    ['alone', {}],
    ['beside an account', { account }],
    ['beside a connecting account', { connecting: account }],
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

describe('ApprovalHeader host length', () => {
  test('shows a host of 253 characters in full', () => {
    expect(longestHost).toHaveLength(253);
    expect(overlongHost).toHaveLength(254);
    const view = header({
      requester: { origin: `https://${longestHost}`, connection: 'connected' },
    });
    expect(view.container.textContent).toContain(longestHost);
  });

  test.each([
    ['254 characters and legal labels', overlongHost],
    ['a label of 64 characters', `${longestLabel}a.evil.example`],
  ])('a host with %s is an unknown site', (_, host) => {
    const view = header({ requester: { origin: `https://${host}`, connection: 'connected' } });
    expect(view.container.textContent).toContain('Unknown site');
    expect(view.container.textContent).not.toContain('.example');
    expect(screen.queryByRole('img')).toBeNull();
  });
});

describe('ApprovalHeader details', () => {
  function open() {
    header({ requester: { ...site, connection: 'not-connected', context } });
    const button = detailsButton();
    if (button) fireEvent.click(button);
    return screen.getByRole('dialog', { name: 'Connection details' });
  }

  test('a header with nothing to list draws no details button', () => {
    header({ requester: site });
    expect(detailsButton()).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  test('lists the context, then the connection, in a named block', () => {
    const dialog = open();
    const lines = screen.getByRole('group', { name: 'Connection details' });
    expect(Array.from(lines.children).map(line => line.textContent)).toEqual([
      'Reported site',
      'This example site is reported for stealing funds.',
      'Not connected to this site',
    ]);
    expect(lines.getAttribute('tabindex')).toBeNull();
    expect(dialog.contains(screen.getByRole('button', { name: 'Close' }))).toBe(true);
    expect(lines.contains(screen.getByRole('button', { name: 'Close' }))).toBe(false);
  });

  test('the lines are a tab stop only when they do not fit', () => {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(96);
    const scrollHeight = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(96);
    open();
    const fitting = screen.getByRole('group', { name: 'Connection details' });
    expect(fitting.getAttribute('tabindex')).toBeNull();
    cleanup();
    scrollHeight.mockReturnValue(97);
    open();
    const overflowing = screen.getByRole('group', { name: 'Connection details' });
    expect(overflowing.getAttribute('tabindex')).toBe('0');
    vi.restoreAllMocks();
  });

  test('Escape closes the details and does not reach the page', () => {
    const onPageKeyDown = vi.fn();
    document.body.addEventListener('keydown', onPageKeyDown);
    const dialog = open();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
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

  test('mainnet is plain text', () => {
    header();
    expect(screen.getByText('Mainnet').className).not.toContain('yellow');
  });

  test.each(networkWords.slice(1))('%s is a warning badge', (id, word) => {
    header({ network: { id, name: word } });
    expect(screen.getByText(word).className).toContain('yellow');
  });

  test('a name cannot stand in for the word: a testnet named Mainnet still reads Testnet', () => {
    const view = header({ network: { id: 'testnet', name: 'Mainnet' } });
    expect(view.container.textContent).toContain('NetworkTestnetMainnet');
    expect(screen.getByText('Testnet').className).toContain('yellow');
    expect(screen.getByText('Mainnet').className).not.toContain('yellow');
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
    expect(screen.getByText('Unknown network').className).toContain('yellow');
    expect(screen.getByText('Mainnet').className).not.toContain('yellow');
  });

  test('a long name is shown in full and isolated', () => {
    const name = `Mainnet \u202E${longUnbroken}`;
    const view = header({ network: { id: 'devnet', name } });
    expect(screen.getByText(name).className).toContain('isolate');
    expect(screen.getByText(name).className).toContain('anywhere');
    textShorteningStyles.forEach(style => expect(view.container.innerHTML).not.toContain(style));
  });
});
