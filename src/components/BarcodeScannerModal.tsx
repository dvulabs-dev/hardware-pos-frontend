import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { Camera, CameraOff, CheckCircle2, Keyboard, Sparkles, X } from 'lucide-react';
import { Product } from '../types';
import { formatLkr } from '../utils/format';
import { ProductArt } from './ProductArt';

interface BarcodeScannerModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onScanCode: (code: string, source: 'camera' | 'manual' | 'sample') => {
    ok: boolean;
    message: string;
  };
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  open,
  products,
  onClose,
  onScanCode,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const lastScanRef = useRef<{ code: string; at: number } | null>(null);
  const onScanCodeRef = useRef(onScanCode);
  onScanCodeRef.current = onScanCode;

  const [cameraState, setCameraState] = useState<
    'starting' | 'active' | 'denied' | 'unavailable'
  >('starting');
  const [cameraMessage, setCameraMessage] = useState<string>('');
  const [manualCode, setManualCode] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  const stopCamera = () => {
    if (controlsRef.current) {
      try {
        controlsRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      controlsRef.current = null;
    }
    const videoEl = videoRef.current;
    if (videoEl && videoEl.srcObject) {
      const stream = videoEl.srcObject as MediaStream;
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      videoEl.srcObject = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      setFeedback(null);
      setManualCode('');
      lastScanRef.current = null;
      return;
    }

    let cancelled = false;

    const startScanner = async () => {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraState('unavailable');
        setCameraMessage(
          'Camera is not available on this device or browser. Use manual entry or Try sample barcode below.'
        );
        return;
      }

      setCameraState('starting');
      setCameraMessage('');

      try {
        const reader = new BrowserMultiFormatReader();
        const videoEl = videoRef.current;
        if (!videoEl || cancelled) return;

        const controls = await reader.decodeFromConstraints(
          {
            video: {
              facingMode: { ideal: 'environment' },
            },
            audio: false,
          },
          videoEl,
          (result) => {
            if (cancelled || !result) return;
            const code = result.getText().trim();
            if (!code) return;

            const now = Date.now();
            // Prevent repeated camera frames from adding the same item twice
            if (
              lastScanRef.current &&
              lastScanRef.current.code === code &&
              now - lastScanRef.current.at < 2200
            ) {
              return;
            }
            lastScanRef.current = { code, at: now };

            const outcome = onScanCodeRef.current(code, 'camera');
            setFeedback(outcome);
          }
        );

        if (cancelled) {
          controls.stop();
          stopCamera();
          return;
        }

        controlsRef.current = controls;
        setCameraState('active');
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setCameraState('denied');
          setCameraMessage(
            'Camera permission was denied. Manual barcode entry and sample barcodes are ready below.'
          );
        } else {
          setCameraState('unavailable');
          setCameraMessage(
            'Rear camera could not be started on this device. Enter a barcode manually or try a sample barcode below.'
          );
        }
      }
    };

    void startScanner();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open]);

  if (!open) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualCode.trim();
    if (!trimmed) return;
    const outcome = onScanCode(trimmed, 'manual');
    setFeedback(outcome);
    if (outcome.ok) {
      setManualCode('');
    }
  };

  const handleSampleClick = (code: string) => {
    const outcome = onScanCode(code, 'sample');
    setFeedback(outcome);
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h2 id="scanner-modal-title" className="text-lg font-bold text-slate-900">
                Scan Barcode
              </h2>
              <p className="text-xs text-slate-500">
                Point rear camera at a barcode, enter manually, or tap a sample barcode
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
            aria-label="Close scanner"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          {/* Camera viewport or fallback */}
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
            <video
              ref={videoRef}
              className={`w-full h-56 sm:h-64 object-cover ${
                cameraState === 'active' || cameraState === 'starting'
                  ? 'block'
                  : 'hidden'
              }`}
              muted
              playsInline
            />

            {cameraState === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 text-white p-4 text-center">
                <Camera className="h-8 w-8 animate-pulse text-teal-400 mb-2" />
                <p className="text-sm font-medium">Starting rear camera...</p>
                <p className="text-xs text-slate-300 mt-1">
                  Please allow camera access if prompted
                </p>
              </div>
            )}

            {cameraState === 'active' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-28 w-64 rounded-xl border-2 border-teal-400/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]" />
              </div>
            )}

            {(cameraState === 'denied' || cameraState === 'unavailable') && (
              <div className="flex flex-col items-center justify-center bg-slate-50 px-6 py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 mb-3">
                  <CameraOff className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {cameraState === 'denied'
                    ? 'Camera Permission Denied'
                    : 'Camera Unavailable'}
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-600">{cameraMessage}</p>
              </div>
            )}
          </div>

          {/* Scan feedback */}
          {feedback && (
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
                feedback.ok
                  ? 'border-teal-200 bg-teal-50 text-teal-900'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Manual barcode fallback */}
          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label
              htmlFor="manual-barcode-input"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              <Keyboard className="h-4 w-4" />
              Manual Barcode / SKU Entry
            </label>
            <div className="flex gap-2">
              <input
                id="manual-barcode-input"
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Type or paste barcode (e.g. 4791001000018)"
                className="min-h-[48px] flex-1 rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              <button
                type="submit"
                className="min-h-[48px] rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700 active:scale-[0.99]"
              >
                Add Item
              </button>
            </div>
          </form>

          {/* Try sample barcode */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-4 w-4 text-teal-700" />
              <h3 className="text-sm font-bold text-slate-900">Try sample barcode</h3>
              <span className="text-xs text-slate-500">
                (Simulate scanning without printed labels)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {products.map((product) => (
                <React.Fragment key={product.id}>
                  <button
                    type="button"
                    onClick={() => handleSampleClick(product.barcode)}
                    className="flex min-h-[56px] items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left hover:border-teal-500 hover:bg-teal-50/40 active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ProductArt
                        product={product}
                        className="h-11 w-11 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {product.name}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            (1 {product.unit})
                          </span>
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {product.barcode}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-teal-700 shrink-0">
                      {formatLkr(product.priceLkr)}
                    </span>
                  </button>

                  {product.boxBarcode && product.boxSize && (
                    <button
                      type="button"
                      onClick={() => handleSampleClick(product.boxBarcode!)}
                      className="flex min-h-[52px] items-center justify-between rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-2.5 text-left hover:border-teal-600 hover:bg-teal-50 active:scale-[0.99]"
                    >
                      <div>
                        <div className="text-sm font-semibold text-teal-950">
                          {product.name} — Box ({product.boxSize} {product.unit}s)
                        </div>
                        <div className="font-mono text-[11px] text-teal-700">
                          Box: {product.boxBarcode}
                        </div>
                      </div>
                      <span className="rounded-lg bg-teal-600 px-2 py-1 text-xs font-bold text-white">
                        +{product.boxSize}
                      </span>
                    </button>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 flex justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[48px] rounded-xl bg-slate-900 px-6 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Done Scanning
          </button>
        </div>
      </div>
    </div>
  );
};
