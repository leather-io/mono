import fc from 'fast-check';

import type { ApprovalOriginDisplay } from './approval-format';
import type {
  ApprovalBlockReason,
  ApprovalConnection,
  ApprovalRequester,
  ApprovalRequesterView,
  ApprovalWarningReason,
} from './approval.types';

const garbageCharacters = `abcxyz ABC019._-/\\?#@%()<>"'\u{202e}\u{435}`;
const defaultPorts = { https: '443', http: '80' };
const minPort = 1024;
const maxPort = 61023;

interface GeneratedOrigin {
  origin: string;
  display: ApprovalOriginDisplay;
}

interface OriginParts {
  scheme: 'https' | 'http';
  host: string;
  port: string | null;
}

const schemeArbitrary = fc.constantFrom<OriginParts['scheme']>('https', 'http');

const plainHostArbitrary = fc.oneof(
  fc.domain(),
  fc.ipV4(),
  fc.constantFrom('localhost', 'xn--lather-3of.io')
);

function originPartsArbitrary(host: fc.Arbitrary<string>): fc.Arbitrary<OriginParts> {
  return fc.record({
    scheme: schemeArbitrary,
    host,
    port: fc.option(fc.integer({ min: minPort, max: maxPort }).map(String), { freq: 2 }),
  });
}

function toOrigin({ scheme, host, port }: OriginParts) {
  return port === null ? `${scheme}://${host}` : `${scheme}://${host}:${port}`;
}

function webOriginArbitrary(parts: fc.Arbitrary<OriginParts>): fc.Arbitrary<GeneratedOrigin> {
  return fc
    .record({
      parts,
      hasUpperCaseHost: fc.boolean(),
      hasUpperCaseScheme: fc.boolean(),
      hasDefaultPort: fc.boolean(),
      hasSlash: fc.boolean(),
    })
    .map(({ parts: { scheme, host, port }, ...shape }) => {
      const origin = toOrigin({
        scheme,
        host: shape.hasUpperCaseHost ? host.toUpperCase() : host,
        port: port === null && shape.hasDefaultPort ? defaultPorts[scheme] : port,
      });
      const shown = shape.hasUpperCaseScheme
        ? origin.replace(scheme, scheme.toUpperCase())
        : origin;
      const hostAndPort = port === null ? host : `${host}:${port}`;
      return {
        origin: shape.hasSlash ? `${shown}/` : shown,
        display: {
          ok: true,
          origin: scheme === 'https' ? hostAndPort : `http://${hostAndPort}`,
          webOrigin: `${scheme}://${hostAndPort}`,
        },
      };
    });
}

type OriginChange = (parts: OriginParts) => string;

const notAnOriginChanges: OriginChange[] = [
  parts => `${toOrigin(parts)}/path`,
  parts => `${toOrigin(parts)}/?q=1`,
  parts => `${toOrigin(parts)}?`,
  parts => `${toOrigin(parts)}#top`,
  parts => `${toOrigin(parts)}//`,
  parts => `${toOrigin(parts)}/.`,
  parts => `${toOrigin(parts)}/..`,
  parts => `${toOrigin(parts)}/%2e`,
  parts => `${toOrigin(parts)}\\`,
  parts => ` ${toOrigin(parts)}`,
  parts => `${toOrigin(parts)} `,
  ({ scheme, host }) => `${scheme}://user@${host}`,
  ({ scheme, host }) => `${scheme}://user:pass@${host}`,
  ({ scheme, host }) => `${scheme}://${host}.`,
  ({ scheme, host }) => `${scheme}://${host}:0${defaultPorts[scheme]}`,
  ({ scheme }) => `${scheme}://l\u{435}ather.io`,
  ({ scheme }) => `${scheme}://.`,
];

const unsupportedSchemeChanges: OriginChange[] = [
  () => 'javascript:alert(1)',
  ({ host }) => `data:text/html,${host}`,
  ({ host }) => `file:///${host}`,
  ({ host }) => `ftp://${host}`,
  ({ host }) => `chrome-extension://${host}`,
  ({ host }) => `wss://${host}`,
];

