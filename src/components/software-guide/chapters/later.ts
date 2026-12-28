import type { Chapter } from '../guide'
import { BOARD, PACK } from '../pack'

export const later: Chapter = {
  letter: 'G',
  id: 'update',
  title: '以后会用到',
  time: '用到时再看',
  text: '更新、检查、取日志，都用同一个安装工具。先让电脑连上 Recorder- 开头的 Wi-Fi，不要在录像的时候做。',
  agent: `电脑连着记录仪的 Wi-Fi 时你没有网。所以每一步都先说完再让用户换 Wi-Fi，或者打开一个自己会往下走的窗口。在记录仪上：检查是 \`recorder check\`，取日志是 \`setup-recorder --log\`，更新是 \`bash recorder-pack/tools/setup-recorder.sh --update\`，换回上一个程序是 \`setup-recorder --back\`，都要 sudo，密码是 ${BOARD.password}。不要改记录仪上的设置文件。`,
  steps: [
    {
      key: 'update',
      title: '更新程序',
      who: 'you',
      text: '我们发来新的软件包，才要更新。先解压，再双击*新的*文件夹里的“安装到记录仪”，输入 *2*，按回车。\n录像、配对过的手机都会保留。',
      ok: '检查结果里写着新的版本。',
      picture: '安装窗口，“2 更新程序”用橙色圈出来。旁边是新的软件包文件夹。',
      help: {
        goal: '记录仪用上了新的程序，录像和配对都还在。',
        does: `把旧文件夹里的“记录仪的 Wi-Fi.txt”复制到新的文件夹里，放在安装工具旁边。现在这个软件包是 ${PACK.folder}，里面的程序是 ${PACK.program}。`,
        check: '检查结果的第一行写着新的版本。',
        faults: [
          [
            '“上次装的程序没有跑起来，已经自动换回原来的程序。”',
            '还能照常用。选 6，把日志发给我们。',
          ],
          ['新程序不好用', '在菜单里选 3，换回上一个。'],
        ],
      },
    },
    {
      key: 'recheck',
      title: '有毛病，先检查',
      who: 'you',
      text: '双击“安装到记录仪”，输入 *4*，按回车。\n每一行 ✗ 的下面，都写着怎么办。改好一处，再检查一次。',
      ok: '最后一行写着“没有发现问题。”',
      picture:
        '安装窗口，“4 检查记录仪”用橙色圈出来。下面的结果里有一行 ✗，后面的箭头写着怎么办。',
      help: {
        goal: '知道是哪里坏了。',
        does: '请用户把打 ✗ 的行拍照发给你，照每一行下面写的办法带用户做。写着“输入 sudo …”的，不用用户输入：要重启就拔掉电源等 5 秒再插，要日志就选 6。',
        check: '“没有发现问题。”',
        faults: [
          [
            '“连不上记录仪”',
            '电脑换回了家里的 Wi-Fi。再选一次 Recorder- 开头的。',
          ],
        ],
      },
    },
    {
      key: 'log',
      title: '还是不行，取日志发给我们',
      who: 'you',
      text: '双击“安装到记录仪”，输入 *6*，按回车。文件夹会自己打开。\n里面没有录像，也没有密码。',
      ok: 'logs 文件夹里有一个新的文件，发给我们。',
      picture:
        '安装窗口，“6 取日志，发给我们”用橙色圈出来。箭头指向 logs 文件夹里的一个文件，再指向一个信封。',
      help: {
        goal: '日志文件在电脑上，发给了我们。',
        does: '先自己看一遍日志，用一句话告诉用户可能是什么原因。再把你试过的办法写在前面，一起发。',
        check: '“logs”文件夹里最新的文件名以 recorder-log- 开头，大小不是 0。',
        checkRun: {
          win: "Get-ChildItem -Recurse -Filter 'recorder-log-*.txt' | Sort-Object LastWriteTime | Select-Object -Last 1 FullName, Length",
          mac: "ls -lt $(find . -name 'recorder-log-*.txt') | head -1",
        },
        faults: [
          [
            '连不上，取不了日志',
            '记录仪开着吗？电脑连着 Recorder- 开头的 Wi-Fi 吗？都对，就把安装窗口拍照发给我们。',
          ],
        ],
      },
    },
    {
      key: 'other-phone',
      title: '换一台手机',
      who: 'you',
      text: '在*旧手机*上打开 App，点“设备”，点“记录仪”，点“*再连一台手机*”。\n两分钟以内，在新手机上点“同意并连接”。',
      ok: '新手机上看到四个画面。',
      picture:
        '左边是旧手机，“再连一台手机”标着 1。右边是新手机，“同意并连接”标着 2。中间写着：两分钟以内。',
      help: {
        goal: '新手机连上了记录仪，旧手机也还能用。',
        does: '新手机先照 E 章装好 App。',
        check: '新手机上有画面。',
        faults: [
          [
            '旧手机不在身边',
            '在新手机上点“同意并连接”，等它说“把电池拔出来，再推入”，照做。',
          ],
        ],
      },
    },
  ],
}
