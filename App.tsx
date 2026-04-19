import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChartRenderer } from './components/ChartRenderer';
import { PDFPageThumbnail } from './components/PDFPageThumbnail';
import { extractTextFromPDF } from './services/pdf';
import * as db from './services/db';
import * as gemini from './services/geminiService';
import { PDFDocument, Message, MessageRole } from './types';
import { Send, Bot, User, Loader2, Sparkles, AlertCircle, Image as ImageIcon, Eye, EyeOff } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

function App() {
  const [documents, setDocuments] = useState<PDFDocument[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showVisuals, setShowVisuals] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load Data on Startup
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load Documents Only
        const docs = await db.getAllDocuments();
        setDocuments(docs.sort((a, b) => b.uploadDate - a.uploadDate));
        
        // Chat history is intentionally NOT loaded here based on user request
      } catch (err) {
        console.error("Failed to load DB", err);
        setError("Không thể tải dữ liệu đã lưu. Vui lòng làm mới trang.");
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating, showVisuals]);

  const handleUpload = async (files: FileList) => {
    setIsUploading(true);
    setUploadStatus("Đang đọc file...");
    setError(null);
    const newDocs: PDFDocument[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Progress callback to update UI during heavy OCR operations
        const onProgress = (msg: string) => {
           setUploadStatus(msg);
        };
        
        const arrayBuffer = await file.arrayBuffer();
        
        // Pass progress callback to extraction service
        const textContent = await extractTextFromPDF(arrayBuffer, onProgress);
        
        const newDoc: PDFDocument = {
          id: crypto.randomUUID(),
          name: file.name,
          uploadDate: Date.now(),
          size: file.size,
          textContent: textContent,
          data: arrayBuffer 
        };

        await db.saveDocument(newDoc);
        newDocs.push(newDoc);
      }

      setDocuments(prev => [...newDocs, ...prev].sort((a, b) => b.uploadDate - a.uploadDate));
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Lỗi khi xử lý file PDF. Vui lòng thử lại.");
    } finally {
      setIsUploading(false);
      setUploadStatus("");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await db.deleteDocument(id);
      setDocuments(prev => prev.filter(doc => doc.id !== id));
    } catch (err) {
      console.error(err);
      setError("Không thể xóa file.");
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isGenerating) return;

    if (documents.length === 0) {
        setError("Vui lòng tải lên tài liệu trước khi đặt câu hỏi.");
        return;
    }

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: MessageRole.USER,
      text: input,
      timestamp: Date.now()
    };

    // Update State
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsGenerating(true);
    setError(null);

    // Note: Not saving message to DB as per request

    try {
      const result = await gemini.generateAnswer(userMessage.text, documents, messages);
      
      const botMessage: Message = {
        id: crypto.randomUUID(),
        role: MessageRole.MODEL,
        text: result.text,
        timestamp: Date.now(),
        chart: result.chart,
        citations: result.citations
      };

      // Update State
      setMessages(prev => [...prev, botMessage]);
      // Note: Not saving message to DB as per request

    } catch (err) {
      console.error(err);
      const errorMessage: Message = {
        id: crypto.randomUUID(),
        role: MessageRole.SYSTEM,
        text: "Đã xảy ra lỗi khi kết nối với AI. Vui lòng kiểm tra API Key và thử lại.",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsGenerating(false);
    }
  };

  const getDocById = (id: string) => documents.find(d => d.id === id);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50">
      <Sidebar 
        documents={documents} 
        onUpload={handleUpload} 
        onDelete={handleDelete}
        isUploading={isUploading}
        uploadStatus={uploadStatus}
      />

      <main className="flex-1 flex flex-col h-full relative bg-slate-50">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm z-10">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-slate-800">Trợ lý Tài Liệu</h2>
            <div className="px-2.5 py-1 rounded-full bg-blue-50 text-brand-600 text-xs font-semibold border border-blue-100 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Gemini 2.5 Flash
            </div>
          </div>

          <button
            onClick={() => setShowVisuals(!showVisuals)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all border shadow-sm ${
              showVisuals
                ? 'bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
            title={showVisuals ? "Tắt hiển thị hình ảnh minh họa" : "Bật hiển thị hình ảnh minh họa"}
          >
            {showVisuals ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span className="hidden sm:inline">{showVisuals ? 'Hiện Minh Họa' : 'Ẩn Minh Họa'}</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-20 h-20 bg-white rounded-3xl shadow-xl shadow-blue-100 flex items-center justify-center mb-6 border border-blue-50">
                    <Sparkles className="w-10 h-10 text-brand-500" />
                </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Xin chào!</h3>
              <p className="text-slate-500 max-w-md">
                Tải lên tài liệu PDF ở cột bên trái và bắt đầu hỏi đáp.
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex w-full ${
                msg.role === MessageRole.USER ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`flex max-w-[85%] md:max-w-[75%] gap-4 ${
                  msg.role === MessageRole.USER ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-1 shadow-md ${
                    msg.role === MessageRole.USER
                      ? 'bg-brand-600 text-white'
                      : msg.role === MessageRole.SYSTEM
                      ? 'bg-red-500 text-white'
                      : 'bg-white text-brand-600 border border-brand-100'
                  }`}
                >
                  {msg.role === MessageRole.USER ? (
                    <User className="w-5 h-5" />
                  ) : msg.role === MessageRole.SYSTEM ? (
                      <AlertCircle className="w-5 h-5" />
                  ) : (
                    <Bot className="w-6 h-6" />
                  )}
                </div>

                <div className="flex flex-col gap-2 w-full">
                    <div
                      className={`flex flex-col p-5 rounded-2xl shadow-sm text-sm leading-relaxed ${
                        msg.role === MessageRole.USER
                          ? 'bg-brand-600 text-white rounded-tr-none shadow-brand-200'
                          : msg.role === MessageRole.SYSTEM
                          ? 'bg-red-50 text-red-800 border border-red-200'
                          : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none shadow-sm'
                      }`}
                    >
                      <div className="prose prose-sm max-w-none dark:prose-invert break-words">
                          <ReactMarkdown>{msg.text}</ReactMarkdown>
                      </div>
                      <span className={`text-[10px] mt-2 block opacity-70 font-medium ${msg.role === MessageRole.USER ? 'text-blue-100' : 'text-slate-400'}`}>
                        {new Date(msg.timestamp).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {msg.role === MessageRole.MODEL && (
                        <div className="pl-2 space-y-4">
                            {msg.chart && (
                                <div className="w-full bg-white p-2 rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                                     <ChartRenderer data={msg.chart} />
                                </div>
                            )}

                            {msg.citations && msg.citations.length > 0 && (
                                <div className="mt-4">
                                    {showVisuals ? (
                                        <>
                                            <div className="flex items-center gap-2 mb-3 text-xs font-bold text-slate-500 uppercase tracking-wider pl-1">
                                                <ImageIcon className="w-4 h-4 text-brand-500" />
                                                <span>Minh họa từ tài liệu</span>
                                            </div>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                                {msg.citations.map((cite, idx) => {
                                                    const doc = getDocById(cite.documentId);
                                                    if (!doc || !doc.data) return null;
                                                    return (
                                                        <PDFPageThumbnail 
                                                            key={`${msg.id}-cite-${idx}`}
                                                            pdfData={doc.data}
                                                            pageNumber={cite.pageNumber}
                                                            label={cite.label}
                                                            fileName={doc.name}
                                                        />
                                                    );
                                                })}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="flex flex-wrap gap-2 items-center">
                                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nguồn tham khảo:</span>
                                            {msg.citations.map((cite, idx) => {
                                                const doc = getDocById(cite.documentId);
                                                return (
                                                    <span key={idx} className="text-xs bg-white text-brand-700 px-3 py-1 rounded-full border border-brand-200 shadow-sm font-medium" title={cite.label}>
                                                        {doc?.name} (Trang {cite.pageNumber})
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
              </div>
            </div>
          ))}

            {isGenerating && (
                <div className="flex justify-start w-full">
                    <div className="flex gap-4 max-w-[80%]">
                         <div className="w-9 h-9 rounded-xl bg-white border border-brand-100 text-brand-600 flex items-center justify-center flex-shrink-0 shadow-md">
                            <Bot className="w-6 h-6" />
                         </div>
                         <div className="bg-white border border-slate-100 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-3 text-slate-500">
                            <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
                            <span className="text-sm font-medium">Đang suy nghĩ...</span>
                         </div>
                    </div>
                </div>
            )}
          <div ref={messagesEndRef} />
        </div>

        {error && (
            <div className="absolute bottom-24 left-1/2 transform -translate-x-1/2 bg-red-600 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 z-50 text-sm animate-in fade-in slide-in-from-bottom-4 font-medium">
                <AlertCircle className="w-5 h-5" />
                <span>{error}</span>
                <button onClick={() => setError(null)} className="ml-2 hover:bg-red-700 rounded-lg p-1 transition-colors">✕</button>
            </div>
        )}

        <div className="p-4 bg-white border-t border-slate-200 z-10 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)]">
          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-3 max-w-4xl mx-auto bg-slate-50 p-2 rounded-2xl border border-slate-200 focus-within:ring-2 focus-within:ring-brand-500/20 focus-within:border-brand-500 transition-all shadow-inner"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={documents.length > 0 ? "Đặt câu hỏi về nội dung tài liệu..." : "Vui lòng tải lên tài liệu ở cột bên trái..."}
              disabled={isGenerating || documents.length === 0}
              className="flex-1 bg-transparent border-none focus:outline-none px-4 py-2 text-slate-700 placeholder:text-slate-400 disabled:cursor-not-allowed font-medium"
            />
            <button
              type="submit"
              disabled={!input.trim() || isGenerating || documents.length === 0}
              className="p-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg active:scale-95"
            >
              {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </form>
          <p className="text-center text-[11px] text-slate-400 mt-3 font-medium">
            Ứng dụng có thể mắc lỗi. Hãy kiểm tra lại thông tin quan trọng.
          </p>
        </div>
      </main>
    </div>
  );
}

export default App;