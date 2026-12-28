// What somebody copies for an agent, and the whole guide as one file that an agent can read. All of it is made of the steps of the page.
import {
  chapterOf,
  CHAPTERS,
  isPerOs,
  numberOf,
  OS_NAMES,
  pick,
  TOOL_NAMES,
  type By,
  type Chapter,
  type Os,
  type PerOs,
  type Setup,
  type Step,
  type Tool,
} from './guide'
import {
  APP,
  BOARD,
  ETCHER,
  GUIDE,
  PACK,
  PAGE,
  SEVEN_ZIP,
  SYSTEM,
  type Download,
} from './pack'

const SHELLS: PerOs<{ name: string; code: string }> = {
  win: { name: 'Windows，在 PowerShell 里', code: 'powershell' },
  mac: { name: 'Mac，在终端里', code: 'bash' },
}
const BOTH: Os[] = ['win', 'mac']

/** Without the stars that mark what matters most. */
export const plain = (text: string) => text.replaceAll('*', '')
const bold = (text: string) => text.replaceAll('*', '**')

const block = (os: Os, code: string) =>
  `${SHELLS[os].name}：\n\n\`\`\`${SHELLS[os].code}\n${code}\n\`\`\``

const blocks = (run: Partial<PerOs<string>> | undefined, only?: Os) =>
  BOTH.filter((os) => !only || os === only).flatMap((os) =>
    run?.[os] ? [block(os, run[os])] : []
  )

const list = (lines: string[]) => lines.map((line) => `- ${line}`).join('\n')

/** The first thing that somebody says to an agent. */
export const FIRST_WORDS = `请你做我的安装助手，带我装好“四鱼眼头戴记录仪”的软件，再一步一步验收。

先读安装说明，就是这个文件夹里的“${GUIDE.name}”。没有的话，从这里下载：
${GUIDE.url}
从头读到尾，再开始。

请这样带我：
1. 我不会写程序，也没碰过电路板。用平常的话，一次只说一件事，等我说“好了”，再说下一件。
2. 说明里写着“智能体能做”的步骤，你自己做完，不要叫我敲命令。写着“用户做”的步骤，告诉我点哪里、插哪里、会看到什么。
3. 每做完一步，照说明里的“怎么检查”查一遍，对了才往下走。把进度记在这个文件夹的“进度.md”里。
4. 会清空磁盘、要花钱、要改电脑安全设置的事，先停下来问我。
5. 出了错，先看说明里这一步的“常见问题”。还不行，就告诉我原因，和你试过的办法。

现在先看一下，这台电脑是 Windows 还是 Mac，硬盘空出多少。再看“进度.md”，从第一个没做完的步骤开始。没有这个文件，就从 B1 开始。`

const whereToRead = (section: string) =>
  `完整的安装说明，是这个文件夹里的“${GUIDE.name}”，或者 ${GUIDE.url} 。看“${section}”那一节。`

/** What helps with one step, also for an agent that has read nothing yet. */
export function stepWords(chapter: Chapter, i: number, setup: Setup): string {
  const step = chapter.steps[i]
  const { help } = step
  const run = help.run?.[setup.os]
  const checkRun = help.checkRun?.[setup.os]
  const code = SHELLS[setup.os].code
  const next = chapter.steps
    .slice(i + 1)
    .find(({ only }) => !only || only === setup.os)
  const number = numberOf(chapter, i)
  const parts = [
    `我在装“四鱼眼头戴记录仪”，做到第 ${number} 步，卡住了：${plain(pick(step.title, setup))}。`,
    `我的电脑是 ${OS_NAMES[setup.os]}${setup.tool === 'other' ? '' : `，用的智能体是 ${TOOL_NAMES[setup.tool]}`}。我不会写程序。`,
    '',
    '这一步要做的是：',
    plain(pick(step.text, setup)),
    ...(step.care ? [`注意：${plain(pick(step.care, setup))}`] : []),
    `做对了会看到：${plain(pick(step.ok, setup))}`,
    '',
    '请帮我做完这一步：',
    '1. 先问我现在看到什么。我可以发截图或者照片。',
    '2. 一次说一个动作，等我说“好了”，再说下一个。',
    '3. 你能在我的电脑上运行命令，就替我做能做的。会清空磁盘、要花钱、要改安全设置的，先问我。',
    '',
    `目标：${plain(help.goal)}`,
    `怎么带：${plain(help.does)}`,
    ...(run ? [`\`\`\`${code}\n${run}\n\`\`\``] : []),
    `怎么检查：${plain(help.check)}`,
    ...(checkRun ? [`\`\`\`${code}\n${checkRun}\n\`\`\``] : []),
    ...(help.faults
      ? ['常见问题：', ...help.faults.map(([see, cure]) => `- ${see}：${cure}`)]
      : []),
    '',
    whereToRead(number),
    ...(next
      ? [
          `做好以后，告诉我下一步是 ${numberOf(chapter, chapter.steps.indexOf(next))}：${plain(pick(next.title, setup))}。`,
        ]
      : []),
  ]
  return parts.join('\n')
}

