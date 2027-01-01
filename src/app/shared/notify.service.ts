import { Injectable, signal } from '@angular/core';
import { Observer } from 'rxjs';
import { errorMessage } from './utils';

export interface Toast {
  id: number;
  text: string;
  type: 'success' | 'danger';
}

// Thông báo nhỏ góc màn hình, tự ẩn sau 4 giây
@Injectable({ providedIn: 'root' })
export class NotifyService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  success(text: string) {
    this.show(text, 'success');
  }

  error(err: unknown) {
    this.show(errorMessage(err), 'danger');
  }

  // Dùng cho subscribe: lỗi thì hiện thông báo; onError để làm thêm việc khi lỗi (tắt loading...)
  handle<T>(next?: (value: T) => void, onError?: (err: unknown) => void): Partial<Observer<T>> {
    return {
      next,
      error: err => {
        onError?.(err);
        this.error(err);
      }
    };
  }

  close(id: number) {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }

  private show(text: string, type: Toast['type']) {
    const id = this.nextId++;
    this.toasts.update(list => [...list, { id, text, type }]);
    setTimeout(() => this.close(id), 4000);
  }
}
