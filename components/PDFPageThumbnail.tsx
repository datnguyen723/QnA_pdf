import React, { useEffect, useState } from 'react';
import { renderPageAsImage } from '../services/pdf';
import { ExternalLink } from 'lucide-react';

interface PDFPageThumbnailProps {
  pdfData: ArrayBuffer;
  pageNumber: number;
  label: string;
  fileName: string;
}

export const PDFPageThumbnail: React.FC<PDFPageThumbnailProps> = ({ pdfData, pageNumber, label, fileName }) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    const load = async () => {
      // Use scale 2.0 to ensure the image is readable when opened in a new tab
      createdUrl = await renderPageAsImage(pdfData, pageNumber, 2.0);
      if (active) setImageUrl(createdUrl);
    };
    load();

    // Cleanup Blob URL to prevent memory leaks
    return () => { 
      active = false; 
      if (createdUrl) {
          URL.revokeObjectURL(createdUrl);
      }
    };
  }, [pdfData, pageNumber]);

  if (!imageUrl) return <div className="w-full h-32 bg-slate-100 animate-pulse rounded-lg"></div>;

  return (
    <div 
      className="flex flex-col gap-2 group cursor-pointer" 
      onClick={() => window.open(imageUrl, '_blank')}
      title="Nhấn để xem ảnh gốc"
    >
      <div className="relative overflow-hidden rounded-lg border border-slate-200 shadow-sm transition-all group-hover:shadow-md group-hover:border-brand-300 bg-white">
        <img src={imageUrl} alt={`Page ${pageNumber}`} className="w-full h-auto object-cover" />
        
        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors flex items-center justify-center">
             <ExternalLink className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 drop-shadow-md transition-opacity" />
        </div>
      </div>
      <div className="text-xs text-slate-500">
        <span className="font-semibold text-slate-700 block truncate">{fileName}</span>
        <span>{label}</span>
      </div>
    </div>
  );
};