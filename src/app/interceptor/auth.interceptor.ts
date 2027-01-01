import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { USER_INFO_URL } from '../service/user.service';

// Đăng nhập, đăng ký, quên mật khẩu không gửi token: token cũ hỏng sẽ khiến backend trả 401
const PUBLIC_URLS = ['/api/users/login', '/api/users/register', '/api/users/reset-password'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (PUBLIC_URLS.includes(req.url)) {
    return next(req);
  }
  // Token đã hết hạn thì không gửi kèm: validToken() đăng xuất và chuyển về trang đăng nhập
  const token = auth.validToken();
  if (!token) {
    return next(req);
  }

  // Đang chuyển trang thì để guard tự chuyển hướng, tránh hai lần chuyển trang chồng nhau
  const goToLogin = () => {
    if (!router.currentNavigation() && !router.url.startsWith('/login')) {
      router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
    }
  };

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((err: HttpErrorResponse) => {
      // Bị từ chối quyền: có thể vừa bị bỏ quyền admin, cập nhật lại để ẩn các nút admin.
      // Chính request lấy quyền bị 403 thì thôi, tránh gọi lại vòng lặp
      if (err.status === 403 && req.url !== USER_INFO_URL) {
        auth.refreshUser().subscribe({ error: () => {} });
      }
      if (err.status !== 401) {
        return throwError(() => err);
      }
      // Token hết hạn, bị thu hồi (đổi mật khẩu) hoặc tài khoản bị khóa: đăng xuất
      auth.logout();
      // Thao tác ghi (POST, DELETE...) không gửi lại: về trang đăng nhập ngay
      if (req.method !== 'GET') {
        goToLogin();
        return throwError(() => err);
      }
      // Lệnh đọc gửi lại một lần không kèm token: API công khai (xem khách sạn, phòng) vẫn chạy,
      // API cần đăng nhập (401/403) thì chuyển về trang đăng nhập
      return next(req).pipe(
        catchError((retryErr: HttpErrorResponse) => {
          if (retryErr.status === 401 || retryErr.status === 403) {
            goToLogin();
          }
          return throwError(() => retryErr);
        })
      );
    })
  );
};
