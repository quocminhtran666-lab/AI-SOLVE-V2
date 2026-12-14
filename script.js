
"use strict";

// ======================================
// AI SOLVE - SHARED FRONTEND CONTROLLER
// JavaScript + Java file reading
// MathJax + Markdown + multi-image
// ======================================

const API_BASE = "https://ai-solve-v2.onrender.com/api";
const API_SOLVE = `${API_BASE}/solve`;
const API_EXTRACT = `${API_BASE}/extract`;
const API_FINALIZE = `${API_BASE}/finalize`;

const MAX_IMAGES = 50;
const BATCH_SIZE = 10;
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_CODE_SIZE = 500 * 1024;
const MAX_IMAGE_DIMENSION = 1600;
const IMAGE_QUALITY = 0.78;

const taskLink = document.getElementById("taskLink");
const taskText = document.getElementById("taskText");
const taskImage = document.getElementById("taskImage");
const imagePreview =
  document.getElementById("imagePreview") ||
  document.getElementById("previewList");

const solveBtn = document.getElementById("solveBtn");
const result = document.getElementById("result");

let selectedImages = [];
let selectedCodeFile = null;
let isProcessing = false;
let librariesReady = null;

// --------------------------------------
// Create code file picker
// --------------------------------------

function createCodeFilePicker() {
  if (!taskImage || document.getElementById("taskCodeFile")) return;

  const wrapper = document.createElement("div");

  wrapper.id = "codeFileWrapper";

  wrapper.style.cssText = `
    margin-top:15px;
    padding:14px;
    background:#0b1323;
    border:1px solid rgba(66,217,245,.3);
    border-radius:12px;
    text-align:left;
  `;

  const label = document.createElement("label");

  label.htmlFor = "taskCodeFile";
  label.textContent = "TẢI FILE MÃ NGUỒN (.JS / .JAVA)";

  label.style.cssText = `
    display:block;
    color:#42d9f5;
    font-size:13px;
    font-weight:bold;
    margin-bottom:10px;
  `;

  const input = document.createElement("input");

  input.type = "file";
  input.id = "taskCodeFile";
  input.accept = ".js,.java,text/javascript,text/x-java-source";

  input.style.cssText = `
    display:block;
    width:100%;
    color:#f2f6ff;
    font-size:12px;
  `;

  const hint = document.createElement("p");

  hint.textContent =
    "Hỗ trợ Java và JavaScript. Dung lượng tối đa 500KB.";

  hint.style.cssText = `
    color:#9caec5;
    font-size:11px;
    margin:9px 0 0;
  `;

  const preview = document.createElement("p");

  preview.id = "codeFileInfo";

  preview.style.cssText = `
    color:#42d9f5;
    font-size:12px;
    overflow-wrap:anywhere;
    margin:10px 0 0;
  `;

  wrapper.append(label, input, hint, preview);

  const imageParent = taskImage.parentElement;

  if (imageParent) {
    imageParent.insertAdjacentElement("afterend", wrapper);
  } else {
    document.body.appendChild(wrapper);
  }

  input.addEventListener("change", function () {
    const file = this.files && this.files[0];

    selectedCodeFile = null;
    preview.textContent = "";

    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["js", "java"].includes(extension)) {
      alert("Chỉ hỗ trợ file .js và .java.");

      this.value = "";
      return;
    }

    if (file.size > MAX_CODE_SIZE) {
      alert("File mã nguồn không được vượt quá 500KB.");

      this.value = "";
      return;
    }

    selectedCodeFile = file;

    preview.textContent =
      `Đã chọn: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
  });
}

createCodeFilePicker();

// --------------------------------------
// Load rendering libraries
// --------------------------------------

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = [...document.scripts].find(s => s.src === src);

    if (existing) {
      if (existing.dataset.loaded === "true") {
        resolve();
        return;
      }

      if (existing.dataset.loading === "true") {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }

      existing.dataset.loading = "true";

      existing.addEventListener("load", () => {
        existing.dataset.loaded = "true";
        resolve();
      }, { once: true });

      existing.addEventListener("error", reject, { once: true });

      return;
    }

    const script = document.createElement("script");

    script.src = src;
    script.async = true;
    script.dataset.loading = "true";

    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };

    script.onerror = () => reject(
      new Error("Không tải được thư viện hiển thị kết quả.")
    );

    document.head.appendChild(script);
  });
}

async function ensureLibraries() {
  if (librariesReady) return librariesReady;

  librariesReady = (async () => {
    await loadScript(
      "https://cdn.jsdelivr.net/npm/marked/marked.min.js"
    );

    await loadScript(
      "https://cdn.jsdelivr.net/npm/dompurify@3.2.6/dist/purify.min.js"
    );

    window.MathJax = {
      tex: {
        inlineMath: [["$", "$"], ["\\(", "\\)"]],
        displayMath: [["$$", "$$"], ["\\[", "\\]"]],
        processEscapes: true
      },
      options: {
        skipHtmlTags: [
          "script", "noscript", "style", "textarea", "pre", "code"
        ]
      },
      startup: { typeset: false }
    };

    await loadScript(
      "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml.js"
    );
  })();

  return librariesReady;
}

// --------------------------------------
// Result display
// --------------------------------------

function showResult(title, message) {
  result.replaceChildren();

  const heading = document.createElement("strong");
  heading.textContent = title;

  const paragraph = document.createElement("p");
  paragraph.textContent = message;

  result.append(heading, paragraph);
}

function renderDiagram(json, container) {
  if (!json || json.type !== "geometry") return false;

  const vb = Array.isArray(json.viewBox) && json.viewBox.length === 4
    ? json.viewBox
    : [0, 0, 400, 280];

  const [vx, vy, vw, vh] = vb.map(Number);

  if (
    ![vx, vy, vw, vh].every(Number.isFinite) ||
    vw <= 0 || vh <= 0 || vw > 2000 || vh > 2000
  ) return false;

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");

  svg.setAttribute("viewBox", vb.join(" "));
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Hình minh họa hình học");

  svg.style.cssText =
    "width:100%;max-width:520px;height:auto;display:block;margin:14px auto;background:#fff;border-radius:12px;";

  const points = new Map();

  (Array.isArray(json.points) ? json.points : []).forEach(p => {
    if (
      p &&
      typeof p.id === "string" &&
      Number.isFinite(+p.x) &&
      Number.isFinite(+p.y)
    ) {
      points.set(p.id, { x: +p.x, y: +p.y });
    }
  });

  function el(name, attrs) {
    const node = document.createElementNS(svgNS, name);

    Object.entries(attrs).forEach(([k, v]) => {
      node.setAttribute(k, String(v));
    });

    return node;
  }

  (Array.isArray(json.polygons) ? json.polygons : []).forEach(poly => {
    const ids = Array.isArray(poly.points) ? poly.points : [];
    const coords = ids.map(id => points.get(id)).filter(Boolean);

    if (coords.length >= 3) {
      svg.appendChild(el("polygon", {
        points: coords.map(p => `${p.x},${p.y}`).join(" "),
        fill: poly.fill || "rgba(59,130,246,.10)",
        stroke: poly.stroke || "#2563eb",
        "stroke-width": poly.strokeWidth || 2
      }));
    }
  });

  (Array.isArray(json.segments) ? json.segments : []).forEach(seg => {
    const a = points.get(seg.from);
    const b = points.get(seg.to);

    if (a && b) {
      svg.appendChild(el("line", {
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        stroke: seg.stroke || "#2563eb",
        "stroke-width": seg.strokeWidth || 2
      }));
    }
  });

  (Array.isArray(json.circles) ? json.circles : []).forEach(c => {
    const center = points.get(c.center);
    const radius = Number(c.radius);

    if (center && Number.isFinite(radius) && radius > 0 && radius < 2000) {
      svg.appendChild(el("circle", {
        cx: center.x,
        cy: center.y,
        r: radius,
        fill: c.fill || "none",
        stroke: c.stroke || "#2563eb",
        "stroke-width": c.strokeWidth || 2
      }));
    }
  });

  points.forEach(p => {
    svg.appendChild(el("circle", {
      cx: p.x,
      cy: p.y,
      r: 3.5,
      fill: "#dc2626"
    }));
  });

  (Array.isArray(json.labels) ? json.labels : []).forEach(label => {
    const p = points.get(label.point);

    if (!p || typeof label.text !== "string") return;

    const t = el("text", {
      x: p.x + 8,
      y: p.y - 8,
      fill: "#111827",
      "font-size": 14,
      "font-family": "Arial, sans-serif"
    });

    t.textContent = label.text.slice(0, 30);
    svg.appendChild(t);
  });

  container.appendChild(svg);
  return true;
}

function showFullResult(title, content) {
  result.replaceChildren();

  const heading = document.createElement("strong");
  heading.textContent = title;

  const output = document.createElement("div");
  output.className = "ai-solve-answer";

  output.style.cssText = `
    width:100%;
    text-align:left;
    overflow-wrap:anywhere;
    line-height:1.75;
    margin-top:16px;
    color:#f2f6ff;
    font-size:14px;
    white-space:normal;
  `;

  result.append(heading, output);

  (async () => {
    try {
      await ensureLibraries();

      const diagrams = [];

      let source = String(content || "").replace(
        /```diagram-json\s*([\s\S]*?)```/gi,
        (_, raw) => {
          try {
            const parsed = JSON.parse(raw.trim());
            const token = `AI_SOLVE_DIAGRAM_${diagrams.length}_TOKEN`;

            diagrams.push(parsed);
            return `\n\n${token}\n\n`;
          } catch {
            return "\n\n*(Không thể đọc dữ liệu hình minh họa.)*\n\n";
          }
        }
      );

      const html = window.marked.parse(source, {
        breaks: true,
        gfm: true
      });

      output.innerHTML = window.DOMPurify.sanitize(html);

      const walker = document.createTreeWalker(
        output,
        NodeFilter.SHOW_TEXT
      );

      const textNodes = [];

      while (walker.nextNode()) {
        textNodes.push(walker.currentNode);
      }

      textNodes.forEach(node => {
        const match = node.nodeValue.match(
          /^AI_SOLVE_DIAGRAM_(\d+)_TOKEN$/
        );

        if (!match) return;

        const index = Number(match[1]);
        const holder = document.createElement("div");

        if (renderDiagram(diagrams[index], holder)) {
          node.parentNode.replaceChild(holder, node);
        }
      });

      if (window.MathJax?.typesetPromise) {
        await window.MathJax.typesetPromise([output]);
      }
    } catch (error) {
      console.error("Render error:", error);

      output.textContent = String(content || "");
      output.style.whiteSpace = "pre-wrap";
    }
  })();
}

// --------------------------------------
// Progress
// --------------------------------------

function updateProgress(message) {
  showResult("AI SOLVE ĐANG XỬ LÝ", message);
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// --------------------------------------
// Image preview
// --------------------------------------

function renderImagePreview() {
  if (!imagePreview) return;

  imagePreview.replaceChildren();

  if (!selectedImages.length) return;

  const info = document.createElement("p");

  info.textContent =
    `Đã chọn ${selectedImages.length}/${MAX_IMAGES} ảnh`;

  info.style.cssText =
    "color:#42d9f5;font-size:12px;margin-top:15px;";

  imagePreview.appendChild(info);

  selectedImages.forEach((file, index) => {
    const item = document.createElement("div");

    item.style.cssText = `
      display:flex;
      align-items:center;
      gap:12px;
      margin-top:12px;
      padding:10px;
      background:#0b1323;
      border:1px solid rgba(255,255,255,.08);
      border-radius:10px;
      text-align:left;
    `;

    const img = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);

    img.src = objectUrl;
    img.alt = `Ảnh đề bài ${index + 1}`;

    img.style.cssText =
      "width:65px;height:65px;object-fit:cover;border-radius:8px;flex-shrink:0;";

    img.onload = () => URL.revokeObjectURL(objectUrl);

    const name = document.createElement("span");

    name.textContent = `Ảnh ${index + 1}: ${file.name}`;

    name.style.cssText =
      "color:#f2f6ff;font-size:11px;overflow-wrap:anywhere;";

    item.append(img, name);
    imagePreview.appendChild(item);
  });
}

if (taskImage) {
  taskImage.multiple = true;
  taskImage.accept = "image/*";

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

    const invalid = files.find(file =>
      !file.type.startsWith("image/") ||
      file.size > MAX_FILE_SIZE
    );

    if (invalid) {
      alert(
        "Có ảnh không hợp lệ hoặc lớn hơn 15MB. Vui lòng chọn lại ảnh."
      );

      this.value = "";
      selectedImages = [];
      renderImagePreview();
      return;
    }

    selectedImages = files;
    renderImagePreview();
  });
}

// --------------------------------------
// Image processing
// --------------------------------------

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

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const base64 = canvas.toDataURL("image/jpeg", IMAGE_QUALITY);

  if (!base64 || base64.length < 100) {
    throw new Error("Không thể chuyển ảnh sang định dạng gửi đi.");
  }

  return base64;
}

// --------------------------------------
// Read code file
// --------------------------------------

async function readCodeFile(file) {
  if (!file) return null;

  const extension = file.name.split(".").pop().toLowerCase();

  if (!["js", "java"].includes(extension)) {
    throw new Error("Chỉ hỗ trợ file JavaScript (.js) và Java (.java).");
  }

  if (file.size > MAX_CODE_SIZE) {
    throw new Error("File mã nguồn vượt quá giới hạn 500KB.");
  }

  const code = await file.text();

  if (!code.trim()) {
    throw new Error("File mã nguồn đang trống.");
  }

  return {
    code,
    fileName: file.name
  };
}

// --------------------------------------
// API requests
// --------------------------------------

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

async function extractBatch(files, batchNumber, totalBatches) {
  const images = [];

  for (const file of files) {
    images.push(await convertImageToBase64(file));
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

async function extractAllImages(files) {
  const totalBatches = Math.ceil(files.length / BATCH_SIZE);
  const extractedParts = [];

  for (let i = 0; i < totalBatches; i++) {
    const batch = files.slice(
      i * BATCH_SIZE,
      (i + 1) * BATCH_SIZE
    );

    updateProgress(
      `Đang đọc nhóm ảnh ${i + 1}/${totalBatches}...`
    );

    const extractedText = await extractBatch(
      batch,
      i + 1,
      totalBatches
    );

    extractedParts.push(
      `\n\n========== NHÓM ẢNH ${i + 1} ==========\n\n${extractedText}`
    );

    if (i < totalBatches - 1) {
      await delay(800);
    }
  }

  return extractedParts.join("\n\n");
}

async function finalizeQuestions(text, extractedText) {
  updateProgress(
    "Đã đọc xong ảnh. Đang tổng hợp và giải đề..."
  );

  const data = await postJSON(API_FINALIZE, {
    text,
    extractedText
  });

  return data.answer;
}

async function solveTextOrUrl(text, link, codeFile = null, images = []) {
  updateProgress("Đang gửi nội dung đến AI SOLVE...");

  const body = {
    text,
    url: link
  };

  if (codeFile) {
    body.code = codeFile.code;
    body.fileName = codeFile.fileName;
  }

  if (images.length) {
    body.images = [];

    for (let i = 0; i < images.length; i++) {
      updateProgress(
        `Đang chuẩn bị ảnh ${i + 1}/${images.length}...`
      );

      body.images.push(
        await convertImageToBase64(images[i])
      );
    }
  }

  const data = await postJSON(API_SOLVE, body);

  return data.answer;
}

// --------------------------------------
// Main solve
// --------------------------------------

async function solveTask() {
  if (isProcessing) return;

  const text = taskText ? taskText.value.trim() : "";
  const link = taskLink ? taskLink.value.trim() : "";
  const files = selectedImages.slice();
  const codeFile = selectedCodeFile;

  if (!text && !link && !files.length && !codeFile) {
    alert("Hãy nhập đề bài, đường link hoặc tải ảnh/file mã nguồn.");
    return;
  }

  if (files.length > MAX_IMAGES) {
    alert(`Chỉ được chọn tối đa ${MAX_IMAGES} ảnh.`);
    return;
  }

  // Khi có file mã nguồn và ảnh:
  // /api/solve nhận tối đa 10 ảnh cùng file mã nguồn.
  if (codeFile && files.length > 10) {
    alert(
      "Khi gửi kèm file mã nguồn, anh chỉ có thể gửi tối đa 10 ảnh trong cùng một lần. Hãy giảm số ảnh hoặc xử lý riêng."
    );
    return;
  }

  isProcessing = true;
  solveBtn.disabled = true;
  solveBtn.textContent = "ĐANG XỬ LÝ...";

  try {
    let answer;

    const codeData = await readCodeFile(codeFile);

    if (codeData) {
      updateProgress(
        `Đang đọc file mã nguồn ${codeData.fileName}...`
      );

      answer = await solveTextOrUrl(
        text,
        link,
        codeData,
        files
      );

    } else if (files.length) {
      const extractedText = await extractAllImages(files);

      if (extractedText.length > 145000) {
        throw new Error(
          "Nội dung trích xuất quá dài. Vui lòng giảm số ảnh hoặc chia đề thành nhiều phần."
        );
      }

      answer = await finalizeQuestions(
        text + (
          link
            ? `\n\nĐường link tham khảo: ${link}`
            : ""
        ),
        extractedText
      );

    } else {
      answer = await solveTextOrUrl(text, link);
    }

    if (!answer) {
      throw new Error("AI SOLVE không trả về lời giải.");
    }

    showFullResult("KẾT QUẢ GIẢI BÀI", answer);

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

if (solveBtn) {
  solveBtn.addEventListener("click", solveTask);
}

console.log("AI SOLVE SHARED FRONTEND READY");
console.log("Multi-image support:", MAX_IMAGES);
console.log("Batch size:", BATCH_SIZE);
console.log("Java + JavaScript file reading: enabled");
console.log("MathJax + Markdown rendering: enabled");
