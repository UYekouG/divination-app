// 统一的配色系统：暖奶油色打底，跟牌面插画（奶油色边框、鼠尾草绿、天蓝、金色）
// 和薰衣草紫品牌色保持一致——薰衣草紫定义品牌识别度，奶油色定义整体氛围，
// 避免"整个 App 都是紫色"，让天蓝/鼠尾草绿/金色/珊瑚粉这些插画里本来就有的颜色也在 UI 里露面
export const colors = {
  // 背景：暖奶油色代替纯白/偏冷白
  background: '#F8F4EC',
  backgroundSecondary: '#F3EEE6',
  surface: '#FFFBF5',
  surfaceTint: '#F3EEF9',
  surfaceWarm: '#F1ECE3',
  cardFrame: '#FBF3E4',
  imagePlaceholder: '#EAF6FA',

  border: '#DED5E8',
  borderSubtle: '#ECE5EE',
  // 选中态描边专用，比普通描边更明显一档
  borderStrong: '#A996D6',

  // 薰衣草紫：primary 是浅一档的装饰色（描边、插画、非文字元素），
  // primaryDark 是文字/按钮专用的深色——白字必须叠在 primaryDark 上，primary 上白字对比度不够
  primary: '#A996D6',
  primaryDark: '#7E6AAE',
  primaryLight: '#E9E2F4',
  // 波点背景/月亮星星装饰专用的极浅薰衣草——比 primary 更淡，只用来做氛围点缀
  dotPattern: '#D8CEE7',
  moonBody: '#E9E2F4',
  moonShade: '#D5CBE7',
  sparkleLavender: '#CFC4E3',

  // 罐子磨砂玻璃专用：不再用描边勾轮廓，靠罐身左右两侧偏冷的浅蓝灰色渐变
  // 自己把轮廓"衬"出来——玻璃本身依然很透，磨砂只是很轻的一层，以后里面的星星不会被糊住
  jarGlass: '#FFFFFF',
  jarGlassCool: '#D7E6EE',
  // 瓶口那圈玻璃沿比罐身更"实"一点，用偏中性的灰白，不带蓝调
  jarRim: '#E9EDF0',
  // 木塞瓶塞：暖棕色，配一个更深一档的做斑点和渐变阴影
  corkTan: '#E8B978',
  corkTanDeep: '#C99456',

  accentBlue: '#BFE3F2',
  accentBlueDeep: '#8EC8E2',
  accentGreen: '#A9C99A',
  accentGreenDeep: '#6E9E79',
  accentGold: '#F2CC63',
  accentGoldDeep: '#DDB24A',
  accentRose: '#F4A38F',

  textPrimary: '#4B445C',
  textSecondary: '#7A728B',
  textMuted: '#AAA2B5',
  textDisabled: '#C8C1D2',
  textOnPrimary: '#FFFFFF',

  error: '#CF737C',
  errorBg: '#FBEAEC',
  success: '#7FA383',
  successBg: '#EAF2E7',
  warning: '#D9AD4B',
  warningBg: '#FFF3D2',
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

// 卡片类容器统一用这套柔和的阴影代替生硬的实线边框，让界面有一点"悬浮"的立体感。
// card 用在更突出的悬浮元素上，颜色偏薰衣草紫、透明度更高一点；
// soft 用在次要表面上，颜色更中性、更轻，两者都不追求"重"阴影。
// web/iOS 走 shadow*，Android 走 elevation，两套同时给上即可各自生效
export const shadows = {
  card: {
    shadowColor: '#7E6AAE',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  soft: {
    shadowColor: '#4B445C',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
};
