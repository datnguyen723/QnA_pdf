import React, { useRef } from 'react';
import { PDFDocument } from '../types';
import { FileText, Trash2, Upload, Plus } from 'lucide-react';

interface SidebarProps {
  documents: PDFDocument[];
  onUpload: (files: FileList) => void;
  onDelete: (id: string) => void;
  isUploading: boolean;
  uploadStatus?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  documents, 
  onUpload, 
  onDelete, 
  isUploading, 
  uploadStatus
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUpload(e.target.files);
    }
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <aside className="w-80 h-full bg-white border-r border-slate-200 flex flex-col shadow-sm">
      <div className="p-5 border-b border-slate-100 bg-slate-50/50">
        <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <FileText className="w-6 h-6 text-brand-600" />
          Hỏi đáp PDF
        </h1>
        <p className="text-xs text-slate-500 mt-1">Phân tích văn bản & OCR</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {documents.length === 0 ? (
          <div className="text-center text-slate-400 mt-10 text-sm px-4">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Upload className="w-8 h-8 text-slate-300" />
            </div>
            <p>Chưa có tài liệu nào.</p>
            <p className="text-xs mt-1">Tải lên PDF để bắt đầu.</p>
          </div>
        ) : (
          documents.map((doc) => (
            <div
              key={doc.id}
              className="group flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm hover:shadow-md hover:border-brand-200 transition-all"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-10 h-10 rounded-lg bg-red-50 text-red-500 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium text-slate-700 truncate block max-w-[140px]" title={doc.name}>
                    {doc.name}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(doc.uploadDate).toLocaleDateString('vi-VN')} {new Date(doc.uploadDate).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
              <button
                onClick={() => onDelete(doc.id)}
                className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                title="Xóa"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-slate-100 bg-white space-y-3">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="application/pdf"
          multiple
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white py-3 px-4 rounded-xl font-medium transition-all shadow-lg shadow-slate-200 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isUploading ? (
            <span className="text-sm animate-pulse">{uploadStatus || "Đang xử lý..."}</span>
          ) : (
            <>
              <Plus className="w-5 h-5" />
              <span>Tải tài liệu mới</span>
            </>
          )}
        </button>
        {isUploading && (
            <p className="text-[10px] text-center text-slate-400">
                Các trang scan sẽ tự động chạy OCR.
            </p>
        )}
      </div>
    </aside>
  );
};