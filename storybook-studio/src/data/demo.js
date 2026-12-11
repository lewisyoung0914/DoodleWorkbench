import { DEMO_ART_REFERENCE, DEMO_COVER_IMAGE, DEMO_PAGE_IMAGES } from './demoImages.js'

const demoPages = [
  {
    "id": "demo-page-1",
    "text": "草丛里住着小蜗牛慢慢。每天早上，它都望着远处的山。",
    "visual": "远景，画面里只有一只小蜗牛慢慢，它趴在草叶上抬头张望，眼睛望向前方，小蚂蚁从旁边走过，露珠，草丛和远山，清晨柔光",
    "scene": {
      "setting": "mountain",
      "time": "day",
      "composition": 0,
      "props": [
        "parcel"
      ],
      "companion": false,
      "weather": "clear",
      "focus": "wide",
      "description": "远景，小蜗牛慢慢趴在草叶上，抬头张望，眼睛望向前方，小蚂蚁从旁边走过，露珠，草丛和远山，清晨柔光",
      "mood": "journey",
      "heroKind": "snail",
      "companionKind": "firefly"
    },
    "artSeed": 4200
  },
  {
    "id": "demo-page-2",
    "text": "山好高，路好长。慢慢爬一步，要等好一会儿。",
    "visual": "全景，慢慢贴在石阶下，微微皱眉，触角朝上望，小草轻轻摇晃，一颗小石子，长长的小路，正午阳光",
    "scene": {
      "setting": "garden",
      "time": "day",
      "composition": 1,
      "props": [
        "scarf"
      ],
      "companion": true,
      "weather": "clear",
      "focus": "wide",
      "description": "全景，慢慢贴在石阶下，微微皱眉，触角朝上望，小草轻轻摇晃，一颗小石子，长长的小路，正午阳光",
      "mood": "journey",
      "heroKind": "snail",
      "companionKind": "firefly"
    },
    "artSeed": 4261
  },
  {
    "id": "demo-page-3",
    "text": "慢慢背好小壳，出发了。它说：我慢慢走，我不停下。",
    "visual": "中景，慢慢背着小壳向前爬，抿着嘴很认真，触角指向前方，露珠滚落，小壳，草丛小路，早晨金光",
    "scene": {
      "setting": "garden",
      "time": "day",
      "composition": 2,
      "props": [
        "flowers"
      ],
      "companion": true,
      "weather": "clear",
      "focus": "wide",
      "description": "中景，慢慢背着小壳向前爬，抿着嘴很认真，触角指向前方，露珠滚落，小壳，草丛小路，早晨金光",
      "mood": "journey",
      "heroKind": "snail",
      "companionKind": "firefly"
    },
    "artSeed": 4322
  },
  {
    "id": "demo-page-4",
    "text": "路上遇见萤火虫小灯。小灯说：我陪你走一段。",
    "visual": "近景，慢慢抬头，眼睛亮亮的，触角轻轻碰上，萤火虫停在旁边，小灯笼，傍晚草丛，蓝紫色暮光",
    "scene": {
      "setting": "forest",
      "time": "dusk",
      "composition": 3,
      "props": [
        "stream",
        "lantern"
      ],
      "companion": true,
      "weather": "clear",
      "focus": "wide",
      "description": "近景，慢慢抬头，眼睛亮亮的，触角轻轻碰上，萤火虫停在旁边，小灯笼，傍晚草丛，蓝紫色暮光",
      "mood": "journey",
      "heroKind": "snail",
      "companionKind": "firefly"
    },
    "artSeed": 4383
  },
  {
    "id": "demo-page-5",
    "text": "天黑了，石头又高又滑。小灯照亮，慢慢一步一步爬。",
    "visual": "全景，画面里只有一只小蜗牛慢慢在中间往前爬，笑得弯弯的，触角轻轻摆，小蚂蚁和小瓢虫跟在旁边，草坡，野花，小灯笼，弯弯山路，星光",
    "scene": {
      "setting": "mountain",
      "time": "night",
      "composition": 1,
      "props": [
        "lantern",
        "stars"
      ],
      "companion": true,
      "weather": "clear",
      "focus": "wide",
      "description": "全景，画面里只有一只小蜗牛慢慢在中间往前爬，笑得弯弯的，触角轻轻摆，小蚂蚁和小瓢虫跟在旁边，草坡，野花，小灯笼，弯弯山路，星光",
      "mood": "journey",
      "heroKind": "snail",
      "companionKind": "firefly"
    },
    "artSeed": 4444
  },
  {
    "id": "demo-page-6",
    "text": "小蚂蚁和小瓢虫也来了。大家一起，慢慢地走。",
    "visual": "全景，慢慢在中间往前爬，笑得弯弯的，触角轻轻摆，蚂蚁和瓢虫在旁边跟着，小灯笼，弯弯山路，星光",
    "scene": {
      "setting": "mountain",
      "time": "night",
      "composition": 0,
      "props": [
        "stars",
        "lantern"
      ],
      "companion": true,
      "weather": "clear",
      "focus": "wide",
      "description": "全景，慢慢在中间往前爬，笑得弯弯的，触角轻轻摆，蚂蚁和瓢虫在旁边跟着，小灯笼，弯弯山路，星光",
      "mood": "journey",
      "heroKind": "snail",
      "companionKind": "firefly"
    },
    "artSeed": 4505
  },
  {
    "id": "demo-page-7",
    "text": "天亮了。太阳从云里跳出来，山顶一片金黄。",
    "visual": "远景，画面里只有一只小蜗牛慢慢站在山顶石头上，张大嘴巴笑，眼睛望着东方，小蚂蚁和小瓢虫在旁边挥手，云海，山顶岩石，金色日出光",
    "scene": {
      "setting": "mountain",
      "time": "day",
      "composition": 2,
      "props": [
        "sun",
        "clouds"
      ],
      "companion": false,
      "weather": "clear",
      "focus": "wide",
      "description": "远景，画面里只有一只小蜗牛慢慢站在山顶石头上，张大嘴巴笑，眼睛望着东方，小蚂蚁和小瓢虫在旁边挥手，云海，山顶岩石，金色日出光",
      "mood": "journey",
      "heroKind": "snail",
      "companionKind": "firefly"
    },
    "artSeed": 4566
  },
  {
    "id": "demo-page-8",
    "text": "慢慢回到草丛，缩进小壳。它记得那金色的光。",
    "visual": "近景，画面里只有一只小蜗牛慢慢缩在小壳里露出笑脸，眼睛半闭，触角收好，小蚂蚁和小瓢虫在旁边打盹，小壳，草丛与远山，柔和月光",
    "scene": {
      "setting": "mountain",
      "time": "night",
      "composition": 1,
      "props": [
        "lantern"
      ],
      "companion": false,
      "weather": "clear",
      "focus": "wide",
      "description": "近景，画面里只有一只小蜗牛慢慢缩在小壳里露出笑脸，眼睛半闭，触角收好，小蚂蚁和小瓢虫在旁边打盹，小壳，草丛与远山，柔和月光",
      "mood": "journey",
      "heroKind": "snail",
      "companionKind": "firefly"
    },
    "artSeed": 4627
  }
]

