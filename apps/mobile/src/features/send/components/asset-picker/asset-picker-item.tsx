import { type ReactElement, cloneElement, useRef } from 'react';
import { View, type ViewInstance } from 'react-native';

import { SendSelectors } from '@/shared/selectors/send.selectors';

interface AssetPickerItemProps {
  onPress(top: number | null): void;
  children: ReactElement<Partial<{ onPress(): void }>> | null;
  canAnimate?: boolean;
}

export function AssetPickerItem({ onPress, children, canAnimate }: AssetPickerItemProps) {
  const ref = useRef<ViewInstance>(null);

  function handlePress() {
    if (canAnimate) {
      ref.current?.measureInWindow((...measurements) => {
        onPress(Math.min(measurements[1], 200));
      });
    } else {
      onPress(null);
    }
  }

  return (
    <View ref={ref} testID={SendSelectors.AssetPickerItem}>
      {children &&
        cloneElement(children, {
          onPress: handlePress,
        })}
    </View>
  );
}
