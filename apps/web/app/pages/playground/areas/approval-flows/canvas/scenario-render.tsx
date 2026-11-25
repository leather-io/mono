import { type ApprovalDirection, ApprovalDirectionProvider } from '../pattern/approval-direction';
import { ApprovalOptionsProvider } from '../pattern/approval-options';
import type { Scenario } from '../scenarios/scenario';
import { useCanvasSettings } from './canvas-settings';

interface ScenarioRenderProps {
  scenario: Scenario;
  direction: ApprovalDirection;
  isSolo?: boolean;
  hasLaunch?: boolean;
}

export function ScenarioRender({ scenario, direction, isSolo, hasLaunch }: ScenarioRenderProps) {
  const { titleStyle, headerSurface, headerRadius, replayKey } = useCanvasSettings();
  return (
    <ApprovalDirectionProvider key={replayKey} direction={direction}>
      <ApprovalOptionsProvider
        titleStyle={titleStyle}
        headerSurface={headerSurface}
        headerRadius={headerRadius}
        containers={direction.optionOverrides?.containers}
        hasLaunch={hasLaunch}
        isConnect={scenario.family === 'connect'}
        isSolo={isSolo}
      >
        {scenario.render()}
      </ApprovalOptionsProvider>
    </ApprovalDirectionProvider>
  );
}
