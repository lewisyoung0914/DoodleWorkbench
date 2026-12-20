import { recommendStyle } from '../data/styles.js'
import { ageProfile, pickAgeStyle, shapePageText } from '../data/ages.js'
import { normalizeBook } from './wizard.js'

export const IDEA_EXAMPLES = [
  '一只怕黑的小恐龙，想在今晚找到自己的勇气',
  '会飞的鲸鱼带我去云朵学校',
  '月亮忘记怎么发光了，我和小猫去帮它',
  '雨伞里住着一颗想去看海的小星星',
  '小狐狸捡到一支画笔，画什么都会活过来',
]

const HERO_RULES = [
  { kind: 'dino', label: '小恐龙', re: /恐龙|霸王龙|三角龙/ },
  { kind: 'whale', label: '小鲸鱼', re: /鲸鱼|小鲸|蓝鲸/ },
  { kind: 'robot', label: '小机器人', re: /机器人|机甲/ },
  { kind: 'rabbit', label: '小兔子', re: /兔子|小兔/ },
  { kind: 'fox', label: '小狐狸', re: /狐狸/ },
  { kind: 'cat', label: '小猫', re: /小猫|猫咪|橘猫/ },
  { kind: 'penguin', label: '小企鹅', re: /企鹅/ },
  { kind: 'snail', label: '小蜗牛', re: /蜗牛/ },
  { kind: 'star', label: '小星星', re: /星星|小星/ },
  { kind: 'moon', label: '月亮', re: /月亮|月牙/ },
  { kind: 'bear', label: '小熊', re: /小熊|小熊仔/ },
  { kind: 'elephant', label: '小象', re: /大象|小象/ },
  { kind: 'unicorn', label: '独角兽', re: /独角兽/ },
  { kind: 'child', label: '小满', re: /小女孩|小男孩|孩子|小孩|我/ },
]

const COMPANION_RULES = [
  { kind: 'cat', label: '小猫', name: '阿团' },
  { kind: 'rabbit', label: '小兔子', name: '米粒' },
  { kind: 'fox', label: '小狐狸', name: '小火' },
  { kind: 'robot', label: '小机器人', name: '咔哒' },
  { kind: 'whale', label: '小鲸鱼', name: '泡泡' },
  { kind: 'dino', label: '小恐龙', name: '咕噜' },
  { kind: 'penguin', label: '小企鹅', name: '团团' },
  { kind: 'snail', label: '小蜗牛', name: '慢慢' },
  { kind: 'star', label: '小星星', name: '闪闪' },
  { kind: 'firefly', label: '萤火虫', name: '点点' },
  { kind: 'bird', label: '小鸟', name: '啾啾' },
  { kind: 'turtle', label: '小乌龟', name: '壳壳' },
]

const SETTING_RULES = [
  { key: 'ocean', re: /海|鲸|浪|沙滩|贝壳|水母|船/ },
  { key: 'space', re: /太空|星球|宇宙|火箭|外星/ },
  { key: 'sky', re: /云|飞|天空|翅膀|风筝|热气球/ },
  { key: 'forest', re: /森林|树|蘑菇|萤火虫|刺猬|恐龙/ },
  { key: 'mountain', re: /山|雪|洞穴|山顶/ },
  { key: 'city', re: /城市|街道|楼房|地铁|广场/ },
  { key: 'garden', re: /花园|花丛|草地|蝴蝶|院子/ },
  { key: 'home', re: /家|房间|窗|床|小屋/ },
]

const SETTING_LABELS = {
  ocean: { home: '海边的贝壳小屋', place: '蓝藻海湾', tree: '椰子树' },
  space: { home: '小行星驿站', place: '星星邮局', tree: '银色火箭树' },
  sky: { home: '云朵小屋', place: '云朵学校', tree: '会飞的梧桐树' },
  forest: { home: '蘑菇小屋', place: '萤火森林', tree: '老橡树' },
  mountain: { home: '松木小屋', place: '风铃山谷', tree: '歪脖子松树' },
  city: { home: '顶楼的小房间', place: '风车街', tree: '街角银杏树' },
  garden: { home: '牵牛花小院', place: '秘密花园', tree: '樱桃树' },
  home: { home: '窗边的小屋', place: '窗台花园', tree: '窗外的梧桐树' },
}

