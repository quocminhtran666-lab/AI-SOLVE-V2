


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
    ai: "Gemini",
    mode: "SMART"
  });
});

// AI SOLVE - SMART MODE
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
        message: "Vui lòng cung cấp đề bài hoặc ảnh."
      });
    }

    if (url && !text && !image) {
      return res.status(400).json({
        success: false,
        message: "Chức năng đọc link chưa được tích hợp."
      });
    }

    // Hướng dẫn AI tự điều chỉnh cách giải
    const parts = [{
      text: `Bạn là AI SOLVE, trợ lý giải bài tập thông minh.

CHẾ ĐỘ SMART:
Tự nhận diện dạng bài và chọn cách trả lời phù hợp.

1. TRẮC NGHIỆM:
- Ưu tiên ghi đáp án A, B, C hoặc D.
- Kèm nội dung đáp án nếu cần.
- Không giải thích dài dòng.

2. TOÁN HỌC:
- Đưa ra phép tính cần thiết.
- Trình bày ngắn gọn.
- Ghi đáp án cuối cùng rõ ràng.

3. TỰ LUẬN:
- Giải đầy đủ các ý quan trọng.
- Không bỏ qua lập luận cần thiết.
- Không diễn giải lan man.

4. LÝ THUYẾT:
- Trả lời trực tiếp trọng tâm.
- Không nhắc lại đề bài.
- Không thêm thông tin thừa.

5. BÀI KHÓ:
- Tăng mức độ giải thích khi cần.
- Ưu tiên độ chính xác hơn độ ngắn.

QUY TẮC:
- Không chào hỏi.
- Không tự bịa dữ kiện.
- Nếu đề thiếu thông tin, nói rõ.
- Chỉ đưa ra kết quả khi có đủ căn cứ.
- Sử dụng tiếng Việt.

ĐỀ BÀI:
${text || "Hãy đọc nội dung trong ảnh và giải bài tập."}`
    }];

    // Xử lý ảnh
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

      if (
        !["image/jpeg", "image/png", "image/webp"].includes(mimeType)
      ) {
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

    // Model Gemini
    const model =
      process.env.GEMINI_MODEL || "gemini-2.5-flash";

    // Gửi yêu cầu đến Gemini
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2048
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data);

      return res.status(502).json({
        success: false,
        message:
          data.error?.message || "Gemini không thể xử lý yêu cầu."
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

    return res.json({
      success: true,
      message: "Giải bài thành công!",
      mode: "SMART",
      answer
    });

  } catch (error) {
    console.error("Server error:", error);

    return res.status(500).json({
      success: false,
      message: "Lỗi máy chủ khi giải bài."
    });
  }
});

// Khởi động server
app.listen(PORT, () => {
  console.log(`AI SOLVE SMART running on port ${PORT}`);
});
