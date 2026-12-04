/**
 * Catálogo dos temas visuais do tabuleiro (assets locais).
 *
 * Dados puros: o Board usa estes valores para desenhar o fundo, as casas e as
 * peças; o ecrã da loja usa as mesmas listas para comprar/equipar. Nenhuma
 * regra do jogo vive aqui — apenas geometria, imagens e preços em KZ.
 */
import type { ImageSourcePropType } from 'react-native';
import type { PlayerId } from '@tira/engine';

export type BoardSkinId =
  | 'classic'
  | 'egyptian'
  | 'arena'
  | 'ornate-map'
  | 'medieval-castle'
  | 'cosmic-crystal'
  | 'enchanted-garden'
  | 'dragon-arena'
  | 'golden-treasure'
  | 'icy-crystal'
  | 'marble-laurel'
  | 'skyway-arena';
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
  /** Preço em KZ. 0 nos temas gratuitos. */
  price: number;
  description?: string;
  source: ImageSourcePropType;
  /** Miniatura (~320 px de largura) para os seletores — evita decodificar o PNG completo. */
  thumbnail: ImageSourcePropType;
  /** Dimensões nativas do PNG — definem a proporção do tabuleiro. */
  width: number;
  height: number;
  /** Frações da altura das três linhas horizontais (interseções das casas). */
  rowFy: readonly [number, number, number];
  /** Frações da largura das três colunas, por linha (perspetiva). */
  colFx: readonly [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ];
  /** Largura da peça como fração da largura do tabuleiro. */
  pieceWidthFrac: number;
  /** Distância da linha até à base da peça, como fração da altura. */
  pieceBaseDy: number;
}

export interface PieceSkin {
  id: PieceSkinId;
  label: string;
  tier: SkinTier;
  /** Preço em KZ. 0 nas peças gratuitas. */
  price: number;
  description?: string;
  p1: ImageSourcePropType;
  p2: ImageSourcePropType;
  /** altura/largura de cada PNG (para ancorar a base na casa). */
  aspect: Record<PlayerId, number>;
}

