import { type ReactNode, useState } from 'react';
import { useNavigate } from 'react-router';

import LockSticker from '@assets/images/lock-sticker.png';
import { Box, Flex, Stack, styled } from 'leather-styles/jsx';

import { Button, Link } from '@leather.io/ui';

import { RouteUrls } from '@shared/route-urls';

import { Card, Content, Page } from '@app/components/layout';
import { Header } from '@app/components/layout/headers/header';
import { HeaderBackButton } from '@app/components/layout/headers/header-back-button';
import { HeaderGrid } from '@app/components/layout/headers/header-grid';
import { LogoBox } from '@app/components/layout/headers/logo-box';
import { useWalletAccountRefTree } from '@app/store/common/wallet-type.selectors';

import { getDisputeMailto, lockoutCopy, whyLockedCopy } from './compliance-lockout-content';

const cardBodyMinHeight = '330px';

function openDisputeMail() {
  window.location.assign(getDisputeMailto());
}

interface LockoutPageProps {
  headerLeftCol: ReactNode;
  children: ReactNode;
}
function LockoutPage({ headerLeftCol, children }: LockoutPageProps) {
  return (
    <Flex height="100vh" direction="column">
      <Header px="space.04">
        <HeaderGrid leftCol={headerLeftCol} rightCol={null} />
      </Header>
      <Content>
        <Page>{children}</Page>
      </Content>
    </Flex>
  );
}

interface LockoutScreenProps {
  onShowWhy(): void;
}
function LockoutScreen({ onShowWhy }: LockoutScreenProps) {
  return (
    <LockoutPage headerLeftCol={<LogoBox hideBelow={undefined} />}>
      <Card
        animation="fadein 240ms ease-out"
        height={{ base: '100%', sm: 'auto' }}
        contentStyle={{ p: 'space.00', flex: 1, maxHeight: 'none' }}
      >
        <Box px="space.05" pt={{ base: 'space.01', sm: 'space.05' }}>
          <styled.h1 textStyle="heading.03" pb="space.04">
            {lockoutCopy.title}
          </styled.h1>
          <styled.p textStyle="label.01">{lockoutCopy.body}</styled.p>
        </Box>
        <Flex flex={1} minHeight={0} alignItems="center" justifyContent="center" py="space.03">
          <styled.img
            src={LockSticker}
            alt=""
            width={{ base: '184px', sm: '240px' }}
            height={{ base: '184px', sm: '240px' }}
            objectFit="contain"
          />
        </Flex>
        <Stack px="space.05" pb="space.05" gap="space.02">
          <Button fullWidth variant="ghost" onClick={openDisputeMail}>
            {lockoutCopy.disputeCta}
          </Button>
          <Button fullWidth onClick={onShowWhy}>
            {lockoutCopy.whyCta}
          </Button>
        </Stack>
      </Card>
    </LockoutPage>
  );
}

interface WhyLockedScreenProps {
  onBack(): void;
}
function WhyLockedScreen({ onBack }: WhyLockedScreenProps) {
  const navigate = useNavigate();
  const softwareWallets = useWalletAccountRefTree().filter(wallet => wallet.type === 'software');

  return (
    <LockoutPage headerLeftCol={<HeaderBackButton onBack={onBack} />}>
      <Card
        height={{ base: '100%', sm: 'auto' }}
        contentStyle={{ p: 'space.00', flex: 1, maxHeight: 'none' }}
      >
        <Stack
          flex={1}
          minHeight={{ base: 0, sm: cardBodyMinHeight }}
          overflowY="auto"
          gap="space.04"
          px="space.05"
          pt={{ base: 'space.00', sm: 'space.05' }}
          pb="space.05"
        >
          <styled.h1 textStyle="heading.03">{whyLockedCopy.title}</styled.h1>
          {whyLockedCopy.paragraphs.map(paragraph => (
            <styled.p key={paragraph} textStyle="body.02" color="ink.text-secondary">
              {paragraph}
            </styled.p>
          ))}
          {softwareWallets.length > 0 && (
            <Stack gap="space.01" mt="space.02">
              {softwareWallets.map(({ fingerprint, name }) => (
                <Box key={fingerprint}>
                  <Link
                    href="#"
                    onClick={event => {
                      event.preventDefault();
                      void navigate(RouteUrls.ViewSecretKey, { state: { fingerprint } });
                    }}
                  >
                    {whyLockedCopy.backupLink(name)}
                  </Link>
                </Box>
              ))}
            </Stack>
          )}
        </Stack>
        <Box flexShrink={0} p="space.05" borderTop="default">
          <Button fullWidth variant="outline" onClick={openDisputeMail}>
            {lockoutCopy.disputeCta}
          </Button>
        </Box>
      </Card>
    </LockoutPage>
  );
}

export function ComplianceLockout() {
  const [isShowingWhy, setIsShowingWhy] = useState(false);

  if (isShowingWhy) return <WhyLockedScreen onBack={() => setIsShowingWhy(false)} />;

  return <LockoutScreen onShowWhy={() => setIsShowingWhy(true)} />;
}
