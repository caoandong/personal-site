// Every file that somebody has to download: its name, where it is, how big it is and how to tell that it is whole.
// When a new pack comes out, only this file changes.

export const PAGE = 'https://www.antoniocao.com/writing/fisheye-head-recorder'
const FILES = '/writing/fisheye-head-recorder/files'

/** What somebody can check about a file. */
export type Download = {
  name: string
  href: string
  bytes: number
  sha256?: string
}

export const GUIDE = {
  name: '头戴记录仪-安装说明.md',
  href: '/writing/fisheye-head-recorder/guide.md',
  url: `${PAGE}/guide.md`,
}

export const PACK = {
  folder: '软件包-2026-12-27',
  name: '软件包-2026-12-27.zip',
  href: `${FILES}/software-pack-2026-12-27.zip`,
  bytes: 18_199_813,
  sha256: '68ad474b340b0a507779990d534f0f3145dd515ece40739e067c8118a9462afb',
  program: '2.0.1',
} satisfies Download & { folder: string; program: string }

export const APP = {
  name: '记录仪.apk',
  href: `${FILES}/recorder.apk`,
  url: `${PAGE}/files/recorder.apk`,
  version: '2.0.1',
}

export const SYSTEM = {
  name: 'radxa-a733_trixie_cli_r9.output_512.img.xz',
  href: 'https://github.com/radxa-build/radxa-a733/releases/download/rsdk-r9/radxa-a733_trixie_cli_r9.output_512.img.xz',
  bytes: 629_036_368,
  sha256: '2d310a3d5dc5dbe477f3e8fe071f4de23b5ac1e43587c0133b77810fba0fa329',
  /** unpacked */
  image: 'radxa-a733_trixie_cli_r9.output_512.img',
  imageBytes: 4_246_406_144,
} satisfies Download & { image: string; imageBytes: number }

const ETCHER_AT =
  'https://github.com/balena-io/etcher/releases/download/v2.1.12/'

export const ETCHER = {
  version: '2.1.12',
  win: {
    name: 'Etcher-2.1.12.Setup.exe',
    href: `${ETCHER_AT}Etcher-2.1.12.Setup.exe`,
    bytes: 273_744_536,
    sha256: '6d05593b1b08ae886ff85c4bb70db494d7c628538b18aecd54a436fcb19c078e',
  },
  macArm: {
    name: 'Etcher-2.1.12-arm64.dmg',
    href: `${ETCHER_AT}Etcher-2.1.12-arm64.dmg`,
    bytes: 201_357_364,
    sha256: '93e01f2fc970e8f6d6fd3a5eded7c3e3bf102a31514476868a9dd72113691ebf',
  },
  macIntel: {
    name: 'Etcher-2.1.12-x64.dmg',
    href: `${ETCHER_AT}Etcher-2.1.12-x64.dmg`,
    bytes: 210_903_344,
    sha256: 'f3b5c747450109a90482262349600f92196f9961f8f1554ca0112e8697caf043',
  },
} satisfies Record<string, string | Download>

export const SEVEN_ZIP = {
  name: '7z2606-x64.exe',
  href: 'https://www.7-zip.org/a/7z2606-x64.exe',
  bytes: 1_659_704,
} satisfies Download

/** The recorder's small computer, as it is found after its first start. */
export const BOARD = {
  user: 'radxa',
  password: 'radxa',
  name: 'radxa-cubie-a7z.local',
  own: '10.77.0.1',
}

export const megabytes = ({ bytes }: Download) =>
  `${Math.round(bytes / 1e6)} MB`
