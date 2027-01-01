import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { UserService } from '../../service/user.service';
import { AuthService } from '../../service/auth.service';
import { NotifyService } from '../../shared/notify.service';
import { Pagination } from '../../shared/pagination/pagination';
import { loadPage } from '../../shared/utils';
import { ROLE_ADMIN, ROLE_USER, USER_STATUS_LABEL, USER_STATUSES, UserInfo } from '../../models/user';
import { Page } from '../../models/page';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-admin-users',
  imports: [DatePipe, Pagination],
  templateUrl: './admin-users.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminUsers implements OnInit {
  private userService = inject(UserService);
  private notify = inject(NotifyService);
  protected auth = inject(AuthService);
  protected readonly statuses = USER_STATUSES;
  protected readonly statusLabels = USER_STATUS_LABEL;
  protected readonly ROLE_ADMIN = ROLE_ADMIN;

  readonly users = signal<Page<UserInfo> | null>(null);

  ngOnInit() {
    this.load(0);
  }

  // Xóa hẳn tài khoản cuối của trang cuối thì lùi về trang trước (loadPage lo việc này)
  load(page: number) {
    loadPage(p => this.userService.getAllUser(p), page)
      .subscribe(this.notify.handle(res => this.users.set(res)));
  }

  // Admin không được tự khóa, tự xóa, tự đổi quyền của mình
  isMe(user: UserInfo): boolean {
    return user.id === this.auth.user()?.userId;
  }

  changeStatus(user: UserInfo, event: Event) {
    const select = event.target as HTMLSelectElement;
    this.run(this.userService.changeStatus(user.id, select.value), `Đã đổi trạng thái của ${user.username}`,
      () => (select.value = user.status));
  }

  toggleRole(user: UserInfo) {
    const role = user.role === ROLE_ADMIN ? ROLE_USER : ROLE_ADMIN;
    const text = role === ROLE_ADMIN ? 'Cấp quyền admin cho' : 'Bỏ quyền admin của';
    if (confirm(`${text} ${user.username}?`)) {
      this.run(this.userService.changeRole(user.id, role), 'Đã đổi quyền');
    }
  }

  remove(user: UserInfo, isHardDelete: boolean) {
    const text = isHardDelete ? 'Xóa hẳn tài khoản' : 'Vô hiệu hóa tài khoản';
    if (confirm(`${text} ${user.username}?`)) {
      this.run(this.userService.deleteUser(user.id, isHardDelete),
        isHardDelete ? 'Đã xóa tài khoản' : 'Đã vô hiệu hóa người dùng');
    }
  }

  // Làm xong thì báo và tải lại trang đang xem
  private run(request: Observable<unknown>, message: string, onError?: () => void) {
    request.subscribe(this.notify.handle(() => {
      this.notify.success(message);
      this.load(this.users()?.page.number ?? 0);
    }, onError));
  }
}
