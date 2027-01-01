import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../service/auth.service';

// Chưa đăng nhập (hoặc token đã hết hạn) thì chuyển sang trang đăng nhập, đăng nhập xong quay lại trang đang mở
export const authGuard: CanActivateFn = (_route, state) =>
  inject(AuthService).hasValidSession() ||
  inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });

// Hỏi lại quyền từ backend trước khi vào trang admin, phòng trường hợp vừa bị bỏ quyền admin
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const login = () => router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  // Bị đăng xuất (token hỏng, tài khoản bị khóa) thì về trang đăng nhập; còn đăng nhập mà không phải admin thì về trang chủ
  const fallback = () => (auth.isLoggedIn() ? router.createUrlTree(['/hotels']) : login());
  if (!auth.hasValidSession()) {
    return login();
  }
  if (!auth.isAdmin()) {
    return fallback();
  }
  return auth.refreshUser().pipe(
    map(() => auth.isAdmin() || fallback()),
    catchError(() => of(fallback()))
  );
};