const WHO = { you: '用户做', agent: '智能体能做' }

/** Hands a whole chapter to an agent. */
export function chapterWords(chapter: Chapter, setup: Setup): string {
  const steps = chapter.steps.flatMap((step, i) =>
    step.only && step.only !== setup.os
      ? []
      : [
          `- ${numberOf(chapter, i)} ${plain(pick(step.title, setup))}（${WHO[step.who]}）`,
        ]
  )
  return [
    `我在装“四鱼眼头戴记录仪”。请带我做 ${chapter.letter} 章：${chapter.title}。`,
    `我的电脑是 ${OS_NAMES[setup.os]}。我不会写程序。`,
    '',
    whereToRead(`${chapter.letter} ${chapter.title}`),
    '先读完这一章再开始。里面有每一步的命令、怎么检查、常见问题。',
    '',
    `这一章的步骤：`,
    ...steps,
    '',
    plain(chapter.agent),
    '',
    '一次只说一件事，等我说“好了”，再说下一件。你能做的就自己做，不要叫我敲命令。每一步都检查过，再往下走。',
  ].join('\n')
}

/** What has to be tried before anybody wears it, and when it is good. */
export const REPORT: [what: string, good: string][] = [
  [
    '组装时用万用表量过（组装第 5 步和第 16 步）',
    '5V_IN 和 GND 不通，V+ 和 V- 不通',
  ],
  ['推入充电宝，等 40 秒，拔出，一共 10 次（F1、F9）', '10 次白灯都亮'],
  ['打开 App（F2）', '1 分钟内看到四个画面，都是正的'],
  ['一个一个挡住镜头（F3）', '变黑的是对的那一格'],
  ['录 1 分钟，在手机上播放（F4 到 F6）', '写着“在手机上”，四个画面都能放'],
  ['录着的时候拔出充电宝，再推入（F7）', '录像还在，最多少最后 2 秒'],
  ['把录像复制到电脑（F8）', 'small.mp4 能播放，四个画面都有'],
  ['用安装工具选 4 检查', '最后一行是“没有发现问题。”'],
  ['在软垫上方，拿着整机用力甩', '充电宝不动，没有响声'],
  [
    '充满电，贴上温度计，一直录到关机，或者手机说“存满了”',
    '写下录了几分钟，最高多少度。不超过 45 °C',
  ],
  ['称重量', '约 450 到 530 g'],
  ['标定四个镜头，把录像发给我们', '写下录像的编号'],
  ['抄程序版本：App 里点“设备”，点“记录仪”，看“软件”那一行', PACK.program],
]

export const REPORT_WORDS = `请帮我写“四鱼眼头戴记录仪”的验收报告，存成这个文件夹里的“验收报告.md”。

开头写上这台记录仪的名字，就是它的 Wi-Fi 名字里 Recorder- 后面的那一段，比如 A7-4F7A。再照下面的单子，一次问一项：我做了没有，看到了什么。
我没有亲眼看到的，写“没有做”，不要写“合格”。能自己查的，比如录像文件在不在、能不能播放，你自己查。

${REPORT.map(([what, good], i) => `${i + 1}. ${what}。合格是：${good}。`).join('\n')}

写成一张表：项目、怎样算合格、看到了什么、结果、日期。
最后用一句话告诉我：能不能戴着用了，还缺哪几项。

${whereToRead('F 验收')}`

/** The same words for everybody, or one line for each computer or each agent. */
function variants(value: By<string>): string {
  if (typeof value === 'string') return bold(value)
  const names: Record<string, string> = isPerOs(value) ? OS_NAMES : TOOL_NAMES
  return Object.entries(value)
    .filter(([, text]) => text)
    .map(
      ([key, text]) => `- ${names[key]}：${bold(text).replaceAll('\n', ' ')}`
    )
    .join('\n')
}

const absolute = (href: string) =>
  href.startsWith('/') ? new URL(href, PAGE).href : href

