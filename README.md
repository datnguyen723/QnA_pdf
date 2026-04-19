# Hỏi Đáp PDF

Một ứng dụng web React cho phép tải lên các tệp PDF, trích xuất văn bản và đặt câu hỏi với trí tuệ nhân tạo Gemini để nhận câu trả lời thông minh.

## Tính năng

- **Tải lên PDF**: Hỗ trợ tải lên nhiều tệp PDF cùng lúc
- **Trích xuất văn bản**: Sử dụng OCR (Tesseract.js) để trích xuất văn bản từ PDF
- **Hỏi đáp AI**: Tích hợp Google Gemini AI để trả lời câu hỏi dựa trên nội dung PDF
- **Hiển thị trực quan**: Hỗ trợ biểu đồ và hình ảnh từ phản hồi AI
- **Lưu trữ cục bộ**: Sử dụng IndexedDB để lưu trữ tài liệu và lịch sử trò chuyện
- **Giao diện thân thiện**: Giao diện người dùng hiện đại với React và TypeScript

## Công nghệ sử dụng

- **Frontend**: React 19, TypeScript, Vite
- **AI**: Google Gemini AI (@google/genai)
- **OCR**: Tesseract.js
- **Biểu đồ**: Recharts
- **Icons**: Lucide React
- **Markdown**: React Markdown
- **Lưu trữ**: IndexedDB (trình duyệt)

## Cài đặt

1. **Clone repository**:
   ```bash
   git clone <repository-url>
   cd hỏi-đáp-pdf
   ```

2. **Cài đặt dependencies**:
   ```bash
   npm install
   ```

3. **Thiết lập API key cho Gemini**:
   - Tạo tài khoản Google AI Studio
   - Lấy API key từ [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Thêm API key vào file `.env`:
     ```
     VITE_GEMINI_API_KEY=your_api_key_here
     ```

## Chạy ứng dụng

### Chế độ phát triển:
```bash
npm run dev
```

Ứng dụng sẽ chạy tại `http://localhost:5173`

### Xây dựng cho production:
```bash
npm run build
```

### Xem trước build:
```bash
npm run preview
```

## Cách sử dụng

1. **Tải lên PDF**: Nhấp vào nút "Tải lên PDF" hoặc kéo thả tệp PDF vào khu vực tải lên
2. **Chọn tài liệu**: Chọn tài liệu từ sidebar để hỏi đáp
3. **Đặt câu hỏi**: Nhập câu hỏi của bạn vào ô chat
4. **Nhận câu trả lời**: AI sẽ phân tích nội dung PDF và trả lời câu hỏi
5. **Xem biểu đồ**: Nếu câu trả lời bao gồm biểu đồ, nó sẽ được hiển thị tự động

## Cấu trúc dự án

```
src/
├── components/
│   ├── Sidebar.tsx          # Thanh bên hiển thị danh sách tài liệu
│   ├── ChartRenderer.tsx    # Component hiển thị biểu đồ
│   └── PDFPageThumbnail.tsx # Hiển thị thumbnail trang PDF
├── services/
│   ├── db.ts               # Quản lý lưu trữ IndexedDB
│   ├── geminiService.ts    # Tích hợp Gemini AI
│   └── pdf.ts              # Xử lý PDF và OCR
├── types.ts                # Định nghĩa kiểu dữ liệu
├── App.tsx                 # Component chính
└── index.tsx               # Điểm vào ứng dụng
```

## API và Dịch vụ

### Gemini AI
- Sử dụng mô hình `gemini-1.5-flash` cho tốc độ và hiệu quả
- Hỗ trợ phân tích văn bản, tạo biểu đồ và trích dẫn nguồn

### OCR
- Tesseract.js cho việc nhận dạng văn bản từ hình ảnh trong PDF
- Hỗ trợ nhiều ngôn ngữ (mặc định tiếng Việt và tiếng Anh)

## Lưu ý

- Ứng dụng chạy hoàn toàn trong trình duyệt, không yêu cầu server backend
- Dữ liệu được lưu trữ cục bộ trong IndexedDB của trình duyệt
- Cần kết nối internet để sử dụng Gemini AI
- Kích thước PDF được khuyến nghị dưới 10MB cho hiệu suất tốt

## Phát triển thêm

- Thêm hỗ trợ cho nhiều định dạng file khác (DOCX, TXT, v.v.)
- Cải thiện khả năng tìm kiếm và lọc tài liệu
- Thêm chế độ chia sẻ và xuất dữ liệu
- Tối ưu hóa hiệu suất cho PDF lớn

## Giấy phép

Dự án này được phát triển cho mục đích học tập và nghiên cứu.