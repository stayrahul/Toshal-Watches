import { QrCode } from 'lucide-react';
import { formatNpr } from '../utils/commerce';
import { isSafeImageUrl } from '../utils/commerce';
import { WatchImage } from './WatchImage';

interface QrPaymentCardProps {
  qrImageUrl: string;
  accountName: string;
  amountDueNpr: number;
  amountLabel: string;
}

export function QrPaymentCard({
  qrImageUrl,
  accountName,
  amountDueNpr,
  amountLabel,
}: QrPaymentCardProps) {
  const hasCustomQr = isSafeImageUrl(qrImageUrl);

  return (
    <div className="p-5 rounded-xl bg-[#09090B] border border-white/[0.1] flex flex-col sm:flex-row items-center gap-5">
      <div className="w-36 h-36 rounded-xl bg-[#FAFAFA] p-2.5 shrink-0 flex items-center justify-center overflow-hidden">
        {hasCustomQr ? (
          <WatchImage
            src={qrImageUrl}
            alt="TOSHAL WATCHES eSewa Khalti Fonepay QR"
            className="w-full h-full object-contain"
          />
        ) : (
          <svg
            viewBox="0 0 120 120"
            className="w-full h-full"
            role="img"
            aria-label="Fonepay eSewa Khalti payment QR code placeholder for Toshal Watches"
          >
            <rect width="120" height="120" fill="#FAFAFA" />
            {/* Finder corners */}
            <rect x="8" y="8" width="28" height="28" fill="none" stroke="#09090B" strokeWidth="5" />
            <rect x="16" y="16" width="12" height="12" fill="#09090B" />

            <rect x="84" y="8" width="28" height="28" fill="none" stroke="#09090B" strokeWidth="5" />
            <rect x="92" y="16" width="12" height="12" fill="#09090B" />

            <rect x="8" y="84" width="28" height="28" fill="none" stroke="#09090B" strokeWidth="5" />
            <rect x="16" y="92" width="12" height="12" fill="#09090B" />

            {/* Deterministic QR matrix pattern */}
            <rect x="46" y="10" width="6" height="6" fill="#09090B" />
            <rect x="58" y="10" width="6" height="6" fill="#09090B" />
            <rect x="70" y="10" width="6" height="6" fill="#09090B" />
            <rect x="46" y="22" width="12" height="6" fill="#09090B" />
            <rect x="64" y="22" width="12" height="6" fill="#09090B" />
            <rect x="52" y="34" width="6" height="6" fill="#09090B" />
            <rect x="64" y="34" width="12" height="6" fill="#09090B" />
            <rect x="10" y="46" width="12" height="6" fill="#09090B" />
            <rect x="28" y="46" width="6" height="6" fill="#09090B" />
            <rect x="40" y="46" width="6" height="12" fill="#09090B" />
            <rect x="52" y="46" width="16" height="16" rx="2" fill="#D4AF37" />
            <rect x="74" y="46" width="6" height="12" fill="#09090B" />
            <rect x="86" y="46" width="12" height="6" fill="#09090B" />
            <rect x="104" y="46" width="6" height="12" fill="#09090B" />
            <rect x="10" y="58" width="6" height="12" fill="#09090B" />
            <rect x="22" y="64" width="12" height="6" fill="#09090B" />
            <rect x="46" y="68" width="12" height="6" fill="#09090B" />
            <rect x="64" y="68" width="6" height="12" fill="#09090B" />
            <rect x="76" y="64" width="18" height="6" fill="#09090B" />
            <rect x="98" y="68" width="12" height="6" fill="#09090B" />
            <rect x="46" y="84" width="6" height="12" fill="#09090B" />
            <rect x="58" y="84" width="12" height="6" fill="#09090B" />
            <rect x="76" y="80" width="6" height="18" fill="#09090B" />
            <rect x="88" y="86" width="12" height="12" fill="#09090B" />
            <rect x="104" y="86" width="6" height="24" fill="#09090B" />
            <rect x="46" y="102" width="24" height="6" fill="#09090B" />
            <rect x="76" y="104" width="18" height="6" fill="#09090B" />
          </svg>
        )}
      </div>

      <div className="space-y-2 text-center sm:text-left">
        <p className="text-xs font-semibold text-[#D4AF37] inline-flex items-center gap-1.5">
          <QrCode className="w-3.5 h-3.5" />
          <span>eSewa · Khalti · Fonepay QR</span>
        </p>
        <p className="text-sm font-medium text-[#FAFAFA]">{accountName}</p>
        <p className="text-xs text-[#A1A1AA] leading-relaxed">
          Scan using Fonepay, eSewa, or Khalti mobile banking and enter your transaction reference ID
          below.
        </p>
        <p className="text-sm font-semibold text-[#FAFAFA] tabular-nums pt-1">
          {amountLabel}: <span className="text-[#D4AF37]">{formatNpr(amountDueNpr)}</span>
        </p>
      </div>
    </div>
  );
}
