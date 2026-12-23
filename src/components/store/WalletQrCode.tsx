import { useMemo } from 'react';
import type { WalletProvider } from '../../types';

interface WalletQrCodeProps {
  provider: WalletProvider;
  amountLabel: string;
}

function isFinderModule(r: number, c: number, top: number, left: number): boolean | null {
  const dr = r - top;
  const dc = c - left;
  if (dr < -1 || dr > 7 || dc < -1 || dc > 7) return null;
  if (dr === -1 || dr === 7 || dc === -1 || dc === 7) return false;
  if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
  if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
  return false;
}

export function WalletQrCode({ provider, amountLabel }: WalletQrCodeProps) {
  const size = 21;

  const cells = useMemo(() => {
    const seedText = `KNOX:${provider}:${amountLabel}`;
    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      hash ^= seedText.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const active: { r: number; c: number }[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const f1 = isFinderModule(r, c, 0, 0);
        const f2 = isFinderModule(r, c, 0, size - 7);
        const f3 = isFinderModule(r, c, size - 7, 0);
        const finder = f1 ?? f2 ?? f3;

        if (finder !== null) {
          if (finder) active.push({ r, c });
          continue;
        }

        if (r === 6 || c === 6) {
          if ((r + c) % 2 === 0) active.push({ r, c });
          continue;
        }

        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        if ((hash >>> 3) % 10 < 5) {
          active.push({ r, c });
        }
      }
    }
    return active;
  }, [provider, amountLabel]);

  return (
    <div className="wallet-qr-card">
      <div className="wallet-qr-svg-box">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          width="116"
          height="116"
          shapeRendering="crispEdges"
          aria-label={`${provider} demo payment QR code`}
        >
          <rect width={size} height={size} fill="#ffffff" />
          {cells.map(({ r, c }) => (
            <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#16161a" />
          ))}
        </svg>
      </div>

      <div className="wallet-qr-meta">
        <div className="wallet-qr-merchant">Knox Hardware · {provider}</div>
        <div className="mono wallet-qr-amount">{amountLabel}</div>
        <p className="wallet-qr-note">
          Portfolio Demo QR — scan simulation. Enter any 6-digit reference or use
          Fill Demo Ref below.
        </p>
      </div>
    </div>
  );
}
