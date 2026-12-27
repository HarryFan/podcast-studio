import { SCRIPT_REMINDER } from '../host'
import type { Episode, StepState } from '../types'

// 內容全部虛構。這是公開網站，假的查核結果不能配上真的人物、單位或事件。

const DEFAULT_FONT_SIZE = 56

const done = (): StepState => ({ status: 'done', reminder: null, needsReconfirm: false })

function finishedEpisode(): Episode {
  return {
    id: 'demo-01',
    number: '示範 01',
    title: '夜市停電的那三個小時',
    news: [
      {
        id: 'demo-01-news-1',
        title: '青石夜市週六晚上停電三小時',
        claim: '青石夜市在週六晚上七點到十點停電，一百二十個攤位受影響。',
        newsUrl: 'https://example.com/news/night-market-blackout',
        factCheck: {
          verdict: 'true',
          sourceName: '青石夜市管理會公告',
          sourceUrl: 'https://example.com/sources/night-market-notice',
          note: '',
        },
      },
      {
        id: 'demo-01-news-2',
        title: '攤商說冰淇淋全部融化',
        claim: '停電讓夜市裡的冰淇淋全部融化，損失超過五十萬元。',
        newsUrl: 'https://example.com/news/melted-ice-cream',
        factCheck: {
          verdict: 'partly-true',
          sourceName: '青石夜市攤商自治會',
          sourceUrl: 'https://example.com/sources/vendor-survey',
          note: '四家冰淇淋攤裡有三家回報損失，合計約十八萬元，不是五十萬元。',
        },
      },
      {
        id: 'demo-01-news-3',
        title: '網友說停電是因為一隻貓',
        claim: '停電的原因是一隻橘貓跳進變電箱。',
        newsUrl: '',
        factCheck: {
          verdict: 'insufficient',
          sourceName: '',
          sourceUrl: '',
          note: '只有一則匿名貼文，沒有照片，管理會也還沒公布原因。',
        },
      },
    ],
    script: {
      opening:
        '歡迎收聽這一集。先問大家一個問題：如果你排了四十分鐘的鹽酥雞，輪到你的那一秒突然停電，你會留下來等，還是回家？',
      bodies: {
        'demo-01-news-1':
          '上週六晚上七點，青石夜市整個暗掉，一直到十點才恢復，一百二十個攤位都受到影響。有人拿手機當燈繼續炒麵，還有人直接改賣燭光晚餐。',
        'demo-01-news-2':
          '最慘的是冰淇淋攤。網路上說損失超過五十萬，不過我們去查，四家裡面有三家回報損失，加起來大約十八萬。沒有五十萬那麼誇張，但十八萬的冰淇淋，也夠哭一個晚上了。',
        'demo-01-news-3':
          '至於為什麼停電，網路上有人說是一隻橘貓跳進變電箱。這件事目前還沒有證實，管理會也還沒公布原因，所以先不要急著怪貓。',
      },
      closing: '今天就聊到這裡。下次去夜市，記得先把手機充飽電。我們下一集見。',
    },
    prompter: {
      fontSize: DEFAULT_FONT_SIZE,
      retakes: [
        {
          id: 'demo-01-retake-1',
          sectionId: 'demo-01-news-1',
          sectionLabel: '青石夜市週六晚上停電三小時',
          elapsedSeconds: 48,
        },
        {
          id: 'demo-01-retake-2',
          sectionId: 'demo-01-news-3',
          sectionLabel: '網友說停電是因為一隻貓',
          elapsedSeconds: 127,
        },
      ],
    },
    steps: { 'fact-check': done(), script: done(), prompter: done() },
  }
}

function halfwayEpisode(): Episode {
  return {
    id: 'demo-02',
    number: '示範 02',
    title: '會自己走路的公車站牌',
    news: [
      {
        id: 'demo-02-news-1',
        title: '白鷺路的公車站牌一週移動三次',
        claim: '白鷺路口的公車站牌在一週內換了三個位置。',
        newsUrl: 'https://example.com/news/walking-bus-stop',
        factCheck: {
          verdict: 'true',
          sourceName: '白鷺客運站務紀錄',
          sourceUrl: 'https://example.com/sources/bus-stop-log',
          note: '',
        },
      },
      {
        id: 'demo-02-news-2',
        title: '站牌底下裝了輪子',
        claim: '客運公司在站牌底下裝了遙控輪子，可以自動移動。',
        newsUrl: 'https://example.com/news/bus-stop-wheels',
        factCheck: null,
      },
      {
        id: 'demo-02-news-3',
        title: '乘客平均多走十分鐘',
        claim: '站牌移動後，乘客平均每天要多走十分鐘。',
        newsUrl: '',
        factCheck: null,
      },
    ],
    script: {
      opening: '你有沒有過這種經驗：明明昨天公車站牌還在這裡，今天它就不見了？',
      bodies: {},
      closing: '',
    },
    prompter: { fontSize: DEFAULT_FONT_SIZE, retakes: [] },
    steps: {
      'fact-check': {
        status: 'in-progress',
        reminder: '事實查核還有 2 則沒查完。',
        needsReconfirm: false,
      },
      script: { status: 'in-progress', reminder: SCRIPT_REMINDER, needsReconfirm: false },
      prompter: { status: 'not-started', reminder: null, needsReconfirm: false },
    },
  }
}

function emptyEpisode(): Episode {
  return {
    id: 'demo-03',
    number: '示範 03',
    title: '還沒想好標題的一集',
    news: [],
    script: { opening: '', bodies: {}, closing: '' },
    prompter: { fontSize: DEFAULT_FONT_SIZE, retakes: [] },
    steps: {
      'fact-check': {
        status: 'not-started',
        reminder: '這一集還沒有新聞，請先到事實查核新增。',
        needsReconfirm: false,
      },
      script: { status: 'not-started', reminder: SCRIPT_REMINDER, needsReconfirm: false },
      prompter: { status: 'not-started', reminder: null, needsReconfirm: false },
    },
  }
}

/** 每次都回傳全新的物件，改了也不會影響下一次還原。 */
export function createDemoEpisodes(): [Episode, Episode, Episode] {
  return [finishedEpisode(), halfwayEpisode(), emptyEpisode()]
}
