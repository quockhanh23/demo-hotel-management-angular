import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BookingService } from '../../service/booking.service';
import { PaymentService } from '../../service/payment.service';
import { RoomService } from '../../service/room.service';
import { HotelService } from '../../service/hotel.service';
import { ServicesService } from '../../service/services.service';
import { AuthService } from '../../service/auth.service';
import { NotifyService } from '../../shared/notify.service';
import { addDays, isValidId, stayError, toDateInput } from '../../shared/utils';
import { Booking, BookingServiceDetail } from '../../models/booking';
import { Payment, PAYMENT_METHOD_LABEL, PAYMENT_METHODS } from '../../models/payment';
import { Room } from '../../models/room';
import { Hotel } from '../../models/hotel';
import { ServiceItem } from '../../models/service-item';
import { statusClass, statusLabel } from '../booking-status';

@Component({
  selector: 'app-booking-detail',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './booking-detail.html',
  styleUrl: './booking-detail.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BookingDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private bookingService = inject(BookingService);
  private paymentService = inject(PaymentService);
  private roomService = inject(RoomService);
  private hotelService = inject(HotelService);
  private servicesService = inject(ServicesService);
  private notify = inject(NotifyService);
  protected auth = inject(AuthService);
  protected readonly statusLabel = statusLabel;
  protected readonly statusClass = statusClass;
  protected readonly methods = PAYMENT_METHODS;
  protected readonly methodLabels = PAYMENT_METHOD_LABEL;

  readonly bookingId = Number(this.route.snapshot.paramMap.get('id'));
  readonly booking = signal<Booking | null>(null);
  readonly room = signal<Room | null>(null);
  readonly hotel = signal<Hotel | null>(null);
  readonly details = signal<BookingServiceDetail[]>([]);
  readonly payments = signal<Payment[]>([]);
  readonly services = signal<ServiceItem[]>([]);
  readonly editingPaymentId = signal<number | null>(null);

  readonly paid = computed(() => this.payments().reduce((sum, p) => sum + p.amount, 0));
  readonly remaining = computed(() => Math.max(0, round((this.booking()?.totalPrice ?? 0) - this.paid())));
  // Đơn đã hủy hoặc hoàn thành thì không sửa được nữa
  readonly isOpen = computed(() => ['PENDING', 'CONFIRMED'].includes(this.booking()?.status ?? ''));
  // Khách chỉ được tự hủy đơn chưa thanh toán và chưa tới ngày nhận phòng; admin hủy được mọi đơn đang mở
  readonly canCancel = computed(() => {
    const booking = this.booking();
    if (!booking || !this.isOpen()) {
      return false;
    }
    return this.auth.isAdmin()
      || (booking.status === 'PENDING' && toDateInput(booking.checkInDate) >= addDays(0));
  });
  private readonly serviceNames = computed(() => new Map(this.services().map(s => [s.serviceId, s.serviceName])));

  readonly checkIn = signal('');
  readonly checkOut = signal('');
  readonly serviceId = signal<number | null>(null);
  readonly quantity = signal<number | null>(1);
  readonly paymentAmount = signal<number | null>(null);
  readonly paymentMethod = signal('CASH');
  readonly editAmount = signal<number | null>(0);
  readonly editMethod = signal('CASH');

  ngOnInit() {
    if (!isValidId(this.bookingId)) {
      this.notify.error('Mã đơn đặt phòng không hợp lệ');
      this.router.navigate(['/bookings']);
      return;
    }
    this.loadBooking();
    this.loadDetails();
    this.loadPayments();
    this.servicesService.getAllServices().subscribe({ next: res => this.services.set(res) });
  }

  loadBooking() {
    this.bookingService.getBooking(this.bookingId).subscribe(this.notify.handle(booking => {
      this.setBooking(booking);
      if (!this.room()) {
        this.loadRoom(booking.roomId);
      }
    }));
  }

  // Phòng hoặc khách sạn đã bị xóa thì chỉ hiện mã phòng
  private loadRoom(roomId: number) {
    this.roomService.getRoom(roomId).subscribe({
      next: room => {
        this.room.set(room);
        this.hotelService.getHotel(room.hotelId).subscribe({ next: hotel => this.hotel.set(hotel), error: () => {} });
      },
      error: () => {}
    });
  }

  loadDetails() {
    this.bookingService.getServices(this.bookingId).subscribe(this.notify.handle(res => this.details.set(res)));
  }

  loadPayments() {
    this.paymentService.getPayments(this.bookingId).subscribe(this.notify.handle(res => {
      this.payments.set(res);
      this.fillPaymentAmount();
    }));
  }

  serviceName(serviceId: number): string {
    return this.serviceNames().get(serviceId) ?? `Dịch vụ #${serviceId}`;
  }

  updateDates() {
    const booking = this.booking()!;
    const checkIn = this.checkIn();
    const checkOut = this.checkOut();
    // Giữ nguyên ngày nhận phòng cũ (đơn đã nhận phòng) thì được ở quá khứ, đổi sang ngày khác thì không
    const error = stayError(checkIn, checkOut, checkIn === toDateInput(booking.checkInDate));
    if (error) {
      this.notify.error(error);
      return;
    }
    this.bookingService.updateBooking(this.bookingId, {
      roomId: booking.roomId,
      checkInDate: checkIn,
      checkOutDate: checkOut
    }).subscribe(this.notify.handle(res => {
      this.setBooking(res);
      this.notify.success('Đã đổi ngày ở');
    }));
  }

  cancel() {
    if (!confirm('Hủy đơn đặt phòng này?')) {
      return;
    }
    this.bookingService.cancelBooking(this.bookingId).subscribe(this.notify.handle(res => {
      this.setBooking(res);
      this.notify.success('Đã hủy đơn');
    }));
  }

  // Thêm/bỏ dịch vụ không đổi danh sách thanh toán; setBooking đã gợi ý lại số tiền còn thiếu
  addService() {
    const serviceId = this.serviceId();
    const quantity = this.quantity();
    if (!serviceId) {
      this.notify.error('Bạn chưa chọn dịch vụ');
      return;
    }
    if (!quantity || quantity < 1) {
      this.notify.error('Số lượng phải lớn hơn 0');
      return;
    }
    this.bookingService.addService(this.bookingId, serviceId, quantity).subscribe(this.notify.handle(res => {
      this.setBooking(res);
      this.loadDetails();
      this.serviceId.set(null);
      this.quantity.set(1);
      this.notify.success('Đã thêm dịch vụ');
    }));
  }

  removeService(detail: BookingServiceDetail) {
    if (!confirm(`Bỏ dịch vụ ${this.serviceName(detail.serviceId)} khỏi đơn?`)) {
      return;
    }
    this.bookingService.removeService(detail.bookingServiceId).subscribe(this.notify.handle(res => {
      this.setBooking(res);
      this.loadDetails();
      this.notify.success('Đã bỏ dịch vụ');
    }));
  }

  // Các hàm dưới chỉ admin dùng
  addPayment() {
    const amount = this.paymentAmount();
    if (!this.checkPaymentAmount(amount, this.remaining())) {
      return;
    }
    this.paymentService.createPayment({
      bookingId: this.bookingId,
      amount: amount!,
      method: this.paymentMethod()
    }).subscribe(this.notify.handle(payment => this.afterPayment(payment, 'Đã ghi nhận thanh toán')));
  }

  editPayment(payment: Payment) {
    this.editingPaymentId.set(payment.paymentId);
    this.editAmount.set(payment.amount);
    this.editMethod.set(payment.method);
  }

  savePayment() {
    const paymentId = this.editingPaymentId()!;
    const amount = this.editAmount();
    // Sửa khoản đã trả: được dùng lại phần tiền của chính khoản đó
    const original = this.payments().find(p => p.paymentId === paymentId)?.amount ?? 0;
    if (!this.checkPaymentAmount(amount, round(this.remaining() + original))) {
      return;
    }
    this.paymentService.updatePayment(paymentId, {
      amount: amount!,
      method: this.editMethod()
    }).subscribe(this.notify.handle(payment => {
      this.editingPaymentId.set(null);
      this.afterPayment(payment, 'Đã sửa thanh toán');
    }));
  }

  complete() {
    if (!confirm('Xác nhận khách đã trả phòng và hoàn thành đơn?')) {
      return;
    }
    this.bookingService.completeBooking(this.bookingId).subscribe(this.notify.handle(res => {
      this.setBooking(res);
      this.notify.success('Đơn đã hoàn thành');
    }));
  }

  // Số tiền phải lớn hơn 0 và không vượt quá số tiền còn được trả
  private checkPaymentAmount(amount: number | null, max: number): boolean {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      this.notify.error('Số tiền thanh toán phải lớn hơn 0');
      return false;
    }
    if (amount > max) {
      this.notify.error('Số tiền thanh toán vượt quá số tiền còn lại');
      return false;
    }
    return true;
  }

  // Cập nhật thanh toán ngay từ kết quả trả về (thêm mới hoặc thay bản cũ cùng mã),
  // thanh toán làm đổi trạng thái đơn nên vẫn phải tải lại đơn
  private afterPayment(payment: Payment, message: string) {
    this.payments.update(list =>
      list.some(p => p.paymentId === payment.paymentId)
        ? list.map(p => (p.paymentId === payment.paymentId ? payment : p))
        : [...list, payment]
    );
    this.fillPaymentAmount();
    this.loadBooking();
    this.notify.success(message);
  }

  private setBooking(booking: Booking) {
    this.booking.set(booking);
    this.checkIn.set(toDateInput(booking.checkInDate));
    this.checkOut.set(toDateInput(booking.checkOutDate));
    this.fillPaymentAmount();
  }

  // Gợi ý số tiền còn thiếu cho ô thanh toán
  private fillPaymentAmount() {
    this.paymentAmount.set(this.remaining() || null);
  }
}

// Làm tròn 2 chữ số thập phân để tránh sai số khi cộng trừ số thực
function round(value: number): number {
  return Math.round(value * 100) / 100;
}
