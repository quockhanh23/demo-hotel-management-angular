# Demo Hotel Management (Angular)

Giao diện cho backend `demo-hotel-management-spring`.

## Yêu cầu

- Node.js 20.19 trở lên (Angular 21)
- Backend chạy ở `http://localhost:8080`

## Chạy

```bash
npm install
npm start
```

Mở http://localhost:4200. Mọi request `/api` được chuyển sang backend qua `proxy.conf.json`, nên không cần cấu hình CORS.

Khi build bản chạy thật (`npm run build`), frontend vẫn gọi `/api` trên cùng tên miền, nên cần đặt thư mục `dist/` và backend sau cùng một web server (ví dụ Nginx chuyển `/api` sang cổng 8080).

## Chức năng

| Trang | Ai dùng | Nội dung |
|---|---|---|
| Đăng nhập, Đăng ký, Quên mật khẩu | Khách | Quên mật khẩu dùng mã pin 8 số đặt lúc đăng ký |
| Khách sạn | Mọi người | Danh sách khách sạn; admin thêm / sửa / xóa |
| Chi tiết khách sạn | Mọi người | Xem phòng, tìm phòng trống theo ngày, đặt phòng; admin thêm / sửa / xóa phòng |
| Đơn đặt phòng | Đã đăng nhập | Đơn của mình (admin xem tất cả, lọc theo mã khách) |
| Chi tiết đơn | Đã đăng nhập | Đổi ngày, hủy đơn, thêm / bỏ dịch vụ, xem thanh toán; admin ghi nhận / sửa thanh toán, hoàn thành đơn |
| Hồ sơ | Đã đăng nhập | Sửa số điện thoại, ngày sinh, ảnh đại diện; đổi mật khẩu |
| Dịch vụ | Admin | Thêm / sửa / ngừng cung cấp / xóa dịch vụ |
| Người dùng | Admin | Đổi trạng thái, cấp / bỏ quyền admin, vô hiệu hóa / xóa tài khoản |

## Cấu trúc

```
src/app
├── models/        kiểu dữ liệu trả về từ API
├── service/       gọi API (mỗi nhóm API một service)
├── interceptor/   gắn token, tự đăng xuất khi token hết hạn
├── guard/         chặn trang cần đăng nhập / cần quyền admin
├── shared/        phân trang, thông báo, hàm tiện ích
├── header/
├── auth/          đăng nhập, đăng ký, quên mật khẩu
├── hotel/         danh sách và chi tiết khách sạn
├── booking/       danh sách và chi tiết đơn
├── profile/
└── admin/         quản lý dịch vụ, người dùng
```
