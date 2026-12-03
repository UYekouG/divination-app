# Divination App · 塔罗占卜

一款卡通手绘风格的塔罗占卜 App，用 React Native + Expo 开发。每天开一罐今日运势，遇到想不明白的事可以抽一组牌阵，让 AI 结合牌面细细解读。

**不需要注册登录**：所有记录（今日运势、占卜历史、自定义牌阵）都只保存在你自己的设备上。

---

## 功能

### 今日运势
- 摇一摇罐子，拉开拉环，每天抽 **一张** 牌
- AI 根据这张牌给出今日主题，以及感情、财富、事业、身心、学业五个方面的解读，每个方面附一条「今天可以做」的小建议
- 用花色对应的元素来判断各方面今天的基调（今日重点 / 顺势 / 留意 / 平稳），所以五个方面的解读各不相同
- 每天还有一个幸运色和幸运数字

### 塔罗占卜
- 写下问题 → 选牌阵 → 洗牌 → 抽牌 → 翻牌解读，整个过程有动画
- 内置牌阵：单张牌、三张牌阵（过去·现在·未来）、二选一、恋人金字塔、问题透视（五张十字形）
- 可以自己摆牌位、给每个位置命名，创建 **自定义牌阵**
- 不知道问什么时，可以点一个示例问题
- 「补充你的情况」：牌不变，写下你的真实处境，AI 会结合这些内容重新解读
- 解读出来后自动保存到「历史提问」，可以回看，也可以删除

### 其他
- 中文 / English 切换。切换语言后，已有的解读会按新语言重新生成
- 78 张牌的资料都打包在 App 里，抽牌不需要联网（只有 AI 解读需要联网）

---

## 技术栈

| 部分 | 选型 |
|---|---|
| 框架 | React Native + Expo（Expo Router，TypeScript） |
| 动画 | react-native-reanimated、react-native-gesture-handler |
| 本地存储 | @react-native-async-storage/async-storage（网页版用 localStorage） |
| 多语言 | i18next + react-i18next + expo-localization |
| AI 解读 | Supabase Edge Function 代为调用 Claude API |

Claude 的 API key 只保存在 Supabase 服务端，不会出现在 App 里。Supabase 在这个项目里**只负责转发 AI 请求**，不保存任何用户数据。

---

## 本地运行

### 1. 安装依赖

需要 Node.js 20 或更高版本。

```bash
npm install
```

### 2. 配置环境变量

复制一份示例配置，填入你自己的 Supabase 项目地址和 publishable / anon key：

```bash
cp .env.example .env
```

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

> `.env` 已经写在 `.gitignore` 里，不会被提交。

### 3. 启动

```bash
npm run web      # 在浏览器里预览
npm run ios      # iOS 模拟器（需要 Xcode）
npm run android  # Android 模拟器
```

也可以运行 `npm start`，然后用手机上的 Expo Go 扫码。

---

## 部署 AI 解读后端（Supabase）

只需要做一次：

```bash
# 1. 登录并关联你的 Supabase 项目
supabase login
supabase link --project-ref <你的项目 ref>

# 2. 设置 Claude API key（只存在服务端）
supabase secrets set ANTHROPIC_API_KEY=sk-ant-xxx

# 3. 创建用来限制每日调用次数的表
supabase db query --linked -f supabase/schema_ai_usage.sql

# 4. 部署两个函数（App 没有登录，所以要关掉 JWT 校验）
supabase functions deploy interpret-daily-fortune interpret-divination --no-verify-jwt
```

| 函数 | 作用 | 每个 IP 每天的上限 |
|---|---|---|
| `interpret-daily-fortune` | 生成今日运势的分领域解读 | 12 次 |
| `interpret-divination` | 解读牌阵和问题（包括补充情况后的重新解读） | 30 次 |

调用次数按来源 IP 统计。数据库里只保存 IP 的加盐哈希（盐每天更换），不保存原始 IP，也不保存任何问题内容。

> Supabase 免费版的项目长时间不用会自动暂停，暂停后 AI 解读会失败（提示 Failed to fetch），到 Supabase 后台点 Restore 恢复即可。

---

## 目录结构

```
app/                    页面（Expo Router）
  (tabs)/home.tsx       今日运势
  (tabs)/ask.tsx        塔罗占卜
  session/[id].tsx      某一轮占卜的详情
  settings.tsx          设置（语言切换）
components/
  cans/                 今日运势开罐仪式
  fortune/              今日运势结果卡片、分领域解读
  shuffle/              洗牌、摊牌、抽牌、翻牌动画
  spreads/              牌阵选择、详情、自定义牌阵编辑器
  decor/                背景、底部导航、图标
lib/
  localStore.ts         本地存储读写
  dailyFortune.ts       今日运势：抽牌、存取、调用 AI
  divination.ts         占卜：轮次、每次解读的存取、调用 AI
  history.ts            历史提问列表
  customSpreads.ts      自定义牌阵
  tarotCards.ts         78 张牌的中英文资料
  spreads.ts            内置牌阵定义
locales/                中英文文案
assets/tarot/           牌面插画
supabase/functions/     Edge Functions（AI 解读代理）
```

---

## 隐私

- 不需要账号，也没有登录
- 占卜问题、解读结果和历史记录都只保存在本机，卸载 App 或清除浏览器数据后就会消失
- 只有在请求 AI 解读时，问题和抽到的牌会发送给 Supabase Edge Function，再转发给 Claude API 生成解读。服务端不保存这些内容
