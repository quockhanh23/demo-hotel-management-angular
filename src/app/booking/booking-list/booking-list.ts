import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookingService } from '../../service/booking.service';
import { AuthService } from '../../service/auth.service';
import { NotifyService } from '../../shared/notify.service';
import { Pagination } from '../../shared/pagination/pagination';
import { Booking } from '../../models/booking';
import { Page } from '../../models/page';
import { statusClass, statusLabel } from '../booking-status';

@Component({
  selector: 'app-booking-list',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe, Pagination],
  templateUrl: './booking-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BookingList implements OnInit {
  private bookingService = inject(BookingService);
  private notify = inject(NotifyService);
  protected auth = inject(AuthService);
  protected readonly statusLabel = statusLabel;
  protected readonly statusClass = statusClass;

  readonly bookings = signal<Page<Booking> | null>(null);
  // Admin lọc theo mã khách, để trống là xem tất cả
  readonly customerId = signal<number | null>(null);
  // Bộ lọc đã áp dụng (lúc bấm "Lọc"): chuyển trang dùng giá trị này, không dùng ô đang gõ dở
  readonly appliedCustomerId = signal<number | null>(null);

  ngOnInit() {
    this.load(0);
  }

  filter() {
    this.appliedCustomerId.set(this.customerId());
    this.load(0);
  }

  load(page: number) {
    this.bookingService.getAllBooking(page, this.appliedCustomerId())
      .subscribe(this.notify.handle(res => this.bookings.set(res)));
  }
}
