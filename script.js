
"use strict";

// ======================================
// AI SOLVE - MAIN FRONTEND CONTROLLER
// VERSION 3.0
// ======================================

const API_BASE = "https://ai-solve-v2.onrender.com/api";

const API_SOLVE = `${API_BASE}/solve`;
const API_EXTRACT = `${API_BASE}/extract`;
const API_FINALIZE = `${API_BASE}/finalize`;

const MAX_IMAGES = 50;
const BATCH_SIZE = 10;
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1600;
const IMAGE_QUALITY = 0.78;

const taskLink = document.getElementById("taskLink");
const taskText = document.getElementById("taskText");
const taskImage = document.getElementById("taskImage");
const imagePreview = document.getElementById("imagePreview");
const solveBtn = document.getElementById("solveBtn");
const result = document.getElementById("result");

let selectedImages = [];
let isProcessing = false;

// ======================================
// IMAGE INPUT INITIALIZATION
// ======================================

// Cho phép chọn nhiều ảnh mà không cần sửa HTML
taskImage.multiple = true;
taskImage.accept = "image/*";

// ======================================
// RESULT DISPLAY
// ======================================

function showResult(title, message) {
  result.innerHTML = "";

  const heading = document.createElement("strong");
  heading.textContent = title;

  const paragraph = document.createElement("p");
  paragraph.textContent = message;

  result.appendChild(heading);
  result.appendChild(paragraph);
}

function showFullResult(title, content) {
  result.innerHTML = "";

  const heading = document.createElement("strong");
  heading.textContent = title;

  const output = document.createElement("div");
  output.textContent = content;
  output.style.cssText = `
    width: 100%;
    text-align: left;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    line-height: 1.8;
    margin-top: 18px;
    color: #f2f6ff;
    font-size: 14px;
  `;

  result.appendChild(heading);
  result.appendChild(output);
}

// ======================================
// UPDATE PROGRESS
// ======================================

function updateProgress(message) {
  showResult("AI SOLVE ĐANG XỬ LÝ", message);
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ======================================
// IMAGE PREVIEW
// ======================================

function renderImagePreview() {
  imagePreview.innerHTML = "";

  if (!selectedImages.length) return;

  const info = document.createElement("p");
  info.textContent =
    `Đã chọn ${selectedImages.length}/${MAX_IMAGES} ảnh`;

  info.style.cssText = `
    color: #42d9f5;
    font-size: 12px;
    margin-top: 15px;
  `;

  imagePreview.appendChild(info);

  selectedImages.forEach((file, index) => {
    const item = document.createElement("div");

    item.style.cssText = `
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 12px;
      padding: 10px;
      background: #0b1323;
      border: 1px solid rgba(255,255,255,.08);
      border-radius: 10px;
      text-align: left;
    `;

    const img = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);

    img.src = objectUrl;
    img.alt = `Ảnh đề bài ${index + 1}`;

    img.style.cssText = `
      width: 65px;
      height: 65px;
      object-fit: cover;
      border-radius: 8px;
      margin: 0;
      flex-shrink: 0;
    `;

    img.onload = () => URL.revokeObjectURL(objectUrl);

    const name = document.createElement("span");
    name.textContent = `Ảnh ${index + 1}: ${file.name}`;

    name.style.cssText = `
      color: #f2f6ff;
      font-size: 11px;
      overflow-wrap: anywhere;
    `;

    item.appendChild(img);
    item.appendChild(name);

    imagePreview.appendChild(item);
  });
}

// ======================================
// IMAGE SELECTION
// ======================================

taskImage.addEventListener("change", function () {
  const files = Array.from(this.files || []);

  if (!files.length) {
    selectedImages = [];
    renderImagePreview();
    return;
  }

  if (files.length > MAX_IMAGES) {
    alert(`Chỉ được chọn tối đa ${MAX_IMAGES} ảnh.`);

    this.value = "";
    selectedImages = [];
    renderImagePreview();
    return;
  }

  const invalidFile = files.find(file => {
    return !file.type.startsWith("image/") ||
      file.size > MAX_FILE_SIZE;
  });

  if (invalidFile) {
    alert(
      "Có ảnh không hợp lệ hoặc lớn hơn 15MB. " +
      "Vui lòng chọn lại ảnh."
    );

    this.value = "";
    selectedImages = [];
    renderImagePreview();
    return;
  }

  selectedImages = files;

  renderImagePreview();
});

// ======================================
// LOAD IMAGE
// ======================================

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Không thể đọc một ảnh đã chọn."));
    };

    img.src = objectUrl;
  });
}

// ======================================
// COMPRESS IMAGE TO BASE64
// ======================================

async function convertImageToBase64(file) {
  const img = await loadImage(file);

  const width = img.naturalWidth;
  const height = img.naturalHeight;

  if (!width || !height) {
    throw new Error("Ảnh không có kích thước hợp lệ.");
  }

  const scale = Math.min(
    1,
    MAX_IMAGE_DIMENSION / Math.max(width, height)
  );

  const canvas = document.createElement("canvas");

  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));

  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Không thể xử lý ảnh trên thiết bị.");
  }

  ctx.drawImage(
    img,
    0,
    0,
    canvas.width,
    canvas.height
  );

  const base64 = canvas.toDataURL("image/jpeg", IMAGE_QUALITY);

  if (!base64 || base64.length < 100) {
    throw new Error("Không thể chuyển ảnh sang định dạng gửi đi.");
  }

  return base64;
}

