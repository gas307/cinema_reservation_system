import { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { downloadQrAsPng } from '../../utils/qr-download';

interface QrCodeDownloadProps {
  qrCodeData: string;
  ticketId: string;
}

export default function QrCodeDownload({ qrCodeData, ticketId }: QrCodeDownloadProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!containerRef.current) return;
    await downloadQrAsPng(containerRef.current, `ticket-${ticketId}.png`);
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={containerRef} className="bg-white p-2 rounded">
        <QRCodeSVG value={qrCodeData} size={120} />
      </div>
      <button
        type="button"
        onClick={handleDownload}
        className="text-xs px-3 py-1 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 transition-colors"
      >
        Download QR
      </button>
    </div>
  );
}
