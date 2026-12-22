import type { ComponentProps } from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ApprovalLedgerDevice } from './approval-ledger-device.web';
import { ApprovalOptionsProvider } from './approval-options.web';

type Stage = ComponentProps<typeof ApprovalLedgerDevice>['stage'];

const animation = vi.hoisted(() => ({ shouldThrow: false }));

interface MockAnimationProps {
  isAnimated: boolean;
  isPluggedIn: boolean;
}

vi.mock('./approval-ledger-animation.web', () => ({
  ApprovalLedgerAnimation({ isAnimated, isPluggedIn }: MockAnimationProps) {
    if (animation.shouldThrow) throw new Error('The animation failed');
    return (
      <div
        data-testid="animation"
        data-animated={String(isAnimated)}
        data-plugged-in={String(isPluggedIn)}
      />
    );
  },
}));

const stageTitles: [Stage, string][] = [
  ['connect', 'Connect your Ledger'],
  ['locked', 'Unlock your Ledger'],
  ['opening-app', 'Open the app on your Ledger'],
  ['chooser', 'Select your Ledger'],
  ['chooser-canceled', 'No Ledger selected'],
  ['checking', 'Checking your account'],
  ['policy', 'Review the wallet policy'],
  ['device', 'Confirm on your Ledger'],
  ['connected', 'Ledger connected'],
  ['signed', 'Signed on your Ledger'],
  ['rejected', 'Signing declined on your Ledger'],
  ['disconnected', 'Your Ledger disconnected'],
  ['wrong-device', 'This Ledger does not match your account'],
  ['wrong-app', 'Open the correct app on your Ledger'],
  ['busy', 'Your Ledger is busy'],
  ['outdated-app', 'Update the app on your Ledger'],
  ['invalid-payload', 'Your Ledger could not sign this data'],
];
const connectionStages: Stage[] = ['connect', 'locked', 'opening-app', 'chooser', 'checking'];
const ledgerPicture = '/assets/ledger/';
const plainPicture = 'ledger-device-plain';
const errorPicture = 'connect-ledger-error';
const waitingLabel = 'Waiting for confirmation on your Ledger';

const stillStages: Stage[] = [
  'chooser-canceled',
  'policy',
  'device',
  'signed',
  'rejected',
  'disconnected',
  'busy',
];

interface DeviceProps {
  stage: Stage;
}

function unknownStageProps(stage: string) {
  const known: DeviceProps = { stage: 'connect' };
  return Object.assign(known, { stage });
}

function device(stage: Stage, isSolo = true) {
  return (
    <ApprovalOptionsProvider isSolo={isSolo}>
      <ApprovalLedgerDevice stage={stage} />
    </ApprovalOptionsProvider>
  );
}

function liveRegion(container: HTMLElement) {
  const region = container.querySelector('[aria-live]');
  if (!region) throw new Error('The live region is missing');
  return region;
}