function changedOriginArbitrary(
  changes: OriginChange[],
  reason: 'not-an-origin' | 'unsupported-scheme'
) {
  return fc
    .tuple(originPartsArbitrary(plainHostArbitrary), fc.constantFrom(...changes))
    .map(([parts, change]): GeneratedOrigin => {
      return { origin: change(parts), display: { ok: false, reason } };
    });
}

const brokenOriginArbitrary: fc.Arbitrary<GeneratedOrigin> = fc.oneof(
  { arbitrary: changedOriginArbitrary(notAnOriginChanges, 'not-an-origin'), weight: 6 },
  { arbitrary: changedOriginArbitrary(unsupportedSchemeChanges, 'unsupported-scheme'), weight: 2 },
  {
    arbitrary: fc
      .string({ unit: fc.constantFrom(...garbageCharacters), maxLength: 20 })
      .map((origin): GeneratedOrigin => {
        return { origin, display: { ok: false, reason: 'unparseable-origin' } };
      }),
    weight: 1,
  }
);

export const originArbitrary = fc.oneof(
  webOriginArbitrary(
    originPartsArbitrary(
      fc.oneof(
        { arbitrary: plainHostArbitrary, weight: 4 },
        { arbitrary: fc.constantFrom('[::1]', '[2001:db8::1]'), weight: 1 }
      )
    )
  ),
  brokenOriginArbitrary
);

const otherOriginChanges: ((parts: OriginParts) => OriginParts)[] = [
  parts => ({ ...parts, host: 'frame.example.org' }),
  parts => ({ ...parts, host: `frame.${parts.host}` }),
  parts => ({ ...parts, port: `1${parts.port ?? defaultPorts[parts.scheme]}` }),
  parts => ({ ...parts, scheme: parts.scheme === 'https' ? 'http' : 'https' }),
];

interface GeneratedRequester {
  requester: ApprovalRequester;
  view: ApprovalRequesterView;
  blockReasons: ApprovalBlockReason[];
  warningReasons: ApprovalWarningReason[];
}

const internalRequester: GeneratedRequester = {
  requester: { source: 'internal' },
  view: { source: 'internal' },
  blockReasons: [],
  warningReasons: [],
};

const externalRequesterArbitrary = fc
  .record({
    scheme: schemeArbitrary,
    host: fc.stringMatching(/^[a-z][a-z0-9]{0,7}$/).map(label => `${label}.example.com`),
    port: fc.constantFrom(null, '4444'),
  })
  .chain(parts => {
    const same = webOriginArbitrary(fc.constant(parts));
    const other = webOriginArbitrary(
      fc.constantFrom(...otherOriginChanges).map(change => change(parts))
    );
    return fc.record({
      origin: fc.oneof(
        { arbitrary: same, weight: 4 },
        { arbitrary: brokenOriginArbitrary, weight: 1 }
      ),
      frame: fc.oneof(
        { arbitrary: fc.constant(null), weight: 2 },
        { arbitrary: fc.oneof(same, brokenOriginArbitrary), weight: 2 },
        { arbitrary: other.map(frame => ({ ...frame, isOther: true })), weight: 2 }
      ),
      connection: fc.constantFrom<ApprovalConnection>(
        'connected',
        'connected',
        'connected',
        'not-connected'
      ),
    });
  })
  .map(({ origin, frame, connection }): GeneratedRequester => {
    const hasInvalidOrigin = !origin.display.ok || (frame !== null && !frame.display.ok);
    const isEmbedded = origin.display.ok && frame !== null && 'isOther' in frame;
    const shared = { source: 'external' as const, connection };
    return {
      requester:
        frame === null
          ? { ...shared, origin: origin.origin }
          : { ...shared, origin: origin.origin, frameOrigin: frame.origin },
      view:
        frame === null
          ? { ...shared, origin: origin.display }
          : { ...shared, origin: origin.display, frameOrigin: frame.display },
      blockReasons: [
        ...(hasInvalidOrigin ? ['invalid-requester-origin' as const] : []),
        ...(connection === 'connected' ? [] : ['requester-not-connected' as const]),
      ],
      warningReasons: isEmbedded ? ['embedded-requester'] : [],
    };
  });

export const requesterArbitrary = fc.oneof(
  { arbitrary: fc.constant(internalRequester), weight: 1 },
  { arbitrary: externalRequesterArbitrary, weight: 6 }
);
