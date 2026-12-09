const eagleFeet = {
  neutral:
    'M13.5 24.29L12 25.1M13.5 24.29L15.31 24.42C15.82 24.45 16.27 24.65 16.62 25.04L16.96 25.39M13.5 24.29L13.36 22.23',
  tucked:
    'M13.3 24.03L11.88 24.75M13.3 24.03L15.05 24.06C15.52 24.08 15.93 24.25 16.29 24.57L16.63 24.87M13.3 24.03L13.36 22.23',
  extended:
    'M13.62 24.48L12.17 25.6M13.62 24.48L15.48 24.72C15.97 24.79 16.41 25.04 16.74 25.42L17.08 25.81M13.62 24.48L13.36 22.23',
};

const eagleWings = {
  neutral: {
    edge: 'M13.36 22.23L10.58 16.65L3.65 13.61L4.85 12.49C5.44 11.94 6.39 11.78 7.13 12.11L10.58 13.67C11.88 14.25 13.27 14.13 14.06 13.45L14.06 13.45C14.93 12.69 14.63 11.51 13.3 11.03L8.93 9.43C8.23 9.18 7.94 8.5 8.28 7.9L8.28 7.9C8.61 7.28 9.43 7.07 10.07 7.32L25.77 13.25',
    fold: 'M13 10.92L18.22 12.72',
  },
  nearRaised: {
    edge: 'M13.36 22.23L10.58 16.65L3.52 13.58L4.81 12.47C5.41 11.92 6.35 11.74 7.11 12.09L10.58 13.65C11.89 14.23 13.32 14.12 14.1 13.35L14.1 13.35C14.93 12.55 14.58 11.39 13.28 10.83L8.72 9C7.98 8.72 7.72 7.95 8.11 7.36L8.11 7.36C8.49 6.77 9.28 6.61 10 6.87L25.77 13.25',
    fold: 'M13 10.72L18.22 12.62',
  },
  farRaised: {
    edge: 'M13.36 22.23L10.45 16.39L3.35 12.77L4.64 11.77C5.24 11.3 6.24 11.27 6.98 11.62L10.47 13.29C11.86 13.9 13.28 13.95 14.08 13.29L14.08 13.29C14.93 12.55 14.63 11.38 13.3 10.94L8.88 9.34C8.16 9.09 7.86 8.41 8.21 7.81L8.21 7.81C8.56 7.19 9.4 6.98 10.07 7.23L25.77 13.25',
    fold: 'M13 10.83L18.22 12.68',
  },
  pressed: {
    edge: 'M13.36 22.23L10.61 16.82L3.87 14.03L5.01 12.87C5.56 12.29 6.49 12.11 7.23 12.4L10.7 13.79C11.97 14.29 13.32 14.19 14.09 13.58L14.09 13.58C14.91 12.9 14.66 11.74 13.38 11.32L9.06 9.93C8.35 9.71 8.05 9.07 8.37 8.45L8.37 8.45C8.69 7.84 9.51 7.58 10.16 7.81L25.77 13.25',
    fold: 'M13.08 11.22L18.22 12.9',
  },
};

const eagleBody =
  'C26.65 13.61 26.51 14.87 25.63 15.23L22.21 16.7C21.8 16.89 21.54 17.22 21.4 17.57L21.4 17.57C21.11 18.28 21.47 19.05 22.2 19.35L24.68 20.39C25.42 20.7 25.72 21.51 25.41 22.2L25.1 22.88L26.12 24.1L22.37 22.77L20.56 23.08L18.1 21.86L13.36 22.23Z';

interface EaglePose {
  feet: keyof typeof eagleFeet;
  wings: keyof typeof eagleWings;
  rotation: number;
  translation: string;
}

interface EagleFrame extends EaglePose {
  offset: number;
}

const eagleRest: EaglePose = {
  feet: 'neutral',
  wings: 'neutral',
  rotation: 34,
  translation: '0 0',
};

const eagleFrames: EagleFrame[] = [
  { offset: 0, ...eagleRest },
  { offset: 0.13, feet: 'neutral', wings: 'nearRaised', rotation: 35.5, translation: '0.35 0.4' },
  { offset: 0.28, feet: 'tucked', wings: 'neutral', rotation: 33.5, translation: '0.55 0.65' },
  { offset: 0.42, feet: 'neutral', wings: 'pressed', rotation: 36, translation: '0.2 0.45' },
  { offset: 0.59, feet: 'extended', wings: 'farRaised', rotation: 32, translation: '-0.35 -0.25' },
  { offset: 0.74, feet: 'neutral', wings: 'nearRaised', rotation: 34.5, translation: '-0.5 -0.4' },
  { offset: 0.87, feet: 'tucked', wings: 'pressed', rotation: 33.5, translation: '-0.25 0.05' },
  { offset: 1, ...eagleRest },
];

function getPath({ feet, wings }: EaglePose) {
  const { edge, fold } = eagleWings[wings];
  return eagleFeet[feet] + edge + eagleBody + fold;
}

function getRotation({ rotation }: EaglePose) {
  return `${rotation} 16 16`;
}

export const feePoseAnimations = {
  fast: {
    restPath: getPath(eagleRest),
    values: eagleFrames.map(getPath).join(';'),
    keyTimes: eagleFrames.map(({ offset }) => offset).join(';'),
    keySplines: eagleFrames
      .slice(1)
      .map(() => '0.35 0.25 0.65 0.75')
      .join(';'),
  },
};

export const eagleRestTransform = `rotate(${getRotation(eagleRest)})`;
export const eagleRotation = eagleFrames.map(getRotation).join(';');
export const eagleTranslation = eagleFrames.map(({ translation }) => translation).join(';');
