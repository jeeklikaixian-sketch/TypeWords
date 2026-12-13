<script setup lang="ts">
import { computed, ref } from 'vue'
import { picture } from './picture'
const props = defineProps<{ trip: boolean; initial: number }>()
const family = [
  [
    'recolour',
    '重新上色',
    're + colour',
    '蓝门涂过一次，现在改成红色。re- 表示再做一次，colour 在这里是动词。',
    'I recolour the door.',
    '我给画里的门重新上色。',
    'I 是做动作的人，recolour 是动作，the door 是动作的对象。',
  ],
  [
    'colourful',
    '色彩丰富的',
    'colour + ful',
    '一排房子有粉、黄、绿好几种颜色。加上 -ful 后，名词变成了描述事物的形容词。',
    'The houses are colourful.',
    '这些房子色彩丰富。',
    'houses 是复数，所以用 are。只有一座时说 The house is colourful.',
  ],
  [
    'watercolour',
    '水彩',
    'water + colour',
    '用水调开颜料，在纸上晕开。water 说明颜料怎么调。合起来可以指水彩颜料，也可以指画好的作品。',
    'This is a watercolour.',
    '这是一幅水彩画。',
    'This 指眼前的画。这里说一幅作品，可以数，所以加 a。',
  ],
]
const journey = [
  [
    'go to',
    '去哪里',
    '看箭头，想目的地。',
    '朋友问你每天去哪儿。go 表示去，to 指向目的地。走路还是坐车，暂时不必交代。',
    'I go to the station every day.',
    '我每天都去车站。',
    'every day 表示习惯。主语是 I，所以用 go。',
  ],
  [
    'walk to',
    '怎么去',
    '看脚步，想出行方式。',
    '朋友问你坐车吗？把 go 换成 walk 就说明了步行。目的地没变，所以保留 to the station。',
    'I walk to the station every day.',
    '我每天走路去车站。',
    'walk 在这里是动词，已经表示走路，不需要再加 go。',
  ],
  [
    'get to',
    '几点到',
    '看终点，想抵达时间。',
    '朋友在车站等你，关心的是几点能见到你。get to 表示到达。八点是到达时间，出发可能更早。',
    'I get to the station at eight.',
    '我八点到车站。',
    'to 指向车站，at 指向具体时间。也可以说 arrive at the station，注意这里的搭配是 arrive at。',
  ],
]
const list = props.trip ? journey : family
const selected = ref(props.initial)
const entry = computed(() => list[selected.value])
const image = computed(
  () => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(picture(props.trip, selected.value))
)
const choice = ref(-1)
const feedback = props.trip
  ? ['只说去哪里，没说你走路去。', '对！walk 表示步行，to the station 交代目的地。', 'get to 强调到达，没说怎么去。']
  : [
      '对！re- 指再做一次，这次要重新上色。',
      'colourful 描述颜色丰富，没有重新涂的动作。',
      'watercolour 指水彩颜料或作品。',
    ]
</script>
<template>
  <section class="meaning">
    <header>
      <strong>{{ trip ? '为什么用 ' + entry[0] + '？' : '单词家族' }}</strong
      ><small>{{ trip ? '同一趟路，换个重点' : '英式拼写 · 关联词只认不背' }}</small>
    </header>
    <div v-if="!trip" class="root">colour</div>
    <div class="options">
      <button type="button" v-for="(row, i) in list" :key="row[0]" :aria-pressed="selected === i" @click="selected = i">
        <b lang="en-GB">{{ row[0] }}</b
        ><small>{{ row[1] }}</small>
      </button>
    </div>
    <img :src="image" width="640" height="230" :alt="entry[3]" />
    <strong>{{ entry[2] }}</strong>
    <p>{{ entry[3] }}</p>
    <div class="sample">
      <b lang="en-GB">{{ entry[4] }}</b
      ><br />{{ entry[5] }}
    </div>
    <details>
      <summary>这句话的语法怎么理解？</summary>
      <p>{{ entry[6] }}</p>
    </details>
    <details v-if="trip">
      <summary>为什么用 to 和 the？回家也要用 to 吗？</summary>
      <p>
        把 to 想成指向目的地的箭头。双方都知道是哪座车站，所以说 the station。回家说 go home，这里的 home
        本身就能表示“往家里”，不加 to。
      </p>
    </details>
    <details v-else>
      <summary>未着色和无色一样吗？</summary>
      <p>
        coloured paper 是彩纸。uncoloured 表示没有上过色，纸本来可以是米黄色的。colourless 才是无色的，像一杯纯净水。
      </p>
    </details>
    <details>
      <summary>换个场景试试</summary>
      <p>
        {{
          trip ? '朋友问你坐车去吗？你想说每天走路去，选哪个？' : '画里的门涂错了，想重新上色。哪个词能表达这个动作？'
        }}
      </p>
      <div class="options">
        <button type="button" v-for="(row, i) in list" :key="row[0]" :aria-pressed="choice === i" @click="choice = i">
          {{ row[0] }}
        </button>
      </div>
      <p role="status">{{ feedback[choice] }}</p>
    </details>
  </section>
</template>
<style scoped>
.meaning {
  box-sizing: border-box;
  background: white;
  color: #1c2535;
  border: 1px solid #dfe4ea;
  border-radius: 20px;
  padding: clamp(14px, 3vw, 26px);
  margin: 16px auto;
  text-align: left;
  font:
    15px/1.65 -apple-system,
    BlinkMacSystemFont,
    sans-serif;
  max-width: 100%;
  width: 100%;
  letter-spacing: normal;
}
header,
.options {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: space-between;
}
header {
  margin-bottom: 14px;
}
strong {
  font-size: 18px;
}
small {
  display: block;
  font-size: 12px;
}
.root {
  text-align: center;
  color: #214d85;
  font: bold 24px Georgia;
  margin: 10px 0;
}
.root:after {
  content: '';
  display: block;
  margin: 0 auto;
  width: 66%;
  height: 22px;
  background:
    linear-gradient(#aac0db, #aac0db) center top/1px 12px no-repeat,
    linear-gradient(#aac0db, #aac0db) center 12px/100% 1px no-repeat,
    linear-gradient(#aac0db, #aac0db) left bottom/1px 10px no-repeat,
    linear-gradient(#aac0db, #aac0db) right bottom/1px 10px no-repeat,
    linear-gradient(#aac0db, #aac0db) center bottom/1px 10px no-repeat;
}
.meaning .options button {
  cursor: pointer;
  background: #edf3fc;
  color: #245493;
  border: 0;
  border-radius: 10px;
  padding: 9px 3px;
  min-height: 44px;
  flex: 1 1 80px;
  font: inherit;
  font-size: clamp(13px, 3.2vw, 16px);
  word-break: normal;
}
.meaning .options button:nth-child(2) {
  background: #e9f4f0;
  color: #24654d;
}
.meaning .options button:nth-child(3) {
  background: #f1edf8;
  color: #654985;
}
.meaning button[aria-pressed='true'] {
  outline: 2px solid currentColor;
}
img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 12px;
  margin: 16px 0;
}
.meaning p {
  margin: 6px 0 12px;
  color: #425268;
}
.sample {
  background: #eef7f3;
  color: #225747;
  padding: 12px 16px;
  border-radius: 12px;
  margin-bottom: 12px;
}
summary {
  cursor: pointer;
  color: #205ab5;
  padding: 12px 0;
  border-top: 1px solid #e5eaf0;
}
</style>
