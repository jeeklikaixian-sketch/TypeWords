// TypeWords Studio · original learning material, 2026-12-13 · GPL-3.0
export const scenes = ['会议沟通', '日常安排', '购物出行'] as const
export type Scene = (typeof scenes)[number]
export interface Phrase {
  id: string
  scene: Scene
  phrase: string
  meaning: string
  word: string
  wordMeaning: string
  translation: string
  parts: [role: string, text: string][]
  note: string
}

export const library: Phrase[] = [
  {
    id: 'take-notes',
    scene: '会议沟通',
    phrase: 'take notes',
    meaning: '做笔记',
    word: 'take',
    wordMeaning: '做，采取',
    translation: '我在会议期间做笔记。',
    parts: [
      ['主语', 'I'],
      ['谓语', 'take'],
      ['宾语', 'notes'],
      ['时间状语', 'during the meeting.'],
    ],
    note: 'take notes 是动词加名词的固定搭配。during 后接名词，说明动作发生在哪段时间。',
  },
  {
    id: 'make-a-point',
    scene: '会议沟通',
    phrase: 'make a point',
    meaning: '表达一个观点',
    word: 'make',
    wordMeaning: '作出，表达',
    translation: '我想就成本问题表达一个观点。',
    parts: [
      ['主语', 'I'],
      ['谓语', 'want'],
      ['不定式宾语', 'to make a point about costs.'],
    ],
    note: 'want to 后用动词原形。about costs 修饰 point，说明观点涉及的主题。',
  },
  {
    id: 'ask-for-feedback',
    scene: '会议沟通',
    phrase: 'ask for feedback',
    meaning: '征求反馈',
    word: 'ask',
    wordMeaning: '询问，请求',
    translation: '我们每周五都征求反馈。',
    parts: [
      ['主语', 'We'],
      ['谓语', 'ask'],
      ['介词短语', 'for feedback'],
      ['时间状语', 'every Friday.'],
    ],
    note: 'ask for 表示请求得到某物。feedback 在这里是不可数名词。',
  },
  {
    id: 'follow-up',
    scene: '会议沟通',
    phrase: 'follow up',
    meaning: '跟进',
    word: 'follow',
    wordMeaning: '跟随，接着做',
    translation: '我明天会给你打电话跟进。',
    parts: [
      ['主语', 'I'],
      ['谓语', 'will follow up'],
      ['方式状语', 'by phone'],
      ['时间状语', 'tomorrow.'],
    ],
    note: 'will 后接动词原形。by phone 说明跟进的方式。',
  },
  {
    id: 'take-a-break',
    scene: '日常安排',
    phrase: 'take a break',
    meaning: '休息一下',
    word: 'take',
    wordMeaning: '做，采取',
    translation: '我们中午休息一下。',
    parts: [
      ['主语', 'We'],
      ['谓语', 'take'],
      ['宾语', 'a break'],
      ['时间状语', 'at noon.'],
    ],
    note: 'break 表示一次短暂休息时是可数名词。at noon 表示在中午。',
  },
  {
    id: 'make-a-plan',
    scene: '日常安排',
    phrase: 'make a plan',
    meaning: '制订计划',
    word: 'make',
    wordMeaning: '制订，作出',
    translation: '我们为这一周制订计划。',
    parts: [
      ['主语', 'We'],
      ['谓语', 'make'],
      ['宾语', 'a plan for the week.'],
    ],
    note: 'for the week 修饰 plan，说明计划涵盖的时间范围。',
  },
  {
    id: 'on-time',
    scene: '日常安排',
    phrase: 'on time',
    meaning: '准时',
    word: 'time',
    wordMeaning: '时间',
    translation: '我们的课准时开始。',
    parts: [
      ['主语', 'Our class'],
      ['谓语', 'starts'],
      ['时间状语', 'on time.'],
    ],
    note: '主语 Our class 是第三人称单数，所以 start 加 -s。on time 表示按预定时间。',
  },
  {
    id: 'free-time',
    scene: '日常安排',
    phrase: 'free time',
    meaning: '空闲时间',
    word: 'time',
    wordMeaning: '时间',
    translation: '我在空闲时间阅读。',
    parts: [
      ['主语', 'I'],
      ['谓语', 'read'],
      ['时间状语', 'in my free time.'],
    ],
    note: 'free 在这里是形容词，修饰 time。in my free time 是一个整体，说明什么时候阅读。',
  },
  {
    id: 'on-sale',
    scene: '购物出行',
    phrase: 'on sale',
    meaning: '打折出售',
    word: 'sale',
    wordMeaning: '销售，特价销售',
    translation: '这件夹克在打折。',
    parts: [
      ['主语', 'This jacket'],
      ['系动词', 'is'],
      ['表语', 'on sale.'],
    ],
    note: '这是主系表句型。介词短语 on sale 作表语，说明夹克当前的销售状态。',
  },
  {
    id: 'take-the-train',
    scene: '购物出行',
    phrase: 'take the train',
    meaning: '乘火车',
    word: 'take',
    wordMeaning: '乘坐',
    translation: '我们乘火车去城里。',
    parts: [
      ['主语', 'We'],
      ['谓语', 'take'],
      ['宾语', 'the train'],
      ['方向状语', 'into town.'],
    ],
    note: 'take 加交通工具表示乘坐。into town 说明移动的方向。',
  },
  {
    id: 'ask-for-directions',
    scene: '购物出行',
    phrase: 'ask for directions',
    meaning: '问路',
    word: 'ask',
    wordMeaning: '询问，请求',
    translation: '我们在车站问路。',
    parts: [
      ['主语', 'We'],
      ['谓语', 'ask'],
      ['介词短语', 'for directions'],
      ['地点状语', 'at the station.'],
    ],
    note: 'directions 在问路的语境中通常用复数。at the station 交代问路的地点。',
  },
  {
    id: 'follow-the-signs',
    scene: '购物出行',
    phrase: 'follow the signs',
    meaning: '按指示牌走',
    word: 'follow',
    wordMeaning: '跟随，遵循',
    translation: '我们按指示牌走向出口。',
    parts: [
      ['主语', 'We'],
      ['谓语', 'follow'],
      ['宾语', 'the signs'],
      ['方向状语', 'to the exit.'],
    ],
    note: 'follow 直接接宾语。to the exit 告诉我们前进的目的地。',
  },
]

export const example = (item: Phrase) => item.parts.map(([, text]) => text).join(' ')
