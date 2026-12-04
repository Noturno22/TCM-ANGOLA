'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { GLOBE_SVG } from '@/lib/rooms/globeSvg';
import { REGIONS, type RoomRegion } from '@/lib/rooms/regions';
import { cn } from '@/lib/utils';

export interface GlobeMapProps {
  onSelect: (regionId: string) => void;
  className?: string;
}

interface GlobeHover {
  region: RoomRegion;
  players: number;
  x: number;
  y: number;
}

interface GlobeMessage {
  type?: string;
  lon?: number;
  lat?: number;
  players?: number;
  x?: number;
  y?: number;
  hover?: boolean;
}

function findRegionId(lng: number, lat: number): string | null {
  let best: string | null = null;
  let bestDist = 1.5;
  for (const region of REGIONS) {
    const d = Math.max(Math.abs(region.lon - lng), Math.abs(region.lat - lat));
    if (d < bestDist) {
      bestDist = d;
      best = region.id;
    }
  }
  return best;
}

function buildGlobeHtml(svg: string): string {
  const scriptMatch = svg.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
  const scriptContent = scriptMatch
    ? scriptMatch[1].replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '')
    : '';
  const svgWithoutScript = svg.replace(/<script[^>]*>[\s\S]*?<\/script>/i, '');
  return `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent}body{display:flex;align-items:center;justify-content:center}svg{width:100%;height:100%;display:block}</style></head><body>${svgWithoutScript}<script>(function(){function post(msg){try{parent.postMessage(msg,'*')}catch(e){}}try{window.parent.postMessage=function(msg){post(msg)}}catch(e){}})();</script><script>${scriptContent}</script></body></html>`;
}

function isGlobeMessage(data: unknown): data is GlobeMessage {
  return Boolean(data) && typeof data === 'object';
}

export function GlobeMap({ onSelect, className }: GlobeMapProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const html = useMemo(() => buildGlobeHtml(GLOBE_SVG), []);
  const [hover, setHover] = useState<GlobeHover | null>(null);
  const [tipSize, setTipSize] = useState({ w: 150, h: 62 });
  const [globeSize, setGlobeSize] = useState(400);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setGlobeSize(el.clientWidth || 400);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      if (ev.source !== frameRef.current?.contentWindow) return;
      if (!isGlobeMessage(ev.data)) return;
      const data = ev.data;

      if (data.type === 'globe:hover') {
        if (
          data.hover === false ||
          typeof data.lon !== 'number' ||
          typeof data.lat !== 'number' ||
          typeof data.x !== 'number' ||
          typeof data.y !== 'number'
        ) {
          setHover(null);
          return;
        }
        const regionId = findRegionId(data.lon, data.lat);
        const region = regionId ? REGIONS.find((r) => r.id === regionId) : undefined;
        if (!region) {
          setHover(null);
          return;
        }
        setHover({
          region,
          players: typeof data.players === 'number' ? data.players : region.basePlayers,
          x: data.x,
          y: data.y,
        });
        return;
      }

      if (data.type !== 'globe:location') return;
      if (typeof data.lon !== 'number' || typeof data.lat !== 'number') return;
      setHover(null);
      const regionId = findRegionId(data.lon, data.lat);
      if (regionId) onSelect(regionId);
    }

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onSelect]);

  useEffect(() => {
    const el = tipRef.current;
    if (!hover || !el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === tipSize.w && rect.height === tipSize.h) return;
    setTipSize({ w: rect.width, h: rect.height });
  }, [hover, tipSize]);

  let tipLeft = 0;
  let tipTop = 0;
  if (hover) {
    const pad = 8;
    const tw = tipSize.w || 150;
    const th = tipSize.h || 62;
    tipLeft = hover.x + 14;
    tipTop = hover.y - th - 12;
    if (tipLeft + tw > globeSize - pad) tipLeft = hover.x - 14 - tw;
    if (tipLeft < pad) tipLeft = pad;
    if (tipLeft + tw > globeSize - pad) tipLeft = Math.max(pad, globeSize - pad - tw);
    if (tipTop < pad) tipTop = hover.y + 18;
    if (tipTop + th > globeSize - pad) tipTop = Math.max(pad, globeSize - pad - th);
  }

  return (
    <div
      ref={rootRef}
      className={cn('relative aspect-square w-full max-w-[560px] overflow-hidden bg-transparent', className)}
    >
      <iframe
        ref={frameRef}
        title="Globo interativo"
        srcDoc={html}
        sandbox="allow-scripts"
        className="block h-full w-full border-0 bg-transparent"
      />
      {hover && (
        <div
          ref={tipRef}
          style={{ left: tipLeft, top: tipTop }}
          className="pointer-events-none absolute z-10 max-w-[170px] rounded-[10px] border border-[#2DFF7E] bg-[rgba(5,12,8,0.95)] px-2.5 py-1.5"
        >
          <p className="text-[12px] font-bold text-white">{`${hover.region.flag} ${hover.region.name}`}</p>
          <p className="mt-0.5 text-[11px] text-[#2DFF7E]">{`${hover.players} jogadores online`}</p>
          <p className="mt-0.5 text-[11px] text-white/70">Toca para abrir a sala</p>
        </div>
      )}
    </div>
  );
}
