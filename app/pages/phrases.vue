<script setup lang="ts">
import { get } from 'idb-keyval'
import { SAVE_DICT_KEY, DictId } from '@/core/config/env'
import { useBaseStore, type BaseState } from '@/core/stores/base'
import MeaningLab from '@/features/phrases/MeaningLab.vue'
import { recommendations } from '@/features/phrases/links'
// TypeWords Studio · 2026-12-13 · GPL-3.0
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { library, scenes, type Scene } from '@/features/phrases/library'
import { modeLabels, type Mode } from '@/features/phrases/progress'
import { usePhraseSync } from '@/features/phrases/usePhraseSync'
import { usePhraseSession } from '@/features/phrases/usePhraseSession'
import { getPracticeInputCharacterStates } from '@/core/composables/practice-words/visible-word-typing'
import { useTTsPlayAudio } from '@/core/hooks/sound'

import WordLookupPopover from '@/components/word/WordLookupPopover.vue'
import { closeWordLookup, openExternalWordLookup } from '@/core/hooks/useWordLookup'
import { splitEnglishText } from '@/core/utils/wordLookup'

definePageMeta({ layout: 'empty' })
const config = useRuntimeConfig()
const base = config.app.baseURL
const cloud = usePhraseSync(config.public.phraseSyncUrl, config.public.phraseSyncKey)
const { account, working, authNote, sending, remaining, signedIn, syncing, status } = cloud
const email = ref('')
const mailMode = ref(false)
const editingPassword = ref(false)
watch(signedIn, () => {
  mailMode.value = false
  editingPassword.value = false
})
watch(cloud.mailVerified, verified => {
  if (verified) editingPassword.value = true
})

async function submitPassword(event: Event) {
  const form = event.currentTarget as HTMLFormElement
  const data = new FormData(form)
  const password = String(data.get('password') ?? '')
  if (signedIn.value && password !== data.get('confirm')) {
    authNote.value = '两次密码不一致，请重新输入。'
    return
  }
  if (await cloud.passwordAuth(password, signedIn.value ? undefined : email.value)) {
    form.reset()
    editingPassword.value = false
  }
}

useHead({
  title: '短语练习 · Phrase Studio',
  link: [
    { rel: 'manifest', href: base + 'phrase-studio.webmanifest' },
    { rel: 'apple-touch-icon', href: base + 'phrase-icon-192.png' },
  ],
  meta: [{ name: 'theme-color', content: '#f5f6f8' }],
})
const {
  current,
  item,
  expected,
  completed,
  mistakes,
  review,
  queue,
  position,
  answer,
  result,
  field,
  ready,
  busy,
  warning,
  hasAnswer,
  study,
  move,
  beginReview,
  submit,
  focusField,
} = usePhraseSession(cloud)
const route = useRoute()
const router = useRouter()
watch([ready, () => route.query.lesson], ([loaded, id]) => {
  if (!loaded || typeof id !== 'string' || !library.some(entry => entry.id === id)) return
  study(id, 'copy', 'phrase')
  const { lesson, ...remaining } = route.query
  void router.replace({ query: remaining, hash: route.hash })
})
const wordStore = useBaseStore()
const matches = ref<ReturnType<typeof recommendations>>([])
const historyMessage = ref('正在读取本机单词记录…')
async function readVocabulary() {
  try {
    const raw = await get<string>(SAVE_DICT_KEY.key)
    const data: BaseState = raw ? JSON.parse(raw).val : wordStore.$state
    const known = data.word.bookList.find(book => book.id === DictId.wordKnown || book.enName === DictId.wordKnown)
    matches.value = recommendations(data.fsrsData ?? {}, (known?.words ?? []).map(item => item.word))
    historyMessage.value = matches.value.length ? '按本机复习记录和熟词表匹配，今天练过的优先。' : '暂无匹配。可先练下面的基础场景。'
  } catch {
    historyMessage.value = '暂时读不到本机单词记录，仍可按场景练习。'
  }
}
onMounted(() => {
  void readVocabulary()
  window.addEventListener('focus', readVocabulary)
})
onBeforeUnmount(() => window.removeEventListener('focus', readVocabulary))
const groups = scenes.map(scene => ({ scene, entries: library.filter(entry => entry.scene === scene) }))
const positionInScene = computed(() => library.filter(row => row.scene === item.value.scene).findIndex(row => row.id === item.value.id))
const modeKeys = Object.keys(modeLabels) as Mode[]
const directoryOpen = ref(false)
const reveal = ref(false)
const related = computed(() => library.filter(entry => entry.word === item.value.word && entry.id !== item.value.id))
const typed = computed(() => getPracticeInputCharacterStates(answer.value, expected.value, true))
const promptTokens = computed(() => {
  let offset = 0
  return splitEnglishText(expected.value).map(token => {
    const characters = [...token.text].map((letter, index) => ({ letter, index: offset + index }))
    offset += token.text.length
    return { ...token, characters }
  })
})
const progressLabel = computed(() => completed.value.size + ' / ' + library.length)
const play = useTTsPlayAudio()
const audioNotice = ref('')
const offlineReady = ref(false)

