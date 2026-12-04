export type BoardSkinId = 'classic' | 'egyptian' | 'arena';
export type PieceSkinId =
  | 'classic1'
  | 'chess'
  | 'warriors'
  | 'nature'
  | 'royalty'
  | 'egypt-falcon'
  | 'egypt-pharaoh'
  | 'egypt-cat'
  | 'egypt-scarab';

export type SkinTier = 'free' | 'premium';

export interface BoardSkin {
  id: BoardSkinId;
  label: string;
  tier: SkinTier;
  price: number;
  description?: string;
  source: string;
  thumbnail: string;
  width: number;
  height: number;
  rowFy: readonly [number, number, number];
  colFx: readonly [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ];
  pieceWidthFrac: number;
  pieceBaseDy: number;
}

export interface PieceSkin {
  id: PieceSkinId;
  label: string;
  tier: SkinTier;
  price: number;
  description?: string;
  p1: string;
  p2: string;
  aspect: Record<'P1' | 'P2', number>;
}

export const BOARD_SKINS: readonly BoardSkin[] = [
  {
    id: 'classic',
    label: 'Clássico',
    tier: 'free',
    price: 0,
    description: 'O tabuleiro original do Tira o Cocó do Meio.',
    source: '/images/table/Tabuleiro.png',
    thumbnail: '/images/table/Tabuleiro-thumb.png',
    width: 1520,
    height: 1034,
    rowFy: [0.122, 0.361, 0.638],
    colFx: [
      [0.301, 0.501, 0.703],
      [0.276, 0.501, 0.731],
      [0.247, 0.501, 0.764],
    ],
    pieceWidthFrac: 0.095,
    pieceBaseDy: 0.07,
  },
  {
    id: 'egyptian',
    label: 'Egípcio',
    tier: 'free',
    price: 0,
    description: 'Pedra esculpida e hieróglifos dourados.',
    source: '/images/table/Egyptian.png',
    thumbnail: '/images/table/Egyptian-thumb.png',
    width: 1600,
    height: 1025,
    rowFy: [0.092, 0.445, 0.713],
    colFx: [
      [0.285, 0.496, 0.71],
      [0.254, 0.497, 0.747],
      [0.239, 0.499, 0.761],
    ],
    pieceWidthFrac: 0.1,
    pieceBaseDy: 0.06,
  },
  {
    id: 'arena',
    label: 'Arena',
    tier: 'free',
    price: 0,
    description: 'A arena neon dos grandes duelos.',
    source: '/images/table/Arena.png',
    thumbnail: '/images/table/Arena-thumb.png',
    width: 1600,
    height: 1030,
    rowFy: [0.146, 0.43, 0.72],
    colFx: [
      [0.3, 0.5, 0.701],
      [0.237, 0.505, 0.767],
      [0.24, 0.5, 0.76],
    ],
    pieceWidthFrac: 0.1,
    pieceBaseDy: 0.06,
  },
];

export const PIECE_SKINS: readonly PieceSkin[] = [
  {
    id: 'classic1',
    label: 'Clássicas',
    tier: 'free',
    price: 0,
    description: 'Neon verde contra neon vermelho. Sempre disponível.',
    p1: '/images/p/free/p2v.png',
    p2: '/images/p/free/p1r.png',
    aspect: { P1: 985 / 759, P2: 991 / 730 },
  },
  {
    id: 'chess',
    label: 'Xadrez Neon',
    tier: 'premium',
    price: 800,
    description: 'O cavaleiro de cristal contra o peão vermelho.',
    p1: '/images/p/premium/pcavalo.png',
    p2: '/images/p/premium/ppi.png',
    aspect: { P1: 975 / 678, P2: 985 / 1033 },
  },
  {
    id: 'warriors',
    label: 'Guerreiros',
    tier: 'premium',
    price: 1200,
    description: 'O cubo holográfico contra o samurai de laca vermelha.',
    p1: '/images/p/premium/pglobo.png',
    p2: '/images/p/premium/psamurai.png',
    aspect: { P1: 883 / 1016, P2: 1011 / 972 },
  },
  {
    id: 'nature',
    label: 'Natureza',
    tier: 'premium',
    price: 1000,
    description: 'Loureiro dourado contra o tronco vivo.',
    p1: '/images/p/premium/pflor.png',
    p2: '/images/p/premium/parvore.png',
    aspect: { P1: 931 / 1001, P2: 942 / 786 },
  },
  {
    id: 'royalty',
    label: 'Realeza',
    tier: 'premium',
    price: 1600,
    description: 'A coluna de mármore contra a coroa de veludo vermelho.',
    p1: '/images/p/premium/pt.png',
    p2: '/images/p/premium/prei.png',
    aspect: { P1: 934 / 961, P2: 955 / 1006 },
  },
  {
    id: 'egypt-falcon',
    label: 'Falcão de Hórus',
    tier: 'premium',
    price: 900,
    description: 'O clássico par egípcio: falcão contra ankh.',
    p1: '/images/p/premium/egt/peg.png',
    p2: '/images/p/premium/egt/per.png',
    aspect: { P1: 1007 / 722, P2: 1032 / 718 },
  },
  {
    id: 'egypt-pharaoh',
    label: 'Faraó',
    tier: 'premium',
    price: 1100,
    description: 'O busto dourado contra a pirâmide negra.',
    p1: '/images/p/premium/egt/peeg.png',
    p2: '/images/p/premium/egt/pepi.png',
    aspect: { P1: 831 / 764, P2: 861 / 881 },
  },
  {
    id: 'egypt-cat',
    label: 'Bastet',
    tier: 'premium',
    price: 1300,
    description: 'O colar reluzente contra a gata negra.',
    p1: '/images/p/premium/egt/peefs.png',
    p2: '/images/p/premium/egt/peef.png',
    aspect: { P1: 785 / 741, P2: 973 / 789 },
  },
  {
    id: 'egypt-scarab',
    label: 'Escaravelho',
    tier: 'premium',
    price: 1500,
    description: 'O olho de Hórus contra o escaravelho alado.',
    p1: '/images/p/premium/egt/pee.png',
    p2: '/images/p/premium/egt/pees.png',
    aspect: { P1: 863 / 706, P2: 763 / 704 },
  },
];

export const DEFAULT_BOARD_SKIN_ID: BoardSkinId = 'classic';
export const DEFAULT_PIECE_SKIN_ID: PieceSkinId = 'classic1';

export const FREE_BOARD_SKIN_IDS: readonly BoardSkinId[] = BOARD_SKINS.filter(
  (skin) => skin.tier === 'free',
).map((skin) => skin.id);
export const FREE_PIECE_SKIN_IDS: readonly PieceSkinId[] = PIECE_SKINS.filter(
  (skin) => skin.tier === 'free',
).map((skin) => skin.id);

export type SkinId = BoardSkinId | PieceSkinId;

export const FREE_SKIN_IDS: readonly SkinId[] = [
  ...FREE_BOARD_SKIN_IDS,
  ...FREE_PIECE_SKIN_IDS,
];

export function getBoardSkin(id: BoardSkinId): BoardSkin {
  return BOARD_SKINS.find((skin) => skin.id === id) ?? BOARD_SKINS[0];
}

export function getPieceSkin(id: PieceSkinId): PieceSkin {
  return PIECE_SKINS.find((skin) => skin.id === id) ?? PIECE_SKINS[0];
}
