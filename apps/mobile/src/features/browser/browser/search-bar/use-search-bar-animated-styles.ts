import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { useTabLayoutContext } from '@/features/navigation/tab-layout-context';

export function useSearchBarAnimatedStyles(isUrlInputFocused: SharedValue<boolean>) {
  const { height: keyboardHeight, progress } = useReanimatedKeyboardAnimation();
  const { tabBarHeight } = useTabLayoutContext();

  const keyboardAvoidingStyle = useAnimatedStyle(() => ({
    bottom: (isUrlInputFocused.value ? -keyboardHeight.value : 0) - tabBarHeight - 1,
  }));
  const searchBarStyle = useAnimatedStyle(() => {
    const visibleProgress = isUrlInputFocused.value ? progress.value : 0;
    return {
      opacity: visibleProgress,
      transform: visibleProgress >= 0.5 ? [{ translateY: 0 }] : [{ translateY: 200 }],
    };
  });
  return { searchBarStyle, keyboardAvoidingStyle };
}
