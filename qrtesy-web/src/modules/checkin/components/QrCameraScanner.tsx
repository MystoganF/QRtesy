import { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { AlertCircle, Camera, CameraOff, Loader2 } from 'lucide-react';

interface QrCameraScannerProps {
  onScan: (decodedText: string) => void;
  disabled?: boolean;
}

const SCAN_COOLDOWN_MS = 2200;

export function QrCameraScanner({ onScan, disabled = false }: QrCameraScannerProps) {
  const rawId = useId();
  const readerElementId = `qr-reader-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [cameraActive, setCameraActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const lastScanRef = useRef<{ value: string; timestamp: number }>({
    value: '',
    timestamp: 0,
  });

  useEffect(() => {
    if (!cameraActive) {
      return;
    }

    let cancelled = false;
    const scanner = new Html5Qrcode(readerElementId);

    const startScanner = async () => {
      setStarting(true);
      setCameraError(null);

      try {
        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
            aspectRatio: 1.333,
          },
          (decodedText) => {
            if (disabledRef.current) {
              return;
            }

            const cleaned = decodedText.trim();
            if (!cleaned) {
              return;
            }

            const now = Date.now();
            const isDuplicateWithinCooldown =
              lastScanRef.current.value === cleaned &&
              now - lastScanRef.current.timestamp < SCAN_COOLDOWN_MS;

            if (isDuplicateWithinCooldown) {
              return;
            }

            lastScanRef.current = { value: cleaned, timestamp: now };
            onScanRef.current(cleaned);
          },
          () => {
            // Ignore frame-by-frame decode misses while scanning
          },
        );

        if (!cancelled) {
          setStarting(false);
        }
      } catch (err) {
        if (!cancelled) {
          setStarting(false);
          setCameraActive(false);
          const message =
            err instanceof Error && err.message
              ? err.message
              : 'Unable to access camera. Check browser permissions or enter the ticket code manually.';
          setCameraError(message);
        }
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      const stopAndClear = async () => {
        try {
          if (scanner.isScanning) {
            await scanner.stop();
          }
          scanner.clear();
        } catch {
          // Ignore teardown errors if stream already closed
        }
      };
      void stopAndClear();
    };
  }, [cameraActive, readerElementId]);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
            <Camera className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#16243D]">Camera QR Scanner</p>
            <p className="text-xs text-slate-500">
              Scan attendee QR passes directly or enter the code below.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setCameraError(null);
            setCameraActive((prev) => !prev);
          }}
          className={
            cameraActive
              ? 'inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#16243D] shadow-2xs transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700'
              : 'inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0088EE] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#0070C9] active:bg-[#005BA6]'
          }
        >
          {cameraActive ? (
            <>
              <CameraOff className="h-4 w-4" />
              <span>Stop Camera</span>
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" />
              <span>Start Camera</span>
            </>
          )}
        </button>
      </div>

      {cameraError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{cameraError}</span>
        </div>
      )}

      {cameraActive && (
        <div className="relative mt-3.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
          {starting && (
            <div className="flex items-center justify-center gap-2 py-12 text-xs font-medium text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-[#0088EE]" />
              <span>Initializing camera...</span>
            </div>
          )}
          <div id={readerElementId} className="w-full" />
        </div>
      )}
    </div>
  );
}