'use client'

import { useState, useSyncExternalStore } from 'react'
import { FirmwareFlow, PairingFlow } from './drawings'
import css from './head-recorder.module.css'

const CHECK_KEY = 'fisheye-head-recorder-e2e-v1'
const CHECK_EVENT = 'fisheye-head-recorder-e2e-change'

const subscribeChecklist = (onStoreChange: () => void) => {
  window.addEventListener('storage', onStoreChange)
  window.addEventListener(CHECK_EVENT, onStoreChange)
  return () => {
    window.removeEventListener('storage', onStoreChange)
    window.removeEventListener(CHECK_EVENT, onStoreChange)
  }
}

const getChecklistSnapshot = (): string => {
  try {
    return window.localStorage.getItem(CHECK_KEY) ?? '{}'
  } catch {
    return '{}'
  }
}

const getServerSnapshot = (): string => '{}'

interface CheckItem {
  readonly id: string
  readonly title: string
  readonly action: string
  readonly pass: string
}

const CHECKLIST: readonly CheckItem[] = [
  {
    id: 'multimeter',
    title: '断电防短路与 5.1 kΩ 电阻',
    action: '万用表蜂鸣档测集线器 5V_IN 对 GND、转接板 V+ 对 V-',
    pass: '均不导通（不响）；两颗 5.1 kΩ 电阻实测在 5.0 到 5.2 kΩ',
  },
  {
    id: 'cold-boot',
    title: '10 次冷启供电稳定',
    action: '推入并拔出充电宝 10 次，每次等待 40 秒',
    pass: '10 次额头白灯均稳定常亮，无闪烁或熄灭',
  },
  {
    id: 'cameras-look',
    title: '4 路 DS52M56 摄像头驱动',
    action: '在单板电脑执行 sudo recorder look --config /etc/recorder.toml',
    pass: '4 路全部识别，1080P 30 fps 无持续丢帧',
  },
  {
    id: 'ble-pair',
    title: '蓝牙发现与加密配对',
    action: '打开手机蓝牙，进 App 点“同意并连接”',
    pass: '1 分钟内发现 Recorder-A7-21 并完成首次配对',
  },
  {
    id: 'wifi-preview',
    title: '5 GHz Wi-Fi 四路实时预览',
    action: '配对后观察四格画面，逐个用手遮挡镜头',
    pass: '左前、右前、左侧、右侧位置一一对应，画面方向正立清晰',
  },
  {
    id: 'record-copy',
    title: '1 分钟试录、无线传输与回放',
    action: '点红色“开始录制”录 1 分钟后停止，切到“录像”页',
    pass: '自动同步显示“在手机上”，四合一画面与单路原视频均可流畅播放',
  },
  {
    id: 'power-cut',
    title: '拔电池抗断电保护',
    action: '录制满 30 秒时直接拔出充电宝，5 秒后重新推入',
    pass: '约 40 秒后自动重连，录像可读且最多只缺最后 1 到 2 秒',
  },
  {
    id: 'shake',
    title: '机械防甩落测试',
    action: '拿整机在软垫上方用力晃动',
    pass: '充电宝纹丝不动，无异响，海绵与头带无松脱',
  },
  {
    id: 'thermal',
    title: '续航与温升测试',
    action: '在桌上连续录像至充电宝耗尽，贴温度计测充电宝外壳',
    pass: '连续录满 1 到 2.5 小时不掉镜头；室温 25 °C 时外壳约 45 °C 以内',
  },
  {
    id: 'calibration',
    title: '四路镜头标定存档',
    action: '完成第 29 步标定板拍摄并用 OpenCV / Kalibr 求解',
    pass: '重投影误差正常，标定文件与本机编号对应存档',
  },
]

