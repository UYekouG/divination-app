import type { LanguageCode } from './i18n';

type ExampleQuestion = { zh: string; en: string };

// 本地灵感问题库，只在客户端随机抽取，不调用任何网络接口
const EXAMPLE_QUESTION_BANK: Record<string, ExampleQuestion[]> = {
  love: [
    { zh: '这段关系现在最需要我关注什么？', en: 'What does this relationship most need my attention on right now?' },
    { zh: '我该如何更好地理解对方的想法？', en: 'How can I better understand what they’re thinking?' },
    { zh: '我在这段关系中忽略了什么？', en: 'What have I been overlooking in this relationship?' },
  ],
  career: [
    { zh: '我现在的工作方向有哪些值得关注的地方？', en: 'What’s worth paying attention to in my current career direction?' },
    { zh: '面对眼前的机会，我应该考虑哪些因素？', en: 'What should I weigh when it comes to the opportunity in front of me?' },
    { zh: '我最近在工作中遇到的阻碍是什么？', en: 'What’s been blocking me at work lately?' },
  ],
  study: [
    { zh: '我应该如何调整目前的学习状态？', en: 'How should I adjust my current approach to studying?' },
    { zh: '现在有哪些因素正在影响我的学习效率？', en: 'What’s affecting my study efficiency right now?' },
    { zh: '面对接下来的考试，我需要重点关注什么？', en: 'What should I focus on ahead of my upcoming exam?' },
  ],
  social: [
    { zh: '我该如何改善与某个人之间的关系？', en: 'How can I improve things with someone specific?' },
    { zh: '这段友谊现在需要怎样的沟通？', en: 'What kind of conversation does this friendship need right now?' },
    { zh: '我在人际交往中有哪些值得反思的地方？', en: 'What’s worth reflecting on in how I relate to others?' },
  ],
  self: [
    { zh: '我现在最需要关注自己的哪个方面？', en: 'Which part of myself most needs my attention right now?' },
    { zh: '我最近的困惑可能与什么有关？', en: 'What might my recent uncertainty be connected to?' },
    { zh: '我可以从目前的经历中学到什么？', en: 'What can I learn from what I’m going through right now?' },
  ],
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// 每个分类挑一条，天然保证这一组里不会同时出现两条内容相近的问题
export function pickRandomExampleQuestions(language: LanguageCode, count = 3): string[] {
  const categories = shuffle(Object.keys(EXAMPLE_QUESTION_BANK)).slice(0, count);
  return categories.map((key) => {
    const list = EXAMPLE_QUESTION_BANK[key];
    const pick = list[Math.floor(Math.random() * list.length)];
    return language === 'en' ? pick.en : pick.zh;
  });
}
