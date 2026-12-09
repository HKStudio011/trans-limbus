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