const PHONE_STEPS = [
  {
    id: 'boot',
    label: '1 · 推入电池',
    screenTitle: '推入电池',
    screenSub: '推到底，记录仪约 40 秒开机。',
    button: '同意并连接',
    buttonKind: 'blue' as const,
    expect:
      '先打开手机蓝牙，再把充满电的充电宝推入后盒。额头白色 LED 亮起后，在 App 里点蓝色“同意并连接”，画面会跳到“正在开机”。',
    trouble: '如果白灯不亮，立刻拔出充电宝检查两颗 5.1 kΩ 电阻和充电宝电量。',
  },
  {
    id: 'perm',
    label: '2 · 允许蓝牙与热点',
    screenTitle: '允许连接设备与热点',
    screenSub: '蓝牙 / 附近设备 · 加入 Recorder-A7-21 · 本地网络',
    button: '允许 / 完成',
    buttonKind: 'blue' as const,
    expect:
      '系统会依次询问蓝牙（Android 叫“附近的设备”）、自动加入 Wi-Fi 热点 Recorder-A7-21 以及 iPhone 的“本地网络”，全部点允许。iPhone 看到“可供使用”后点右上角“完成”。',
    trouble:
      'Android 弹出“该网络无法上网，是否保持连接”时，务必点“保持连接”，并先关闭手机 VPN。',
  },
  {
    id: 'preview',
    label: '3 · 四路实时预览',
    screenTitle: '四路实时画面',
    screenSub: '左前 · 右前 · 左侧 · 右侧（轻点任一格放大）',
    button: '开始录制',
    buttonKind: 'red' as const,
    expect:
      '主界面出现 4 个实时窗口。逐个用手遮住每一颗镜头，核对左前/右前/左侧/右侧是否与配置文件一一对应、画面是否正立。',
    trouble:
      '某两路位置对调就互换 /etc/recorder.toml 里的 port；画面倒着就把该行 turn 在 90 和 270 之间互换并重启服务。',
  },
  {
    id: 'record',
    label: '4 · 试录与停止',
    screenTitle: '正在录制 01:00',
    screenSub: '双手在四颗镜头前活动 1 分钟',
    button: '停止录制',
    buttonKind: 'stop' as const,
    expect:
      '没有戴触觉手套时，点红色“开始录制”即开录，按钮变为“停止录制”并开始计时。录满 1 分钟点“停止录制”。',
    trouble:
      '若录到一半拔出充电宝，重推入后约 40 秒自动重连，除最后 1 到 2 秒外前段视频仍完整保留。',
  },
  {
    id: 'replay',
    label: '5 · 无线拷贝与回放',
    screenTitle: '第 1 段录像 · 在手机上',
    screenSub: '点开回放 · 可点“把双手放大看”',
    button: '回到全部画面',
    buttonKind: 'neutral' as const,
    expect:
      '切到底部“录像”页，等状态自动变为“在手机上”。点开播放四合一视频，确认流畅无花屏、放大缩小和剪辑都正常。',
    trouble:
      '如果一直卡在传输中，检查手机省电策略是否把 App 后台限制了，并确保手机仍连着 Recorder-A7-21 热点。',
  },
] as const

const TROUBLESHOOT = [
  {
    q: '推入充电宝后，额头白色 LED 不亮',
    a: '先确认充电宝已充满电。断电后用万用表测量：转接板 CC 旁的 5.1 kΩ 贴片电阻、数据线蓝线到 GND 的 5.1 kΩ 直插电阻是否漏焊或虚焊，以及 V+ / V- 是否接反。',
  },
  {
    q: 'App 一直停在“没找到记录仪”',
    a: '确认手机蓝牙与“附近的设备”权限已开，且充电宝推入已满 40 秒。仍找不到时，接显示器或 SSH 到单板电脑运行 sudo systemctl status recorder 和 btmgmt info，检查服务和蓝牙适配器 hci0 是否正常。',
  },
  {
    q: '蓝牙连上了，但看不到四路实时画面',
    a: 'iPhone：到“设置 → 隐私与安全性 → 本地网络”打开本 App 开关。Android：系统弹出“Recorder-A7-21 无法上网”时务必选“保持连接”，并关闭手机上的 VPN。',
  },
  {
    q: '四格画面里有一格是黑的',
    a: '可能是该路 ZH 1.5 mm 插头松动、4 芯焊反，或 /etc/recorder.toml 少填了一个 port。接电脑运行 sudo recorder look 查看哪一路没有出现，趁未封盒或拆开前盒检查对应焊点。',
  },
  {
    q: '某一格画面是横着或倒着的',
    a: '打开 /etc/recorder.toml，把该镜头那一行里的 turn 在 90 和 270 之间互换，保存后运行 sudo systemctl restart recorder 即可。',
  },
  {
    q: '录像掉帧或提示存储卡太慢',
    a: '确认使用的是正品 V30 及以上 128 GB microSD 卡。若 4 路 1080P MJPEG 仍超过单线带宽，在 /etc/recorder.toml 中将分辨率改为 width = 1280, height = 720 并重启服务。',
  },
  {
    q: '换了第二台手机连不上记录仪',
    a: '记录仪会锁定已配对的原手机。在原手机 App 中点“设备 → 记录仪 → 再连一台手机”；若原手机不在身边，按新手机提示连续拔插充电宝两次即可放行。',
  },
] as const

