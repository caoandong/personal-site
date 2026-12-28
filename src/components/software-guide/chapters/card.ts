import type { Chapter } from '../guide'
import { ETCHER, megabytes, PACK, SEVEN_ZIP, SYSTEM } from '../pack'

export const card: Chapter = {
  letter: 'B',
  id: 'firmware',
  title: '写存储卡',
  time: '约 1 小时，大半在等',
  text: '记录仪里是一台小电脑，它的系统装在一张存储卡上。这一章用你的电脑，把系统写进卡里。',
  needs: '存储卡、读卡器、能上网的 Wi-Fi',
  agent:
    '你能自己做的：解压软件包，下载并解压系统文件，下载 Etcher，打开“准备系统卡”网页，核对校验码。要用户做的：插卡，在网页上填 Wi-Fi，在 Etcher 里点。*不要用 dd、diskutil、diskpart 这类命令写盘、清盘或者格式化*，写卡只用 Etcher，盘由用户自己选。下载大文件的时候，先让用户做不用等的步骤：写下 Wi-Fi，装 Etcher。',
  steps: [
    {
      key: 'card-reader',
      title: '拿出存储卡和读卡器',
      who: 'you',
      text: '存储卡是指甲大小的 microSD 卡，128 GB。读卡器的一头插卡，另一头插电脑。\n卡里不要有想留的东西：写的时候会全部清空。',
      ok: '卡和读卡器都在手边，读卡器插得进你的电脑。',
      picture:
        '一张写着 128 GB 的小卡片，旁边是读卡器。箭头表示卡从侧面推进读卡器。',
      help: {
        goal: '用户手边有一张 128 GB 的 microSD 卡和一个能插进这台电脑的读卡器。',
        does: '问用户读卡器的插头是方的（USB-A）还是扁圆的（USB-C），电脑上有没有一样的口。',
        check: '用户说两样都有，插头对得上。',
        faults: [
          ['读卡器插不进电脑', '买一个转接头，或者换一个带两种插头的读卡器。'],
          [
            '卡里有照片、文件',
            '先复制到电脑上。写了系统以后，原来的东西找不回来。',
          ],
        ],
      },
    },
    {
      key: 'pack-unzip',
      title: '解压软件包',
      who: 'agent',
      text: {
        win: `打开“记录仪”文件夹。*右键*点“${PACK.folder}”，点“全部解压缩…”，再点“提取”。`,
        mac: `打开“记录仪”文件夹，双击“${PACK.name}”。`,
      },
      care: {
        win: '一定要先解压。在压缩包里直接双击打开的东西，装不了。',
        mac: '已经有一个同名的文件夹，就是 Safari 替你解压好了，不用再做。',
      },
      ok: '多了一个同名的文件夹。打开它，看得到“安装到记录仪”和“准备系统卡”。',
      picture: {
        win: '软件包上的右键菜单，“全部解压缩…”标着 1。旁边是解压的窗口，右下角的“提取”标着 2。',
        mac: '鼠标正在双击软件包，箭头指向一个同名的文件夹。文件夹里有“安装到记录仪”“准备系统卡”和“记录仪.apk”。',
      },
      help: {
        goal: `“${PACK.folder}”已经解压成文件夹，里面的文件一个不少。`,
        does: '替用户解压。Windows 会在从网上下载的文件上做记号，运行安装工具时要多点几次，这是正常的，不要替用户去掉。',
        run: {
          win: `Expand-Archive -Path '${PACK.name}' -DestinationPath . -Force`,
          mac: `unzip -q -o '${PACK.name}'`,
        },
        check:
          '文件夹里有 安装到记录仪.bat、安装到记录仪.command、准备系统卡.html、检查页.html、记录仪.apk 和 program 文件夹。',
        checkRun: {
          win: `Get-ChildItem '${PACK.folder}'`,
          mac: `ls '${PACK.folder}'`,
        },
        faults: [
          ['打开文件夹，里面还有一个同名的文件夹', '这是正常的，再打开一次。'],
          [
            '文件名是乱码',
            '不要用别的解压软件，用系统自带的“全部解压缩”再解压一次。',
          ],
        ],
      },
    },
    {
      key: 'system-download',
      title: '下载系统文件',
      who: 'agent',
      text: `点下面的按钮。它有 ${megabytes(SYSTEM)}，慢的时候要半小时以上，先放着让它下。\n下载好了，也拖进“记录仪”文件夹。`,
      ok: '文件的名字以 radxa-a733 开头，以 .img.xz 结尾。',
      links: [
        { label: '下载系统文件', note: megabytes(SYSTEM), href: SYSTEM.href },
      ],
      picture: `页面上的“下载系统文件”按钮，用橙色圈出来。右边是浏览器的下载列表，“${SYSTEM.name}”走到 42%。`,
      help: {
        goal: `“${SYSTEM.name}”下载完整了，放在“记录仪”文件夹里。`,
        does: '替用户下载。中断了就再运行一次同样的命令，它会接着下。',
        run: {
          win: `curl.exe -L -C - --retry 20 --retry-delay 5 -O ${SYSTEM.href}`,
          mac: `curl -L -C - --retry 20 --retry-delay 5 -O ${SYSTEM.href}`,
        },
        check: `文件大小是 ${SYSTEM.bytes} 字节，SHA-256 是 ${SYSTEM.sha256}。`,
        checkRun: {
          win: `(Get-FileHash '${SYSTEM.name}' -Algorithm SHA256).Hash.ToLower()`,
          mac: `shasum -a 256 '${SYSTEM.name}'`,
        },
        faults: [
          [
            '网页打不开，或者每秒只有几十 KB',
            '这个文件放在 GitHub 上，在国内有时很慢。换一个网络，用手机热点，或者晚上再下。还是不行，找我们要这个文件。',
          ],
          ['名字里是 output_4096', '那是另一种卡用的。要 output_512。'],
          ['校验码不一样', '删掉，重新下载。'],
        ],
      },
    },
    {
      key: 'seven-zip',
      title: '安装 7-Zip',
      who: 'you',
      only: 'win',
      text: '系统文件是压缩过的，Windows 要用 7-Zip 解压。它免费。\n点下面的按钮下载，双击它，点“Install”，再点“Close”。',
      ok: '窗口上写着 7-Zip 装好了（is installed）。',
      links: [
        {
          label: '下载 7-Zip',
          note: '2 MB',
          href: SEVEN_ZIP.href,
          only: 'win',
        },
      ],
      picture:
        '7-Zip 的安装窗口，中间写着安装的位置，下面的“Install”按钮用橙色圈出来。',
      help: {
        goal: 'Windows 上装好了 7-Zip。Mac 不用做这一步。',
        does: '电脑上有 winget，就用它装。装的时候 Windows 会问能不能更改设备，由用户点“是”。',
        run: { win: 'winget install --id 7zip.7zip --exact' },
        check: '有 C:\\Program Files\\7-Zip\\7z.exe 这个文件。',
        checkRun: { win: "Test-Path 'C:\\Program Files\\7-Zip\\7z.exe'" },
        faults: [
          [
            '问“你要允许此应用对你的设备进行更改吗？”',
            '7-Zip 没有签名，发布者写着“未知”。文件是从 7-zip.org 下载的，就点“是”。',
          ],
        ],
      },
    },
    {
      key: 'system-unpack',
      title: '解压系统文件',
      who: 'agent',
      text: {
        win: '*右键*点刚下载的系统文件，点“显示更多选项”，点“7-Zip”，点“提取到当前位置”。等一两分钟。\nWindows 10 没有“显示更多选项”，直接点“7-Zip”。',
        mac: '双击刚下载的系统文件，等一两分钟。',
      },
      ok: '旁边多了一个大文件，约 4 GB，名字以 .img 结尾。',
      picture: {
        win: '系统文件上的右键菜单：“显示更多选项”标着 1，“7-Zip”标着 2，旁边展开的“提取到当前位置”标着 3。',
        mac: '鼠标正在双击名字以 .img.xz 结尾的文件，箭头指向一个名字以 .img 结尾的文件，4.25 GB。',
      },
      help: {
        goal: `有了“${SYSTEM.image}”，${SYSTEM.imageBytes} 字节。`,
        does: '替用户解压。Mac 用系统自带的 compression_tool，不用装别的。',
        run: {
          win: `& 'C:\\Program Files\\7-Zip\\7z.exe' x '${SYSTEM.name}' -y`,
          mac: `compression_tool -decode -a lzma -i '${SYSTEM.name}' -o '${SYSTEM.image}'`,
        },
        check: `文件大小是 ${SYSTEM.imageBytes} 字节。`,
        checkRun: {
          win: `(Get-Item '${SYSTEM.image}').Length`,
          mac: `stat -f %z '${SYSTEM.image}'`,
        },
        faults: [
          [
            '右键菜单里没有 7-Zip',
            'Windows 11 要先点“显示更多选项”。还是没有，就先装 7-Zip，见上一步。',
          ],
          ['说空间不够', '电脑要空出 10 GB。清空回收站，再解压一次。'],
          ['解压出错，或者文件太小', '下载不完整。删掉两个文件，重新下载。'],
        ],
      },
    },
    {
      key: 'wifi-note',
      title: '写下 Wi-Fi 的名字和密码',
      who: 'you',
      text: '用家里的 Wi-Fi，或者用手机开一个热点。把名字和密码写在纸上，大写小写都要对。\n记录仪没有屏幕和键盘，等一下要先替它写好。',
      care: '名字和密码里不能有空格。公司、学校、酒店那种要在网页上登录的 Wi-Fi 不行。',
      ok: '纸上有两行：名字、密码。',
      picture:
        '一张便签，上面写着两行：“名字 home-5G”，“密码 sunny2026”。旁边是一部手机，正开着热点。',
      help: {
        goal: '用户知道一个能上网的 Wi-Fi 的名字和密码，里面没有空格。这台电脑也能连上它。',
        does: '问用户用哪一个 Wi-Fi，帮着看名字里有没有空格。密码请用户写在纸上，*不要叫用户发给你*。用户还是发来了，就不要写进任何文件。',
        check:
          '名字最多 32 个字母，没有空格；密码 8 到 63 个字母、数字或符号，没有空格；连上以后不用在网页上登录。',
        faults: [
          [
            '忘了密码',
            'Windows 11：设置，网络和 Internet，WLAN，点现在这个网络的“属性”，查看密钥。Mac：系统设置，Wi-Fi，点网络旁边的“…”，拷贝密码。',
          ],
          [
            '名字里有空格',
            '用手机开一个热点，名字只用字母和数字。安卓：在“设置”里搜“热点”，点进去改。iPhone：热点的名字就是手机的名字，在设置、通用、关于本机、名称里改，密码在“个人热点”里看。',
          ],
          [
            '用手机热点',
            '从 C 章开机，到 D 章装好，热点都要开着，手机放在旁边。有“自动关闭热点”，就先关掉它。装一次大约用 30 MB 流量，这是估算的。',
          ],
        ],
      },
    },
    {
      key: 'prepare-open',
      title: '打开“准备系统卡”',
      who: 'agent',
      text: {
        win: '打开软件包的文件夹。*右键*点“准备系统卡”，点“打开方式”，点“Microsoft Edge”。',
        mac: '打开软件包的文件夹。*右键*点“准备系统卡”，点“打开方式”，点“Google Chrome”。\n没有 Chrome，用 Edge 也行。Safari 不行。',
      },
      ok: '网页的最上面写着“把 Wi-Fi 写进系统文件”。',
      picture: {
        win: '“准备系统卡”上的右键菜单，“打开方式”标着 1，旁边展开的“Microsoft Edge”标着 2。',
        mac: '“准备系统卡”上的右键菜单，“打开方式”标着 1，旁边展开的“Google Chrome”标着 2。',
      },
      help: {
        goal: '“准备系统卡.html”在 Edge 或 Chrome 里打开了。',
        does: '替用户打开。',
        run: {
          win: `Start-Process msedge ('file:///' + (Resolve-Path '${PACK.folder}\\准备系统卡.html').Path.Replace('\\', '/'))`,
          mac: `open -a 'Google Chrome' '${PACK.folder}/准备系统卡.html' || open -a 'Microsoft Edge' '${PACK.folder}/准备系统卡.html'`,
        },
        check: '用户看到标题“把 Wi-Fi 写进系统文件”，下面有蓝色的“选文件”。',
        faults: [
          [
            '网页上写着“这个浏览器不行。”',
            '不要双击打开。右键点它，“打开方式”，选 Edge 或 Chrome。',
          ],
          [
            'Mac 上没有 Chrome，也没有 Edge',
            '从 google.com/chrome 或者 microsoft.com/edge 下载一个。',
          ],
        ],
      },
    },
    {
      key: 'prepare-file',
      title: '点“选文件”，选系统文件',
      who: 'you',
      text: '点蓝色的“选文件”。选刚才解压出来的那一个，名字以 *.img* 结尾，再点“打开”。',
      ok: '出现蓝色的 ✓ 和文件的名字。',
      picture:
        '“准备系统卡”网页，“1. 选系统文件”下面的蓝色按钮“选文件”标着 1。弹出的窗口里选中了名字以 .img 结尾的文件，“打开”标着 2。',
      help: {
        goal: `网页上写着“✓ ${SYSTEM.image}（4.2 GB）”。`,
        does: '告诉用户文件在哪个文件夹里，名字是什么。只能由用户来点。',
        check: '用户看到蓝色的 ✓。',
        faults: [
          [
            '“这个文件还没有解压。”',
            '选到 .xz 了。先解压，再选名字以 .img 结尾的那一个。',
          ],
          [
            '“这不是记录仪的系统文件，或者下载不完整。”',
            '重新下载，重新解压，用校验码检查。',
          ],
          ['“这是另一种卡用的系统文件。”', '要名字里有 output_512 的那一个。'],
        ],
      },
    },
    {
      key: 'prepare-wifi',
      title: '填上 Wi-Fi 的名字和密码',
      who: 'you',
      text: '照着纸上写。勾上“显示密码”，和纸上再对一遍。\n写错一个字母，记录仪就连不上。',
      ok: '两格都填好了，下面没有红色的字。',
      picture:
        '网页的“2. 写 Wi-Fi”：名字一格写着 home-5G，标着 1；密码一格写着 sunny2026，标着 2；“显示密码”打了勾，标着 3。',
      help: {
        goal: '网页上的名字和密码，和能上网的那个 Wi-Fi 完全一样。',
        does: '提醒用户看大小写，看 0 和 O、1 和 l。密码只写在网页上，不要叫用户发给你。这一页不联网，也不上传。',
        check: '网页上没有红色的字，“写进去”按钮是蓝色的。',
        faults: [
          [
            '“这个 Wi-Fi 的名字里有空格……”',
            '用手机开一个热点，名字只用字母和数字。',
          ],
          [
            '“密码应该是 8 到 63 个字母、数字或符号。”',
            '看有没有写错，有没有多出来的空格。',
          ],
        ],
      },
    },
    {
      key: 'prepare-write',
      title: '点“写进去”，再点“保存更改”',
      who: 'you',
      text: '点蓝色的“写进去”。浏览器问能不能改这个文件，点“*保存更改*”。\n等一两分钟，不要关这一页。',
      ok: '出现蓝色的大字“写好了”。',
      picture:
        '网页的“3. 写进去”：蓝色按钮“写进去”标着 1。上面弹出浏览器的询问，“保存更改”标着 2。最下面是蓝色的“写好了”。',
      help: {
        goal: '系统文件里写进了 Wi-Fi 的名字和密码。',
        does: '等用户说看到了“写好了”，再用下面的命令查一次。命令只数行数，*不要把那一行显示出来*，里面有密码。',
        check: '命令的答案是 1。是 0，就让用户再点一次“写进去”。',
        checkRun: {
          win: `$f = [IO.File]::OpenRead((Resolve-Path '${SYSTEM.image}').Path); $b = New-Object byte[] 64MB; [void]$f.Read($b, 0, $b.Length); $f.Close(); [regex]::Matches([Text.Encoding]::ASCII.GetString($b), '(?m)^connect_wi-fi ').Count`,
          mac: `head -c 67108864 '${SYSTEM.image}' | LC_ALL=C grep -a -c '^connect_wi-fi '`,
        },
        faults: [
          ['“写不进去。”', '电脑的硬盘上要空出 10 GB。清空回收站，再点一次。'],
          [
            '“浏览器没有得到修改这个文件的允许。”',
            '再点一次“写进去”，这次点“保存更改”。',
          ],
          [
            '“没有写进去。”',
            '再点一次。还是这样，把文件复制到桌面，换那一个。',
          ],
        ],
      },
    },
    {
      key: 'card-in',
      title: '把卡插进读卡器，再插进电脑',
      who: 'you',
      text: '先拔掉电脑上别的 U 盘和移动硬盘。\n把卡推进读卡器，再把读卡器插进电脑。推不进去就翻个面，不要硬推。',
      ok: '电脑上出现了一个新的盘。',
      picture:
        '小卡推进读卡器，标着 1；读卡器插进笔记本电脑侧面的口，标着 2。旁边的 U 盘画着叉：先拔掉。',
      help: {
        goal: '电脑上只多了这一张存储卡，没有别的 U 盘和移动硬盘。',
        does: '列出能拔下来的磁盘，把名字和大小告诉用户，请用户确认。*只看，不要在上面写任何东西*。',
        check: '只有一个能拔下来的磁盘，大小约 125 到 128 GB。',
        checkRun: {
          win: "Get-Disk | Where-Object BusType -In 'USB', 'SD', 'MMC' | Select-Object Number, FriendlyName, @{n = 'GB'; e = { [math]::Round($_.Size / 1e9) } }",
          mac: 'diskutil list external physical; diskutil list internal physical | grep -i -B1 -A6 "sd card\\|secure digital" || true',
        },
        faults: [
          ['电脑没有反应', '拔出来再插一次，换一个口，或者换一个读卡器。'],
          ['Windows 问要不要格式化', '点“取消”。'],
          ['Mac 说读不了这张卡', '点“忽略”。'],
        ],
      },
    },
    {
      key: 'etcher-download',
      title: '下载写卡的工具 Etcher',
      who: 'agent',
      text: {
        win: 'Etcher 把系统文件写进存储卡。它免费。\n点下面的按钮下载。',
        mac: 'Etcher 把系统文件写进存储卡。它免费。\n点苹果图标，点“关于本机”：芯片写着 *Apple*，下第一个；写着 *Intel*，下第二个。',
      },
      ok: '“下载”文件夹里有一个名字以 Etcher 开头的文件。',
      links: [
        {
          label: '下载 Etcher',
          note: megabytes(ETCHER.win),
          href: ETCHER.win.href,
          only: 'win',
        },
        {
          label: 'Apple 芯片',
          note: megabytes(ETCHER.macArm),
          href: ETCHER.macArm.href,
          only: 'mac',
        },
        {
          label: 'Intel 芯片',
          note: megabytes(ETCHER.macIntel),
          href: ETCHER.macIntel.href,
          only: 'mac',
        },
      ],
      picture: {
        win: '页面上的“下载 Etcher”按钮，用橙色圈出来，箭头指向一个安装文件。',
        mac: '“关于本机”窗口，“芯片 Apple M3”那一行用橙色圈出来。箭头指向第一个下载按钮。',
      },
      help: {
        goal: `下载好了 Etcher ${ETCHER.version}，是这台电脑用的那一种。`,
        does: '看好电脑是哪一种，替用户下载，核对校验码。只从 etcher.io 或者它的 GitHub 下载。',
        run: {
          win: `curl.exe -L -C - --retry 20 -O ${ETCHER.win.href}`,
          mac: `# Apple 芯片（uname -m 是 arm64）\ncurl -L -C - --retry 20 -O ${ETCHER.macArm.href}\n# Intel 芯片（uname -m 是 x86_64）\ncurl -L -C - --retry 20 -O ${ETCHER.macIntel.href}`,
        },
        check: `SHA-256：${ETCHER.win.name} 是 ${ETCHER.win.sha256}；${ETCHER.macArm.name} 是 ${ETCHER.macArm.sha256}；${ETCHER.macIntel.name} 是 ${ETCHER.macIntel.sha256}。`,
        faults: [
          [
            '下载很慢，或者打不开',
            '它也放在 GitHub 上。换一个网络，或者找我们要这个文件。',
          ],
        ],
      },
    },
    {
      key: 'etcher-install',
      title: '安装 Etcher，打开它',
      who: 'you',
      text: {
        win: '双击刚下载的文件。它自己安装，装好了自己打开。',
        mac: '双击刚下载的文件，把 Etcher 拖到 Applications 文件夹上。\n打开“应用程序”文件夹，双击 Etcher。问要不要打开，点“打开”。',
      },
      ok: '出现一个深色的窗口，左边写着“从文件烧录”。',
      picture: {
        win: '鼠标正在双击 Etcher 的安装文件，箭头指向 Etcher 的深色窗口。',
        mac: '安装窗口里，Etcher 的图标正被拖到 Applications 文件夹上，标着 1。下面是询问窗口，“打开”标着 2。',
      },
      help: {
        goal: 'Etcher 打开了，三个按钮都看得到。',
        does: '告诉用户点哪里。它的界面跟着电脑的语言，电脑是英文的，字就是英文的：从文件烧录是 Flash from file，选择目标磁盘是 Select target，现在烧录是 Flash!。',
        check: '用户看到“从文件烧录”。',
        faults: [
          ['“Windows 已保护你的电脑”', '点“更多信息”，再点“仍要运行”。'],
          ['双击以后很久没有窗口', '等一分钟。还没有，在“开始”里搜 Etcher。'],
        ],
      },
    },
    {
      key: 'etcher-file',
      title: '点“从文件烧录”，选系统文件',
      who: 'you',
      text: '选刚才写好 Wi-Fi 的那个文件，名字以 *.img* 结尾，再点“打开”。',
      ok: '左边显示出文件的名字。',
      picture:
        'Etcher 的窗口，左边的“从文件烧录”用橙色圈出来，中间是“选择目标磁盘”，右边是“现在烧录！”。',
      help: {
        goal: `Etcher 里选好了“${SYSTEM.image}”。`,
        does: '告诉用户文件在哪里。选的一定是写过 Wi-Fi 的那个 .img，不是 .xz。',
        check: '左边显示的名字以 .img 结尾。',
        faults: [
          [
            '选到了 .img.xz',
            'Etcher 也认得它，但是里面没有 Wi-Fi。点“更改”，选 .img。',
          ],
          [
            '说它不像能启动的镜像（分区表丢失）',
            '选错文件了。点“更改”，重新选。',
          ],
        ],
      },
    },
    {
      key: 'etcher-target',
      title: '点“选择目标磁盘”，看清大小再选',
      who: 'you',
      text: '看“大小”那一列。勾上*约 128 GB* 的那一个，点“选定 1”。\nEtcher 已经替你选好了，也要看一眼大小。',
      care: '它会清空你选的盘。写着 500 GB、1 TB 的，是你自己的硬盘，绝对不要选。',
      ok: '中间显示着存储卡，约 128 GB。',
      picture:
        'Etcher 的选盘窗口。第一行“Mass Storage Device，128 GB”打了勾，标着 1；“选定 1”标着 2。下面一行 1 TB 的移动硬盘画着叉：不要选。',
      help: {
        goal: 'Etcher 选中的是那张约 128 GB 的存储卡，不是别的盘。',
        does: '*这一步最要小心。* 先用第 B11 步的命令看卡的名字和大小，再问用户 Etcher 里写的是什么。两边对得上，才说可以。对不上就停下来。',
        check: 'Etcher 里的大小和电脑列出来的一样，约 125 到 128 GB。',
        faults: [
          ['“请插入目标磁盘”', '卡没有认出来。拔出读卡器再插，换一个口。'],
          ['标着“很大的磁盘”', '停下来，再看一次大小。是你的硬盘，就不要选。'],
          ['标着“被锁定”', '卡套侧面有一个小开关，拨到另一边。'],
        ],
      },
    },
    {
      key: 'etcher-flash',
      title: '点“现在烧录！”',
      who: 'you',
      text: {
        win: '电脑问“你要允许此应用对你的设备进行更改吗？”，点“*是*”。',
        mac: '它要管理员的权限。输入这台 Mac 的开机密码，点“*好*”。',
      },
      ok: '百分比开始往上走。',
      picture: {
        win: 'Etcher 右边的“现在烧录！”标着 1。弹出蓝色顶条的询问窗口，“是”标着 2。',
        mac: 'Etcher 右边的“现在烧录！”标着 1。弹出输入密码的窗口，“好”标着 2。',
      },
      help: {
        goal: 'Etcher 正在写卡。',
        does: '等用户确认过盘的名字和大小，才请用户点。密码由用户自己输入。',
        check: '窗口上写着“正在烧录……”，百分比在变。',
        faults: [
          [
            '点错了，窗口关掉了，没有开始',
            '再点一次“现在烧录！”，这次点“是”（Mac 上输入开机密码）。',
          ],
          ['Mac 说“想访问可移除宗卷上的文件”', '点“允许”。'],
        ],
      },
    },
    {
      key: 'etcher-done',
      title: '等到“烧录成功！”',
      who: 'you',
      text: '先烧录，再验证，一共 5 到 15 分钟。\n中间不要拔卡，不要让电脑睡眠。',
      ok: '出现绿色的勾和“烧录成功！”。',
      picture:
        'Etcher 的窗口分成两半：左边是“正在烧录…… 46%”，右边是绿色的勾和大字“烧录成功！”。',
      help: {
        goal: '系统写进了卡里，验证也通过了。',
        does: '陪用户等。可以每隔几分钟问一次走到百分之几。先告诉用户：写完以后，电脑会弹出窗口，说读不了这张卡，绝不要点“格式化”或“初始化”。',
        check:
          'Etcher 写着“烧录成功！”。卡还插着，就再列一次磁盘：上面有了几个分区。卡已经推出了，不用再插，Etcher 自己验证过。',
        checkRun: {
          win: "Get-Disk | Where-Object BusType -In 'USB', 'SD', 'MMC' | Get-Partition | Select-Object DiskNumber, PartitionNumber, @{n = 'MB'; e = { [math]::Round($_.Size / 1e6) } }",
          mac: 'diskutil list external physical',
        },
        faults: [
          [
            '“烧录失败。”',
            '换一个 USB 口，再写一次。还不行，换读卡器或者换一张卡。Windows 上右键点 Etcher，“以管理员身份运行”。',
          ],
          [
            '很久不动',
            '满 20 分钟不动，点“取消”，拔下读卡器再插，从 B14 再来。',
          ],
        ],
      },
    },
    {
      key: 'card-out',
      title: '不要格式化，拔下卡',
      who: 'you',
      text: {
        win: 'Windows 说要格式化才能用，点“*取消*”。它可能会问好几次，每次都点“取消”。\n拔下读卡器，取出卡。',
        mac: 'Mac 说读不了这张卡，点“*推出*”。\n拔下读卡器，取出卡。',
      },
      ok: '卡在你手里，系统已经写好了。',
      picture: {
        win: 'Windows 的窗口“使用驱动器中的光盘之前需要将其格式化。是否要将其格式化？”，“取消”用橙色圈出来，“格式化磁盘”画着叉。',
        mac: 'Mac 的窗口“此电脑不能读取你连接的磁盘。”，三个按钮是“初始化…”“忽略”“推出”，“推出”用橙色圈出来。',
      },
      help: {
        goal: '写好的卡从电脑上取下来了，没有被格式化。',
        does: '提醒用户：卡上的系统是 Linux 的，Windows 和 Mac 读不了，这是正常的。',
        check: '用户说卡在手里，没有点过“格式化”或“初始化”。',
        faults: [['已经点了格式化', '卡没有坏。从第 B11 步再写一次。']],
      },
    },
  ],
}
