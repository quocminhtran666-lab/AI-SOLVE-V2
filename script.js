
"use strict";

// ======================================
// AI SOLVE - FRONTEND CONTROLLER
// VERSION 2.0
// ======================================

const API_URL = "https://ai-solve-v2.onrender.com/api/solve";

const taskLink = document.getElementById("taskLink");
const taskText = document.getElementById("taskText");
const taskImage = document.getElementById("taskImage");
const imagePreview = document.getElementById("imagePreview");
const solveBtn = document.getElementById("solveBtn");
const result = document.getElementById("result");

let selectedImage = null;

// ======================================
// IMAGE UPLOAD
// ======================================

taskImage.addEventListener("change", function () {
  const file = this.files[0];

  if (!file) {
    selectedImage = null;
    imagePreview.innerHTML = "";
    return;
  }

  if (!file.type.startsWith("image/")) {
    alert("Vui lòng chọn file hình ảnh.");
    this.value = "";
    selectedImage = null;
    return;
  }

  if (file.size > 7 * 1024 * 1024) {
    alert("Ảnh quá lớn. Vui lòng chọn ảnh dưới 7MB.");
    this.value = "";
    selectedImage = null;
    return;
  }

  selectedImage = file;

  const reader = new FileReader();

  reader.onload = function (event) {
    imagePreview.innerHTML = "";

    const img = document.createElement("img");
    img.src = event.target.result;
    img.alt = "Ảnh đề bài";

    imagePreview.appendChild(img);
  };

  reader.readAsDataURL(file);
});

// ======================================
// CONVERT IMAGE TO BASE64
// ======================================

function convertImageToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(
      new Error("Không thể đọc ảnh.")
    );

    reader.readAsDataURL(file);
  });
}

// ======================================
// DISPLAY RESULT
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

// ======================================
// SOLVE WITH GEMINI
// ======================================

async function solveTask() {
  const text = taskText.value.trim();
  const link = taskLink.value.trim();

  if (!text && !selectedImage && !link) {
    alert("Hãy nhập đề bài hoặc tải ảnh.");
    return;
  }

  // Link OLM chưa được tích hợp đọc tự động
  if (link && !text && !selectedImage) {
    showResult(
      "Chưa hỗ trợ đọc link",
      "Hiện tại anh hãy sao chép nội dung đề bài từ link và dán vào ô nhập đề, hoặc tải ảnh đề bài lên."
    );
    return;
  }

  solveBtn.disabled = true;
  solveBtn.textContent = "ĐANG GIẢI...";
  
  showResult(
    "AI SOLVE đang xử lý",
    "Đang gửi đề bài đến Gemini. Vui lòng chờ..."
  );

  try {
    let imageData = null;

    if (selectedImage) {
      imageData = await convertImageToBase64(selectedImage);
    }

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        text: text,
        image: imageData,
        url: link
      })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Không thể giải bài."
      );
    }

    showResult(
      "KẾT QUẢ GIẢI BÀI",
      data.answer
    );

  } catch (error) {
    console.error("AI SOLVE ERROR:", error);

    showResult(
      "Không thể giải bài",
      error.message || "Đã xảy ra lỗi kết nối."
    );

  } finally {
    solveBtn.disabled = false;
    solveBtn.textContent = "PHÂN TÍCH ĐỀ";
  }
}

// ======================================
// SOLVE BUTTON
// ======================================

solveBtn.addEventListener("click", solveTask);

// ======================================
// INITIALIZE
// ======================================

console.log("AI SOLVE VERSION 2.0 READY");
