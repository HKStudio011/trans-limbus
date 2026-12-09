# Thiết kế README, CI và Release Actions cho Trans Limbus

## Mục đích

Chuẩn hóa tài liệu cho người dùng và người đóng góp, thêm kiểm tra dữ liệu tự động trên pull request, tạo GitHub Release có ZIP cài đặt, và bảo vệ `master` bằng quy trình pull request.

## Phạm vi

- Tạo `README.md` bằng tiếng Việt: giới thiệu, thống kê nội dung, hướng dẫn cài đặt, QA, release và đóng góp.
- Tạo `.github/workflows/validate.yml`: kiểm tra dữ liệu trên PR và push lên `master`.
- Tạo `.github/workflows/release.yml`: kiểm tra điều kiện phát hành, đóng gói `Work/`, tạo GitHub Release và đính kèm ZIP.
- Cập nhật mô tả và topics trong About của repository.
- Bảo vệ `master`: bắt buộc pull request và trạng thái `validate` thành công, chặn force-push/xóa nhánh, áp dụng cho admin.

## Không phạm vi

- Không thay đổi bản dịch hoặc cấu trúc dữ liệu trong `Work/`.
- Không thay đổi release `HK_V281126_By_AI` trên máy.
- Không tạo GitHub Release thật trong lúc triển khai/kiểm thử.
- Không đưa `tools/qa/open-items.json` đang thay đổi ngoài phạm vi vào commit.
- Không yêu cầu approving review vì repository chỉ có một người duy trì và họ không thể tự approve PR của mình.

## Hiện trạng

- Chưa có `README.md` hay `.github/workflows/`.
- `Work/` hiện có 2.470 JSON và 2 TTF, khoảng 31 MB.
- `tools/qa/progress.json` đang có `pending=0`, `in_progress=0`.
- GitHub `master` là nhánh mặc định; `gh` đã xác thực và đủ quyền cấu hình repository.

## Các phương án đã xem xét

### A. Hai workflow: CI và Release riêng — chọn

- `validate.yml` chạy trên PR/push và trở thành required status check.
- `release.yml` chỉ chạy khi được yêu cầu, kiểm tra điều kiện và đóng gói.
- Ưu điểm: lỗi dữ liệu bị chặn trước khi merge; release có cùng tiêu chuẩn kiểm tra.

### B. Chỉ có Release Action — loại

- Ít việc hơn nhưng lỗi có thể được merge trước khi phát hiện.

### C. Đóng gói thủ công ngoài máy — loại

- Không đáp ứng mục tiêu tự động hóa và khó truy vết.

## Quyết định triển khai

### README

- Badge validate và release mới nhất.
- Giới thiệu bản dịch, thống kê nội dung, yêu cầu và cách cài đặt.
- Hướng dẫn tải ZIP từ Releases, giải nén vào `LimbusCompany_Data/Lang/`, rồi đặt `config.json["lang"]` đúng thư mục release.
- Hướng dẫn QA bằng `tools/qa/progress.mjs`, `apply.mjs`, biến môi trường `LIMBUS_EN/KR/JP`.
- Hướng dẫn đóng góp qua PR và quy trình phát hành; liên kết `AGENTS.md` cho quy tắc dịch chi tiết.

### Validate workflow

- Chạy trên `pull_request` và `push` tới `master`.
- Sử dụng Node 22 và dữ liệu trong repository; không yêu cầu cài game.
- Parse mọi JSON trong `Work/`, yêu cầu root object có `dataList` là array.
- Báo số lượng JSON/TTF và lỗi theo đường dẫn cụ thể; thất bại nếu có lỗi.
- Job name: `validate`, dùng làm required status check.

### Release workflow

- Hỗ trợ `workflow_dispatch` với `version` tùy chọn và push tag `HK_V*_By_AI`.
- Version phải khớp `HK_V[0-9]{6}_By_AI`.
- Chặn nếu `pending` hoặc `in_progress` trong `tools/qa/progress.json` khác 0.
- Chạy lại kiểm tra JSON như validate workflow.
- Chỉ đóng gói `Work/`; không gồm `tools/` hay tài liệu phát triển.
- ZIP có thư mục gốc `HK_Vddmmyy_By_AI/` chứa toàn bộ nội dung `Work/`.
- Tạo GitHub Release và đính kèm ZIP, SHA, số tệp và hướng dẫn cài đặt.
- Dùng `contents: write` chỉ cho job release và concurrency để tránh hai release trùng tag.

### About và bảo vệ nhánh

- Mô tả About bằng tiếng Việt ngắn gọn; thêm topics `limbus-company`, `vietnamese`, `localization`, `translation`, `game-localization`.
- `master` yêu cầu pull request và `validate` thành công trước khi merge.
- Không yêu cầu approving review.
- Chặn force-push và xóa nhánh; áp dụng cho admin.
- Chỉ bật bảo vệ sau khi workflow validate đã có trên `master` để tránh khóa PR do thiếu status check.

## Kiểm chứng

- Kiểm tra YAML parse và tham chiếu hành động hợp lệ.
- Chạy cùng thuật toán kiểm tra JSON trên máy, xác nhận 2.470 JSON và 2 TTF hiện tại.
- Chạy đóng gói ZIP thử ngoài thư mục tạm, kiểm tra cấu trúc thư mục gốc và danh sách nội dung khớp `Work/`.
- Không tạo GitHub Release thật trong lúc kiểm thử.
- Xác nhận `tools/qa/open-items.json` không xuất hiện trong commit.

## Thứ tự áp dụng

1. Viết README, validate workflow, release workflow và tài liệu kiểm chứng.
2. Kiểm thử cục bộ.
3. Commit/push các tệp sau khi được xác nhận.
4. Cập nhật About và bật bảo vệ `master` sau khi `validate` đã tồn tại trên `master`.
