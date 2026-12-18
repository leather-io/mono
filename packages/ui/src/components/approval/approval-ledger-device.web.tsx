import {
  Component,
  type ComponentType,
  type ReactNode,
  type SVGProps,
  useEffect,
  useState,
} from 'react';

import { Box, Flex, Stack, styled } from 'leather-styles/jsx';
import { entries } from 'remeda';

import ConnectLedgerErr from '../../assets/ledger/connect-ledger-error.svg';
import ConnectLedgerSuccess from '../../assets/ledger/connect-ledger-success.svg';
import LedgerDevicePlain from '../../assets/ledger/ledger-device-plain.svg';
import LedgerIlluDisconnected from '../../assets/ledger/ledger-disconnected.svg';
import LedgerTxRejected from '../../assets/ledger/ledger-transaction-rejected.svg';
import SignLedgerTransaction from '../../assets/ledger/sign-ledger-transaction.svg';
import { useApprovalOptions } from './approval-options.web';

type ApprovalLedgerStage =
  | 'connect'
  | 'locked'
  | 'opening-app'
  | 'chooser'
  | 'chooser-canceled'
  | 'checking'
  | 'policy'
  | 'device'
  | 'connected'
  | 'signed'
  | 'rejected'
  | 'disconnected'
  | 'wrong-device'
  | 'wrong-app'
  | 'busy'
  | 'outdated-app'
  | 'invalid-payload';

const stageTitles: Record<ApprovalLedgerStage, string> = {
  connect: 'Connect your Ledger',
  locked: 'Unlock your Ledger',
  'opening-app': 'Open the app on your Ledger',
  chooser: 'Select your Ledger',
  'chooser-canceled': 'No Ledger selected',
  checking: 'Checking your account',
  policy: 'Review the wallet policy',
  device: 'Confirm on your Ledger',
  connected: 'Ledger connected',
  signed: 'Signed on your Ledger',
  rejected: 'Signing declined on your Ledger',
  disconnected: 'Your Ledger disconnected',
  'wrong-device': 'This Ledger does not match your account',
  'wrong-app': 'Open the correct app on your Ledger',
  busy: 'Your Ledger is busy',
  'outdated-app': 'Update the app on your Ledger',
  'invalid-payload': 'Your Ledger could not sign this data',
};
type LedgerStill = ComponentType<SVGProps<SVGSVGElement>>;

const stageStills: Record<ApprovalLedgerStage, LedgerStill | null> = {
  connect: null,
  locked: null,
  'opening-app': null,
  chooser: null,
  'chooser-canceled': LedgerDevicePlain,
  checking: null,
  policy: SignLedgerTransaction,
  device: SignLedgerTransaction,
  connected: ConnectLedgerSuccess,
  signed: ConnectLedgerSuccess,
  rejected: LedgerTxRejected,
  disconnected: LedgerIlluDisconnected,
  'wrong-device': ConnectLedgerErr,
  'wrong-app': ConnectLedgerErr,
  busy: ConnectLedgerErr,
  'outdated-app': ConnectLedgerErr,
  'invalid-payload': ConnectLedgerErr,
};
const waitingStages: ApprovalLedgerStage[] = ['policy', 'device'];
const waitingLabel = 'Waiting for confirmation on your Ledger';
const artworkHeight = '140px';
const stillMinHeight = '112px';
const stillMaxWidth = '292px';

const titleByStage = new Map<string, string>(entries(stageTitles));

interface LedgerAnimationProps {
  isAnimated: boolean;
  isPluggedIn: boolean;
}

function useLedgerAnimation() {
  const [Animation, setAnimation] = useState<ComponentType<LedgerAnimationProps>>();
  useEffect(() => {
    const load = { isCurrent: true };
    async function loadAnimation() {
      try {
        const module = await import('./approval-ledger-animation.web');
        if (load.isCurrent) setAnimation(() => module.ApprovalLedgerAnimation);
      } catch {
        return;
      }
    }
    void loadAnimation();
    return () => {
      load.isCurrent = false;
    };
  }, []);
  return Animation;
}

interface LedgerAnimationBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface LedgerAnimationBoundaryState {
  hasFailed: boolean;
}

class LedgerAnimationBoundary extends Component<
  LedgerAnimationBoundaryProps,
  LedgerAnimationBoundaryState
> {
  state: LedgerAnimationBoundaryState = { hasFailed: false };

  static getDerivedStateFromError(): LedgerAnimationBoundaryState {
    return { hasFailed: true };
  }

  render() {
    return this.state.hasFailed ? this.props.fallback : this.props.children;
  }
}

interface LedgerStillFrameProps {
  children: ReactNode;
}

function LedgerStillFrame({ children }: LedgerStillFrameProps) {
  return (
    <Flex
      width="100%"
      height="100%"
      minWidth={0}
      alignItems="center"
      justifyContent="center"
      color="ink.text-primary"
      style={{ maxWidth: stillMaxWidth }}
      css={{ '& > svg': { width: '100%', minWidth: 0, height: 'auto', maxHeight: '100%' } }}
    >
      {children}
    </Flex>
  );
}

function LedgerConnectionArtwork({ isAnimated, isPluggedIn }: LedgerAnimationProps) {
  const Animation = useLedgerAnimation();
  const still = (
    <LedgerStillFrame>
      <LedgerDevicePlain />
    </LedgerStillFrame>
  );
  if (!Animation) return still;
  return (
    <LedgerAnimationBoundary fallback={still}>
      <Box
        width="100%"
        height="100%"
        minWidth={0}
        overflow="hidden"
        css={{ '& svg > g': { clipPath: 'none' } }}
        _dark={{ filter: 'invert(1)' }}
      >
        <Animation isAnimated={isAnimated} isPluggedIn={isPluggedIn} />
      </Box>
    </LedgerAnimationBoundary>
  );
}

interface ApprovalLedgerDeviceProps {
  stage: ApprovalLedgerStage;
}

export function ApprovalLedgerDevice({ stage }: ApprovalLedgerDeviceProps) {
  const { isSolo } = useApprovalOptions();
  const title = titleByStage.get(stage);
  if (title === undefined) return null;
  const Still = stageStills[stage];
  const isConnection = !Still;
  return (
    <Stack gap="0" py="space.02" alignItems="center" minWidth={0}>
      <Flex
        alignSelf="stretch"
        mx={isConnection ? '-space.04' : undefined}
        minWidth={0}
        flexShrink={0}
        alignItems="center"
        justifyContent="center"
        style={isConnection ? { height: artworkHeight } : { minHeight: stillMinHeight }}
        aria-hidden="true"
      >
        {Still ? (
          <LedgerStillFrame>
            <Still />
          </LedgerStillFrame>
        ) : (
          <LedgerConnectionArtwork
            isAnimated={isSolo && stage === 'connect'}
            isPluggedIn={stage !== 'connect'}
          />
        )}
      </Flex>
      <Stack gap="space.01" alignItems="center" maxWidth="100%" aria-live="polite" aria-atomic>
        <styled.p
          textStyle="label.02"
          color="ink.text-primary"
          textAlign="center"
          overflowWrap="anywhere"
        >
          {title}
        </styled.p>
        {waitingStages.includes(stage) && (
          <styled.span
            textStyle="caption.01"
            color="ink.text-subdued"
            textAlign="center"
            overflowWrap="anywhere"
            pt="space.02"
          >
            {waitingLabel}
          </styled.span>
        )}
      </Stack>
    </Stack>
  );
}