const THEME_RULES = [
  { key: 'brave', re: /怕黑|害怕|勇敢|第一次|不敢|勇气/ },
  { key: 'light', re: /发光|照亮|熄灭|灯|月亮|星星|黑暗/ },
  { key: 'friend', re: /朋友|孤单|一个人|分享|吵架|和好/ },
  { key: 'lost', re: /迷路|找不到|回家|丢失|寻找/ },
  { key: 'fly', re: /飞|翅膀|云朵|天空|风筝/ },
  { key: 'journey', re: /山顶|日出|日落|看海|海边|远方|旅行|出发|探险|想去|去看/ },
]

const THEME_COPY = {
  brave: {
    label: '勇气',
    subtitle: '一个关于黑夜、心跳和一点点勇气的故事',
    titles: [
      (c) => `${c.subject}的勇气口袋`,
      (c) => `黑夜里的${c.subject}`,
      (c) => `${c.subject}不怕啦`,
    ],
  },
  light: {
    label: '光与分享',
    subtitle: '一个关于光、分享和回家的故事',
    titles: [
      (c) => `${c.subject}和熄灭的月亮`,
      () => '把月亮擦亮的人',
      () => '借来的一束光',
    ],
  },
  friend: {
    label: '友谊',
    subtitle: '一个关于争吵、想念和和好的故事',
    titles: [
      (c) => `${c.subject}的和好礼物`,
      () => '吵架后的小台阶',
      (c) => `${c.subject}和${c.companion}`,
    ],
  },
  lost: {
    label: '回家',
    subtitle: '一个关于迷路、记得和帮助的故事',
    titles: [
      (c) => `${c.subject}的回家地图`,
      () => '风铃响起的路',
      () => '一张画歪了的地图',
    ],
  },
  fly: {
    label: '飞翔',
    subtitle: '一个关于云朵、风和远方灯火的故事',
    titles: [
      (c) => `${c.subject}飞过云朵山`,
      () => '云上面的学校',
      () => '借我一阵风',
    ],
  },
  journey: {
    label: '出发',
    subtitle: '一个关于出发、慢慢走和看见远方的故事',
    titles: [
      (c) => `${c.subject}去看${c.goalThing}`,
      (c) => `慢慢走，也能到${c.goalPlace}`,
      (c) => `${c.subject}的${c.goalThing}`,
    ],
  },
  wonder: {
    label: '想象',
    subtitle: '一个关于画笔、想象和小小奇迹的故事',
    titles: [
      (c) => `${c.subject}的奇妙画笔`,
      () => '画什么，什么就活过来',
      () => '会走路的小包裹',
    ],
  },
}

const ITEM_RULES = [
  { key: 'scarf', label: '红围巾', re: /围巾/ },
  { key: 'umbrella', label: '小雨伞', re: /雨伞|伞/ },
  { key: 'lantern', label: '小灯笼', re: /灯笼|提灯/ },
  { key: 'kite', label: '风筝', re: /风筝/ },
  { key: 'boat', label: '纸船', re: /纸船|小船/ },
  { key: 'brush', label: '画笔', re: /画笔|毛笔|彩笔/ },
  { key: 'jar', label: '星星罐', re: /罐子|玻璃瓶|瓶子/ },
  { key: 'cake', label: '蜂蜜饼', re: /蛋糕|饼干|面包|蜂蜜/ },
  { key: 'shell', label: '小海螺', re: /海螺|贝壳/ },
  { key: 'balloon', label: '红气球', re: /气球/ },
]

const DEFAULT_ITEMS = {
  brave: { key: 'lantern', label: '小灯笼' },
  light: { key: 'jar', label: '星星罐' },
  friend: { key: 'cake', label: '蜂蜜饼' },
  lost: { key: 'shell', label: '小海螺' },
  fly: { key: 'kite', label: '风筝' },
  journey: { key: 'scarf', label: '小围巾' },
  wonder: { key: 'brush', label: '画笔' },
}

const COMPOSITIONS = [0, 1, 2, 3, 1, 0, 2, 1]
const FLYING_ITEMS = new Set(['umbrella', 'kite', 'boat', 'balloon'])