export const BOARD_SKINS: readonly BoardSkin[] = [
  {
    id: 'classic',
    label: 'Clássico',
    tier: 'free',
    price: 0,
    description: 'O tabuleiro original do Tira o Cocó do Meio.',
    source: require('@/assets/images/table/Tabuleiro.png'),
    thumbnail: require('@/assets/images/table/Tabuleiro-thumb.png'),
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
    source: require('@/assets/images/table/Egyptian.png'),
    thumbnail: require('@/assets/images/table/Egyptian-thumb.png'),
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
    source: require('@/assets/images/table/Arena.png'),
    thumbnail: require('@/assets/images/table/Arena-thumb.png'),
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
  // --- Coleções premium ---------------------------------------------------
  // Geometria inicial reutiliza a calibração do "classic" como baseline;
  // afinar ROW_FY/COL_FX visualmente por tabuleiro numa verificação em ecrã.
  {
    id: 'ornate-map',
    label: 'Mapa Dourado',
    tier: 'premium',
    price: 1200,
    description: 'Um mapa de fantasia ornamentado a ouro.',
    source: require('@/assets/images/table/Ornate Golden Fantasy Map Board.png'),
    thumbnail: require('@/assets/images/table/Ornate Golden Fantasy Map Board-thumb.png'),
    width: 1589,
    height: 990,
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
    id: 'medieval-castle',
    label: 'Castelo Medieval',
    tier: 'premium',
    price: 1400,
    description: 'A arena iluminada de um castelo medieval.',
    source: require('@/assets/images/table/premium/Arena de Castelo Medieval Luminosa.png'),
    thumbnail: require('@/assets/images/table/premium/Arena de Castelo Medieval Luminosa-thumb.png'),
    width: 1573,
    height: 1000,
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
    id: 'cosmic-crystal',
    label: 'Cristal Cósmico',
    tier: 'premium',
    price: 1600,
    description: 'Cromo cósmico e cristal reluzente.',
    source: require('@/assets/images/table/premium/Cosmic Chrome Crystal Emblem.png'),
    thumbnail: require('@/assets/images/table/premium/Cosmic Chrome Crystal Emblem-thumb.png'),
    width: 1645,
    height: 956,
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
    id: 'enchanted-garden',
    label: 'Jardim Encantado',
    tier: 'premium',
    price: 1300,
    description: 'Um jardim encantado em flor.',
    source: require('@/assets/images/table/premium/Enchanted Garden Game Frame.png'),
    thumbnail: require('@/assets/images/table/premium/Enchanted Garden Game Frame-thumb.png'),
    width: 1606,
    height: 979,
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
    id: 'dragon-arena',
    label: 'Arena do Dragão',
    tier: 'premium',
    price: 1800,
    description: 'Fogo e gelo guardados por um dragão.',
    source: require('@/assets/images/table/premium/Fire and Ice Dragon Arena Board.png'),
    thumbnail: require('@/assets/images/table/premium/Fire and Ice Dragon Arena Board-thumb.png'),
    width: 1592,
    height: 988,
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
    id: 'golden-treasure',
    label: 'Tesouro Dourado',
    tier: 'premium',
    price: 1500,
    description: 'Um tesouro em explosão de estrelas douradas.',
    source: require('@/assets/images/table/premium/Golden Starburst Treasure Emblem.png'),
    thumbnail: require('@/assets/images/table/premium/Golden Starburst Treasure Emblem-thumb.png'),
    width: 1630,
    height: 965,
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
    id: 'icy-crystal',
    label: 'Arena de Gelo',
    tier: 'premium',
    price: 1100,
    description: 'Cristais de gelo numa arena gélida.',
    source: require('@/assets/images/table/premium/Icy Crystal Arena Board.png'),
    thumbnail: require('@/assets/images/table/premium/Icy Crystal Arena Board-thumb.png'),
    width: 1579,
    height: 996,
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
    id: 'marble-laurel',
    label: 'Louro de Mármore',
    tier: 'premium',
    price: 1700,
    description: 'Mármore e ouro com um louro radiante.',
    source: require('@/assets/images/table/premium/Marble and Gold Radiant Laurel Emblem.png'),
    thumbnail: require('@/assets/images/table/premium/Marble and Gold Radiant Laurel Emblem-thumb.png'),
    width: 1535,
    height: 1024,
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
    id: 'skyway-arena',
    label: 'Arena Celeste',
    tier: 'premium',
    price: 1900,
    description: 'Uma arena entre as estrelas do céu.',
    source: require('@/assets/images/table/premium/Skyway Starboard Arena.png'),
    thumbnail: require('@/assets/images/table/premium/Skyway Starboard Arena-thumb.png'),
    width: 1632,
    height: 964,
    rowFy: [0.122, 0.361, 0.638],
    colFx: [
      [0.301, 0.501, 0.703],
      [0.276, 0.501, 0.731],
      [0.247, 0.501, 0.764],
    ],
    pieceWidthFrac: 0.095,
    pieceBaseDy: 0.07,
  },
];

export const PIECE_SKINS: readonly PieceSkin[] = [
  {
    id: 'classic1',
    label: 'Clássicas',
    tier: 'free',
    price: 0,
    description: 'Neon verde contra neon vermelho. Sempre disponível.',
    p1: require('@/assets/images/p/free/p2v.png'),
    p2: require('@/assets/images/p/free/p1r.png'),
    aspect: { P1: 985 / 759, P2: 991 / 730 },
  },
  {
    id: 'chess',
    label: 'Xadrez Neon',
    tier: 'premium',
    price: 800,
    description: 'O cavaleiro de cristal contra o peão vermelho.',
    p1: require('@/assets/images/p/premium/pcavalo.png'),
    p2: require('@/assets/images/p/premium/ppi.png'),
    aspect: { P1: 975 / 678, P2: 985 / 1033 },
  },
  {
    id: 'warriors',
    label: 'Guerreiros',
    tier: 'premium',
    price: 1200,
    description: 'O cubo holográfico contra o samurai de laca vermelha.',
    p1: require('@/assets/images/p/premium/pglobo.png'),
    p2: require('@/assets/images/p/premium/psamurai.png'),
    aspect: { P1: 883 / 1016, P2: 1011 / 972 },
  },
  {
    id: 'nature',
    label: 'Natureza',
    tier: 'premium',
    price: 1000,
    description: 'Loureiro dourado contra o tronco vivo.',
    p1: require('@/assets/images/p/premium/pflor.png'),
    p2: require('@/assets/images/p/premium/parvore.png'),
    aspect: { P1: 931 / 1001, P2: 942 / 786 },
  },
  {
    id: 'royalty',
    label: 'Realeza',
    tier: 'premium',
    price: 1600,
    description: 'A coluna de mármore contra a coroa de veludo vermelho.',
    p1: require('@/assets/images/p/premium/pt.png'),
    p2: require('@/assets/images/p/premium/prei.png'),
    aspect: { P1: 934 / 961, P2: 955 / 1006 },
  },
  {
    id: 'egypt-falcon',
    label: 'Falcão de Hórus',
    tier: 'premium',
    price: 900,
    description: 'O clássico par egípcio: falcão contra ankh.',
    p1: require('@/assets/images/p/premium/egt/peg.png'),
    p2: require('@/assets/images/p/premium/egt/per.png'),
    aspect: { P1: 1007 / 722, P2: 1032 / 718 },
  },
  {
    id: 'egypt-pharaoh',
    label: 'Faraó',
    tier: 'premium',
    price: 1100,
    description: 'O busto dourado contra a pirâmide negra.',
    p1: require('@/assets/images/p/premium/egt/peeg.png'),
    p2: require('@/assets/images/p/premium/egt/pepi.png'),
    aspect: { P1: 831 / 764, P2: 861 / 881 },
  },
  {
    id: 'egypt-cat',
    label: 'Bastet',
    tier: 'premium',
    price: 1300,
    description: 'O colar reluzente contra a gata negra.',
    p1: require('@/assets/images/p/premium/egt/peefs.png'),
    p2: require('@/assets/images/p/premium/egt/peef.png'),
    aspect: { P1: 785 / 741, P2: 973 / 789 },
  },
  {
    id: 'egypt-scarab',
    label: 'Escaravelho',
    tier: 'premium',
    price: 1500,
    description: 'O olho de Hórus contra o escaravelho alado.',
    p1: require('@/assets/images/p/premium/egt/pee.png'),
    p2: require('@/assets/images/p/premium/egt/pees.png'),
    aspect: { P1: 863 / 706, P2: 763 / 704 },
  },
];

export const DEFAULT_BOARD_SKIN_ID: BoardSkinId = 'classic';
export const DEFAULT_PIECE_SKIN_ID: PieceSkinId = 'classic1';

/** Ids sempre possuídos, mesmo em instalações novas. */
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