function listen() {
  if (typeof speechSynthesis === 'undefined') {
    audioNotice.value = '此浏览器未提供系统朗读，可切换到跟打或默写。'
    return
  }
  audioNotice.value = ''
  speechSynthesis.resume()
  play(expected.value, {
    immediate: true,
    lang: 'en-GB',
    onError: reason => {
      if (reason !== 'interrupted' && reason !== 'canceled')
        audioNotice.value = '朗读未能播放，请检查系统英语语音或切换练习模式。'
    },
  })
}

function chooseScene(scene: Scene) {
  const entry = groups.find(group => group.scene === scene)!.entries
  study((entry.find(row => !completed.value.has(row.id)) ?? entry[0]).id)
  directoryOpen.value = false
}
function chooseItem(id: string) {
  study(id)
  directoryOpen.value = false
}
function openReview() {
  beginReview()
  directoryOpen.value = false
}
function previous() {
  move(-1)
  focusField()
}
function next() {
  if (position.value < queue.value.length - 1) move(1)
  else if (review.value) {
    if (mistakes.value.length) beginReview()
    else study(item.value.id)
  } else chooseScene(scenes[(scenes.indexOf(item.value.scene) + 1) % scenes.length])
  focusField()
}
function confirmInput() {
  if (result.value === 'right') next()
  else if (result.value !== 'wrong') void submit()
}
watch(current, () => {
  closeWordLookup()
  audioNotice.value = ''
  reveal.value = false
})
onMounted(async () => {
  if (import.meta.dev || !('serviceWorker' in navigator) || !window.isSecureContext) return
  try {
    const registration = await navigator.serviceWorker.register(base + 'phrases/sw.js', { scope: base + 'phrases/' })
    const updateStatus = () => {
      offlineReady.value = !!registration.active && registration.active.state === 'activated'
    }
    updateStatus()
    const worker = registration.installing ?? registration.waiting ?? registration.active
    worker?.addEventListener('statechange', updateStatus)
  } catch {
    /* Online practice remains available. */
  }
})
onBeforeUnmount(() => {
  closeWordLookup()
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
})
</script>