beforeEach(() => {
  animation.shouldThrow = false;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe(ApprovalLedgerDevice.name, () => {
  test.each(stageTitles)('the stage %s says "%s" and hides its picture', (stage, title) => {
    const { container } = render(device(stage));
    expect(screen.getByText(title)).toBeTruthy();
    const picture = container.querySelector('[aria-hidden="true"]');
    expect(picture?.innerHTML).toContain(ledgerPicture);
    expect(picture?.contains(screen.getByText(title))).toBe(false);
    picture?.remove();
    expect(container.innerHTML).not.toContain(ledgerPicture);
  });

  test.each(stageTitles)('the stage %s shows "%s" on screen', (stage, title) => {
    render(device(stage));
    expect(screen.getByText(title).className).not.toContain('sr_true');
  });

  test('no Ledger selected shows the plain device, with no cable and no error mark', async () => {
    const { container } = render(device('chooser-canceled'));
    await Promise.resolve();
    await Promise.resolve();
    const picture = container.querySelector('[aria-hidden="true"]')?.innerHTML;
    expect(screen.queryByTestId('animation')).toBeNull();
    expect(picture).toContain(plainPicture);
    expect(picture).not.toContain(errorPicture);
  });

  test.each(connectionStages)(
    '%s shows the cable plugged in only once a Ledger is connected',
    async stage => {
      const view = render(device(stage, true));
      const solo = await screen.findByTestId('animation');
      expect(solo.getAttribute('data-plugged-in')).toBe(String(stage !== 'connect'));
      view.rerender(device(stage, false));
      expect(screen.getByTestId('animation').getAttribute('data-plugged-in')).toBe(
        String(stage !== 'connect')
      );
    }
  );

  test.each(['review', 'broadcast', 'Connect', '', '__proto__', 'toString'])(
    'the unknown stage %j draws nothing',
    stage => {
      const { container } = render(device(unknownStageProps(stage).stage));
      expect(container.innerHTML).toBe('');
    }
  );

  test('only the two waiting stages say the Ledger is waiting', () => {
    const waiting = stageTitles
      .map(([stage]) => stage)
      .filter(stage => {
        const view = render(device(stage));
        const isWaiting = view.queryByText(waitingLabel) !== null;
        view.unmount();
        return isWaiting;
      });
    expect(waiting).toEqual(['policy', 'device']);
  });

  test('no stage says approved, confirmed or sent', () => {
    stageTitles.forEach(([stage]) => {
      const view = render(device(stage));
      expect(view.container.textContent).not.toMatch(/approved|confirmed|sent|broadcast/i);
      view.unmount();
    });
  });

  test('the text sits in one polite live region that changes only with the stage', () => {
    const view = render(device('checking'));
    const region = liveRegion(view.container);
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(view.container.querySelectorAll('[aria-live]')).toHaveLength(1);
    const changes: string[] = [];
    const observer = new MutationObserver(records => {
      records.forEach(() => changes.push(String(region.textContent)));
    });
    observer.observe(region, { childList: true, characterData: true, subtree: true });
    view.rerender(device('checking'));
    view.rerender(device('checking', false));
    expect(observer.takeRecords()).toHaveLength(0);
    view.rerender(device('device'));
    expect(observer.takeRecords().length).toBeGreaterThan(0);
    expect(liveRegion(view.container)).toBe(region);
    expect(region.textContent).toBe(`Confirm on your Ledger${waitingLabel}`);
    observer.disconnect();
    expect(changes).toEqual([]);
  });

  test('a connection stage draws the still picture until the animation has loaded', async () => {
    const { container } = render(device('connect'));
    expect(screen.queryByTestId('animation')).toBeNull();
    expect(container.querySelector('[aria-hidden="true"]')?.innerHTML).toContain(plainPicture);
    expect(await screen.findByTestId('animation')).toBeTruthy();
    expect(
      container.querySelector('[aria-hidden="true"]')?.contains(screen.getByTestId('animation'))
    ).toBe(true);
  });

  test.each(connectionStages)('the fallback picture for %s carries no error mark', stage => {
    const view = render(device(stage));
    const fallback = view.container.querySelector('[aria-hidden="true"]')?.innerHTML;
    expect(fallback).toContain(plainPicture);
    expect(fallback).not.toContain(errorPicture);
    view.unmount();
    const failing = render(device('busy'));
    expect(failing.container.querySelector('[aria-hidden="true"]')?.innerHTML).toContain(
      errorPicture
    );
  });

  test.each(connectionStages)(
    '%s moves only when it is connect and the screen is solo',
    async stage => {
      const view = render(device(stage, true));
      const solo = await screen.findByTestId('animation');
      expect(solo.getAttribute('data-animated')).toBe(String(stage === 'connect'));
      view.rerender(device(stage, false));
      expect(screen.getByTestId('animation').getAttribute('data-animated')).toBe('false');
    }
  );

  test.each(stillStages)('%s never loads the animation', async stage => {
    render(device(stage));
    await Promise.resolve();
    await Promise.resolve();
    expect(screen.queryByTestId('animation')).toBeNull();
  });

  test('an animation that throws falls back to the still picture and keeps the text', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    animation.shouldThrow = true;
    const { container } = render(device('connect'));
    await screen.findByText('Connect your Ledger');
    await vi.waitFor(() => expect(logged).toHaveBeenCalled());
    expect(screen.queryByTestId('animation')).toBeNull();
    expect(container.querySelector('[aria-hidden="true"]')?.innerHTML).toContain(plainPicture);
    expect(container.innerHTML).not.toContain(errorPicture);
    expect(screen.getByText('Connect your Ledger')).toBeTruthy();
  });
});
