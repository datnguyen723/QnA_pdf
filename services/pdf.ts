import { createWorker } from 'tesseract.js';

// Access the global library loaded via CDN in index.html
declare const pdfjsLib: any;

export const extractTextFromPDF = async (arrayBuffer: ArrayBuffer, onProgress?: (msg: string) => void): Promise<string> => {
  try {
    const data = arrayBuffer.slice(0);
    const loadingTask = pdfjsLib.getDocument({ data });
    const pdf = await loadingTask.promise;
    
    let fullText = '';
    let ocrWorker: any = null;

    for (let i = 1; i <= pdf.numPages; i++) {
      if (onProgress) onProgress(`Đang đọc trang ${i}/${pdf.numPages}...`);

      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ')
        .trim();

      // Heuristic: If text is very short (< 50 chars), assume it's a scanned image and use OCR
      const needsOCR = pageText.length < 50;

      if (!needsOCR) {
        fullText += `--- Page ${i} ---\n${pageText}\n\n`;
      } else {
        // --- OCR LOGIC ---
        if (onProgress) onProgress(`Phát hiện bản scan tại trang ${i}. Đang chạy OCR...`);

        // Initialize worker only once
        if (!ocrWorker) {
          console.log("Initializing Tesseract Worker...");
          ocrWorker = await createWorker('vie'); // Default to Vietnamese
          // If 'vie' fails or you want multi-lang, you can do: await createWorker(['vie', 'eng']);
        }

        // Render page to canvas for Tesseract
        const viewport = page.getViewport({ scale: 2.0 }); // High scale for better OCR
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        if (context) {
          await page.render({ canvasContext: context, viewport }).promise;
          const dataUrl = canvas.toDataURL('image/png');
          
          const { data: { text } } = await ocrWorker.recognize(dataUrl);
          const cleanText = text.trim();
          
          console.log(`OCR Result Page ${i}:`, cleanText.substring(0, 50) + "...");
          fullText += `--- Page ${i} (OCR) ---\n${cleanText}\n\n`;
        }
      }
    }

    if (ocrWorker) {
      await ocrWorker.terminate();
    }
    
    return fullText;
  } catch (error) {
    console.error("Error parsing PDF:", error);
    throw new Error("Failed to extract text. File might be corrupted or password protected.");
  }
};

export const renderPageAsImage = async (pdfData: ArrayBuffer, pageNumber: number, scale = 2.0): Promise<string> => {
  try {
    const data = pdfData.slice(0);
    const loadingTask = pdfjsLib.getDocument({ data });
    const pdf = await loadingTask.promise;
    
    if (pageNumber > pdf.numPages || pageNumber < 1) {
        return "";
    }

    const page = await pdf.getPage(pageNumber);
    // Use scale to determine quality. 2.0 is good for reading in new tab.
    const viewport = page.getViewport({ scale });
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    if (!context) return "";

    await page.render({ canvasContext: context, viewport }).promise;
    
    // Return Blob URL instead of Data URL to handle large scanned images and avoid browser URL length limits
    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            if (blob) {
                resolve(URL.createObjectURL(blob));
            } else {
                resolve("");
            }
        }, 'image/jpeg', 0.95);
    });

  } catch (error) {
    console.error("Error rendering PDF page:", error);
    return "";
  }
};