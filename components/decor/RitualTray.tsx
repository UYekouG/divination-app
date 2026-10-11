import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { colors, fonts } from '../../lib/theme';

// 最小化自己描述需要的 props 形状，不依赖 @react-navigation/bottom-tabs 的类型包——
// expo-router 的 <Tabs tabBar={...}> 在运行时传进来的就是这个形状
type TabBarProps = {
  state: { index: number; routes: { key: string; name: string; params?: object }[] };
  descriptors: Record<
    string,
    {
      options: {
        title?: string;
        tabBarIcon?: (props: { color: string; focused: boolean; size: number }) => React.ReactNode;
      };
    }
  >;
  navigation: {
    navigate: (name: string, params?: object) => void;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    emit: (event: any) => any;
  };
};

const LIFT_SPRING = { damping: 14, stiffness: 200 };
// 图标素材已裁到统一的紧边距（约 89% 填充率），size 就是实际可见大小，
// 不需要再靠一个异常大的数字或额外 scale 去补偿
const ICON_SIZE = 29;

export const TRAY_HEIGHT = 72;
export const TRAY_BOTTOM_MARGIN = 12;

// 把底部导航理解成"一个放着三件小物件的收藏托盘"，而不是贴死屏幕底边的系统 tab bar：
// 悬浮、居中、不顶到屏幕两侧，选中项像被从托盘里"拿起来"一点
export function RitualTray({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, { bottom: insets.bottom + 12 }]} pointerEvents="box-none">
      <View style={styles.tray}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label = options.title ?? route.name;

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          return (
            <TrayItem
              key={route.key}
              focused={focused}
              label={label}
              icon={options.tabBarIcon}
              onPress={onPress}
            />
          );
        })}
      </View>
    </View>
  );
}

function TrayItem({
  focused,
  label,
  icon,
  onPress,
}: {
  focused: boolean;
  label: string;
  icon?: (props: { color: string; focused: boolean; size: number }) => React.ReactNode;
  onPress: () => void;
}) {
  const lift = useSharedValue(0);
  const seatOpacity = useSharedValue(0);

  useEffect(() => {
    lift.value = withSpring(focused ? -6 : 0, LIFT_SPRING);
    seatOpacity.value = withSpring(focused ? 1 : 0, LIFT_SPRING);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }],
  }));
  const seatStyle = useAnimatedStyle(() => ({
    opacity: seatOpacity.value,
    transform: [{ scale: 0.7 + seatOpacity.value * 0.3 }],
  }));

  const color = focused ? colors.primaryDark : colors.textMuted;

  return (
    <Pressable style={styles.item} onPress={onPress} hitSlop={6}>
      <View style={styles.iconSlot}>
        <Animated.View style={[styles.seat, seatStyle]} />
        <Animated.View style={iconStyle}>{icon?.({ color, focused, size: ICON_SIZE })}</Animated.View>
      </View>
      <Text style={[styles.label, { color, opacity: focused ? 1 : 0.85 }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  tray: {
    flexDirection: 'row',
    width: '87%',
    maxWidth: 360,
    height: 72,
    borderRadius: 28,
    backgroundColor: colors.surface,
    shadowColor: colors.textPrimary,
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  iconSlot: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seat: {
    position: 'absolute',
    bottom: 0,
    width: 30,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primaryLight,
  },
  label: {
    fontSize: 10.5,
    fontFamily: fonts.decorative,
  },
});
