import type { Chapter } from '../guide'
import { APP, BOARD } from '../pack'

const SSH =
  '-F none -i key -o IdentitiesOnly=yes -o UserKnownHostsFile=known -o ConnectTimeout=6'

export const develop: Chapter = {
  letter: 'H',
  id: 'develop',
  title: '自己改 App 和程序',
  time: '第一次约 3 小时，大半在等',
  text: '不改也能用。想改文字、加功能，再做这一章。写代码、编译、安装都由智能体来做，你只要说想改什么，插线，点允许，看结果。',
  needs: '电脑空出 30 GB，一台安卓手机，一根能传数据的 USB 线',
  agent: `源代码在 code 文件夹里，先读 code/README.md，再读 code/android/README.md。App 的规则和文字在 Rust 的核心里（crates/phone，文字在 src/words.rs），安卓的页面在 android/，iPhone 的在 iphone/，记录仪的程序在 crates/recorder。
要装：Android Studio，里面的 Android SDK 36 和 NDK，Rust（版本写在 code/rust-toolchain.toml）。改记录仪的程序还要 Docker。脚本是给 Mac 和 Linux 写的；在 Windows 上用 WSL 2 里的 Ubuntu 来做，adb 用 Windows 的。许可协议要由用户自己点同意。
每次改以前，先用 git 存一份。改完先跑测试，再装到手机上。不要改录像的格式和通信的内容。`,
  run: {
    mac: `cd code
tools/core-for-android.sh                          # 第一次，和每次改了 crates/ 以后
(cd android && ./gradlew :app:assembleDebug)       # 编译 App
adb devices                                        # 手机连上了没有
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
cargo build --release && cargo test --release      # 改了 crates/ 以后要跑的测试`,
    win: `# 在 WSL 2 的 Ubuntu 里
cd code
tools/core-for-android.sh                          # 第一次，和每次改了 crates/ 以后
(cd android && ./gradlew :app:assembleDebug)       # 编译 App
cargo build --release && cargo test --release      # 改了 crates/ 以后要跑的测试
# 在 Windows 的 PowerShell 里，code 文件夹在 Windows 的盘上
adb devices
adb install -r code\\android\\app\\build\\outputs\\apk\\debug\\app-debug.apk`,
  },
  steps: [
    {
      key: 'source',
      title: '向我们要源代码',
      who: 'you',
      text: '源代码没有放在网上。告诉我们你想改什么，我们发给你。\n解压以后，把 *code* 文件夹放进“记录仪”文件夹。',
      ok: '“记录仪”里有 code 文件夹，打开它看得到 README.md。',
      picture:
        '“记录仪”文件夹里的 code 文件夹，用橙色圈出来。打开以后是 android、iphone、crates、tools 几个文件夹和 README.md。',
      help: {
        goal: '源代码在“记录仪/code”里。',
        does: '读 code/README.md，用三句话告诉用户里面有什么。先用 git 存一份，以后改坏了能回来。',
        run: {
          win: 'git -C code init; git -C code add -A; git -C code commit -m "原来的样子"',
          mac: 'git -C code init && git -C code add -A && git -C code commit -m "原来的样子"',
        },
        check: 'code 里有 Cargo.toml、android、iphone、crates、tools。',
        faults: [['没有源代码', '前面的 A 到 G 章都不需要它，照常用。']],
      },
    },
    {
      key: 'tools',
      title: '让智能体装好开发工具',
      who: 'agent',
      text: '对它说：*请照安装说明的 H 章，装好开发工具，先把原来的 App 编译一遍。*\n要下载好几 GB，第一次要一两个小时。许可协议由你自己看，自己点同意。',
      ok: '它说，原来的 App 编译好了。',
      picture:
        '和智能体的对话。你说：“请照安装说明的 H 章，装好开发工具”。它列出四样东西，前面打着勾：Android Studio，SDK 36，NDK，Rust。',
      help: {
        goal: '什么都没有改的时候，App 能编译出来。',
        does: '装好 Android Studio、SDK 36、NDK 和 Rust，跑一遍下面的命令。原来的编译不出来，就先不要改。',
        run: {
          mac: 'cd code && tools/core-for-android.sh && cd android && ./gradlew :app:assembleDebug',
          win: '# 在 WSL 2 的 Ubuntu 里\ncd code && tools/core-for-android.sh && cd android && ./gradlew :app:assembleDebug',
        },
        check:
          '有 code/android/app/build/outputs/apk/debug/app-debug.apk 这个文件。',
        faults: [
          [
            '“no NDK in …”',
            '打开 Android Studio，Settings，Android SDK，SDK Tools，勾上 NDK，点 Apply。',
          ],
          [
            '下载依赖很慢',
            'Gradle 和 Rust 的依赖都在国外。换一个网络，或者让智能体换成国内的镜像。',
          ],
        ],
      },
    },
    {
      key: 'developer-mode',
      title: '点“版本号”7 下',
      who: 'you',
      text: '打开手机的“设置”，点“关于手机”，找到“*版本号*”，连续点 *7* 下。\n小米点“OS 版本”，要输入锁屏密码。',
      ok: '手机说“您现在处于开发者模式！”',
      picture:
        '手机的“关于手机”页面，“版本号”用橙色圈出来，旁边写着 × 7。下面弹出一行小字：“您现在处于开发者模式！”',
      help: {
        goal: '手机上有了“开发者选项”。',
        does: '问用户手机是什么牌子，再说“版本号”在哪里。',
        check: '在“设置”里搜“开发者选项”，找得到。',
        faults: [
          ['点了没有反应', '点快一点，连续 7 下。有的手机要输入锁屏密码。'],
        ],
      },
    },
    {
      key: 'usb-debugging',
      title: '打开“USB 调试”',
      who: 'you',
      text: '在“设置”最上面搜“开发者选项”，点进去，打开“*USB 调试*”，点“确定”。\n小米还要打开下面的“USB 安装”。',
      ok: '“USB 调试”的开关亮着。',
      picture: '手机的“开发者选项”页面，“USB 调试”的开关打开了，用橙色圈出来。',
      help: {
        goal: '电脑可以往这台手机上装 App。',
        does: '告诉用户：打开以后，插上的电脑能控制手机。全部做完了，再把它关掉。',
        check: '开关亮着。',
        faults: [['搜不到“开发者选项”', '回到上一步，再点 7 下“版本号”。']],
      },
    },
    {
      key: 'usb-allow',
      title: '用线把手机连到电脑，点“允许”',
      who: 'you',
      text: '手机上弹出“允许 USB 调试吗？”，勾上“一律允许使用这台计算机进行调试”，点“*允许*”。',
      ok: '智能体说，看到手机了。',
      picture:
        '手机用线连着电脑。手机上的询问“允许 USB 调试吗？”，“允许”用橙色圈出来。',
      help: {
        goal: 'adb 能看到手机。',
        does: '运行下面的命令，看手机在不在。',
        check:
          '手机的编号后面写着 device。写着 unauthorized，就请用户在手机上点“允许”。',
        checkRun: { win: 'adb devices', mac: 'adb devices' },
        faults: [
          ['电脑看不到手机', '换一根线，有的线只能充电。手机上选“传输文件”。'],
        ],
      },
    },
    {
      key: 'save-first',
      title: '先存好录像，再删掉旧的 App',
      who: 'you',
      text: '自己编译的 App 和我们发的签名不一样，装不到一起，要先删掉旧的。\n删以前，照第 F8 步把录像都复制到电脑。',
      care: '删掉 App，存在手机 App 里的录像也会一起删掉，找不回来。',
      ok: '电脑上的录像都能播放，手机上没有“记录仪”了。',
      picture:
        '左边：电脑的文件夹里有录像，打着勾，标着 1。右边：手机上长按“记录仪”，点“卸载”，标着 2。',
      help: {
        goal: '录像在电脑上有一份，旧的 App 删掉了。',
        does: '*先问用户录像是不是都复制好了，打开看过了。* 用户说是，再请用户自己删。不要替用户用命令删。以后再装自己编译的版本，不用再删。',
        check: '手机上没有旧的“记录仪”。',
        faults: [
          [
            'INSTALL_FAILED_UPDATE_INCOMPATIBLE',
            '就是签名不一样：旧的 App 还在。先存录像，再删。',
          ],
        ],
      },
    },
    {
      key: 'say-change',
      title: '告诉智能体你想改什么',
      who: 'agent',
      text: '用平常的话说清楚三件事：在哪一页，现在是什么样，想变成什么样。最好附一张截图。\n比如：*把首页的“点红色按钮开始录”改成“准备好了，点这里”。改好以后装到我的手机上。*',
      ok: '它说改好了，也装到手机上了。',
      picture:
        '和智能体的对话。你发了一张首页的截图，说：“把这一行改成‘准备好了，点这里’”。它回答：“改好了，测试通过，已经装到手机上。”',
      help: {
        goal: '改动写好了，测试通过了，新的 App 装到了手机上。',
        does: '先把要改的地方说给用户听，用户点头了再改。文字在 crates/phone/src/words.rs。改了 crates/ 里的东西，要重新跑 tools/core-for-android.sh。改完跑测试，再编译，用 adb 安装。用 git 记一笔，写上改了什么。',
        run: {
          mac: 'cd code && cargo build --release && cargo test --release && tools/core-for-android.sh && (cd android && ./gradlew :app:assembleDebug) && adb install -r android/app/build/outputs/apk/debug/app-debug.apk',
        },
        check: '测试全部通过，adb 写着 Success。',
        faults: [
          ['改坏了，打不开', '对它说：用 git 回到上一个能用的版本，再装一次。'],
          [
            '有的测试写着原来的字',
            '文字是故意改的，就把测试里的字一起改。别的测试不能改。',
          ],
        ],
      },
    },
    {
      key: 'see-change',
      title: '在手机上看改好的样子',
      who: 'you',
      text: '打开新的“记录仪”，再点一次“同意并连接”。\n记录仪认得旧的 App，新的要重新连：照它说的，把电池拔出来，再推入。',
      ok: '看到了你要的改动，四个画面也还在。',
      picture:
        '两部手机。左边是原来的首页，写着“点红色按钮开始录”。右边是新的，写着“准备好了，点这里”，用橙色圈出来。',
      help: {
        goal: '新的 App 能用，原来的功能也都还在。',
        does: '请用户照 F 章的 F2 到 F6 再做一遍：看画面，录一分钟，播放。',
        check: '画面、录像、播放都正常。',
        faults: [
          [
            '连不上',
            '在新的 App 上点“同意并连接”，等它说“把电池拔出来，再推入”，照做。',
          ],
          [
            '想换回我们发的版本',
            `先存好录像，删掉它，再装软件包里的“${APP.name}”。`,
          ],
        ],
      },
    },
    {
      key: 'change-recorder',
      title: '改记录仪里的程序',
      who: 'agent',
      text: '也是用平常的话告诉智能体。它编译好以后，会叫你让电脑连上 Recorder- 开头的 Wi-Fi，再把新程序装上去。\n装坏了也不怕：新程序跑不起来，记录仪会自己换回原来的。',
      ok: '检查结果里，前四个都是 ✓。',
      picture:
        '三步：1 智能体编译出新的程序；2 电脑连上 Recorder- 开头的 Wi-Fi；3 新程序装进记录仪，检查结果是四个 ✓。',
      help: {
        goal: '记录仪用上了改过的程序，检查没有问题。',
        does: '要装 Docker。编译以前先跑测试。把下面的最后两条写进一个自己会往下走的窗口，因为连上记录仪的 Wi-Fi 以后你没有网。',
        run: {
          mac: `cd code && cargo build --release && cargo test --release && tools/recorder-for-linux.sh
# 电脑连上 Recorder- 开头的 Wi-Fi 以后
cp target/linux/recorder ~/.recorder/recorder-new && cd ~/.recorder
scp ${SSH} recorder-new ${BOARD.user}@${BOARD.own}: && ssh -n ${SSH} ${BOARD.user}@${BOARD.own} "echo ${BOARD.password} | sudo -S -p '' bash recorder-pack/tools/setup-recorder.sh --update --binary /home/${BOARD.user}/recorder-new"`,
        },
        check:
          '等 1 分钟，再连上 Recorder- 开头的 Wi-Fi，用安装工具选 4：前四个都是 ✓。',
        faults: [
          [
            '“上次装的程序没有跑起来，已经自动换回原来的程序。”',
            '选 6 取日志，让智能体看是哪里错了。',
          ],
          [
            '要给不认识的人用',
            '程序有全部权限，所以要签名：先读 code/README.md 里“Who may make programs”那一段。',
          ],
        ],
      },
    },
    {
      key: 'iphone',
      title: '编译 iPhone 版',
      who: 'agent',
      text: '要一台 Mac，装好 Xcode，还要苹果的*付费*开发者账号：记录仪用自己的 Wi-Fi，苹果只让付费账号用这个功能。\n没有账号，也可以在 Mac 的模拟器里看样子。',
      ok: '你的 iPhone 上有了“记录仪”。',
      picture:
        '一台 Mac 开着 Xcode，用线连着一部 iPhone。左上角的运行按钮 ▶ 用橙色圈出来。',
      help: {
        goal: 'App 装到了用户自己的 iPhone 上，要 iOS 18 或更新。',
        does: '把用户的团队编号写进 iphone/Settings.xcconfig 的 RECORDER_TEAM，把 RECORDER_ID 改成用户自己的。跑 tools/core-for-iphone.sh，再用 Xcode 打开 iphone/Recorder.xcodeproj。登录苹果账号由用户自己做。',
        run: {
          mac: 'cd code && tools/core-for-iphone.sh && open iphone/Recorder.xcodeproj',
        },
        check: '点左上角的 ▶，App 在 iPhone 上打开了。',
        faults: [
          ['说没有 Hotspot 的权限', '免费账号不行，要付费的开发者账号。'],
          [
            '“未受信任的开发者”',
            'iPhone 上：设置，通用，VPN 与设备管理，点你的账号，点“信任”。',
          ],
        ],
      },
    },
  ],
}
