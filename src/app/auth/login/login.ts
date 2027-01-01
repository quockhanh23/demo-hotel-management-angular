import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { NotifyService } from '../../shared/notify.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private notify = inject(NotifyService);

  username = '';
  password = '';
  readonly loading = signal(false);

  submit() {
    this.loading.set(true);
    this.auth.login(this.username, this.password).subscribe(this.notify.handle(
      () => {
        this.notify.success('Đăng nhập thành công');
        // Chỉ nhận đường dẫn trong trang, tránh bị chuyển sang trang khác
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigateByUrl(returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/hotels');
      },
      () => this.loading.set(false)
    ));
  }
}
