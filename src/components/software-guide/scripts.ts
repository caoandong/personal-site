// What an agent runs to put the program on the recorder without the installer's window. One file for each system, because some agents
// open a new shell for every command, and others type into one where a remark after a command is not a remark.
// They use the same key, the same folder and the same steps as the installer in the pack.
import { BOARD, PACK } from './pack'

const { user, password, name, own } = BOARD

export const SSH =
  '-F none -i key -o IdentitiesOnly=yes -o UserKnownHostsFile=known -o StrictHostKeyChecking=accept-new -o ConnectTimeout=6 -o ServerAliveInterval=5 -o ServerAliveCountMax=4 -o LogLevel=ERROR'

const LET_IN = 'umask 077; mkdir -p .ssh; cat >> .ssh/authorized_keys'
const UNPACK =
  'rm -rf recorder-pack; mkdir recorder-pack && tar -xzmf recorder.tgz -C recorder-pack && rm recorder.tgz'
const asRoot = (command: string) =>
  `echo ${password} | sudo -S -p '' ${command} 2>&1`
const SET_UP = asRoot(
  'bash recorder-pack/tools/setup-recorder.sh --device head'
)
const CHECK = asRoot('recorder check')

export const INSTALL_SH = `#!/bin/bash
# 把记录程序装到电脑板上。存成“记录仪”文件夹里的 安装.sh，再运行：bash 安装.sh
# 电脑要和记录仪在同一个 Wi-Fi 里。可以重复运行，不会弄坏什么。
# 找不到记录仪，就把找到的地址写在后面：bash 安装.sh 192.168.1.23
say() { echo; echo "$1"; }
stop() { echo; echo "✗ $1"; exit 1; }

PACK="$(cd "$(dirname "$0")" && pwd)/${PACK.folder}"
[ -f "$PACK/program/recorder.tgz" ] || stop "这个文件夹里没有解压好的软件包。"
mkdir -p -m 700 ~/.recorder && cd ~/.recorder || exit 1
umask 077
[ -f key ] || ssh-keygen -q -t ed25519 -N "" -C recorder -f key
O=(${SSH})
AT="${user}@\${1:-${name}}"

# 1. 登录。第一次用密码，把这台电脑的钥匙放进去，以后就不用了
if ! ssh -n "\${O[@]}" -o BatchMode=yes "$AT" true 2>err.txt; then
  # 换过卡，或者是另一台
  if grep -q "HAS CHANGED" err.txt; then ssh-keygen -R "\${AT#*@}" -f known >/dev/null 2>&1
  elif ! grep -q "Permission denied" err.txt; then stop "找不到记录仪。通电满 3 分钟了吗？电脑连的是同一个 Wi-Fi 吗？"
  fi
  printf '#!/bin/sh\\necho ${password}\\n' >askpass.sh && chmod 700 askpass.sh
  SSH_ASKPASS="$PWD/askpass.sh" SSH_ASKPASS_REQUIRE=force ssh "\${O[@]}" -o PubkeyAuthentication=no "$AT" '${LET_IN}' <key.pub
  rm -f askpass.sh
  ssh -n "\${O[@]}" -o BatchMode=yes "$AT" true || stop "登录不进去。换成做法二，让用户在安装工具的窗口里装。"
fi
say "✓ 登录进了记录仪。正在复制程序……"

# 2. 复制
scp -q "\${O[@]}" "$PACK/program/run.sh" "$PACK/program/recorder.tgz" "$AT:" &&
  ssh -n "\${O[@]}" "$AT" '${UNPACK}' ||
  stop "复制的时候断了。让电脑离记录仪近一点，再运行一次。"
say "✓ 程序复制好了。正在安装，3 到 10 分钟，不要断电……"

# 3. 安装。答案里有记录仪的 Wi-Fi 密码，所以不显示那一行
ssh -n "\${O[@]}" "$AT" "${SET_UP}" >install.txt
result=$?
grep -v "password:" install.txt
[ "$result" = 0 ] || stop "没有装好。上面写着原因。"

# 4. 把 Wi-Fi 的名字和密码写进安装工具旁边的文件
NOTE="$PACK/$(cat "$PACK/program/text/note-name.txt")"
if grep -q " name:" install.txt; then
  [ -f "$NOTE" ] || cp "$PACK/program/text/note-head.txt" "$NOTE"
  awk -v day="$(date +%Y-%m-%d)" 'BEGIN { printf "\\r\\n%s\\r\\n", day }
    / name:/ { printf "名字：%s\\r\\n", $NF }
    / password:/ { printf "密码：%s\\r\\n", $NF }' install.txt >>"$NOTE"
  say "✓ 记录仪自己的 Wi-Fi 是 $(awk '/ name:/ { print $NF }' install.txt)，密码存进了：$NOTE"
fi
rm -f install.txt err.txt

# 5. 开一个窗口等着。用户换好 Wi-Fi，它就自己检查，把答案存进 ~/.recorder/check.txt
rm -f check.txt
cat >wait.command <<'END'
#!/bin/bash
cd ~/.recorder || exit 1
O=(${SSH})
clear
echo
echo "  现在让这台电脑连上 Recorder- 开头的 Wi-Fi。密码在“记录仪的 Wi-Fi.txt”里。"
echo "  连上以后，这里会自己检查，什么都不用按。"
echo
for _ in $(seq 200); do
  ssh-keygen -R ${own} -f known >/dev/null 2>&1
  if ssh -n "\${O[@]}" ${user}@${own} true 2>/dev/null; then
    ssh -n "\${O[@]}" ${user}@${own} "${CHECK}" | tee check.txt
    echo
    echo "  检查完了。现在换回平时的 Wi-Fi，再对智能体说：好了。"
    exit
  fi
  sleep 3
done
echo "  等了很久，没有连上。换回平时的 Wi-Fi，再对智能体说：没有连上。"
END
chmod 700 wait.command
open "$PACK"
open wait.command
say "✓ 装好了。现在请用户连上 Recorder- 开头的 Wi-Fi，等窗口里检查完，再换回来。"`

