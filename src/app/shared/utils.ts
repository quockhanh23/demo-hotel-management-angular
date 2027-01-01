import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, switchMap } from 'rxjs';
import { Page } from '../models/page';

// Backend trả lỗi dạng chuỗi hoặc dạng { message }; truyền chuỗi thì hiện nguyên chuỗi đó
export function errorMessage(err: unknown): string {
  if (typeof err === 'string') {
    return err;
  }
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Không kết nối được máy chủ';
    }
    if (typeof err.error === 'string' && err.error) {
      return err.error;
    }
    if (err.error?.message) {
      return err.error.message;
    }
  }
  return 'Đã có lỗi xảy ra';
}

// Ngày dạng yyyy-MM-dd cho ô input type="date"
export function toDateInput(date: Date | string | null | undefined): string {
  if (!date) {
    return '';
  }
  if (typeof date === 'string') {
    return date.substring(0, 10);
  }
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateInput(date);
}

// Kiểm tra ngày ở (dạng yyyy-MM-dd, so sánh chuỗi được); trả về thông báo lỗi hoặc null nếu hợp lệ.
// allowPastCheckIn: cho phép ngày nhận phòng trong quá khứ (đơn đã nhận phòng chỉ đổi ngày trả)
export function stayError(checkIn: string, checkOut: string, allowPastCheckIn = false): string | null {
  if (!checkIn || !checkOut) {
    return 'Bạn chưa chọn ngày nhận phòng hoặc ngày trả phòng';
  }
  if (!allowPastCheckIn && checkIn < addDays(0)) {
    return 'Ngày nhận phòng không được ở trong quá khứ';
  }
  if (checkOut <= checkIn) {
    return 'Ngày trả phòng phải sau ngày nhận phòng';
  }
  return null;
}

// Tải một trang; trang rỗng mà không phải trang đầu (vừa xóa phần tử cuối của trang cuối) thì lùi về trang trước
export function loadPage<T>(request: (page: number) => Observable<Page<T>>, page: number): Observable<Page<T>> {
  return request(page).pipe(
    switchMap(res => (res.content.length === 0 && page > 0 ? loadPage(request, page - 1) : of(res)))
  );
}

// Mã lấy từ đường dẫn (/hotels/:id...) phải là số nguyên dương
export function isValidId(id: number): boolean {
  return Number.isInteger(id) && id > 0;
}
