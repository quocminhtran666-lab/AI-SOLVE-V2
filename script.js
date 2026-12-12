
"use strict";

// ======================================
// AI SOLVE - FRONTEND CONTROLLER
// VERSION 1.0
// ======================================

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
    alert("Vui lòng chọn một file hình ảnh.");
    this.value = "";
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
// GET INPUT DATA
// ======================================

function getTaskData() {
  return {
    link: taskLink.value.trim(),
    text: taskText.value.trim(),
    image: selectedImage
  };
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
// SOLVE BUTTON
// ======================================

solveBtn.addEventListener("click", function () {
  const data = getTaskData();

  if (!data.link && !data.text && !data.image) {
    alert("Hãy nhập link, nội dung hoặc tải ảnh đề bài.");
    return;
  }

  showResult(
    "Đã tiếp nhận dữ liệu",
    "Giao diện đã nhận thông tin. Chức năng kết nối AI sẽ được bổ sung ở bước tiếp theo."
  );

  console.log("AI SOLVE INPUT:", {
    link: data.link,
    text: data.text,
    image: data.image
  });
});

// ======================================
// INITIALIZE
// ======================================

console.log("AI SOLVE VERSION 1.0 READY");
