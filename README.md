# Trans Limbus — Bản dịch tiếng Việt cho Limbus Company

[![validate](https://github.com/HKStudio011/trans-limbus/actions/workflows/validate.yml/badge.svg)](https://github.com/HKStudio011/trans-limbus/actions/workflows/validate.yml)
[![Latest release](https://img.shields.io/github/v/release/HKStudio011/trans-limbus?label=Latest%20release)](https://github.com/HKStudio011/trans-limbus/releases/latest)

Bản dịch tiếng Việt cho **Limbus Company**, gồm dữ liệu JSON và font hiển thị. Đây là repository dữ liệu — **không có application code và không cần build**.

## Nội dung

- **2.470 tệp JSON** đã dịch: story, gameplay, RPGSystem, UI, voice và các nội dung khác.
- **2 font TTF** trong `Work/Font/`.
- Lịch sử thay đổi theo từng batch trên Git.
- Quy trình kiểm tra dữ liệu trên pull request và đóng gói release ZIP tự động.

`Work/` là bộ dữ liệu thành phẩm được đóng gói; `tools/` chỉ chứa công cụ phát triển và **không** nằm trong release ZIP.

## Tải bản dịch

1. Mở trang **[Releases](https://github.com/HKStudio011/trans-limbus/releases)**.
2. Tải ZIP mới nhất có tên dạng `HK_Vddmmyy_By_AI.zip`.
3. Giải nén ZIP vào thư mục `LimbusCompany_Data/Lang/` của game.

Sau khi giải nén, cấu trúc phải như sau:

```text
LimbusCompany_Data/
└── Lang/
    └── HK_Vddmmyy_By_AI/
        ├── AbEvents.json
        ├── StoryData/
        ├── RPGSystem/
        └── Font/
```

## Cài đặt

1. **Thoát game** và sao lưu `config.json` hiện có.
2. Giải nén release vào `LimbusCompany_Data/Lang/` như hướng dẫn trên.
3. Mở `config.json` và đặt `lang` đúng tên thư mục release:

   ```json
   {
     "lang": "HK_Vddmmyy_By_AI",
     "titleFont": "",
     "contextFont": "",
     "samplingPointSize": 78,
     "padding": 5
   }
   ```

   Giữ nguyên các giá trị khác nếu bạn đã tùy chỉnh chúng; chỉ thay `lang` khi cần.

4. Khởi động lại game và chọn bản dịch vừa cài.

Khi nâng cấp, nên giữ thư mục release cũ cho tới khi xác nhận bản mới hoạt động. Chỉ chuyển `lang` sau khi thư mục mới đã có đầy đủ tệp.

## Kiểm tra dữ liệu

Yêu cầu **Node.js 22+**.

Kiểm tra toàn bộ JSON trong `Work/` mà không thay đổi dữ liệu:

```powershell
node tools/ci/validate-work.mjs
```

Validator chấp nhận cả JSON có BOM và không BOM. Mọi JSON phải parse được và có `dataList` là array, trừ các placeholder rỗng `{}` hợp lệ.

Khi phát hành, tiến trình cũng phải hoàn tất:

```powershell
node tools/ci/validate-work.mjs --require-complete
```

Lệnh này chặn release nếu `pending` hoặc `in_progress` trong `tools/qa/progress.json` khác 0.

## Đóng góp bản dịch

1. Tạo nhánh mới từ `master`.
2. Sao chép tệp nguồn cần dịch vào `Work/`, bỏ prefix `EN_` trong tên tệp.
3. Chỉ dịch giá trị chuỗi hiển thị; giữ nguyên `id`, `key`, `model`, `speaker`, `teller`, `personalityid`, cấu trúc, tag màu và placeholder như `{0}`/`{1}`.
4. Đối chiếu nguồn EN/KR/JP khi cần và chạy QA trước khi commit.
5. Mở pull request về `master`. PR phải có workflow **validate** xanh; không yêu cầu approving review.

Các lệnh QA thường dùng:

```powershell
node tools/qa/progress.mjs status
node tools/qa/progress.mjs next 10
node tools/qa/progress.mjs claim 10
node tools/qa/progress.mjs dump <file> <start> <count>
node tools/qa/progress.mjs verify <file...>
node tools/qa/apply.mjs <file> <replacements.json>
```

Nếu nguồn game nằm ngoài thư mục mặc định, đặt biến môi trường trước khi chạy QA:

```powershell
$env:LIMBUS_EN = 'E:\SteamLibrary\steamapps\common\Limbus Company\LimbusCompany_Data\Assets\Resources_moved\Localize\en'
$env:LIMBUS_KR = 'E:\SteamLibrary\steamapps\common\Limbus Company\LimbusCompany_Data\Assets\Resources_moved\Localize\kr'
$env:LIMBUS_JP = 'E:\SteamLibrary\steamapps\common\Limbus Company\LimbusCompany_Data\Assets\Resources_moved\Localize\jp'
```

Xem thêm quy tắc chi tiết trong **[AGENTS.md](AGENTS.md)**.

## Quy trình release

Workflow [release.yml](.github/workflows/release.yml) chỉ chạy khi:

- Chạy thủ công bằng **`workflow_dispatch`** — có thể nhập `version`, hoặc để trống để dùng ngày UTC hiện tại.
- Push tag khớp `HK_V*_By_AI`.

Trước khi đóng gói, workflow sẽ:

1. Kiểm tra version theo dạng `HK_Vddmmyy_By_AI`.
2. Kiểm tra toàn bộ JSON và yêu cầu `pending = in_progress = 0`.
3. Đóng gói **chỉ `Work/`** dưới thư mục gốc `HK_Vddmmyy_By_AI/`.
4. Tạo GitHub Release và đính kèm ZIP cùng hướng dẫn cài đặt, SHA và số tệp.

Workflow [validate.yml](.github/workflows/validate.yml) chạy trên pull request và push lên `master`; nó không tự tạo release sau mỗi merge.
