# MonAI · Kiểm tra chuyển tiền

Frontend tách từ nhánh `dev/version9` của MonAI, commit `61f2f84`. Giao diện gọi `/api/*` trên cùng tên miền. Vercel chuyển tiếp các yêu cầu này tới backend Azure theo `vercel.json`.

## Chạy trên máy

Dùng Node.js 22 và npm.

```bash
npm ci
npm run dev
```

Mở [trang demo](http://localhost:3000/#demo). Vite mặc định dùng cùng backend với Vercel. Đặt biến môi trường `API_TARGET` trước khi chạy nếu muốn dùng một backend khác.

Để thử bản build, chạy `npm run build` rồi `npm run preview` và mở địa chỉ Vite in trong terminal.

## Deploy trên Vercel

Import repo `DanielQH07/MonAI-frontend`, chọn nhánh `main` và giữ Root Directory ở gốc repo. Cấu hình có sẵn trong `vercel.json` dùng lệnh `npm run build`, xuất ra `frontend/dist` và chuyển tiếp `/api/*`. Các khóa API được cấu hình ở backend Azure.

Sau khi deploy, mở địa chỉ HTTPS của dự án với `/#demo` để chọn một ca mẫu.

## Tài khoản dùng thử

- Email `demo@kiemtra.vn`
- Mật khẩu `Demo@2026`
