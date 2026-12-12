

"use strict";

const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "10mb" }));

// Kiểm tra backend
app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "AI SOLVE Backend is running!",
    ai: "Gemini"
  });
});

// AI giải đề bằng Gemini
app.post("/api/solve", async (req, res) => {
  try {
    const { text, image, url } = req.body;

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "Chưa cấu hình GEMINI_API_KEY trên Render."
      });
    }

    if (!text && !image) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đề bài hoặc tải ảnh."
      });
    }

    if (url && !text && !image) {
      return res.status(400).json({
        success: false,
        message: "Chức năng đọc đề từ đường link chưa được tích hợp."
      });
    }

    const parts = [];

parts.push({
  text: `Bạn là AI SOLVE, chuyên giải bài tập.

YÊU CẦU:
- Ưu tiên đưa ra đáp án chính xác, ngắn gọn.
- Không phân tích đề bài.
- Không nhắc lại đề bài.
- Không trình bày công thức dài dòng.
- Không thêm lời chào hoặc kết luận thừa.
- Với trắc nghiệm: chỉ cần ghi đáp án và nội dung lựa chọn.
- Với tự luận: ghi kết quả, kèm các bước tính tối thiểu nếu cần.
- Nếu không đủ dữ kiện, nói rõ điều đó.

ĐỀ BÀI:
${text || "Hãy đọc và giải bài tập trong ảnh."}`
});
    // Xử lý ảnh Base64
    if (image) {
      let base64 = image;
      let mimeType = "image/jpeg";

      if (image.startsWith("data:")) {
        const match = image.match(
          /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
        );

        if (!match) {
          return res.status(400).json({
            success: false,
            message: "Định dạng ảnh không hợp lệ."
          });
        }

        mimeType = match[1];
        base64 = match[2];
      }

      if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
        return res.status(400).json({
          success: false,
          message: "Chỉ hỗ trợ ảnh JPG, PNG và WEBP."
        });
      }

      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: base64
        }
      });
    }

    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{ parts }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data);

      return res.status(response.status).json({
        success: false,
        message: data.error?.message || "Gemini không thể xử lý yêu cầu."
      });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("\n")
      .trim();

    if (!answer) {
      return res.status(502).json({
        success: false,
        message: "Gemini chưa trả về lời giải."
      });
    }

    res.json({
      success: true,
      message: "Giải bài thành công!",
      answer
    });

  } catch (error) {
    console.error("Server error:", error);

    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ khi giải bài."
    });
  }
});

app.listen(PORT, () => {
  console.log(`AI SOLVE running on port ${PORT}`);
});
