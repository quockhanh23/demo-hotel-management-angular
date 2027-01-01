import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { NotifyService } from '../../shared/notify.service';
import { ResetPasswordRequest } from '../../models/user';

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule, RouterLink],
  templateUrl: './reset-password.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ResetPassword {
  private auth = inject(AuthService);
  private router = inject(Router);
  private notify = inject(NotifyService);

  form: ResetPasswordRequest = { username: '', pinNumber: '', newPassword: '', confirmPassword: '' };
  readonly loading = signal(false);

  submit() {
    if (this.form.newPassword !== this.form.confirmPassword) {
      this.notify.error('Mật khẩu nhập lại không khớp');
      return;
    }
    this.loading.set(true);
    this.auth.resetPassword(this.form).subscribe(this.notify.handle(
      () => {
        // Backend thu hồi mọi token của tài khoản này: đang đăng nhập đúng tài khoản đó thì đăng xuất
        if (this.auth.user()?.username === this.form.username) {
          this.auth.logout();
        }
        this.notify.success('Đặt lại mật khẩu thành công, hãy đăng nhập');
        this.router.navigate(['/login']);
      },
      () => this.loading.set(false)
    ));
  }
}
