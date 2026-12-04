/**
 * Preferência visual da partida — tabuleiro e peças escolhidos antes de jogar.
 * Persistida em AsyncStorage para a escolha sobreviver ao reinício do app.
 *
 * A posse das peles premium também vive aqui: a loja chama `ownSkin` depois
 * de debitar KZ da carteira (`useProfile.spendCoins`). Este store nunca mexe
 * na economia — apenas guarda o que o jogador já desbloqueou e equipou.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  BOARD_SKINS,
  DEFAULT_BOARD_SKIN_ID,
  DEFAULT_PIECE_SKIN_ID,
  FREE_SKIN_IDS,
  type BoardSkinId,
  type PieceSkinId,
  type SkinId,
} from '@/lib/boardSkins';
import { createAsyncStorage } from '@/lib/storage';

export interface AppearanceState {
  boardSkinId: BoardSkinId;
  pieceSkinId: PieceSkinId;
  ownedSkinIds: SkinId[];
  setBoardSkin: (id: BoardSkinId) => void;
  setPieceSkin: (id: PieceSkinId) => void;
  ownSkin: (id: SkinId) => void;
}

/** Ids antigos que deixaram de existir depois da reorganização da pasta p/. */
const LEGACY_PIECE_IDS: Record<string, PieceSkinId> = {
  classic2: 'classic1',
  classic3: 'classic1',
  egyptian: 'egypt-falcon',
};

function isPieceSkinId(value: unknown): value is PieceSkinId {
  if (typeof value !== 'string') return false;
  if (LEGACY_PIECE_IDS[value]) return true;
  return value === 'classic1' ||
    value === 'chess' ||
    value === 'warriors' ||
    value === 'nature' ||
    value === 'royalty' ||
    value === 'egypt-falcon' ||
    value === 'egypt-pharaoh' ||
    value === 'egypt-cat' ||
    value === 'egypt-scarab';
}

function isBoardSkinId(value: unknown): value is BoardSkinId {
  return typeof value === 'string' && BOARD_SKINS.some((skin) => skin.id === value);
}

function normalizePieceId(value: unknown): PieceSkinId {
  if (typeof value !== 'string') return DEFAULT_PIECE_SKIN_ID;
  return LEGACY_PIECE_IDS[value] ?? (isPieceSkinId(value) ? value : DEFAULT_PIECE_SKIN_ID);
}

export const useAppearance = create<AppearanceState>()(
  persist(
    (set) => ({
      boardSkinId: DEFAULT_BOARD_SKIN_ID,
      pieceSkinId: DEFAULT_PIECE_SKIN_ID,
      ownedSkinIds: [...FREE_SKIN_IDS],
      setBoardSkin: (boardSkinId) => set({ boardSkinId }),
      setPieceSkin: (pieceSkinId) => set({ pieceSkinId }),
      ownSkin: (id) =>
        set((s) =>
          s.ownedSkinIds.includes(id) ? s : { ownedSkinIds: [...s.ownedSkinIds, id] },
        ),
    }),
    {
      name: 'tira:appearance',
      version: 2,
      // v0/v1 → v2: catálogo passou a usar as pastas free/ e premium/.
      migrate: (persisted) => {
        const s = (persisted ?? {}) as Partial<AppearanceState> & {
          ownedCosmetics?: unknown;
        };
        const boardSkinId = isBoardSkinId(s.boardSkinId)
          ? s.boardSkinId
          : DEFAULT_BOARD_SKIN_ID;
        const pieceSkinId = normalizePieceId(s.pieceSkinId);

        const previousOwned = Array.isArray(s.ownedSkinIds)
          ? s.ownedSkinIds
          : Array.isArray(s.ownedCosmetics)
            ? s.ownedCosmetics
            : [];
        const owned = new Set<SkinId>(FREE_SKIN_IDS);
        for (const id of previousOwned) {
          if (isBoardSkinId(id)) owned.add(id);
          else if (isPieceSkinId(id)) owned.add(normalizePieceId(id));
        }
        // A peça equipada passa a ser sempre possuída (evita estado inconsistente).
        owned.add(pieceSkinId);
        owned.add(boardSkinId);

        // Só os dados são persistidos; as ações vêm do initializer do store.
        return {
          boardSkinId,
          pieceSkinId,
          ownedSkinIds: [...owned],
        } as AppearanceState;
      },
      storage: createAsyncStorage<AppearanceState>(),
    },
  ),
);
