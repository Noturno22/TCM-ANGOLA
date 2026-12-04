'use client';

import Image from 'next/image';
import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { BOARD_SKINS, PIECE_SKINS } from '@/lib/boardSkins';
import { useAppearance } from '@/store/appearance';
import { cn } from '@/lib/utils';

export function AppearancePicker() {
  const boardSkinId = useAppearance((s) => s.boardSkinId);
  const pieceSkinId = useAppearance((s) => s.pieceSkinId);
  const ownedSkinIds = useAppearance((s) => s.ownedSkinIds);
  const setBoardSkin = useAppearance((s) => s.setBoardSkin);
  const setPieceSkin = useAppearance((s) => s.setPieceSkin);
  const owned = new Set(ownedSkinIds);

  return (
    <div className="flex flex-col gap-[16px]">
      <PickerRow label="Tabuleiro">
        {BOARD_SKINS.map((skin) => (
          <SkinCard
            key={skin.id}
            label={skin.label}
            selected={boardSkinId === skin.id}
            locked={false}
            price={skin.price}
            accessibilityLabel={`Tabuleiro ${skin.label}`}
            testID={`appearance-board-${skin.id}`}
            onClick={() => setBoardSkin(skin.id)}
          >
            <Image
              src={skin.thumbnail}
              alt=""
              fill
              sizes="92px"
              className="object-cover"
            />
          </SkinCard>
        ))}
      </PickerRow>

      <PickerRow label="Peças">
        {PIECE_SKINS.map((skin) => {
          const locked = skin.tier === 'premium' && !owned.has(skin.id);
          return (
            <SkinCard
              key={skin.id}
              label={skin.label}
              selected={pieceSkinId === skin.id}
              locked={locked}
              price={skin.price}
              accessibilityLabel={`Peças ${skin.label}${locked ? ', bloqueada. Compra na loja.' : ''}`}
              testID={`appearance-piece-${skin.id}`}
              onClick={locked ? undefined : () => setPieceSkin(skin.id)}
            >
              <div className="relative flex h-full w-full items-center justify-center gap-[4px]">
                <Image
                  src={skin.p1}
                  alt=""
                  width={30}
                  height={38}
                  className="h-[38px] w-[30px] object-contain"
                />
                <Image
                  src={skin.p2}
                  alt=""
                  width={30}
                  height={38}
                  className="h-[38px] w-[30px] object-contain"
                />
                {locked ? (
                  <span className="absolute right-[4px] top-[4px] flex h-[20px] w-[20px] items-center justify-center rounded-full bg-background/85">
                    <Lock className="h-[12px] w-[12px] text-gold" />
                  </span>
                ) : null}
              </div>
            </SkinCard>
          );
        })}
      </PickerRow>
    </div>
  );
}

function PickerRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-[8px] text-[15.75px] font-semibold text-foreground">{label}</p>
      <div
        role="radiogroup"
        aria-label={label}
        className="scrollbar-custom flex gap-[8px] overflow-x-auto pr-[4px]"
      >
        {children}
      </div>
    </div>
  );
}

function SkinCard({
  label,
  selected,
  locked,
  price,
  accessibilityLabel,
  testID,
  onClick,
  children,
}: {
  label: string;
  selected: boolean;
  locked: boolean;
  price: number;
  accessibilityLabel: string;
  testID: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={accessibilityLabel}
      data-testid={testID}
      disabled={locked}
      onClick={onClick}
      className={cn(
        'flex w-[92px] shrink-0 flex-col gap-[8px] rounded-xl border-2 p-[8px] text-left transition-opacity',
        selected
          ? 'border-gold bg-gold/10'
          : locked
            ? 'border-muted-foreground/25 bg-surface/40'
            : 'border-border bg-surface/40',
        locked ? 'opacity-55' : 'active:opacity-85',
      )}
    >
      <div className="relative h-[52px] w-full overflow-hidden rounded-[11.5px] bg-surface-2">
        {children}
      </div>
      <span
        className={cn(
          'truncate text-[13.5px] font-semibold',
          selected ? 'text-gold' : 'text-foreground',
        )}
      >
        {label}
      </span>
      {locked ? <span className="text-center text-[10px] text-gold">{`${price} KZ`}</span> : null}
    </button>
  );
}
