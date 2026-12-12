
"use strict";

const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Cho phép website gửi yêu cầu đến backend
app.use(cors({
  origin: "*"
}));

app.use(express.json({ limit: "10mb" }));

// Kiểm tra backend
app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "AI SOLVE Backend is running!"
  });
});

// API phân tích đề bài (sẽ kết nối AI ở bước tiếp theo)
app.post("/api/solve", async (req, res) => {
  try {
    const { text, image, url } = req.body;

    if (!text && !image && !url) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp đề bài."
      });
    }

    res.json({
      success: true,
      message: "Đã nhận dữ liệu đề bài.",
      received: {
        text: Boolean(text),
        image: Boolean(image),
        url: Boolean(url)
      }
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Lỗi máy chủ."
    });
  }
});

// Khởi động máy chủ
app.listen(PORT, () => {
  console.log(`AI SOLVE running on port ${PORT}`);
});
