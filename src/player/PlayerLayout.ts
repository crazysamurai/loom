import { useWindowDimensions } from "react-native";

export function usePortraitVideoHeight() {
  const { width, height } = useWindowDimensions();
  return Math.min((width * 9) / 16, height * 0.4);
}
