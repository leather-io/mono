import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import {
  ApprovalAccountAvatar,
  ApprovalOriginName,
  ApprovalRequesterIcon,
} from './approval-identity.web';
import { ResizeObserverStub, resizeCallbacks } from './approval.test-utils.web';

const unknownSite = 'Unknown site';
const quietColor = 'ink.text-subdued';
const wrapStyle = 'ov-wrap_anywhere';
const notSecureTile = 'ink.component-background-default';
const leatherMark = 'leather-lettermark';
const globe = 'globe';
const ledgerBadge = 'ledger';
const vaultIcon = 'vault';
const securePrefix = 'https://';
const longestLabel = 'a'.repeat(63);
const longestHost = `${[longestLabel, longestLabel, longestLabel].join('.')}.${'b'.repeat(52)}.evil.com`;
const overlongHost = longestHost.replace('evil', 'evils');

const unknownOriginsWithLeatherHost = [
  'https://user:pw@leather.io',
  'https://leather.io/path',
  'https://leather.io?x=1',
  'https://leather.io#f',
  ' https://leather.io',
  'https://leather.io ',
  'https://leather.io:0443',
  'https://leather.io.',
  'https://le\u200Bather.io',
];

const unknownOrigins = [
  ...unknownOriginsWithLeatherHost,
  'not an origin',
  '',
  'leather.io',
  'leather.io ✓ verified',
  'https://leather.io (verified)',
  'https://leather.io%20evil.com',
  '\u202Eoi.rehtael',
  'https://leather.io\u202Emoc.live',
  'https://leather..io',
  'https://',
  'ftp://leather.io',
  'blob:https://leather.io/1234',
  'data:text/html,leather.io',
  'javascript:alert(1)',
  'leather.io:443',
  'https://leather.io@evil.com',
  'https://leather.io\\@evil.com',
  'https:leather.io',
  'https:///leather.io',
  'https://lea\nther.io',
  'https://leather.io//',
  'https://127.1',
  'https://%6c%65ather.io',
  'https://lеather.io',
  'https://Kelvin.io',
  'https://[0:0:0:0:0:0:0:1]',
];

const hostsOnlyALenientParserAccepts = [
  'leather.io%20evil.com',
  'leather.io(verified)',
  'leather.io evil.com',
  'leather.io,evil.com',
  'lea*ther.io',
  '.leather.io',
  'lеather.io',
  '[::1',
  '',
];

class LenientUrl {
  protocol = 'https:';
  port = '';
  hostname: string;
  host: string;
  origin: string;

  constructor(input: string) {
    this.hostname = input.slice(securePrefix.length);
    this.host = this.hostname;
    this.origin = input;
  }
}

afterEach(() => vi.unstubAllGlobals());

