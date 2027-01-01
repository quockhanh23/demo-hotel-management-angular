import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './header/header';
import { Footer } from './footer/footer';
import { NotifyService } from './shared/notify.service';
import { AuthService } from './service/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App implements OnInit {
  protected notify = inject(NotifyService);
  private auth = inject(AuthService);

  // Mở lại trang thì lấy quyền mới nhất, không tin quyền cũ trong localStorage
  ngOnInit() {
    this.auth.refreshUser().subscribe({ error: () => {} });
  }
}
