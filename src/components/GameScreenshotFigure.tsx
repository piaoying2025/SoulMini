import { useEffect, useState } from 'react';
import { Eye, EyeOff, Maximize2, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import {
  resolveVisualText,
  type GameVisualAsset,
  type SchematicKind,
} from '../lib/game-media';

/**
 * Domain-crafted inline SVG gameplay schematics for secondary games (slots beyond the
 * 6 generated gameplay screenshots) and resilient fallback when an image fails to load.
 */
function GameplaySchematicSvg({
  kind = 'generic_loop',
  title,
  accent,
}: {
  kind?: SchematicKind;
  title: string;
  accent: string;
}) {
  return (
    <svg
      viewBox="0 0 480 360"
      className="w-full h-full bg-[#F8FAFC] select-none"
      role="img"
      aria-label={`${title} gameplay schematic`}
    >
      {/* Subtle archival engineering grid */}
      <defs>
        <pattern id={`grid-${kind}`} width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#E2E8F0" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="480" height="360" fill={`url(#grid-${kind})`} />

      {kind === 'backpack_td' && (
        <g>
          {/* Top defense lane */}
          <rect x="36" y="28" width="408" height="104" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
          <line x1="56" y1="80" x2="424" y2="80" stroke="#CBD5E1" strokeDasharray="6 4" />
          {[96, 176, 256].map((x, idx) => (
            <g key={x}>
              <circle cx={x} cy="80" r="18" fill={idx === 0 ? '#DCFCE7' : '#DBEAFE'} stroke={accent} strokeWidth="2" />
              <circle cx={x} cy="80" r="6" fill={accent} />
            </g>
          ))}
          {[336, 376, 408].map((x) => (
            <rect key={x} x={x - 10} y="68" width="20" height="24" rx="4" fill="#FEE2E2" stroke="#BE123C" />
          ))}
          {/* Bottom 4x4 backpack merge grid */}
          <rect x="116" y="152" width="248" height="176" rx="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const active = (r === 1 && (c === 1 || c === 2)) || (r === 2 && c === 1);
              return (
                <rect
                  key={`${r}-${c}`}
                  x={132 + c * 56}
                  y={168 + r * 38}
                  width="46"
                  height="30"
                  rx="4"
                  fill={active ? '#DCFCE7' : '#F8FAFC'}
                  stroke={active ? accent : '#CBD5E1'}
                  strokeWidth={active ? '1.8' : '1'}
                />
              );
            })
          )}
          <line x1="211" y1="221" x2="267" y2="221" stroke={accent} strokeWidth="2.5" />
          <line x1="211" y1="221" x2="211" y2="259" stroke={accent} strokeWidth="2.5" />
        </g>
      )}

      {kind === 'screw_puzzle' && (
        <g>
          {/* Top color boxes */}
          {['#1D4ED8', '#15803D', '#B45309'].map((col, idx) => (
            <rect
              key={col}
              x={86 + idx * 108}
              y="26"
              width="92"
              height="40"
              rx="6"
              fill="#FFFFFF"
              stroke={col}
              strokeWidth="2"
            />
          ))}
          {/* 5 buffer slots */}
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              cx={152 + i * 44}
              cy="94"
              r="11"
              fill={i < 3 ? '#FEF3C7' : '#FFFFFF'}
              stroke={i < 3 ? '#B45309' : '#94A3B8'}
              strokeWidth="1.5"
            />
          ))}
          {/* Layered acrylic plates */}
          <rect x="96" y="130" width="288" height="192" rx="10" fill="#FFFFFF" stroke="#CBD5E1" />
          <rect x="132" y="150" width="216" height="90" rx="8" fill="#EFF6FF" fillOpacity="0.85" stroke="#1D4ED8" strokeWidth="1.5" />
          <rect x="164" y="196" width="196" height="96" rx="8" fill="#ECFDF5" fillOpacity="0.88" stroke="#15803D" strokeWidth="1.5" />
          {[
            [154, 172, '#1D4ED8'],
            [326, 172, '#B45309'],
            [188, 222, '#15803D'],
            [334, 268, '#1D4ED8'],
          ].map(([cx, cy, col], idx) => (
            <g key={idx}>
              <circle cx={cx as number} cy={cy as number} r="10" fill={col as string} />
              <line
                x1={(cx as number) - 5}
                y1={cy as number}
                x2={(cx as number) + 5}
                y2={cy as number}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
            </g>
          ))}
        </g>
      )}

      {kind === 'coop_td' && (
        <g>
          <rect x="64" y="34" width="352" height="292" rx="14" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="96" y="66" width="288" height="228" rx="8" fill="none" stroke="#94A3B8" strokeDasharray="6 5" strokeWidth="2" />
          {/* Player 1 & Player 2 split boards */}
          <rect x="128" y="88" width="224" height="74" rx="6" fill="#EEF2FF" stroke={accent} />
          <rect x="128" y="198" width="224" height="74" rx="6" fill="#F8FAFC" stroke="#64748B" />
          <line x1="96" y1="180" x2="384" y2="180" stroke="#CBD5E1" strokeWidth="1.5" />
          {[168, 240, 312].map((x) => (
            <g key={x}>
              <circle cx={x} cy="125" r="14" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="1.5" />
              <circle cx={x} cy="235" r="14" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
            </g>
          ))}
        </g>
      )}

      {kind === 'rhythm_rogue' && (
        <g>
          {/* Dungeon tile grid */}
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={92 + c * 60}
                y={46 + r * 54}
                width="52"
                height="46"
                rx="6"
                fill={r === 1 && c === 2 ? '#FFE4E6' : '#FFFFFF'}
                stroke={r === 1 && c === 2 ? accent : '#CBD5E1'}
                strokeWidth={r === 1 && c === 2 ? '2' : '1'}
              />
            ))
          )}
          {/* Beat sync bar */}
          <rect x="52" y="252" width="376" height="54" rx="8" fill="#0F172A" />
          <line x1="240" y1="256" x2="240" y2="302" stroke="#F43F5E" strokeWidth="3" />
          {[104, 152, 198, 282, 328, 376].map((x) => (
            <rect key={x} x={x - 5} y="266" width="10" height="26" rx="3" fill="#38BDF8" />
          ))}
        </g>
      )}

      {kind === 'ink_affix' && (
        <g>
          <rect x="44" y="34" width="392" height="148" rx="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
          <rect x="68" y="60" width="210" height="12" rx="3" fill="#0F172A" />
          <rect x="68" y="86" width="320" height="8" rx="3" fill="#CBD5E1" />
          <rect x="68" y="106" width="286" height="8" rx="3" fill="#CBD5E1" />
          <rect x="68" y="128" width="160" height="10" rx="3" fill="#BE123C" fillOpacity="0.25" />
          {/* 3 Affix build cards */}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect
                x={44 + i * 136}
                y="206"
                width="120"
                height="118"
                rx="8"
                fill="#FFFFFF"
                stroke={i === 1 ? '#1D4ED8' : '#CBD5E1'}
                strokeWidth={i === 1 ? '2' : '1.2'}
              />
              <rect x={60 + i * 136} y="226" width="68" height="10" rx="3" fill={i === 1 ? '#1D4ED8' : '#334155'} />
              <rect x={60 + i * 136} y="250" width="88" height="7" rx="2" fill="#CBD5E1" />
              <rect x={60 + i * 136} y="268" width="76" height="7" rx="2" fill="#CBD5E1" />
              <rect x={60 + i * 136} y="294" width="54" height="12" rx="3" fill="#F1F5F9" />
            </g>
          ))}
        </g>
      )}

      {(kind === 'topdown_extract' || kind === 'generic_loop') && (
        <g>
          <rect x="44" y="34" width="392" height="292" rx="10" fill="#FFFFFF" stroke="#CBD5E1" />
          <circle cx="150" cy="180" r="64" fill="#DCFCE7" fillOpacity="0.45" stroke="#15803D" strokeDasharray="5 4" strokeWidth="2" />
          <circle cx="150" cy="180" r="18" fill="#15803D" fillOpacity="0.2" stroke="#15803D" strokeWidth="2" />
          <path d="M 168 180 L 296 146" stroke={accent} strokeWidth="2" strokeDasharray="5 4" />
          <rect x="296" y="122" width="52" height="48" rx="6" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
          {/* Safe-box bottom bar */}
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={140 + i * 52}
              y="268"
              width="42"
              height="38"
              rx="5"
              fill={i < 2 ? '#EFF6FF' : '#F8FAFC'}
              stroke={i < 2 ? accent : '#CBD5E1'}
              strokeWidth={i < 2 ? '1.8' : '1'}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

interface GameScreenshotThumbnailProps {
  asset: GameVisualAsset;
  className?: string;
  aspectClass?: string;
}

/**
 * Clean, zero-clutter thumbnail for Teardown Library cards and Report tables/galleries.
 */
export function GameScreenshotThumbnail({
  asset,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: GameScreenshotThumbnailProps) {
  const { locale } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);

  const showImg = Boolean(asset.imageUrl && !imgFailed);
  const altText = `${asset.gameName} — ${resolveVisualText(locale, asset.caption)}`;

  return (
    <div
      className={`relative overflow-hidden bg-slate-100 border border-slate-200/80 ${aspectClass} ${className}`}
    >
      {showImg ? (
        <img
          src={asset.imageUrl}
          alt={altText}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      ) : (
        <GameplaySchematicSvg
          kind={asset.schematicKind}
          title={asset.gameName}
          accent={asset.accentColor}
        />
      )}
    </div>
  );
}

interface GameScreenshotFigureProps {
  asset: GameVisualAsset;
  figureIndex?: number;
  onZoom?: (asset: GameVisualAsset) => void;
}

/**
 * Full editorial figure block for Teardown Reader with interactive developer callout pins,
 * toggleable annotations, editorial Fig. caption, and click-to-zoom Lightbox trigger.
 */
export function GameScreenshotFigure({
  asset,
  figureIndex = 1,
  onZoom,
}: GameScreenshotFigureProps) {
  const { locale, t } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);
  const [showPins, setShowPins] = useState(true);
  const [activePinId, setActivePinId] = useState<string | null>(
    asset.annotations[0]?.id ?? null
  );

  useEffect(() => {
    setImgFailed(false);
    setActivePinId(asset.annotations[0]?.id ?? null);
  }, [asset.key, asset.annotations]);

  const showImg = Boolean(asset.imageUrl && !imgFailed);
  const captionText = resolveVisualText(locale, asset.caption);
  const subcaptionText = resolveVisualText(locale, asset.subcaption);

  return (
    <figure className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-24">
      <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">{subcaptionText}</p>
          <h2 className="text-sm font-semibold text-[#0F172A] mt-0.5">
            {t('visualShowcaseTitle')}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {asset.annotations.length > 0 && (
            <button
              type="button"
              onClick={() => setShowPins((prev) => !prev)}
              aria-pressed={showPins}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:text-[#0F172A] hover:border-slate-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              {showPins ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {t('toggleAnnotations')}
            </button>
          )}
          {onZoom && (
            <button
              type="button"
              onClick={() => onZoom(asset)}
              aria-label={`${t('zoomImage')}: ${asset.gameName}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:text-[#1D4ED8] hover:border-[#1D4ED8]/40 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              {t('zoomImage')}
            </button>
          )}
        </div>
      </div>

      {/* Main 4:3 visual viewport with interactive developer pins */}
      <div className="relative bg-slate-100 aspect-[4/3] w-full overflow-hidden">
        {showImg ? (
          <img
            src={asset.imageUrl}
            alt={`${asset.gameName} — ${captionText}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            onClick={() => onZoom?.(asset)}
            className="w-full h-full object-cover cursor-zoom-in"
          />
        ) : (
          <div className="w-full h-full cursor-zoom-in" onClick={() => onZoom?.(asset)}>
            <GameplaySchematicSvg
              kind={asset.schematicKind}
              title={asset.gameName}
              accent={asset.accentColor}
            />
          </div>
        )}

        {showPins &&
          asset.annotations.map((pin) => {
            const isActive = activePinId === pin.id;
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => setActivePinId(pin.id)}
                onMouseEnter={() => setActivePinId(pin.id)}
                aria-label={`${pin.id}. ${resolveVisualText(locale, pin.label)}`}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full font-mono text-[11px] font-bold flex items-center justify-center transition-transform duration-150 cursor-pointer shadow-md border-2 ${
                  isActive
                    ? 'bg-[#1D4ED8] text-white border-white scale-115 z-20'
                    : 'bg-[#0F172A]/90 text-white border-white/90 hover:scale-110 z-10'
                }`}
              >
                {pin.id}
              </button>
            );
          })}
      </div>

      {/* Editorial figure caption & structured callout legend */}
      <figcaption className="px-6 py-4 space-y-4 bg-white border-t border-slate-100">
        <p className="text-xs font-editorial text-slate-600 leading-relaxed">
          <span className="font-mono font-semibold text-[#0F172A] mr-2">
            {t('figLabel', { n: `0${figureIndex}` })}
          </span>
          {captionText}
        </p>

        {asset.annotations.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
            {asset.annotations.map((pin) => {
              const isActive = activePinId === pin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => setActivePinId(pin.id)}
                  className={`text-left p-3 rounded-md border transition-colors cursor-pointer space-y-1 ${
                    isActive
                      ? 'border-[#1D4ED8]/40 bg-blue-50/40'
                      : 'border-slate-200/80 hover:border-slate-300 bg-slate-50/40'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                    <span
                      className={`font-mono text-[11px] ${
                        isActive ? 'text-[#1D4ED8]' : 'text-slate-400'
                      }`}
                    >
                      {pin.id}.
                    </span>
                    <span>{resolveVisualText(locale, pin.label)}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {resolveVisualText(locale, pin.detail)}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </figcaption>
    </figure>
  );
}

interface ScreenshotLightboxProps {
  asset: GameVisualAsset | null;
  onClose: () => void;
}

export function ScreenshotLightbox({ asset, onClose }: ScreenshotLightboxProps) {
  const { locale, t } = useI18n();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [asset?.key]);

  useEffect(() => {
    if (!asset) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [asset, onClose]);

  if (!asset) return null;

  const captionText = resolveVisualText(locale, asset.caption);
  const showImg = Boolean(asset.imageUrl && !imgFailed);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${asset.gameName} — ${t('visualShowcaseTitle')}`}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-8"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-lg max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              {resolveVisualText(locale, asset.subcaption)}
            </p>
            <h3 className="text-base font-bold text-[#0F172A]">{asset.gameName}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('closeLightbox')}
            className="p-2 rounded-md text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative bg-slate-100 aspect-[4/3] w-full overflow-hidden">
          {showImg ? (
            <img
              src={asset.imageUrl}
              alt={`${asset.gameName} — ${captionText}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <GameplaySchematicSvg
              kind={asset.schematicKind}
              title={asset.gameName}
              accent={asset.accentColor}
            />
          )}

          {asset.annotations.map((pin) => (
            <div
              key={pin.id}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full font-mono text-[11px] font-bold bg-[#1D4ED8] text-white border-2 border-white flex items-center justify-center shadow-md pointer-events-none"
            >
              {pin.id}
            </div>
          ))}
        </div>

        <div className="p-5 space-y-3">
          <p className="text-sm font-editorial text-slate-700 leading-relaxed">{captionText}</p>
          {asset.annotations.length > 0 && (
            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100">
              {asset.annotations.map((pin) => (
                <li key={pin.id} className="p-3 bg-slate-50 border border-slate-200/80 rounded-md space-y-1">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    <span className="font-mono text-[#1D4ED8] mr-1.5">{pin.id}.</span>
                    {resolveVisualText(locale, pin.label)}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {resolveVisualText(locale, pin.detail)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
