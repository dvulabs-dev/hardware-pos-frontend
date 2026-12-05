import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeSvgProps {
  value: string;
  height?: number;
  width?: number;
  fontSize?: number;
  displayValue?: boolean;
  className?: string;
}

export const BarcodeSvg: React.FC<BarcodeSvgProps> = ({
  value,
  height = 46,
  width = 1.6,
  fontSize = 13,
  displayValue = true,
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !value.trim()) return;
    try {
      JsBarcode(svgRef.current, value.trim(), {
        format: 'CODE128',
        lineColor: '#0f172a',
        width,
        height,
        displayValue,
        fontSize,
        margin: 6,
        background: '#ffffff',
      });
    } catch {
      // Fallback handled by empty SVG if invalid chars
    }
  }, [value, height, width, fontSize, displayValue]);

  return (
    <svg
      ref={svgRef}
      className={`max-w-full h-auto ${className}`}
      aria-label={`Code 128 barcode for ${value}`}
    />
  );
};
