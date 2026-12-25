import { Ionicons } from "@expo/vector-icons";
import { Platform, StyleProp, TextStyle, ViewStyle } from "react-native";
import Svg, { Circle, Line, Path, Polyline, Rect } from "react-native-svg";

export type AppIconName = keyof typeof Ionicons.glyphMap;

function WebIconPath({ name }: { name: AppIconName }) {
  switch (name) {
    case "today-outline":
      return (
        <>
          <Rect x="4" y="5" width="16" height="15" rx="2" />
          <Line x1="8" y1="3" x2="8" y2="7" />
          <Line x1="16" y1="3" x2="16" y2="7" />
          <Line x1="4" y1="10" x2="20" y2="10" />
          <Circle cx="12" cy="15" r="2" />
        </>
      );
    case "calendar-outline":
      return (
        <>
          <Rect x="4" y="5" width="16" height="15" rx="2" />
          <Line x1="8" y1="3" x2="8" y2="7" />
          <Line x1="16" y1="3" x2="16" y2="7" />
          <Line x1="4" y1="10" x2="20" y2="10" />
          <Line x1="8" y1="14" x2="16" y2="14" />
          <Line x1="8" y1="17" x2="14" y2="17" />
        </>
      );
    case "barbell-outline":
      return (
        <>
          <Line x1="7" y1="12" x2="17" y2="12" />
          <Line x1="5" y1="8" x2="5" y2="16" />
          <Line x1="3" y1="9" x2="3" y2="15" />
          <Line x1="19" y1="8" x2="19" y2="16" />
          <Line x1="21" y1="9" x2="21" y2="15" />
        </>
      );
    case "people-outline":
      return (
        <>
          <Circle cx="9" cy="9" r="3" />
          <Circle cx="16.5" cy="10" r="2.5" />
          <Path d="M4 19c.7-3 2.6-4.5 5-4.5s4.3 1.5 5 4.5" />
          <Path d="M13.5 18.5c.6-2.1 2-3.2 3.8-3.2 1.7 0 3 1 3.7 3.2" />
        </>
      );
    case "chatbox":
    case "chatbox-outline":
      return <Path d="M5 6.5h14v9.5H9l-4 3v-12.5z" />;
    case "wallet-outline":
      return (
        <>
          <Rect x="4" y="7" width="16" height="11" rx="2" />
          <Path d="M16 11h4v4h-4a2 2 0 0 1 0-4z" />
        </>
      );
    case "restaurant-outline":
      return (
        <>
          <Path d="M7 3v8" />
          <Path d="M4.5 3v5.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5V3" />
          <Path d="M7 11v10" />
          <Path d="M17 3v18" />
          <Path d="M14 3c3.5 2.5 3.8 6.8 3 9" />
        </>
      );
    case "flag-outline":
      return (
        <>
          <Line x1="6" y1="4" x2="6" y2="21" />
          <Path d="M6 5h10l-1.5 4L18 13H6" />
        </>
      );
    case "moon-outline":
      return <Path d="M18.5 15.8A7.5 7.5 0 0 1 8.2 5.5 8 8 0 1 0 18.5 15.8z" />;
    case "flash-outline":
      return <Path d="M13 2 5 14h6l-1 8 9-13h-6l0-7z" />;
    case "flame":
    case "flame-outline":
      return (
        <Path d="M12.5 21c-3.2 0-5.8-2.3-5.8-5.5 0-2.1 1-3.5 2.2-4.9.9-1.1 1.9-2.3 1.9-4.1 2.7 1.1 4.4 3.4 4.2 6.3.8-.5 1.4-1.3 1.8-2.2 1.3 1.3 2.1 2.8 2.1 4.8 0 3.3-2.6 5.6-6.4 5.6z" />
      );
    case "sparkles":
    case "sparkles-outline":
      return (
        <>
          <Path d="M12 3l1.6 5 5 1.6-5 1.6-1.6 5-1.6-5-5-1.6 5-1.6L12 3z" />
          <Path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15z" />
        </>
      );
    case "settings-outline":
      return (
        <>
          <Circle cx="12" cy="12" r="3" />
          <Path d="M12 3v3M12 18v3M4.2 7.5l2.6 1.5M17.2 15l2.6 1.5M19.8 7.5 17.2 9M6.8 15l-2.6 1.5" />
        </>
      );
    case "warning-outline":
      return (
        <>
          <Path d="M12 4 3.5 19h17L12 4z" />
          <Line x1="12" y1="9" x2="12" y2="13" />
          <Line x1="12" y1="17" x2="12" y2="17" />
        </>
      );
    case "checkmark":
    case "checkmark-circle":
    case "save-outline":
      return <Polyline points="5 12.5 9.5 17 19 7" />;
    case "ellipse-outline":
      return <Circle cx="12" cy="12" r="7" />;
    case "add":
    case "add-circle":
      return (
        <>
          <Line x1="12" y1="5" x2="12" y2="19" />
          <Line x1="5" y1="12" x2="19" y2="12" />
        </>
      );
    case "remove":
      return <Line x1="5" y1="12" x2="19" y2="12" />;
    case "chevron-back":
      return <Polyline points="15 5 8 12 15 19" />;
    case "chevron-forward":
      return <Polyline points="9 5 16 12 9 19" />;
    case "trash-outline":
    case "close":
      return (
        <>
          <Line x1="7" y1="7" x2="17" y2="17" />
          <Line x1="17" y1="7" x2="7" y2="17" />
        </>
      );
    case "create-outline":
      return <Path d="M5 18.5 6.5 14 16 4.5l3.5 3.5-9.5 9.5L5 18.5z" />;
    case "time-outline":
      return (
        <>
          <Circle cx="12" cy="12" r="8" />
          <Path d="M12 7v5l3 2" />
        </>
      );
    case "reorder-three":
      return (
        <>
          <Line x1="5" y1="7" x2="19" y2="7" />
          <Line x1="5" y1="12" x2="19" y2="12" />
          <Line x1="5" y1="17" x2="19" y2="17" />
        </>
      );
    case "refresh":
      return <Path d="M18 8a7 7 0 1 0 1 6M18 8V4h-4" />;
    case "filter-outline":
      return <Path d="M5 6h14l-5 6v5l-4 2v-7L5 6z" />;
    default:
      return <Circle cx="12" cy="12" r="5" />;
  }
}

export function AppIcon({
  color,
  name,
  size,
  style
}: {
  color: string;
  name: AppIconName;
  size: number;
  style?: StyleProp<TextStyle | ViewStyle>;
}) {
  if (Platform.OS !== "web") {
    return <Ionicons name={name} size={size} color={color} style={style as StyleProp<TextStyle>} />;
  }

  return (
    <Svg
      aria-hidden
      height={size}
      width={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2.2}
      style={style as StyleProp<ViewStyle>}
    >
      <WebIconPath name={name} />
    </Svg>
  );
}
