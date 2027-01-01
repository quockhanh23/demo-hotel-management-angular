import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { NotifyService } from '../../shared/notify.service';
import { RegisterRequest } from '../../models/user';
import { toDateInput } from '../../shared/utils';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Register {
  private auth = inject(AuthService);
  private router = inject(Router);
  private notify = inject(NotifyService);

  form: RegisterRequest = {
    username: '',
    password: '',
    confirmPassword: '',
    phoneNumber: '',
    pinNumber: '',
    dateOfBirth: null
  };
  readonly loading = signal(false);

  submit() {
    if (this.form.password !== this.form.confirmPassword) {
      this.notify.error('Mật khẩu nhập lại không khớp');
      return;
    }
    if (this.form.dateOfBirth && this.form.dateOfBirth > toDateInput(new Date())) {
      this.notify.error('Ngày sinh không được ở trong tương lai');
      return;
    }
    this.loading.set(true);
    this.auth.register({ ...this.form, dateOfBirth: this.form.dateOfBirth || null }).subscribe(this.notify.handle(
      () => {
        this.notify.success('Đăng ký thành công, hãy đăng nhập');
        this.router.navigate(['/login']);
      },
      () => this.loading.set(false)
    ));
  }
}