// ======================================
// API REQUEST
// ======================================

async function postJSON(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Máy chủ trả về dữ liệu không hợp lệ.");
  }

  if (!response.ok || !data.success) {
    throw new Error(
      data.message || `Lỗi máy chủ HTTP ${response.status}.`
    );
  }

  return data;
}

// ======================================
// EXTRACT ONE IMAGE BATCH
// ======================================

async function extractBatch(files, batchNumber, totalBatches) {
  const images = [];

  for (let i = 0; i < files.length; i++) {
    const imageData = await convertImageToBase64(files[i]);
    images.push(imageData);
  }

  const data = await postJSON(API_EXTRACT, {
    images,
    batchNumber,
    totalBatches
  });

  if (!data.extractedText) {
    throw new Error(
      `Nhóm ảnh ${batchNumber} không trích xuất được nội dung.`
    );
  }

  return data.extractedText;
}

// ======================================
// EXTRACT ALL IMAGES
// ======================================

async function extractAllImages(files) {
  const totalBatches = Math.ceil(files.length / BATCH_SIZE);
  const extractedParts = [];

  for (let i = 0; i < totalBatches; i++) {
    const start = i * BATCH_SIZE;
    const batch = files.slice(start, start + BATCH_SIZE);

    updateProgress(
      `Đang đọc nhóm ảnh ${i + 1}/${totalBatches}...`
    );

    const extractedText = await extractBatch(
      batch,
      i + 1,
      totalBatches
    );

    extractedParts.push(
      `\n\n========== NHÓM ẢNH ${i + 1} ==========\n\n` +
      extractedText
    );

    // Tránh gửi yêu cầu quá sát nhau
    if (i < totalBatches - 1) {
      await delay(800);
    }
  }

  return extractedParts.join("\n\n");
}

// ======================================
// FINALIZE ALL QUESTIONS
// ======================================

async function finalizeQuestions(text, extractedText) {
  updateProgress(
    "Đã đọc xong ảnh. Đang ghép toàn bộ câu hỏi và giải đề..."
  );

  const data = await postJSON(API_FINALIZE, {
    text,
    extractedText
  });

  return data.answer;
}

// ======================================
// SOLVE TEXT OR URL
// ======================================

async function solveTextOrUrl(text, link) {
  updateProgress(
    "Đang gửi nội dung đến Gemini..."
  );

  const data = await postJSON(API_SOLVE, {
    text,
    url: link
  });

  return data.answer;
}

// ======================================
// MAIN SOLVE FUNCTION
// ======================================

async function solveTask() {
  if (isProcessing) return;

  const text = taskText.value.trim();
  const link = taskLink.value.trim();
  const files = selectedImages.slice();

  if (!text && !link && !files.length) {
    alert("Hãy nhập đề bài, đường link hoặc tải ảnh.");
    return;
  }

  if (files.length > MAX_IMAGES) {
    alert(`Chỉ được chọn tối đa ${MAX_IMAGES} ảnh.`);
    return;
  }

  isProcessing = true;
  solveBtn.disabled = true;
  solveBtn.textContent = "ĐANG XỬ LÝ...";

  try {
    let answer = "";

    // Trường hợp có ảnh
    if (files.length > 0) {
      const extractedText = await extractAllImages(files);

      // Kiểm tra giới hạn nội dung trước khi gửi
      if (extractedText.length > 145000) {
        throw new Error(
          "Nội dung trích xuất quá dài. " +
          "Vui lòng giảm số ảnh hoặc chia đề thành nhiều phần."
        );
      }

      // Ghép đề và giải một lần
      answer = await finalizeQuestions(
        text + (link ? `\n\nĐường link tham khảo: ${link}` : ""),
        extractedText
      );

    } else {
      // Trường hợp chỉ có văn bản hoặc link
      answer = await solveTextOrUrl(text, link);
    }

    if (!answer) {
      throw new Error("Gemini không trả về lời giải.");
    }

    showFullResult(
      "KẾT QUẢ GIẢI BÀI",
      answer
    );

  } catch (error) {
    console.error("AI SOLVE ERROR:", error);

    showResult(
      "KHÔNG THỂ XỬ LÝ",
      error.message || "Đã xảy ra lỗi kết nối."
    );

  } finally {
    isProcessing = false;
    solveBtn.disabled = false;
    solveBtn.textContent = "✦ PHÂN TÍCH BÀI TẬP";
  }
}

// ======================================
// SOLVE BUTTON
// ======================================

solveBtn.addEventListener("click", solveTask);

// ======================================
// INITIALIZE
// ======================================

console.log("AI SOLVE MAIN VERSION 3.0 READY");
console.log("Multi-image support:", MAX_IMAGES);
console.log("Batch size:", BATCH_SIZE);
console.log("Image extraction:", API_EXTRACT);
console.log("Final synthesis:", API_FINALIZE);
