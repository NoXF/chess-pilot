import type { Opening, OpeningLine, Trap } from './types.js';

const line = (name: string, moves: string, idea: string): OpeningLine => ({
  name,
  moves: moves.split(' '),
  idea,
});
export const openings: Opening[] = [
  {
    id: 'italian',
    name: '意大利开局',
    en: 'Italian Game',
    eco: 'C50–C54',
    side: 'w',
    icon: '♗',
    level: '入门',
    description: '快速出子，瞄准 f7，在开放局面中建立主动权。',
    plan: '把王翼子力快速投入战斗，及时易位。c3 为 d4 争夺中心做准备；不要为了攻击 f7 而忽略王的安全。',
    lines: [
      line(
        '慢意大利 · 主线',
        'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',
        '先稳固中心，再通过 Re1、Nbd2 和 d4 寻找突破。',
      ),
      line(
        '意大利 · 中心进攻',
        'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Nc3',
        '用 c3 和 d4 建立强中心，注意将军带来的发展节奏。',
      ),
      line(
        '双马防御 · 稳健体系',
        'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5 O-O d6 c3 O-O',
        '先保护 e4 兵，完成易位，再选择中心突破。',
      ),
    ],
  },
  {
    id: 'spanish',
    name: '西班牙开局',
    en: 'Ruy Lopez',
    eco: 'C60–C99',
    side: 'w',
    icon: '♘',
    level: '进阶',
    description: '牵制中心的守卫，在持久的子力协调中积累优势。',
    plan: 'Bb5 向保护 e5 兵的马施压。先发展和易位，再用 c3、d4 建立中心；不要误以为能立即赢得 e5 兵。',
    lines: [
      line(
        '莫菲防御 · 封闭体系',
        'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O',
        'Re1 保护 e4，保留浅色格象，准备 d4。',
      ),
      line(
        '柏林防御 · d3 体系',
        'e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Bc5 c3 O-O O-O d6',
        '用 d3 保住中心，避免进入早期兑后的柏林残局。',
      ),
      line(
        '兑换变例',
        'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O',
        '破坏黑方兵形，但黑方获得双象；不能只看叠兵。',
      ),
    ],
  },
  {
    id: 'caro',
    name: '卡罗康防御',
    en: 'Caro–Kann Defense',
    eco: 'B10–B19',
    side: 'b',
    icon: '♟',
    level: '入门',
    description: '坚实的兵形，清晰的计划，让浅色格象先走出兵链。',
    plan: 'c6 支持 d5。先解决浅色格象的发展，再走 e6；用 c5 或 e5 挑战白方中心。',
    lines: [
      line(
        '古典变例',
        'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7',
        '及时发展浅色格象，并为它留好退路。',
      ),
      line(
        '推进变例',
        'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 O-O Nc6',
        '象先出兵链，再用 c5 攻击 d4 的中心根基。',
      ),
      line(
        '兑换变例',
        'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4',
        '自然发展子力，注意 e 线以及白方王翼的活动空间。',
      ),
    ],
  },
  {
    id: 'slav',
    name: '斯拉夫防御',
    en: 'Slav Defense',
    eco: 'D10–D19',
    side: 'b',
    icon: '♜',
    level: '进阶',
    description: '守住 d5 支点，兼顾稳固中心与浅色格象的发展。',
    plan: '用 c6 支持 d5，保留浅色格象的出路。吃 c4 后要计算白方 e4 中心推进，不要盲目保兵。',
    lines: [
      line(
        '斯拉夫 · 主线',
        'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O',
        '白方 a4 阻止 b5 保兵；黑方利用时机发展浅色格象。',
      ),
      line(
        '兑换变例',
        'd4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Nf3 Nc6 Bf4 Bf5',
        '对称兵形中，主动发展和控制 c 线仍然重要。',
      ),
      line(
        '半斯拉夫体系',
        'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5',
        '暂时封闭浅色格象，换取坚实中心与后翼扩张。',
      ),
    ],
  },
  {
    id: 'sicilian',
    name: '西西里防御',
    en: 'Sicilian Defense',
    eco: 'B20–B99',
    side: 'b',
    icon: '♞',
    level: '进阶',
    description: '以不对称中心争取反击，沿半开放 c 线展开战斗。',
    plan: '用 c 兵交换白方 d 兵，创造不对称结构。重视 d5 格和王的安全，发展不足时不要急着进攻。',
    lines: [
      line(
        '纳道尔夫变例',
        'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6',
        'a6 控制 b5；e5 赢得空间，但留下 d5 弱格。',
      ),
      line(
        '龙式变例',
        'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O',
        '王翼象占据长斜线；注意白方异向易位后的王翼进攻。',
      ),
      line(
        '阿拉平变例',
        'e4 c5 c3 d5 exd5 Qxd5 d4 Nf6 Nf3 e6',
        '白方准备 d4；黑方立即反击中心，而非机械照搬开放西西里。',
      ),
    ],
  },
];
export const traps: Trap[] = [
  {
    id: 'blackburne',
    opening: 'italian',
    name: '布莱克本先令陷阱',
    side: 'w',
    setup: 'e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5 Qg5'.split(' '),
    bad: 'Nxf7',
    safe: 'Bxf7+',
    punish: 'Qxg2 Rf1 Qxe4+ Be2 Nf3#'.split(' '),
    text: 'Nxf7 看似捉双车，却让黑后侵入 g2。若白方继续 Rf1、Be2，会遭遇 Nf3 将杀。这是典型诱饵续着，不代表白方只能这样应对。先用 Bxf7+ 将军争取节奏。',
  },
  {
    id: 'caro-mate',
    opening: 'caro',
    name: '卡罗康 · d6 将杀陷阱',
    side: 'b',
    setup: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Qe2'.split(' '),
    bad: 'Ngf6',
    safe: 'e6',
    punish: ['Nd6#'],
    text: 'Ngf6 后，白马跳到 d6 将军，同时打开白后 e2 对 e 兵的牵制。Nd6# 是闷杀：e7 兵不能吃马，王也无路可走。先走 e6，打开王的逃生空间。',
  },
];
export function explain(san: string, opening: Opening): string {
  if (san === 'O-O') return '王车易位：把王移到较安全的王翼，同时让车靠近中心。';
  if (san.includes('x'))
    return '这是本变化中的兑子次序。交换后注意开放线路、中心兵形和双方出子速度。';
  if (/^[NB]/.test(san))
    return '发展轻子，增加对中心的控制；同时检查它是否防守着关键格或兵。';
  return opening.plan;
}