function Command({ code, label }: { readonly code: string; readonly label: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    })
  }
  return (
    <div className={css.cmdBox}>
      <pre className={css.cmdPre}>
        <code>{code}</code>
      </pre>
      <button
        type="button"
        className={css.copyBtn}
        onClick={copy}
        aria-label={`复制${label}`}
      >
        {copied ? '已复制' : '复制'}
      </button>
    </div>
  )
}

export function SoftwareGuide() {
  const [platform, setPlatform] = useState<'android' | 'ios'>('android')
  const [phoneStep, setPhoneStep] = useState(0)
  const rawChecked = useSyncExternalStore(
    subscribeChecklist,
    getChecklistSnapshot,
    getServerSnapshot
  )

  let checked: Record<string, boolean> = {}
  try {
    const parsed: unknown = JSON.parse(rawChecked)
    if (parsed && typeof parsed === 'object') {
      checked = parsed as Record<string, boolean>
    }
  } catch {
    checked = {}
  }

  const toggle = (id: string) => {
    const next = { ...checked, [id]: !checked[id] }
    try {
      window.localStorage.setItem(CHECK_KEY, JSON.stringify(next))
      window.dispatchEvent(new Event(CHECK_EVENT))
    } catch {
      // ignore storage errors
    }
  }

  const doneCount = CHECKLIST.filter((item) => checked[item.id]).length
  const activePhone = PHONE_STEPS[phoneStep]

  return (
    <div className={css.softWrap}>
      {/* 1. Firmware & OS setup */}
      <section id="firmware" className={css.softSection}>
        <div className={css.softHeader}>
          <h2>写入系统与录像固件</h2>
          <p>
            零代码基础也能照做。请务必在
            <strong>第&nbsp;17&nbsp;步装入后盒之前</strong>
            ，把单板电脑放在桌上完成以下四步——后盒合盖后就拿不到 microSD 卡了。
          </p>
        </div>

        <FirmwareFlow />

        <div className={css.softGrid}>
          <article className={css.softCard}>
            <span className={css.stepTag}>第 A 步</span>
            <h3>把 Debian 系统写进 128&nbsp;GB 卡</h3>
            <ol className={css.numList}>
              <li>
                到瑞莎官网下载 <strong>Radxa Cubie A7Z</strong> 的官方{' '}
                <strong>Debian Linux（ARM64）</strong> 镜像（<code>.img.xz</code>）。
              </li>
              <li>
                在自己的 Windows 或 Mac 电脑装免费软件{' '}
                <strong>BalenaEtcher</strong>（或 Raspberry Pi Imager）。
              </li>
              <li>把 128&nbsp;GB microSD 卡插进读卡器连到电脑。</li>
              <li>
                软件里依次选“刚下载的镜像”→“这张 128&nbsp;GB 卡（切勿选错硬盘）”→点{' '}
                <strong>Flash</strong>，校验到 100% 后安全弹出。
              </li>
            </ol>
          </article>

          <article className={css.softCard}>
            <span className={css.stepTag}>第 B 步</span>
            <h3>首次开机并拷入固件包</h3>
            <ol className={css.numList}>
              <li>把写好的 microSD 卡插进瑞莎 Cubie A7Z 背面卡槽。</li>
              <li>
                接上 Micro&nbsp;HDMI 显示器与键盘（或同局域网 SSH 登录），用普通 USB-C
                线接<strong>靠边</strong>的 USB-C 口供电开机。
              </li>
              <li>
                向我们领取固件安装包（含 <code>recorder</code>、
                <code>config/head-ds52m56.toml</code>、
                <code>config/recorder.service</code> 与{' '}
                <code>tools/setup-recorder.sh</code>），拷到单板电脑的{' '}
                <code>~/recorder-pack</code> 目录。
              </li>
            </ol>
            <p className={css.note}>
              首次运行脚本需要联网装热点与蓝牙组件；装完后脚本会自动把板载 Wi-Fi
              切换为记录仪专用热点。
            </p>
          </article>

          <article className={css.softCard}>
            <span className={css.stepTag}>第 C 步</span>
            <h3>运行一键安装脚本</h3>
            <p>在单板电脑终端里粘贴下面这一行并回车，输入密码即可：</p>
            <Command
              label="一键安装命令"
              code="cd ~/recorder-pack && sudo bash ./tools/setup-recorder.sh"
            />
            <p className={css.note}>
              脚本会自动安装 hostapd / dnsmasq / rfkill、释放蓝牙和 wlan0、复制
              DS52M56 专用配置到 <code>/etc/recorder.toml</code>、建立{' '}
              <code>/recorder</code> 目录并启用开机自启服务。若在 128&nbsp;GB
              卡划了独立数据分区（如 <code>/dev/mmcblk0p3</code>），可追加{' '}
              <code>--data-dev /dev/mmcblk0p3</code>。
            </p>
          </article>

          <article className={css.softCard}>
            <span className={css.stepTag}>第 D 步</span>
            <h3>扫描 4 路摄像头并安全关机</h3>
            <p>把焊好的前盒数据线插进单板电脑<strong>中间</strong>的 USB-C 口，执行：</p>
            <Command label="扫描摄像头命令" code="sudo recorder look" />
            <p>
              屏幕会列出 4 个类似 <code>usb-0000:01:00.0-1.1</code> 的端口编号。打开{' '}
              <code>/etc/recorder.toml</code> 把 4 个编号填进{' '}
              <code>front_left</code>、<code>front_right</code>、
              <code>side_left</code>、<code>side_right</code>（DS52M56 外壳默认左侧{' '}
              <code>turn = 90</code>、右侧 <code>turn = 270</code>），然后重启服务并验机：
            </p>
            <Command
              label="编辑配置并重启服务命令"
              code={`sudo nano /etc/recorder.toml\nsudo systemctl restart recorder\nsudo recorder look --config /etc/recorder.toml`}
            />
            <p className={css.note}>
              确认 4 路都识别且无报错后，执行 <code>sudo poweroff</code>{' '}
              等熄灯断电，再回到 <a href="#step-17">第&nbsp;17&nbsp;步</a> 装入后盒。
            </p>
          </article>
        </div>

        <details className={css.devDetails}>
          <summary>开发者附录：从源码交叉编译与固件签名（零基础可跳过）</summary>
          <div className={css.devBody}>
            <p>
              在装有 Docker 的电脑进入 <code>docs/capture-devices/code/</code>{' '}
              运行下方脚本，会编出单文件 ARM64 Linux 程序{' '}
              <code>target/linux/recorder</code>，并自动嵌入 iPhone 与 Android App
              用于日后无线静默升级：
            </p>
            <Command label="交叉编译命令" code="./tools/recorder-for-linux.sh" />
            <p className={css.note}>
              面向外部人员发放前，建议用 <code>recorder key my.key</code>{' '}
              生成 Ed25519 密钥，把公钥写入 <code>/etc/recorder.toml</code> 的{' '}
              <code>[programs] makers = [...]</code>，再用{' '}
              <code>KEY=my.key ./tools/recorder-for-linux.sh</code> 签名。
            </p>
          </div>
        </details>
      </section>

      {/* 2. Mobile app installation + interactive screen walkthrough */}
      <section id="mobile-app" className={css.softSection}>
        <div className={css.softHeader}>
          <h2>安装手机 App（Android 与 iPhone）</h2>
          <p>
            手机通过<strong>蓝牙</strong>控制开始/停止录制，通过记录仪自带的{' '}
            <strong>5&nbsp;GHz Wi-Fi（Recorder-A7-21）</strong>{' '}
            实时看四路画面和无线拷视频，全程不需要外网。
          </p>
        </div>

        <div className={css.tabs} role="tablist" aria-label="选择手机系统">
          <button
            type="button"
            role="tab"
            aria-selected={platform === 'android'}
            className={`${css.tab} ${platform === 'android' ? css.tabActive : ''}`}
            onClick={() => setPlatform('android')}
          >
            Android 手机（推荐最快上手）
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={platform === 'ios'}
            className={`${css.tab} ${platform === 'ios' ? css.tabActive : ''}`}
            onClick={() => setPlatform('ios')}
          >
            iPhone（iOS 18 及以上）
          </button>
        </div>

        {platform === 'android' ? (
          <div className={css.tabPanel} role="tabpanel">
            <ol className={css.numList}>
              <li>
                <strong>安装 APK（零基础推荐）：</strong>支持 Android&nbsp;10 及以上
                64 位手机。向我们领取 <code>recorder.apk</code>，传到手机点击安装（系统提示时允许“安装未知来源应用”）。
              </li>
              <li>
                <strong>授予两项必要权限：</strong>打开 App 点蓝色“同意并连接”后，依次允许{' '}
                <strong>附近的设备（蓝牙）</strong> 与 <strong>Wi-Fi / 位置</strong>。系统若弹出“Recorder-A7-21
                无法上网，是否保持连接”，务必点 <strong>保持连接</strong>。
              </li>
              <li>
                <strong>关闭后台杀进程：</strong>小米 / 华为 / OPPO / vivo /
                三星手机请到系统设置 → 应用管理 → 本 App → 省电策略改为{' '}
                <strong>无限制</strong>，避免息屏传输大视频中断。
              </li>
            </ol>
            <details className={css.devDetails}>
              <summary>开发者：用 Android Studio 从源码编译 APK</summary>
              <div className={css.devBody}>
                <Command
                  label="编译 Android 核心与安装包命令"
                  code={`cd docs/capture-devices/code\n./tools/core-for-android.sh\ncd android && ./gradlew :app:assembleRelease`}
                />
                <p className={css.note}>
                  需要 Android SDK 36 与 NDK；也可以直接在 Android Studio 打开{' '}
                  <code>android/</code> 目录连接真机点击 Run。
                </p>
              </div>
            </details>
          </div>
        ) : (
          <div className={css.tabPanel} role="tabpanel">
            <ol className={css.numList}>
              <li>
                <strong>TestFlight 安装（零基础推荐）：</strong>先在 App Store 安装官方{' '}
                <strong>TestFlight</strong>，点开我们发送的邀请链接并点 <strong>安装</strong>。
              </li>
              <li>
                <strong>依次允许三个系统弹窗：</strong>打开 App 点“同意并连接”后，允许{' '}
                <strong>蓝牙</strong> → 在系统设备窗口点选以 <code>Recorder-</code>{' '}
                开头的记录仪、看到“可供使用”后点右上角 <strong>完成</strong> →
                首次看画面时务必允许 <strong>本地网络</strong>。
              </li>
              <li>
                <strong>误点“不允许”怎么补救：</strong>到 iPhone 设置 → 隐私与安全性 →
                本地网络，把本 App 的开关重新打开即可。
              </li>
            </ol>
            <details className={css.devDetails}>
              <summary>开发者：用 Mac + Xcode 安装到自己的 iPhone</summary>
              <div className={css.devBody}>
                <Command
                  label="编译 iOS 核心命令"
                  code={`cd docs/capture-devices/code\n./tools/core-for-iphone.sh`}
                />
                <p className={css.note}>
                  用 Xcode 打开 <code>iphone/Recorder.xcodeproj</code>，在{' '}
                  <code>iphone/Settings.xcconfig</code> 填入自己的{' '}
                  <code>RECORDER_TEAM</code>。注意：因为 App 使用了自动加入热点的{' '}
                  <code>Hotspot</code> 能力，苹果要求<strong>付费开发者账号</strong>才能签名安装到真机。
                </p>
              </div>
            </details>
          </div>
        )}

        {/* Interactive Phone Screen Simulator */}
        <div className={css.simWrap}>
          <div className={css.simLeft}>
            <h3>手机画面一步步对照</h3>
            <p className={css.note}>
              点下方每一步，对照真机屏幕确认你看到的界面和下一步动作：
            </p>
            <div className={css.simSteps}>
              {PHONE_STEPS.map((step, idx) => (
                <button
                  key={step.id}
                  type="button"
                  className={`${css.simStepBtn} ${phoneStep === idx ? css.simStepActive : ''}`}
                  onClick={() => setPhoneStep(idx)}
                >
                  {step.label}
                </button>
              ))}
            </div>
            <div className={css.simExplain}>
              <p>
                <strong>你会看到：</strong>
                {activePhone.expect}
              </p>
              <p className={css.note}>
                <strong>异常处理：</strong>
                {activePhone.trouble}
              </p>
            </div>
          </div>

          <div className={css.phoneMock} aria-live="polite">
            <div className={css.phoneNotch} />
            <div className={css.phoneScreen}>
              <div className={css.phoneStatus}>
                <span>BLE · A7-21</span>
                <span>{phoneStep >= 2 ? 'Wi-Fi 5G' : '等待连接'}</span>
              </div>
              <div className={css.phoneMain}>
                <h4>{activePhone.screenTitle}</h4>
                <p>{activePhone.screenSub}</p>
                {(activePhone.id === 'preview' || activePhone.id === 'record') && (
                  <div className={css.lensGrid}>
                    <span>左前</span>
                    <span>右前</span>
                    <span>左侧</span>
                    <span>右侧</span>
                  </div>
                )}
                {activePhone.id === 'replay' && (
                  <div className={css.clipCard}>
                    <span>0001 · 01:00</span>
                    <span className={css.clipBadge}>在手机上</span>
                  </div>
                )}
              </div>
              <div
                className={`${css.phoneAction} ${
                  activePhone.buttonKind === 'red'
                    ? css.actRed
                    : activePhone.buttonKind === 'stop'
                      ? css.actStop
                      : activePhone.buttonKind === 'neutral'
                        ? css.actNeutral
                        : css.actBlue
                }`}
              >
                {activePhone.button}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Pairing + Interactive End-to-End Verification Checklist + Troubleshooting */}
      <section id="verify" className={css.softSection}>
        <div className={css.softHeader}>
          <h2>换新手机与端到端验收打卡</h2>
          <p>
            记录仪默认绑定第一台配对的手机以防误连。需要换手机或连第二台手机时，按下面两种方法操作：
          </p>
        </div>

        <PairingFlow />

        <div className={css.checkHeader}>
          <div>
            <h3>整机端到端验收打卡表</h3>
            <p className={css.note}>
              点每一项即可勾选（浏览器自动记住进度）。10 项全部打勾再交付佩戴。
            </p>
          </div>
          <div className={css.progressPill}>
            已完成 {doneCount} / {CHECKLIST.length} 项
          </div>
        </div>

        <ul className={css.checkList}>
          {CHECKLIST.map((item, idx) => {
            const ok = Boolean(checked[item.id])
            return (
              <li
                key={item.id}
                className={`${css.checkItem} ${ok ? css.checkDone : ''}`}
              >
                <label className={css.checkLabel}>
                  <input
                    type="checkbox"
                    checked={ok}
                    onChange={() => toggle(item.id)}
                  />
                  <span className={css.checkBody}>
                    <span className={css.checkTitle}>
                      {idx + 1}. {item.title}
                    </span>
                    <span className={css.checkMeta}>做法：{item.action}</span>
                    <span className={css.checkPass}>合格标准：{item.pass}</span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>

        <div className={css.faqWrap}>
          <h3>常见故障速查（零基础排错）</h3>
          {TROUBLESHOOT.map(({ q, a }) => (
            <details key={q} className={css.faqItem}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