export const DEMO_BOOK = {
  ...{
  "id": "demo-snail-sunrise",
  "title": "小蜗牛去看日出",
  "subtitle": "慢慢走，也能看见日出。",
  "idea": "一只小蜗牛想去山顶看日出，它走得很慢，但一直没有停下",
  "age": "5-7",
  "author": "小芽绘本工坊",
  "theme": "journey",
  "themeLabel": "出发",
  "styleId": "pencil",
  "status": "published",
  "isDemo": true,
  "textMode": "caption",
  "coverModel": "qwen-image-3.0-pro",
  "artModel": "qwen-image-3.0-pro",
  "artStatus": "ready",
  "character": {
    "name": "小蜗牛",
    "enName": "a little snail",
    "kind": "snail",
    "age": null,
    "signature": "背上的壳有一圈奶油色螺旋",
    "outfit": "一片当帽子的小叶子",
    "color": "#c97a5c",
    "companionName": "小灯",
    "companionKind": "firefly",
    "companionColor": "#d7aa62",
    "lock": "strict"
  },
  "wizard": {
    "ageBand": "5-7",
    "sceneKey": "meadow",
    "learningDomain": "language",
    "bilingual": false,
    "cclp": "strict",
    "soul": {
      "emotion": "curious",
      "theme": "discovery",
      "narrative": "journey",
      "pacing": "varied",
      "color": "fresh"
    },
    "safety": {
      "safe": true,
      "reasons": [],
      "message": ""
    }
  },
  "createdAt": "2026-12-11T10:00:00.000Z",
  "updatedAt": "2026-12-11T10:00:00.000Z",
  "coverArtSeed": 445477666
},
  coverImage: DEMO_COVER_IMAGE,
  artReference: DEMO_ART_REFERENCE,
  pages: demoPages.map((page, index) => ({
    ...page,
    image: DEMO_PAGE_IMAGES[index],
  })),
}
