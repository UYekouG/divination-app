// 统一的配色系统：低饱和粉彩色，跟牌面插画（奶油色边框、鼠尾草绿、天蓝、金色）
// 和新卡背的薰衣草紫保持一致
export const colors = {
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceTint: '#F5F0FA',
  cardFrame: '#FBF3E4',
  imagePlaceholder: '#E9F1F5',

  border: '#EAE2F2',
  borderStrong: '#D9CDEA',

  primary: '#B3A0D9',
  primaryDark: '#7C6BA8',
  primaryLight: '#ECE4F7',

  accentBlue: '#A9D9E0',
  accentGreen: '#8FBBA0',
  accentGold: '#EFD28A',
  accentRose: '#E8B4B8',

  textPrimary: '#4A4458',
  textSecondary: '#8A8298',
  textMuted: '#B3ABC0',
  textOnPrimary: '#FFFFFF',

  error: '#D97B87',
  success: '#7FAF8F',
};

// 装饰性中文字体（站酷小薇体），只用于标题/牌名/按钮这类短文字，
// 长段正文一直保持系统字体的可读性
export const fonts = {
  decorative: 'ZCOOLXiaoWei_400Regular',
  // 折星星写的心事用这个手写体，跟输入框里方方正正的系统字体区分开
  handwritten: 'ZhiMangXing_400Regular',
  // 瘦长的无衬线大写数字体，专门给日期这种短数字标签用
  condensed: 'BebasNeue_400Regular',
};

// 卡片类容器统一用这套柔和的紫色阴影代替生硬的实线边框，让界面有一点"悬浮"的立体感。
// web/iOS 走 shadow*，Android 走 elevation，两套同时给上即可各自生效
export const shadows = {
  card: {
    shadowColor: '#7C6BA8',
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  soft: {
    shadowColor: '#7C6BA8',
    shadowOpacity: 0.09,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
};
