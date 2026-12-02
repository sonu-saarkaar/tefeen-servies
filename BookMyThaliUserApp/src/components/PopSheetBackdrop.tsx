import { Platform, requireNativeComponent, ViewProps } from 'react-native';

interface PopSheetBackdropProps extends ViewProps {
  sheetColor: string;
}

export const NativePopSheetBackdrop =
  Platform.OS === 'android'
    ? requireNativeComponent<PopSheetBackdropProps>('ThaliPopSheetBackdrop')
    : null;
