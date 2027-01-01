import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize, Observable, of, shareReplay, tap } from 'rxjs';
import { UserService } from './user.service';
import { NotifyService } from '../shared/notify.service';
import { LoginResponse, RegisterRequest, ResetPasswordRequest, ROLE_ADMIN, UserInfo } from '../models/user';

const STORAGE_KEY = 'auth';
const EXPIRED_MESSAGE = 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại';
// setTimeout chỉ nhận tối đa 2^31-1 ms (~24,8 ngày), quá mức này thì không hẹn giờ
const MAX_TIMEOUT = 2 ** 31 - 1;

interface SavedLogin extends LoginResponse {
  expiresAt: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private userService = inject(UserService);
  private notify = inject(NotifyService);
  private router = inject(Router);
  private expiryTimer: ReturnType<typeof setTimeout> | null = null;
  // Request lấy quyền đang chạy: nhiều nơi gọi cùng lúc (mở trang, guard admin, lỗi 403) thì dùng chung
  private refreshing: { userId: number; request: Observable<UserInfo> } | null = null;

  readonly user = signal<SavedLogin | null>(this.load());
  readonly isLoggedIn = computed(() => this.user() !== null);
  readonly isAdmin = computed(() => this.user()?.role === ROLE_ADMIN);
  readonly token = computed(() => this.user()?.token ?? null);

  constructor() {
    this.scheduleExpiry();
  }

  login(username: string, password: string) {
    return this.http.post<LoginResponse>('/api/users/login', { username, password }).pipe(
      tap(res => {
        const saved: SavedLogin = { ...res, expiresAt: Date.now() + res.expiresIn * 1000 };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
        this.user.set(saved);
        this.scheduleExpiry();
      })
    );
  }

  register(data: RegisterRequest) {
    return this.http.post<UserInfo>('/api/users/register', data);
  }

  resetPassword(data: ResetPasswordRequest) {
    return this.http.post<void>('/api/users/reset-password', data);
  }

  // Quyền lưu trong localStorage có thể đã cũ (admin khác vừa đổi quyền): lấy lại từ backend
  refreshUser(): Observable<UserInfo | null> {
    const current = this.user();
    if (!current) {
      return of(null);
    }
    if (this.refreshing?.userId === current.userId) {
      return this.refreshing.request;
    }
    const request = this.userService.getInformation(current.userId).pipe(
      tap(info => {
        // Đã đăng xuất hoặc đổi tài khoản trong lúc chờ thì bỏ qua
        const latest = this.user();
        if (latest?.userId !== info.id) {
          return;
        }
        // Lấy bản mới nhất: có thể vừa đăng nhập lại và nhận token mới trong lúc chờ
        const saved: SavedLogin = { ...latest, username: info.username, role: info.role };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
        this.user.set(saved);
      }),
      finalize(() => {
        if (this.refreshing?.request === request) {
          this.refreshing = null;
        }
      }),
      shareReplay({ bufferSize: 1, refCount: true })
    );
    this.refreshing = { userId: current.userId, request };
    return request;
  }

  logout() {
    localStorage.removeItem(STORAGE_KEY);
    this.user.set(null);
    this.clearExpiryTimer();
  }

  // Guard dùng: token hết hạn thì đăng xuất (có báo), trả về true nếu vẫn còn đăng nhập.
  // Không tự chuyển trang, guard sẽ trả về trang đăng nhập
  hasValidSession(): boolean {
    if (this.isExpired()) {
      this.endSession(false);
    }
    return this.user() !== null;
  }

  // Interceptor dùng: token hết hạn thì không gửi nữa, đăng xuất và chuyển về trang đăng nhập
  validToken(): string | null {
    if (this.isExpired()) {
      this.endSession(true);
      return null;
    }
    return this.token();
  }

  private isExpired(): boolean {
    const user = this.user();
    return user !== null && user.expiresAt <= Date.now();
  }

  private endSession(redirect: boolean) {
    this.logout();
    this.notify.error(EXPIRED_MESSAGE);
    const url = this.router.url;
    // Đang chuyển trang thì guard lo việc chuyển hướng, tránh hai lần chuyển trang chồng nhau
    if (redirect && !this.router.currentNavigation() && !url.startsWith('/login')) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: url } });
    }
  }

  // Hẹn giờ tự đăng xuất đúng lúc token hết hạn
  private scheduleExpiry() {
    this.clearExpiryTimer();
    const user = this.user();
    if (!user) {
      return;
    }
    const delay = user.expiresAt - Date.now();
    // Quá xa thì bỏ qua: guard và interceptor vẫn kiểm tra hạn token mỗi lần dùng
    if (delay > MAX_TIMEOUT) {
      return;
    }
    this.expiryTimer = setTimeout(() => {
      this.expiryTimer = null;
      if (this.user()) {
        this.endSession(true);
      }
    }, Math.max(0, delay));
  }

  private clearExpiryTimer() {
    if (this.expiryTimer !== null) {
      clearTimeout(this.expiryTimer);
      this.expiryTimer = null;
    }
  }

  // Token hết hạn thì coi như chưa đăng nhập
  private load(): SavedLogin | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    // Dữ liệu hỏng hoặc sai dạng (bị sửa tay, phiên bản cũ) thì coi như chưa đăng nhập
    let saved: unknown;
    try {
      saved = JSON.parse(raw);
    } catch {
      saved = null;
    }
    if (!isSavedLogin(saved) || saved.expiresAt < Date.now()) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return saved;
  }
}

function isSavedLogin(value: unknown): value is SavedLogin {
  const saved = value as Partial<SavedLogin> | null;
  return typeof saved === 'object' && saved !== null
    && typeof saved.token === 'string' && saved.token !== ''
    && typeof saved.expiresAt === 'number' && typeof saved.userId === 'number';
}