function stepMarkdown(chapter: Chapter, step: Step, i: number): string {
  const { help, only } = step
  const say = (title: string, text: string) =>
    `**${title}**${/\n|^- /.test(text) ? '\n\n' : '：'}${text}`
  const links = step.links?.flatMap(({ label, note, href, only: os }) => {
    const name = [label, note, os && OS_NAMES[os]].filter(Boolean).join('，')
    if (typeof href === 'string') return [`${name}：<${absolute(href)}>`]
    return Object.entries(href).flatMap(([key, at]) =>
      at ? [`${name}，${TOOL_NAMES[key as Tool]}：<${absolute(at)}>`] : []
    )
  })
  return [
    `### ${numberOf(chapter, i)} ${typeof step.title === 'string' ? step.title : Object.values(step.title).join(' / ')}`,
    `谁来做：${WHO[step.who]}${only ? `。只有 ${OS_NAMES[only]} 要做，${OS_NAMES[only === 'win' ? 'mac' : 'win']} 跳过` : ''}`,
    say('页面上对用户说的话', variants(step.text)),
    ...(step.care ? [say('注意', variants(step.care))] : []),
    ...(links ? [say('按钮', list(links))] : []),
    say('页面上的图', variants(step.picture)),
    say('做对了会看到', variants(step.ok)),
    say('目标', bold(help.goal)),
    say('智能体怎么做', bold(help.does)),
    ...blocks(help.run, only),
    say('怎么检查', bold(help.check)),
    ...blocks(help.checkRun, only),
    ...(help.faults
      ? [
          say(
            '常见问题',
            list(help.faults.map(([see, cure]) => `${see} → ${bold(cure)}`))
          ),
        ]
      : []),
  ].join('\n\n')
}

const chapterMarkdown = (chapter: Chapter) =>
  [
    `## ${chapter.letter} ${chapter.title}`,
    `${chapter.text}`,
    `时间：${chapter.time}${chapter.needs ? `\n\n要准备：${chapter.needs}` : ''}`,
    `**智能体怎么带这一章**\n\n${bold(chapter.agent)}`,
    ...blocks(chapter.run),
    ...chapter.steps.map((step, i) => stepMarkdown(chapter, step, i)),
  ].join('\n\n')

const fileRow = (what: string, file: Download) =>
  `| ${what} | ${file.name} | ${file.bytes} 字节 | ${file.sha256 ?? '没有'} | <${absolute(file.href)}> |`

const RULES = [
  '用户没有编程经验，也没有碰过电路板。说平常的中文，*一次只说一件事*，等用户说“好了”，再说下一件。',
  '每一步都写着“谁来做”。写着“智能体能做”的，你自己做，不要叫用户敲命令。写着“用户做”的，说清楚点哪里、插哪里、会看到什么。',
  `每一步在网页上都有一张大图。请用户动手的时候，把图的网址一起发过去：网页地址后面加上 # 和步骤的编号。B15 是 <${PAGE}#b15>，组装第 5 步是 <${PAGE}#step-5>。`,
  '每一步做完，照“怎么检查”查一遍。没有查过，就不要说做好了。查不了的，问用户看到了什么。',
  '进度记在工作文件夹的“进度.md”里：做完的步骤、日期、遇到的问题。对话断了，先读它，从第一个没做完的步骤接着做。',
  '写卡只用 Etcher。*不要用命令写盘、清盘、分区或者格式化*。选盘以前，把盘的名字和大小说给用户听，等用户确认。',
  '家里 Wi-Fi 的密码，由用户自己填在“准备系统卡”网页上，不要叫用户发给你。记录仪自己的 Wi-Fi 密码在“记录仪的 Wi-Fi.txt”里，不要显示在对话里，也不要写进“进度.md”。',
  `记录仪出厂的用户名和密码都是 ${BOARD.user}，可以直接用。`,
  '下载只用这份说明里的网址。下载完核对大小和 SHA-256，不对就删掉重新下。',
  '不要替用户关掉杀毒软件和防火墙，不要改电脑的安全设置。要放行，由用户自己点。',
  '要花钱、要登录账号、要同意许可协议的，由用户自己决定、自己点。',
  '充电宝和 USB-C 充电线，*绝不要同时接*在记录仪上。',
  '不要手工改记录仪上的设置文件。要看日志，用安装工具的 6，或者 `setup-recorder --log`。',
  '电脑连上 Recorder- 开头的 Wi-Fi 以后没有网，你会停下来。所以在用户换 Wi-Fi 以前，把接下来要做的几件事一次说完。',
  '照实说。不确定的，说不确定。这份说明和屏幕上看到的不一样，以屏幕为准，记下来告诉我们。',
]

