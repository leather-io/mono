import { css } from 'leather-styles/css';

export const tactilePress = css({
  transition: 'transform 140ms cubic-bezier(0.34, 1.4, 0.64, 1), background-color 140ms ease',
  _active: { transform: 'scale(0.97)' },
  _motionReduce: { transition: 'none', _active: { transform: 'none' } },
});