<template>
  <div class="studio" lang="zh-CN">
    <header class="studio-nav">
      <div class="nav-inner">
        <NuxtLink to="/" class="brand" aria-label="回到 TypeWords 首页">
          <span class="brand-mark" aria-hidden="true">P<span>.</span></span> Phrase Studio
        </NuxtLink>
        <nav aria-label="学习模块">
          <NuxtLink to="/words">单词</NuxtLink><span aria-current="page">短语</span
          ><NuxtLink to="/articles">文章</NuxtLink>
        </nav>
      </div>
    </header>
    <main class="workspace">
      <div class="page-title">
        <h1>短语练习</h1>
        <div class="completion">
          <span
            >已练短语 <strong>{{ progressLabel }}</strong></span
          >
          <progress :value="completed.size" :max="library.length" aria-label="已练短语"></progress>
        </div>
      </div>
      <div class="columns">
        <aside aria-label="练习目录" class="directory">
          <div class="directory-title">
            <h2>练习目录</h2>
            <button
              class="disclose"
              :aria-expanded="directoryOpen"
              aria-controls="scene-list"
              @click="directoryOpen = !directoryOpen"
            >
              {{ directoryOpen ? '收起' : '展开' }}
            </button>
          </div>
          <div id="scene-list" class="scene-list" :class="{ open: directoryOpen }">
            <details class="word-match">
              <summary>我的已学词 · {{ matches.length }}</summary>
              <small>{{ historyMessage }}</small>
              <ul><li v-for="match in matches" :key="match.row.id">
                <button @click="chooseItem(match.row.id)">
                  {{match.today ? '今日' : '已学'}} · {{ current.mode === 'copy' ? match.row.phrase : match.row.meaning }}
                </button>
              </li></ul>
            </details>
            <section v-for="group in groups" :key="group.scene">
              <button
                class="scene"
                :class="{ selected: group.scene === item.scene && !review }"
                @click="chooseScene(group.scene)"
              >
                <span>{{ group.scene }}</span
                ><small
                  >{{ group.entries.filter(row => completed.has(row.id)).length }} / {{ group.entries.length }}</small
                >
              </button>
              <ul v-if="group.scene === item.scene && !review">
                <li v-for="row in group.entries" :key="row.id">
                  <button :aria-current="row.id === item.id ? 'step' : undefined" @click="chooseItem(row.id)">
                    <span class="dot" :class="{ done: completed.has(row.id) }"></span
                    >{{ current.mode === 'copy' ? row.phrase : row.meaning }}
                  </button>
                </li>
              </ul>
            </section>
          </div>
          <button
            class="review-button"
            :disabled="!mistakes.length || busy"
            @click="openReview"
          >
            <span>错题复习</span><b>{{ mistakes.length }}</b>
          </button>
        </aside>
        <div class="study-pane">
          <section class="practice-card" aria-label="当前练习">
            <div class="practice-top">
              <span class="location"
                ><i></i>{{ review ? '错题复习' : item.scene }}<span class="divider">/</span>{{ position + 1 }} ·
                {{ queue.length }}</span
              >
              <div class="target" role="group" aria-label="练习内容">
                <button
                  v-for="t in ['phrase', 'sentence'] as const"
                  :key="t"
                  :aria-pressed="current.target === t"
                  @click="study(item.id, current.mode, t)"
                >
                  {{ t === 'phrase' ? '短语' : '整句' }}
                </button>
              </div>
            </div>
            <div class="prompt">
              <div class="english" v-if="hasAnswer" lang="en-GB">
                <template v-for="(token, tokenIndex) in promptTokens" :key="tokenIndex">
                  <button
                    v-if="token.isWord"
                    type="button"
                    class="lookup-word"
                    :aria-label="'查词 ' + token.text"
                    @click="openExternalWordLookup($event, token.text)"
                  ><span
                      v-for="{ letter, index } in token.characters"
                      :key="index"
                      :class="{
                        good: current.mode === 'copy' && typed[index]?.isCorrect,
                        bad: current.mode === 'copy' && typed[index] && !typed[index].isCorrect,
                      }"
                    >{{ letter }}</span></button><span v-else>{{ token.text }}</span>
                </template>
              </div>
              <div v-else-if="current.mode === 'recall'" class="memory">
                {{ current.target === 'sentence' ? item.translation : item.meaning }}
              </div>
              <div v-else class="memory">听音写{{ current.target === 'sentence' ? '句子' : '短语' }}</div>
              <p v-if="hasAnswer && current.target === 'sentence'" class="pattern">
                {{ item.parts.map(([role]) => role).join(' + ') }}
              </p>
              <p v-if="hasAnswer">{{ current.target === 'sentence' ? item.translation : item.meaning }}</p>
              <button v-if="current.mode !== 'recall' || hasAnswer" class="audio" @click="listen">
                <span aria-hidden="true">▷</span> {{ current.mode === 'listen' ? '播放题目' : '听发音' }}
              </button>
              <p v-if="audioNotice" role="status">{{ audioNotice }}</p>
            </div>
            <div class="modes" role="group" aria-label="练习方式">
              <button
                v-for="mode in modeKeys"
                :key="mode"
                :aria-pressed="current.mode === mode"
                @click="study(item.id, mode)"
              >
                {{ modeLabels[mode] }}
              </button>
            </div>
            <form @submit.prevent="confirmInput">
              <label for="phrase-answer">{{
                current.mode === 'copy'
                  ? '照着上方英文输入'
                  : current.mode === 'listen'
                    ? '输入你听到的英文'
                    : '根据中文写出英文'
              }}</label>
              <div class="answer-row">
                <input
                  id="phrase-answer"
                  ref="field"
                  v-model="answer"
                  type="text"
                  lang="en"
                  dir="ltr"
                  spellcheck="false"
                  autocapitalize="off"
                  autocorrect="off"
                  autocomplete="off"
                  enterkeyhint="done"
                  placeholder="在这里输入英文…"
                  :readonly="result === 'right'"
                  @input="result = null"
                  @keydown.enter="($event.isComposing || $event.keyCode === 229) && $event.preventDefault()"
                />
                <button class="primary" :disabled="!ready || busy || !answer.trim() || result === 'wrong'">
                  {{ result === 'right' ? '继续' : '检查' }} <span aria-hidden="true">↵</span>
                </button>
              </div>
              <div class="feedback" role="status">
                <span v-if="result === 'right'" class="success">{{
                  review &&
                  !mistakes.some(
                    row => row.id === item.id && row.mode === current.mode && row.target === current.target
                  )
                    ? '答对了，已完成这道错题。'
                    : '答对了！'
                }}</span>
                <span v-else-if="result === 'wrong'" class="error"
                  >再试一次，已加入错题复习。<button
                    v-if="!hasAnswer"
                    type="button"
                    class="hint"
                    @click="reveal = !reveal"
                  >
                    {{ reveal ? '收起答案' : '看答案' }}
                  </button></span
                >
                <span v-if="reveal && result === 'wrong'" class="hint-answer" lang="en">{{ expected }}</span>
              </div>
            </form>
            <div class="steps">
              <button
                @click="previous"
                :disabled="position < 1 || busy"
              >
                ← 上一题
              </button>
              <button @click="next" :disabled="busy">
                {{
                  position < queue.length - 1
                    ? '下一题'
                    : review
                      ? mistakes.length
                        ? '再练错题'
                        : '返回课程'
                      : '下一组'
                }}
                →
              </button>
            </div>
          </section>
          <section v-if="hasAnswer" class="notes">
            <h2>句子拆解</h2>
            <div class="parts" :aria-label="'例句：' + item.parts.map(part => part[1]).join(' ')">
              <div v-for="([role, text], i) in item.parts" :key="i" :class="'part p' + i">
                <strong lang="en">{{ text }}</strong
                ><span>{{ role }}</span>
              </div>
            </div>
            <p>{{ item.note }}</p>
            <div class="associations">
              <span class="word-label">核心词</span><strong lang="en">{{ item.word }}</strong
              ><span>{{ item.wordMeaning }}</span> <span class="word-label">搭配</span
              ><strong lang="en">{{ item.phrase }}</strong
              ><span>{{ item.meaning }}</span>
            </div>
            <div v-if="related.length" class="related">
              <span>同词搭配</span
              ><button v-for="row in related" :key="row.id" @click="chooseItem(row.id)">{{ row.phrase }} ↗</button>
            </div>
          </section>
          <MeaningLab v-if="hasAnswer && (item.scene === '去车站' || item.scene === '颜色与画画')" :key="item.id"
            :trip="item.scene === '去车站'" :initial="positionInScene" />
          <p v-if="warning" class="storage-note" role="alert">{{ warning }}</p>
          <footer id="phrase-account">
            <template v-if="cloud.enabled">
              <form v-if="!signedIn" :key="String(mailMode)" @submit.prevent="mailMode ? cloud.login(email) : submitPassword($event)">
                <label for="sync-email">{{ mailMode ? '先用邮件验证身份，登录后在页底设置密码' : '登录以同步短语进度' }}</label>
                <input id="sync-email" :disabled="sending || working" v-model="email" type="email" name="username" placeholder="邮箱" autocomplete="username" required />
                <input v-if="!mailMode" type="password" name="password" autocomplete="current-password" placeholder="学习账号密码" aria-label="学习账号密码" required />
                <button type="submit" :disabled="sending || working || (mailMode && remaining > 0)">
                  {{ !mailMode ? (working ? '登录中…' : '密码登录') : sending ? '发送中…' : remaining > 60 ? Math.ceil(remaining / 60) + ' 分钟后可重试' : remaining ? remaining + ' 秒后可重试' : '发送登录链接' }}
                </button>
                <button type="button" :disabled="sending || working" @click="mailMode = !mailMode; authNote = ''; status = ''">
                  {{ mailMode ? '返回密码登录' : '首次设置 / 忘记密码' }}
                </button>
              </form>
              <div v-else>
                <div>{{ account }}</div>
                <button :disabled="syncing" @click="cloud.sync">立即同步</button>
                <button :disabled="working" @click="editingPassword = !editingPassword; authNote = ''">{{ editingPassword ? '取消' : '设置或修改密码' }}</button>
                <button :disabled="working || syncing || busy" @click="cloud.logout">退出</button>
                <form v-if="editingPassword" :key="account" @submit.prevent="submitPassword">
                  <input type="hidden" name="username" autocomplete="username" :value="account" />
                  <input type="password" name="password" autocomplete="new-password" minlength="10" required placeholder="新密码（至少 10 位）" aria-label="新密码（至少 10 位）" />
                  <input type="password" name="confirm" autocomplete="new-password" minlength="10" required placeholder="再输入一次新密码" aria-label="确认新密码" />
                  <button type="submit" :disabled="working">{{ working ? '保存中…' : '保存密码' }}</button>
                </form>
              </div>
              <span v-if="authNote" role="status">{{ authNote }}</span>
              <span role="status">{{ status }}</span>
            </template>
            <span v-if="!signedIn">本机学习进度</span><span v-if="offlineReady"> · 已可离线练习</span>
          </footer>
        </div>
      </div>
    </main>
    <WordLookupPopover british />
  </div>
</template>

<style scoped src="../features/phrases/studio.css"></style>