/** The software part of the guide. `more` is the rest of the page: parts, preparation and assembly. */
/** `build`: what comes between the software and the acceptance test. `daily`: what comes after that test */
export function markdown(build: string, daily: string): string {
  const after = (letter: string) =>
    CHAPTERS.filter((chapter) => chapter.letter >= letter)
  const until = CHAPTERS.filter(({ letter }) => letter < 'F')
  return `${[
    '# 四鱼眼头戴记录仪：安装说明',
    `这份文件和网页 <${PAGE}> 的内容一样，写成了智能体好读的样子。用户把它交给你，是请你带着装好软件，装好以后再一步一步验收。`,
    `先从头读到尾，再开始。工作文件夹是用户桌面上的“记录仪”，*下面的命令都从这个文件夹开始*。`.replaceAll(
      '*',
      '**'
    ),
    '## 现在的状态',
    [
      '记录仪的程序、安装工具和手机 App 都在模拟的环境里跑通了，*还没有在真的记录仪和真的手机上试过*。Windows 的安装工具，还没有在真的 Windows 电脑上试过。',
      '所以第一次装的时候，可能会遇到这里没有写到的事。照实告诉用户，不要假装一切正常。',
    ]
      .map(bold)
      .join('\n\n'),
    '## 给智能体的规则',
    RULES.map((rule, i) => `${i + 1}. ${bold(rule)}`).join('\n'),
    '## 一共要做什么',
    [
      '| 章 | 做什么 | 时间 | 有几步 |',
      '|---|---|---|---|',
      ...until.map(
        ({ letter, title, time, steps }) =>
          `| ${letter} | ${title} | ${time} | ${steps.length} |`
      ),
      '| 组装 | 照网页上的动画装 | 不一定 | 29 |',
      ...after('F').map(
        ({ letter, title, time, steps }) =>
          `| ${letter} | ${title} | ${time} | ${steps.length} |`
      ),
    ].join('\n'),
    'A 到 E 章在桌上做，电脑板先不要装进盒子。组装到第 17 步以后，存储卡就拿不出来了，所以软件一定要先装好。',
    '## 要下载的文件',
    [
      '| 是什么 | 名字 | 大小 | SHA-256 | 网址 |',
      '|---|---|---|---|---|',
      fileRow('软件包', PACK),
      fileRow('系统文件，解压以前', SYSTEM),
      fileRow('Etcher，Windows', ETCHER.win),
      fileRow('Etcher，Mac，Apple 芯片', ETCHER.macArm),
      fileRow('Etcher，Mac，Intel 芯片', ETCHER.macIntel),
      fileRow('7-Zip，只有 Windows 要', SEVEN_ZIP),
    ].join('\n'),
    `系统文件解压以后是 ${SYSTEM.image}，${SYSTEM.imageBytes} 字节。手机 App 在软件包里，也可以单独下载：<${APP.url}>。`,
    '## 记录仪的几个名字和数字',
    list([
      `单板电脑：瑞莎 Cubie A7Z，系统是 Debian，没有屏幕和键盘。用户名 ${BOARD.user}，密码 ${BOARD.password}。`,
      `安装以前：它在写进存储卡的那个 Wi-Fi 里，名字是 ${BOARD.name}。`,
      `安装以后：它用自己的 5 GHz Wi-Fi，名字以 Recorder-A7- 开头，地址是 ${BOARD.own}。`,
      `记录仪的程序是 ${PACK.program}，手机 App 是 ${APP.version}。`,
      '这台电脑的钥匙和用过的地址存在用户文件夹的 `.recorder` 里，和安装工具用的是同一个。',
      '四个摄像头：左前接集线小板的 USB1，右前接 USB2，右侧接 USB3，左侧接 USB4。左右以戴着的人为准。',
    ]),
    ...until.map(chapterMarkdown),
    build.trim(),
    chapterMarkdown(chapterOf('F')),
    daily.trim(),
    ...after('G').map(chapterMarkdown),
    '## 验收报告',
    '存成工作文件夹里的“验收报告.md”。开头写上记录仪的名字，就是它的 Wi-Fi 名字里 Recorder- 后面的那一段，比如 A7-4F7A。用户亲眼看到的才写“合格”，没有做的写“没有做”。',
    [
      '| 项目 | 怎样算合格 | 看到了什么 | 结果 | 日期 |',
      '|---|---|---|---|---|',
      ...REPORT.map(([what, good]) => `| ${what} | ${good} | | | |`),
    ].join('\n'),
    '最后写一句：能不能戴着用了，还缺哪几项。',
    '网页上的“验收记录表”就是这张表，给要打印的人用。',
  ].join('\n\n')}\n`
}
