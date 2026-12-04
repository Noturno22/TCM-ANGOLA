'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_BOARD_SKIN_ID,
  DEFAULT_PIECE_SKIN_ID,
  FREE_SKIN_IDS,
  type BoardSkinId,
  type PieceSkinId,
  type SkinId,
} from '@/lib/boardSkins';

export interface AppearanceState {
  boardSkinId: BoardSkinId;
  pieceSkinId: PieceSkinId;
  ownedSkinIds: SkinId[];
  setBoardSkin: (id: BoardSkinId) => void;
  setPieceSkin: (id: PieceSkinId) => void;
  ownSkin: (id: SkinId) => void;
}

const LEGACY_PIECE_IDS: Record<string, PieceSkinId> = {
  classic2: 'classic1',
  classic3: 'classic1',
  egyptian: 'egypt-falcon',
};

function isPieceSkinId(value: unknown): value is PieceSkinId {
  if (typeof value !== 'string') return false;
  if (LEGACY_PIECE_IDS[value]) return true;
  return (
    value === 'classic1' ||
    value === 'chess' ||
    value === 'warriors' ||
    value === 'nature' ||
    value === 'royalty' ||
    value === 'egypt-falcon' ||
    value === 'egypt-pharaoh' ||
    value === 'egypt-cat' ||
    value === 'egypt-scarab'
  );
}

function isBoardSkinId(value: unknown): value is BoardSkinId {
  return value === 'classic' || value === 'egyptian' || value === 'arena';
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
        owned.add(pieceSkinId);
        owned.add(boardSkinId);

        return {
          boardSkinId,
          pieceSkinId,
          ownedSkinIds: [...owned],
        } as AppearanceState;
      },
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
