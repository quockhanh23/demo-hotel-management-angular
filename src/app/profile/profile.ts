import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { UserService } from '../service/user.service';
import { UploadService } from '../service/upload.service';
import { AuthService } from '../service/auth.service';
import { NotifyService } from '../shared/notify.service';
import { toDateInput } from '../shared/utils';
import { ROLE_ADMIN, UserInfo } from '../models/user';

@Component({
  selector: 'app-profile',
  imports: [FormsModule, DatePipe],
  templateUrl: './profile.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Profile implements OnInit {
  private userService = inject(UserService);
  private uploadService = inject(UploadService);
  private notify = inject(NotifyService);
  private router = inject(Router);
  protected auth = inject(AuthService);
  protected readonly ROLE_ADMIN = ROLE_ADMIN;

  private readonly userId = this.auth.user()!.userId;
  readonly info = signal<UserInfo | null>(null);
  readonly phone = signal('');
  readonly dateOfBirth = signal('');
  readonly avatar = signal('');
  readonly oldPassword = signal('');
  readonly newPassword = signal('');
  readonly confirmPassword = signal('');

  // Dùng chung request lấy thông tin với lúc mở trang (AuthService.refreshUser), không gọi 2 lần
  ngOnInit() {
    this.auth.refreshUser().subscribe(this.notify.handle(res => {
      if (res) {
        this.setInfo(res);
      }
    }));
  }

  save() {
    this.userService.updateInformation(this.userId, {
      phone: this.phone(),
      dateOfBirth: this.dateOfBirth() || null,
      avatar: this.avatar() || null
    }).subscribe(this.notify.handle(res => {
      this.setInfo(res);
      this.notify.success('Đã lưu thông tin');
    }));
  }

  // Chỉ admin được tải ảnh lên máy chủ, người dùng thường dán link ảnh
  uploadAvatar(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) {
      return;
    }
    this.uploadService.uploadImage(file).subscribe(this.notify.handle(res => {
      this.avatar.set(res.url);
      this.notify.success('Đã tải ảnh lên, bấm Lưu để cập nhật');
    }));
  }

  changePassword() {
    if (this.newPassword() !== this.confirmPassword()) {
      this.notify.error('Mật khẩu nhập lại không khớp');
      return;
    }
    this.userService.changePassword({
      oldPassword: this.oldPassword(),
      newPassword: this.newPassword(),
      confirmPassword: this.confirmPassword()
    }).subscribe(this.notify.handle(() => {
      // Backend thu hồi mọi token khi đổi mật khẩu: đăng xuất luôn (không báo "phiên hết hạn")
      this.auth.logout();
      this.notify.success('Đã đổi mật khẩu, vui lòng đăng nhập lại');
      this.router.navigate(['/login']);
    }));
  }

  private setInfo(info: UserInfo) {
    this.info.set(info);
    this.phone.set(info.phone ?? '');
    this.dateOfBirth.set(toDateInput(info.dateOfBirth));
    this.avatar.set(info.avatar ?? '');
  }
}