describe(ApprovalOriginName.name, () => {
  test.each([
    ['https://app.bitflow.finance', 'app.', 'bitflow.finance'],
    ['https://app.bitflow.finance:8443', 'app.', 'bitflow.finance:8443'],
    ['HTTPS://App.Bitflow.Finance:443/', 'app.', 'bitflow.finance'],
    ['http://localhost:3000', 'http://', 'localhost:3000'],
    ['http://localhost:80', 'http://', 'localhost'],
    ['https://leather.io.evil.com', 'leather.io.', 'evil.com'],
    ['https://app.leather.io.phish.co.uk', 'app.leather.io.', 'phish.co.uk'],
    [
      'https://a.b.c.d.e.very-long-subdomain.leather.io.evil.com',
      'a.b.c.d.e.very-long-subdomain.leather.io.',
      'evil.com',
    ],
    ['https://leather.io.evil.web.app', 'leather.io.', 'evil.web.app'],
    ['https://leather.io.evil.com.tr', 'leather.io.', 'evil.com.tr'],
    ['https://leather.io.x.herokuapp.com', 'leather.io.', 'x.herokuapp.com'],
    ['https://leather.io.x.s3.amazonaws.com', 'leather.io.', 'x.s3.amazonaws.com'],
    ['https://a.b.github.io', 'a.', 'b.github.io'],
    ['https://sub.example.co.uk', 'sub.', 'example.co.uk'],
    ['https://sub.example.co.uk:8443', 'sub.', 'example.co.uk:8443'],
    ['https://leather.io.foo.invalidtld', 'leather.io.', 'foo.invalidtld'],
    ['https://leather.io.-x.evil.com', 'leather.io.-x.', 'evil.com'],
    ['https://leather.io.x-.evil.com', 'leather.io.x-.', 'evil.com'],
    ['https://app.leather-.io.evil.com', 'app.leather-.io.', 'evil.com'],
    ['http://leather.io.-x.evil.com', 'http://leather.io.-x.', 'evil.com'],
    ['https://leather.io.-x.evil.co.uk:8443', 'leather.io.-x.', 'evil.co.uk:8443'],
  ])('shows %s in full, with %s quiet and %s strong', (origin, quiet, strong) => {
    const { container } = render(<ApprovalOriginName origin={origin} />);

    expect(container.textContent).toBe(`${quiet}${strong}`);
    expect(screen.getByText(quiet).className).toContain(quietColor);
    expect(screen.getByText(strong).className).not.toContain(quietColor);
  });

  test.each([
    'https://192.168.0.1:8080',
    'https://[::1]:3000',
    'https://xn--lather-3of.io',
    'https://evil.web.app',
    'https://evil.com.tr',
    'https://x.herokuapp.com',
    'https://x.s3.amazonaws.com',
    'https://b.github.io',
    'https://example.co.uk',
    'https://foo.invalidtld',
    'https://github.io',
  ])('shows the host of %s all strong', origin => {
    const host = origin.slice(securePrefix.length);
    const { container } = render(<ApprovalOriginName origin={origin} />);

    expect(container.textContent).toBe(host);
    expect(screen.getByText(host).className).not.toContain(quietColor);
  });

  test('keeps both parts of a fitting name visible', () => {
    const { container } = render(<ApprovalOriginName origin="https://app.bitflow.finance" />);

    expect(screen.getByText('app.').className).toContain(wrapStyle);
    expect(screen.getByText('bitflow.finance').className).toContain(wrapStyle);
    expect(container.innerHTML).not.toContain('nowrap');
    expect(container.innerHTML).not.toContain('trunc_');
    expect(container.innerHTML).not.toContain('lc_');
    expect(container.innerHTML).not.toContain('tov_');
    expect(container.innerHTML).not.toContain('ov_hidden');
    expect(container.innerHTML).not.toContain('title=');
  });

  test('reveals only overflowing origins and keeps the scheme, domain and port visible', () => {
    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    resizeCallbacks.length = 0;
    const origin = 'http://sub.example.co.uk:8443';
    render(<ApprovalOriginName origin={origin} />);
    const fullName = screen.getByText('http://sub.').parentElement;
    if (!fullName) throw new Error('Missing origin');
    const width = vi
      .spyOn(fullName, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(0, 0, 320, 20));
    act(() => resizeCallbacks.forEach(callback => callback()));
    const reveal = screen.getByRole('button', { name: `Full site address: ${origin}` });
    expect(reveal.textContent).toBe('http://sub.example.co.uk:8443');
    expect(screen.getByText('sub.').parentElement?.className).toContain('tov_ellipsis');
    fireEvent.focus(reveal);
    expect(screen.getByRole('tooltip').textContent).toBe(origin);
    fireEvent.click(reveal);
    fireEvent.blur(reveal);
    expect(screen.getByRole('tooltip').textContent).toBe(origin);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    width.mockRestore();
    act(() => resizeCallbacks.forEach(callback => callback()));
    expect(screen.queryByRole('button')).toBeNull();
    resizeCallbacks.length = 0;
  });

  test.each([
    ['a host of 253 characters', longestHost],
    ['a label of 63 characters', `${longestLabel}.evil.com`],
  ])('shows %s in full', (_, host) => {
    const { container } = render(<ApprovalOriginName origin={`${securePrefix}${host}`} />);

    expect(overlongHost).toHaveLength(longestHost.length + 1);
    expect(container.textContent).toBe(host);
  });

  test.each([
    ['a host of 254 characters with legal labels', overlongHost],
    ['a label of 64 characters', `${longestLabel}a.evil.com`],
    ['a last label of 64 characters', `evil.${longestLabel}a`],
  ])('shows the fixed label and no icon for %s', (_, host) => {
    const origin = `${securePrefix}${host}`;
    const { container } = render(
      <>
        <ApprovalOriginName origin={origin} />
        <ApprovalRequesterIcon origin={origin} />
      </>
    );

    expect(container.textContent).toBe(unknownSite);
    expect(container.innerHTML).toContain(globe);
    expect(screen.queryByRole('img')).toBeNull();
  });

  test.each(unknownOrigins)('shows a fixed quiet label, not the input, for "%s"', origin => {
    const { container } = render(<ApprovalOriginName origin={origin} />);

    expect(container.textContent).toBe(unknownSite);
    expect(screen.getByText(unknownSite).className).toContain(quietColor);
  });

  test.each(hostsOnlyALenientParserAccepts)(
    'shows the fixed label for the host "%s" even when the URL parser accepts it',
    host => {
      vi.stubGlobal('URL', LenientUrl);
      const { container } = render(<ApprovalOriginName origin={`${securePrefix}${host}`} />);

      expect(container.textContent).toBe(unknownSite);
    }
  );

  test('shows a plain host that the same lenient parser accepts', () => {
    vi.stubGlobal('URL', LenientUrl);
    const { container } = render(<ApprovalOriginName origin="https://app.leather_io-1.xyz" />);

    expect(container.textContent).toBe('app.leather_io-1.xyz');
  });
});

