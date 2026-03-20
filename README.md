# 🚀 FinanceAI - Web3 Financial Prediction Platform

Dự án kết hợp giữa công nghệ **Web3 (Blockchain)** để quản lý tài sản và **AI (Trí tuệ nhân tạo)** để dự đoán thị trường tài chính. 

> **🔥 CẬP NHẬT KIẾN TRÚC MỚI:** Hệ thống Backend đã được nâng cấp toàn diện từ Node.js/Express sang **ASP.NET Core (C#) Clean Architecture** để đáp ứng khả năng mở rộng (Scalability), xử lý Realtime mạnh mẽ hơn với SignalR và tổ chức code chuẩn Enterprise.

---

## 🏗️ Cấu trúc dự án (Monorepo)

- `src/` : Core Backend ASP.NET Core (Web API, Application, Domain, Infrastructure).
- `velo-web/` : Frontend Next.js (Tích hợp NextAuth, Web3 Wagmi, SignalR Client).
- `velo-ai/` : Service AI Python dự đoán giá chứng khoán/crypto (Sắp tích hợp).
- `docker-compose.yml` : Hạ tầng Database (PostgreSQL).

---

## 🛠️ Hướng dẫn khởi động hệ thống (Local Development)

Hệ thống yêu cầu chạy song song 3 dịch vụ. Vui lòng mở 3 cửa sổ Terminal và thực hiện theo thứ tự sau:

### Bước 1: Khởi động Database (Docker)
Yêu cầu đã cài đặt Docker Desktop. Mở Terminal ở thư mục gốc của dự án:

docker compose up -d

### Bước 2: Khởi động Backend (.NET Core)
Yêu cầu đã cài đặt .NET 8 SDK.

dotnet run --project src/FinanceAI.API
Backend sẽ chạy tại: http://localhost:5158

Bước 3: Khởi động Frontend (Next.js)
Yêu cầu đã cài đặt Node.js. Mở Terminal mới, di chuyển vào thư mục velo-web:

cd velo-web
npm install

npm run dev
Frontend sẽ chạy tại: http://localhost:3000