export function hashString(value) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function mulberry32(seed) {
  let state = seed >>> 0
  return function random() {
    state += 0x6d2b79f5
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick(list, random) {
  return list[Math.floor(random() * list.length) % list.length]
}

function detectSetting(idea) {
  for (const rule of SETTING_RULES) {
    if (rule.re.test(idea)) return rule.key
  }
  return 'garden'
}

function detectTheme(idea) {
  for (const rule of THEME_RULES) {
    if (rule.re.test(idea)) return rule.key
  }
  return 'wonder'
}

function detectHero(idea) {
  const isFirstPerson = /我/.test(idea)
  const matched = HERO_RULES.find((rule) => rule.re.test(idea))
  if (isFirstPerson && (!matched || matched.kind !== 'child')) {
    return { kind: 'child', label: '小满' }
  }
  return matched || { kind: 'child', label: '小满' }
}

function detectCompanion(idea, heroKind) {
  for (const rule of COMPANION_RULES) {
    if (rule.kind === heroKind) continue
    if (new RegExp(rule.label.replace('小', '小?')).test(idea)) return rule
  }
  const fallback = {
    child: { kind: 'cat', label: '小猫', name: '阿团' },
    dino: { kind: 'firefly', label: '萤火虫', name: '点点' },
    whale: { kind: 'bird', label: '小鸟', name: '啾啾' },
    cat: { kind: 'firefly', label: '萤火虫', name: '点点' },
    rabbit: { kind: 'turtle', label: '小乌龟', name: '壳壳' },
    fox: { kind: 'bird', label: '小鸟', name: '啾啾' },
    robot: { kind: 'cat', label: '小猫', name: '阿团' },
    penguin: { kind: 'whale', label: '小鲸鱼', name: '泡泡' },
    snail: { kind: 'firefly', label: '萤火虫', name: '点点' },
    star: { kind: 'bird', label: '小鸟', name: '啾啾' },
    moon: { kind: 'star', label: '小星星', name: '闪闪' },
    bear: { kind: 'rabbit', label: '小兔子', name: '米粒' },
    elephant: { kind: 'bird', label: '小鸟', name: '啾啾' },
    unicorn: { kind: 'star', label: '小星星', name: '闪闪' },
  }
  return fallback[heroKind] || { kind: 'firefly', label: '萤火虫', name: '点点' }
}

function detectItem(idea, theme) {
  for (const rule of ITEM_RULES) {
    if (rule.re.test(idea)) return rule
  }
  return DEFAULT_ITEMS[theme]
}

function detectGoal(idea, fallbackPlace) {
  const places = [
    { re: /山顶|山上|山峰/, place: '山顶' },
    { re: /海边|大海|看海|沙滩/, place: '海边' },
    { re: /云上|云朵|云端/, place: '云上' },
    { re: /太空|星球|宇宙/, place: '星星旁边' },
    { re: /森林|树林/, place: '森林深处' },
    { re: /城市|街道/, place: '城市尽头' },
    { re: /花园|花丛/, place: '花园那头' },
  ]
  const destination = places.find((item) => item.re.test(idea))?.place || fallbackPlace || '远方'
  const thing = /日出/.test(idea)
    ? '日出'
    : /日落|夕阳/.test(idea)
      ? '日落'
      : /看海|大海|海边/.test(idea)
        ? '大海'
        : /星星/.test(idea)
          ? '星星'
          : '远方'
  const label = thing === '大海' ? destination : thing === '远方' ? destination : `${destination}的${thing}`
  const action = thing === '远方' ? `去${destination}` : `去${destination}看${thing}`
  return { goalPlace: destination, goalThing: thing, goalLabel: label, goalAction: action }
}

function captureName(idea) {
  const match = idea.match(/(?:名字叫|名叫|叫|叫做)[「“"']?([\u4e00-\u9fa5]{1,4})[」”"']?/)
  if (!match) return ''
  const candidate = match[1].replace(/[的了着过和跟与在]$/, '')
  if (['我', '他', '她', '它'].includes(candidate)) return ''
  return candidate.slice(0, 3)
}

function makeContext(idea, age, random) {
  const setting = detectSetting(idea)
  const theme = detectTheme(idea)
  const hero = detectHero(idea)
  const companion = detectCompanion(idea, hero.kind)
  let item = detectItem(idea, theme)
  if (theme === 'fly' && !FLYING_ITEMS.has(item.key)) {
    item = { key: 'kite', label: '风筝' }
  }
  const captured = captureName(idea)
  const firstPerson = /我/.test(idea) && hero.kind === 'child'
  const subject = captured || (firstPerson ? '我' : hero.label)
  const places = SETTING_LABELS[setting]
  const companionName = captured && companion.kind === hero.kind
    ? companion.name
    : companion.name
  const treat = /蜂蜜|蛋糕|饼干|面包/.test(idea) ? '蜂蜜饼' : '一小块面包'
  const goal = detectGoal(idea, places.place)
  return {
    idea,
    age,
    setting,
    theme,
    ...goal,
    heroKind: hero.kind,
    heroLabel: hero.label,
    subject,
    firstPerson,
    companionKind: companion.kind,
    companionLabel: companion.label,
    companionName,
    companion: `${companion.label}${companionName}`,
    home: places.home,
    place: places.place,
    tree: places.tree,
    item: item.label,
    itemKind: item.key,
    treat,
    random,
    time: theme === 'light' || theme === 'brave' ? 'night' : 'day',
  }
}

function scene(setting, time, extra = {}) {
  return {
    setting,
    time,
    composition: extra.composition ?? 0,
    props: extra.props || [],
    companion: extra.companion !== false,
    weather: extra.weather || 'clear',
    focus: extra.focus || 'wide',
    description: '',
  }
}

function buildPages(ctx) {
  const c = ctx
  let pages

  if (c.theme === 'light') {
    pages = [
      [`${c.subject}住在${c.home}。每晚，${c.subject}都要看一眼窗外的月亮，才肯闭上眼睛。`, scene('home', 'night', { props: ['moon'], companion: false, composition: 0, moonDim: true })],
      [`可是今晚，月亮忽然变得暗暗的。${c.subject}揉揉眼睛：“月亮是不是忘记怎么发光了？”`, scene('garden', 'night', { props: ['moon'], companion: false, composition: 2, moonDim: true })],
      [`${c.subject}带上${c.item}，和${c.companion}一起出门。露珠在草叶上，替他们数着脚步。`, scene('garden', 'night', { props: [c.itemKind], composition: 0 })],
      ['他们沿着银河小路往上走。半路上，一朵灰云挡住了路。灰云小声说，它只是太孤单了。', scene('sky', 'night', { props: ['cloud', 'stars'], composition: 3 })],
      [`${c.companion}把${c.treat}分给灰云，${c.subject}把${c.item}放在云边。灰云慢慢变轻，露出了后面的月亮。`, scene('sky', 'night', { props: ['cloud', c.itemKind, 'moon'], composition: 1 })],
      ['可月亮还是暗暗的。原来，它把光借给了迷路的小星星，自己只剩下一弯浅浅的影子。', scene('sky', 'night', { props: ['moon', 'stars'], composition: 2, moonDim: true })],
      [`${c.subject}把${c.item}留在月亮身边，又替小星星排好队。月亮笑了，光像牛奶一样洒下来。`, scene('sky', 'night', { props: [c.itemKind, 'stars', 'moon'], composition: 0 })],
      [`回到家，${c.subject}的窗台上多了一盏小灯。${c.companion}蜷在脚边，他们都知道：光是可以互相借的。`, scene('home', 'night', { props: ['lantern'], composition: 0 })],
    ]
  } else if (c.theme === 'brave') {
    pages = [
      [`${c.subject}有一个小秘密：天一黑，${c.subject}就把被子拉到鼻尖，只露出两只眼睛。`, scene('home', 'dusk', { props: ['lamp'], companion: false, composition: 2 })],
      ['今晚，屋外传来“咚咚”的声音。心跳得像小鼓，可他还是决定去看一看。', scene('home', 'night', { props: ['moon'], companion: false, composition: 0 })],
      [`${c.subject}提着${c.item}，和${c.companion}走进夜色。影子在墙上变长，又变短。`, scene('garden', 'night', { props: [c.itemKind], composition: 1 })],
      ['原来是一只小刺猬，它被藤蔓缠住了，正着急地转圈。', scene('forest', 'night', { props: ['hedgehog'], composition: 3 })],
      [`${c.subject}深吸一口气，轻轻解开藤蔓。小刺猬说：“谢谢你，黑夜好像没那么可怕了。”`, scene('forest', 'night', { props: ['hedgehog'], composition: 0 })],
      [`他们一起把${c.item}挂在树梢。光照亮了一小片森林，也照亮了${c.subject}的勇气。`, scene('forest', 'night', { props: [c.itemKind, 'stars'], composition: 2 })],
      [`${c.subject}发现，黑夜并不是一个大口袋。它只是把星星和悄悄话藏得更深。`, scene('forest', 'night', { props: ['stars'], composition: 1 })],
      [`回到家，${c.subject}没有拉紧窗帘。月光落在枕头上，像一句轻轻的晚安。`, scene('home', 'night', { props: ['moon'], companion: false, composition: 0 })],
    ]
  } else if (c.theme === 'friend') {
    pages = [
      [`${c.subject}住在${c.home}，最喜欢和${c.companion}一起在${c.place}玩。`, scene(c.setting, 'day', { props: ['flowers'], composition: 0 })],
      [`可是今天，他们为了一颗亮晶晶的${c.item}吵了起来。${c.companion}转身走了，风把落叶吹得沙沙响。`, scene(c.setting, 'day', { props: [c.itemKind], composition: 2 })],
      [`${c.subject}一个人坐在树下，觉得口袋空空的。原来少了一个人，连影子都变短了。`, scene(c.setting, 'dusk', { props: [], companion: false, composition: 1 })],
      [`${c.subject}想起${c.companion}最喜欢的${c.treat}，决定做一个“和好礼物”。`, scene('home', 'dusk', { props: ['cake'], companion: false, composition: 0 })],
      [`${c.subject}把${c.item}和${c.treat}包进纸里，在门口等啊等。天边慢慢变成橘子色。`, scene('garden', 'dusk', { props: ['cake', c.itemKind], companion: false, composition: 2 })],
      [`${c.companion}从路那头走回来，手里也拿着一片最好看的叶子。`, scene('garden', 'dusk', { props: ['leaf'], composition: 3 })],
      ['他们谁都没先说话，只是把礼物交换了。然后，一起笑了。', scene('garden', 'dusk', { props: ['leaf', c.itemKind], composition: 0 })],
      ['原来好朋友不是从来不吵架，而是吵完架，还愿意一起回家。', scene('home', 'night', { props: ['lantern'], composition: 1 })],
    ]
  } else if (c.theme === 'lost') {
    pages = [
      [`${c.subject}和${c.companion}去${c.place}探险，口袋里装着${c.item}和一张画歪了的地图。`, scene(c.setting, 'day', { props: [c.itemKind, 'map'], composition: 0 })],
      ['一阵风吹来，地图飞走了。等他们追过去，四周的树都长得一模一样。', scene(c.setting, 'day', { props: ['leaf'], composition: 2 })],
      [`“我们是不是迷路了？”${c.companion}的声音小小声。${c.subject}也有点想哭。`, scene(c.setting, 'day', { props: [], composition: 3 })],
      [`${c.subject}停下来，想起${c.home}门口有一棵${c.tree}，树上总挂着风铃。`, scene(c.setting, 'day', { props: ['windchime'], companion: false, composition: 0 })],
      ['他们抬头找风铃的声音，又跟着一条会发光的小溪往前走。', scene(c.setting, 'dusk', { props: ['stream', 'stars'], composition: 2 })],
      [`路上，${c.subject}把${c.item}留给了一只同样迷路的小甲虫。`, scene(c.setting, 'dusk', { props: [c.itemKind, 'beetle'], composition: 1 })],
      [`终于，风铃响了。${c.home}的灯就在前面，像一颗等着他们的小星星。`, scene('home', 'night', { props: ['lantern', 'windchime'], composition: 0 })],
      [`${c.subject}把新画的地图贴在墙上：回家的路，是用记得和帮助铺成的。`, scene('home', 'night', { props: ['map'], companion: false, composition: 2 })],
    ]
  } else if (c.theme === 'journey') {
    const obstacle = c.setting === 'ocean' ? '一片浅浅的水湾' : c.setting === 'sky' ? '一大团挡路的云' : '一条小溪'
    const arrival = c.goalThing === '日出'
      ? '太阳从云后慢慢升起来，把每一条走过的路都照成金色。'
      : c.goalThing === '大海'
        ? '大海就在眼前，浪花一层一层跑过来，把每块石头都洗得亮晶晶。'
        : `${c.goalThing}就在眼前，风把云吹开，世界一下子变得很远很远。`
    pages = [
      [`${c.subject}有一个小小的心愿：${c.goalAction}。`, scene('home', 'day', { props: ['parcel'], companion: false, composition: 2 })],
      [`${c.companion}说：“路很远呢。”${c.subject}把${c.item}放进小包：“那就早一点出发。”`, scene('home', 'day', { props: [c.itemKind], composition: 0 })],
      [`他们走过${c.place}。露珠打湿了脚，风把树叶吹得哗啦啦响。`, scene(c.setting, 'day', { props: ['flowers'], composition: 1 })],
      [`半路上，${obstacle}挡住了去路。${c.companion}有点着急，${c.subject}却发现岸边有一排可以踩的石头。`, scene(c.setting, 'day', { props: ['stream'], composition: 3 })],
      [`走累了，他们坐在树下休息。${c.subject}把${c.item}拿出来，和路过的${c.setting === 'ocean' ? '小螃蟹' : '小甲虫'}一起看。`, scene(c.setting, 'dusk', { props: [c.itemKind, 'flowers'], composition: 2 })],
      [`天快黑了，${c.companion}问：“还去吗？”${c.subject}点点头：“都走到这里了。”`, scene(c.setting, 'night', { props: ['stars'], composition: 1 })],
      [`${c.goalPlace}终于到了。${arrival}`, scene(c.setting, 'dusk', { props: ['sun', 'clouds'], companion: false, composition: 0 })],
      [`回到家，${c.subject}把${c.item}放在窗台：“慢慢走，也能看见很远的风景。”`, scene('home', 'night', { props: ['lantern'], companion: false, composition: 2 })],
    ]
  } else if (c.theme === 'fly') {
    pages = [
      [`${c.subject}一直想知道，云上面是什么样子。`, scene('garden', 'day', { props: ['clouds'], companion: false, composition: 2 })],
      [`一天，${c.subject}在${c.place}捡到一把会轻轻发抖的${c.item}，上面写着：“请带我飞一次。”`, scene(c.setting, 'day', { props: [c.itemKind], composition: 0 })],
      [`${c.subject}和${c.companion}坐上${c.item}。风从耳边跑过去，房子变成了小积木。`, scene('sky', 'day', { props: [c.itemKind, 'clouds'], composition: 1 })],
      ['云朵学校正在上课，可最小的那朵云怎么也升不上天空，急得直掉雨点。', scene('sky', 'day', { props: ['clouds', 'rain'], companion: false, composition: 3 })],
      [`${c.subject}把${c.item}借给它，${c.companion}在旁边喊：“一二三，再来一次！”`, scene('sky', 'day', { props: [c.itemKind, 'clouds'], composition: 0 })],
      ['小云朵终于飘起来了。它开心地下了一场太阳雨，彩虹从东边一直挂到西边。', scene('sky', 'day', { props: ['clouds', 'rainbow'], composition: 2 })],
      [`${c.subject}看见远处的家，小小的，却亮着熟悉的灯。`, scene('sky', 'dusk', { props: ['clouds', 'lantern'], companion: false, composition: 1 })],
      [`回到家，${c.subject}在窗边留了一盏灯，给下次经过的云朵指路。`, scene('home', 'dusk', { props: ['lantern'], composition: 0 })],
    ]
  } else {
    pages = [
      [`星期天的早晨，${c.subject}在${c.home}门口发现了一个小包裹，上面写着：“给最会想象的人。”`, scene('home', 'day', { props: ['parcel'], companion: false, composition: 0 })],
      [`包裹里是一支${c.item}，还有一张纸条：“画什么，什么就会活过来。”`, scene('home', 'day', { props: [c.itemKind], companion: false, composition: 2 })],
      [`${c.subject}画了一只${c.companionLabel}。它眨眨眼，从纸上跳了下来。`, scene('garden', 'day', { props: ['paper'], composition: 3 })],
      [`他们一起画了一座糖果山、一条会唱歌的小河，还有一扇通往${c.place}的门。`, scene('garden', 'day', { props: ['candy', 'stream'], composition: 1 })],
      ['可是，画里的乌云也跑了出来，把太阳藏进了口袋。', scene('sky', 'day', { props: ['clouds'], companion: false, composition: 2 })],
      [`${c.subject}赶紧画了一把大伞，${c.companion}画了一阵风，把乌云吹成棉花糖。`, scene('sky', 'day', { props: ['umbrella', 'clouds'], composition: 0 })],
      [`太阳重新出来，把每一样东西都镀上金边。${c.subject}明白了：想象也会累，要记得收好画笔。`, scene('garden', 'dusk', { props: ['sun'], composition: 1 })],
      [`晚上，${c.subject}把${c.item}放回盒子，只留下一张小画：今天，我和${c.companion}。`, scene('home', 'night', { props: ['paper'], companion: false, composition: 0 })],
    ]
  }

  return pages.map(([text, pageScene], index) => {
    pageScene.composition = COMPOSITIONS[index] ?? pageScene.composition
    pageScene.mood = c.theme
    pageScene.heroKind = c.heroKind
    pageScene.companionKind = c.companionKind
    pageScene.description = makeSceneDescription(pageScene, c, index)
    return {
      id: `page-${index + 1}-${Math.random().toString(36).slice(2, 8)}`,
      text,
      scene: pageScene,
      artSeed: hashString(`${c.idea}-${index}-${c.theme}`) + index,
    }
  })
}

const MIN_PAGE_COUNT = 6
const MAX_PAGE_COUNT = 12

export function clampPageCount(value, fallback = 8) {
  const parsed = Number(value)
  const base = Number.isFinite(parsed) ? Math.round(parsed) : fallback
  return Math.max(MIN_PAGE_COUNT, Math.min(MAX_PAGE_COUNT, base))
}

function splitPageText(text) {
  const value = String(text || '').trim()
  if (!value) return null
  // 有对白的页面不拆，否则容易拆出只有半个引号的碎片。
  if (/[“”]/.test(value)) return null
  const sentences = value.match(/[^。！？!?]+[。！？!?]?/g)?.map((part) => part.trim()).filter(Boolean) || []
  if (sentences.length >= 2) {
    const middle = Math.ceil(sentences.length / 2)
    return [sentences.slice(0, middle).join(''), sentences.slice(middle).join('')]
  }
  const colon = value.indexOf('：')
  if (colon >= 4 && value.length - colon >= 5) {
    return [value.slice(0, colon + 1), value.slice(colon + 1)]
  }
  const marks = [...value.matchAll(/[，、；]/g)].map((match) => match.index)
  const splitAt = marks.find((index) => index > 5 && value.length - index > 5)
    ?? marks[Math.floor(marks.length / 2)]
  if (Number.isInteger(splitAt)) {
    return [value.slice(0, splitAt + 1), value.slice(splitAt + 1)]
  }
  return null
}

function splitPage(page) {
  const parts = splitPageText(page.text)
  if (!parts) return null
  const baseScene = page.scene || {}
  return [
    { ...page, id: `${page.id}-a`, text: parts[0], artSeed: (page.artSeed || 0) + 1 },
    {
      ...page,
      id: `${page.id}-b`,
      text: parts[1],
      artSeed: (page.artSeed || 0) + 2,
      scene: { ...baseScene, composition: ((baseScene.composition || 0) + 2) % 4 },
    },
  ]
}

function makeDetailPage(page, ctx, index) {
  return {
    ...page,
    id: `${page.id}-d${index}`,
    text: `${ctx.subject}停下来，听了一会儿风。`,
    artSeed: (page.artSeed || 0) + 10 + index,
    scene: {
      ...page.scene,
      composition: ((page.scene?.composition || 0) + 1) % 4,
    },
  }
}

/**
 * 把 8 个基础节拍适配到目标页数：
 * 6/7 页保留关键节拍，9–12 页优先在句子/逗号处拆页，拆不出来时补一页呼吸页。
 */
export function fitStoryPages(pages, target, ctx) {
  const count = clampPageCount(target, pages.length)
  if (count === pages.length) return pages
  if (count < pages.length) {
    const keep = count <= 6
      ? [0, 1, 3, 4, 6, 7]
      : [0, 1, 3, 4, 5, 6, 7]
    return keep.slice(0, count).map((index) => pages[index])
  }

  const result = pages.map((page) => ({ ...page }))
  const candidates = result
    .map((page, index) => ({ page, index, length: page.text.length }))
    .filter(({ index }) => index > 0 && index < result.length - 1)
    .sort((a, b) => b.length - a.length)

  for (const { page } of candidates) {
    if (result.length >= count) break
    const index = result.findIndex((item) => item.id === page.id)
    if (index < 0) continue
    const split = splitPage(result[index])
    if (split) result.splice(index, 1, ...split)
  }

  let guard = 0
  while (result.length < count && guard < 20) {
    guard += 1
    const anchor = result[Math.max(0, result.length - 2)] || result[0]
    const detail = makeDetailPage(anchor, ctx, result.length)
    result.splice(result.length - 1, 0, detail)
  }
  return result
}

export function makeSceneDescription(pageScene, ctx, index = 0) {
  const settingNames = {
    ocean: '海边',
    space: '太空',
    sky: '云层之上',
    forest: '萤火森林',
    mountain: '风铃山谷',
    city: '风车街',
    garden: '秘密花园',
    home: '小屋门前',
  }
  const timeNames = { day: '明亮的白天', dusk: '橘子色的黄昏', night: '安静的夜晚' }
  const subject = ctx.subject || '小主角'
  const companion = ctx.companion || '小伙伴'
  const propNames = {
    moon: '一轮月亮',
    stars: '散落的星星',
    cloud: '一朵灰云',
    clouds: '蓬松的云朵',
    lantern: '一盏发光的灯笼',
    lamp: '窗里的暖灯',
    scarf: '一条红围巾',
    umbrella: '一把小雨伞',
    kite: '一只风筝',
    boat: '一只纸船',
    brush: '一支画笔',
    jar: '一只星星罐',
    cake: '一块蜂蜜饼',
    shell: '一枚小海螺',
    balloon: '一只红气球',
    hedgehog: '一只小刺猬',
    flowers: '一小片野花',
    stream: '一条发光的小溪',
    windchime: '树上挂着风铃',
    map: '一张手绘地图',
    parcel: '一个神秘小包裹',
    paper: '一张画纸',
    candy: '糖果山',
    rainbow: '一道彩虹',
    rain: '细细的太阳雨',
    sun: '暖融融的太阳',
    leaf: '一片好看的叶子',
    beetle: '一只小甲虫',
  }
  const props = (pageScene.props || [])
    .map((prop) => propNames[prop])
    .filter(Boolean)
    .join('、')
  const composition = index % 3 === 0 ? '中景，主角在画面偏左' : index % 3 === 1 ? '稍微俯视，主角在画面右侧' : '近景，留出天空和呼吸感'
  return `${timeNames[pageScene.time]}，${settingNames[pageScene.setting]}，${subject}和${companion}：${composition}${props ? `，画面里有${props}` : ''}。儿童绘本插画，温暖、有纸张纹理。`
}

export function generateStory(input, options = {}) {
  const cleanedIdea = String(input?.idea || '').trim() || IDEA_EXAMPLES[0]
  const age = input?.age || '5-7'
  const variant = options.variant || 0
  const random = mulberry32(hashString(`${cleanedIdea}|${age}|${variant}`))
  const ctx = makeContext(cleanedIdea, age, random)
  const profile = ageProfile(age)
  const targetPages = clampPageCount(input?.pageCount, profile.defaultPages)
  const themeCopy = THEME_COPY[ctx.theme]
  const title = pick(themeCopy.titles, random)(ctx)
  const pages = fitStoryPages(buildPages(ctx), targetPages, ctx).map((page, index) => ({
    ...page,
    text: shapePageText(page.text, profile),
    scene: {
      ...page.scene,
      composition: COMPOSITIONS[index % COMPOSITIONS.length],
    },
  }))
  const styleId = pickAgeStyle(recommendStyle(ctx.theme, pages[0]?.scene.time), profile, hashString(`${cleanedIdea}-${age}-style`))
  const now = new Date().toISOString()
  return normalizeBook({
    id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    subtitle: themeCopy.subtitle,
    idea: cleanedIdea,
    age,
    author: input?.childName?.trim() || '',
    size: input?.size,
    theme: ctx.theme,
    themeLabel: themeCopy.label,
    styleId,
    pages,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    coverArtSeed: hashString(`${cleanedIdea}-cover`),
  })
}

export function reinterpretScene(description, baseScene = {}) {
  const text = String(description || '')
  const setting = detectSetting(text)
  let time = baseScene.time || 'day'
  if (/夜|月亮|星星|晚上|深夜/.test(text)) time = 'night'
  else if (/黄昏|傍晚|夕阳|橘子色/.test(text)) time = 'dusk'
  else if (/白天|早晨|阳光|太阳/.test(text)) time = 'day'
  const props = new Set(baseScene.props || [])
  const propRules = [
    ['moon', /月亮/],
    ['stars', /星星|银河/],
    ['cloud', /云/],
    ['lantern', /灯笼|灯/],
    ['scarf', /围巾/],
    ['umbrella', /伞/],
    ['kite', /风筝/],
    ['boat', /纸船|小船/],
    ['brush', /画笔/],
    ['jar', /罐|瓶/],
    ['cake', /蛋糕|饼/],
    ['flowers', /花/],
    ['stream', /小溪|河/],
    ['rainbow', /彩虹/],
    ['rain', /雨/],
  ]
  propRules.forEach(([key, re]) => {
    if (re.test(text)) props.add(key)
  })
  return {
    ...baseScene,
    setting,
    time,
    props: [...props],
    description: text,
  }
}

export function regenerateStoryFromBook(book, variant = Date.now()) {
  return generateStory(
    { idea: book.idea, age: book.age, childName: book.author, pageCount: book.pages?.length, size: book.size },
    { variant },
  )
}

export function getStoryMeta(book) {
  const characters = new Set()
  const places = new Set()
  book.pages?.forEach((page) => {
    characters.add(page.scene?.heroKind || 'child')
    places.add(page.scene?.setting || 'garden')
  })
  return {
    characterCount: characters.size,
    placeCount: places.size,
    pageCount: book.pages?.length || 0,
  }
}