describe(ApprovalRequesterIcon.name, () => {
  test.each([
    ['https://app.bitflow.finance', 'https://app.bitflow.finance'],
    ['HTTPS://app.bitflow.finance/', 'https://app.bitflow.finance'],
    ['https://leather.io.evil.com', 'https://leather.io.evil.com'],
    ['https://leather.io:8443', 'https://leather.io:8443'],
    ['https://sub.app.leather.io', 'https://sub.app.leather.io'],
  ])('loads the favicon of the site, not the Leather mark, for %s', (origin, site) => {
    const { container } = render(<ApprovalRequesterIcon origin={origin} />);

    expect(screen.getByRole('img', { name: `Favicon of ${site}` })).toBeTruthy();
    expect(container.innerHTML).not.toContain(leatherMark);
    expect(container.innerHTML).not.toContain(notSecureTile);
  });

  test.each(['https://leather.io', 'https://app.leather.io', 'HTTPS://leather.io:443/'])(
    'shows the Leather mark and loads nothing for %s',
    origin => {
      const { container } = render(<ApprovalRequesterIcon origin={origin} />);

      expect(container.innerHTML).toContain(leatherMark);
      expect(container.innerHTML).not.toContain(notSecureTile);
      expect(screen.queryByRole('img')).toBeNull();
    }
  );

  test.each([
    'http://app.bitflow.finance',
    'http://leather.io',
    'not an origin',
    ...unknownOriginsWithLeatherHost,
  ])('shows the globe on the not-secure tile and loads nothing for "%s"', origin => {
    const { container } = render(<ApprovalRequesterIcon origin={origin} />);

    expect(container.innerHTML).toContain(globe);
    expect(container.innerHTML).toContain(notSecureTile);
    expect(container.innerHTML).not.toContain(leatherMark);
    expect(screen.queryByRole('img')).toBeNull();
  });
});

describe(ApprovalAccountAvatar.name, () => {
  test('shows the icon of the account', () => {
    const pizza = render(<ApprovalAccountAvatar account={{ icon: 'pizza', signer: 'software' }} />);
    const rocket = render(
      <ApprovalAccountAvatar account={{ icon: 'rocket', signer: 'software' }} />
    );

    expect(pizza.container.innerHTML).toContain('pizza');
    expect(pizza.container.innerHTML).not.toContain('rocket');
    expect(rocket.container.innerHTML).toContain('rocket');
    expect(rocket.container.innerHTML).not.toContain('pizza');
  });

  test('shows the Ledger badge only for a Ledger account', () => {
    const software = render(
      <ApprovalAccountAvatar account={{ icon: 'pizza', signer: 'software' }} />
    );
    const ledger = render(<ApprovalAccountAvatar account={{ icon: 'pizza', signer: 'ledger' }} />);

    expect(software.container.innerHTML).not.toContain(ledgerBadge);
    expect(ledger.container.innerHTML).toContain(ledgerBadge);
  });

  test('shows the vault icon in place of the account icon for a vault', () => {
    const { container } = render(
      <ApprovalAccountAvatar
        account={{ icon: 'pizza', signer: 'software', vault: { name: 'Team Treasury' } }}
      />
    );

    expect(container.innerHTML).toContain(vaultIcon);
    expect(container.innerHTML).not.toContain('pizza');
  });
});