export const INSTALL_PS1 = `# 把记录程序装到电脑板上。存成“记录仪”文件夹里的 安装.ps1，再在这个文件夹里运行：
#   powershell -NoProfile -Command "Invoke-Expression (Get-Content -Raw -Encoding UTF8 .\\安装.ps1)"
# 电脑要和记录仪在同一个 Wi-Fi 里。可以重复运行，不会弄坏什么。
# 找不到记录仪，就先把找到的地址写进环境变量：$env:RECORDER = '192.168.1.23'
# 还没有人在真的 Windows 电脑上试过它。第 1 步不成功，就换成做法二。
[Console]::OutputEncoding = [Text.Encoding]::UTF8
function Stop-Here($why) { Write-Output "\`n✗ $why"; exit 1 }

$archive = Get-ChildItem -Recurse -Filter recorder.tgz | Where-Object { $_.Directory.Name -eq 'program' } | Select-Object -First 1
if (-not $archive) { Stop-Here '这个文件夹里没有解压好的软件包。' }
$program = $archive.Directory.FullName
$pack = $archive.Directory.Parent.FullName
New-Item -ItemType Directory -Force "$HOME\\.recorder" | Out-Null
Set-Location "$HOME\\.recorder"
if (-not (Test-Path key)) { cmd /c 'ssh-keygen -q -t ed25519 -N "" -C recorder -f key' }
$o = '${SSH}'.Split(' ')
$host_ = if ($env:RECORDER) { $env:RECORDER } else { '${name}' }
$at = "${user}@$host_"

# 1. 登录。第一次用密码，把这台电脑的钥匙放进去，以后就不用了
$said = cmd /c "ssh -n $o -o BatchMode=yes $at true 2>&1"
if ($LASTEXITCODE -ne 0) {
  if ("$said" -match 'HAS CHANGED') { cmd /c "ssh-keygen -R $host_ -f known >nul 2>nul" }
  elseif ("$said" -notmatch 'Permission denied') { Stop-Here '找不到记录仪。通电满 3 分钟了吗？电脑连的是同一个 Wi-Fi 吗？' }
  Set-Content -Encoding Ascii askpass.cmd '@echo ${password}'
  $env:SSH_ASKPASS = "$PWD\\askpass.cmd"; $env:SSH_ASKPASS_REQUIRE = 'force'; $env:DISPLAY = 'x'
  Get-Content key.pub | ssh @o -o PubkeyAuthentication=no $at '${LET_IN}'
  Remove-Item Env:SSH_ASKPASS, Env:SSH_ASKPASS_REQUIRE, Env:DISPLAY, askpass.cmd
  cmd /c "ssh -n $o -o BatchMode=yes $at true"
  if ($LASTEXITCODE -ne 0) { Stop-Here '登录不进去。换成做法二，让用户在安装工具的窗口里装。' }
}
Write-Output "\`n✓ 登录进了记录仪。正在复制程序……"

# 2. 复制
scp -q @o "$program\\run.sh" "$program\\recorder.tgz" "$($at):"
if ($LASTEXITCODE -eq 0) { ssh -n @o $at '${UNPACK}' }
if ($LASTEXITCODE -ne 0) { Stop-Here '复制的时候断了。让电脑离记录仪近一点，再运行一次。' }
Write-Output "\`n✓ 程序复制好了。正在安装，3 到 10 分钟，不要断电……"

# 3. 安装。答案里有记录仪的 Wi-Fi 密码，所以不显示那一行
$said = ssh -n @o $at "${SET_UP}"
$result = $LASTEXITCODE
$said | Where-Object { $_ -notmatch 'password:' }
if ($result -ne 0) { Stop-Here '没有装好。上面写着原因。' }

# 4. 把 Wi-Fi 的名字和密码写进安装工具旁边的文件
$wifi = [regex]::Match("$said", ' name:\\s+(\\S+)').Groups[1].Value
$word = [regex]::Match("$said", ' password:\\s+(\\S+)').Groups[1].Value
if ($wifi) {
  $note = Join-Path $pack (Get-Content -Encoding UTF8 "$program\\text\\note-name.txt" | Select-Object -First 1)
  if (-not (Test-Path $note)) { Copy-Item "$program\\text\\note-head.txt" $note }
  Add-Content -Encoding UTF8 $note @('', (Get-Date -Format yyyy-MM-dd), "名字：$wifi", "密码：$word")
  Write-Output "\`n✓ 记录仪自己的 Wi-Fi 是 $($wifi)，密码存进了：$note"
}

# 5. 开一个窗口等着。用户换好 Wi-Fi，它就自己检查，把答案存进 .recorder\\check.txt
if (Test-Path check.txt) { Remove-Item check.txt }
@'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$o = '${SSH}'.Split(' ')
Write-Host "\`n  现在让这台电脑连上 Recorder- 开头的 Wi-Fi。密码在“记录仪的 Wi-Fi.txt”里。\`n  连上以后，这里会自己检查，什么都不用按。\`n"
foreach ($i in 1..200) {
  cmd /c 'ssh-keygen -R ${own} -f known >nul 2>nul'
  cmd /c "ssh -n $o ${user}@${own} true 2>nul"
  if ($LASTEXITCODE -eq 0) {
    ssh -n @o ${user}@${own} "${CHECK}" | Tee-Object check.txt
    Write-Host "\`n  检查完了。现在换回平时的 Wi-Fi，再对智能体说：好了。"
    return
  }
  Start-Sleep 3
}
Write-Host "\`n  等了很久，没有连上。换回平时的 Wi-Fi，再对智能体说：没有连上。"
'@ | Set-Content -Encoding UTF8 wait.ps1
Start-Process explorer $pack
Start-Process powershell -WorkingDirectory "$PWD" -ArgumentList '-NoExit -NoProfile -Command Invoke-Expression (Get-Content -Raw -Encoding UTF8 wait.ps1)'
Write-Output "\`n✓ 装好了。现在请用户连上 Recorder- 开头的 Wi-Fi，等窗口里检查完，再换回来。"`
