import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HotelService } from '../../service/hotel.service';
import { RoomService } from '../../service/room.service';
import { BookingService } from '../../service/booking.service';
import { AuthService } from '../../service/auth.service';
import { NotifyService } from '../../shared/notify.service';
import { Pagination } from '../../shared/pagination/pagination';
import { addDays, isValidId, loadPage, stayError, toDateInput } from '../../shared/utils';
import { Hotel } from '../../models/hotel';
import { Room } from '../../models/room';
import { Page } from '../../models/page';

@Component({
  selector: 'app-hotel-detail',
  imports: [FormsModule, RouterLink, CurrencyPipe, DatePipe, Pagination],
  templateUrl: './hotel-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HotelDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private hotelService = inject(HotelService);
  private roomService = inject(RoomService);
  private bookingService = inject(BookingService);
  private notify = inject(NotifyService);
  protected auth = inject(AuthService);

  readonly hotelId = Number(this.route.snapshot.paramMap.get('id'));
  readonly today = addDays(0);
  readonly hotel = signal<Hotel | null>(null);
  readonly rooms = signal<Page<Room> | null>(null);
  // true: đang xem phòng trống theo ngày, false: xem tất cả phòng
  readonly onlyAvailable = signal(false);
  readonly editingRoomId = signal<number | null>(null);

  readonly checkIn = signal(addDays(1));
  readonly checkOut = signal(addDays(2));
  // Khoảng ngày của lần "Tìm phòng trống" gần nhất: danh sách phòng trống chỉ đúng với khoảng ngày này
  readonly searchedCheckIn = signal('');
  readonly searchedCheckOut = signal('');
  readonly roomType = signal('');
  readonly price = signal<number | null>(null);

  readonly nights = computed(() => {
    const diff = new Date(this.checkOut()).getTime() - new Date(this.checkIn()).getTime();
    return Math.max(0, Math.round(diff / 86_400_000));
  });

  // Đổi ngày nhận phòng mà ngày trả phòng không còn sau nó thì tự lùi ngày trả phòng thêm 1 đêm
  onCheckInChange(value: string) {
    this.checkIn.set(value);
    const checkOut = this.checkOut();
    if (value && (!checkOut || checkOut <= value)) {
      const next = new Date(value + 'T00:00:00');
      next.setDate(next.getDate() + 1);
      this.checkOut.set(toDateInput(next));
    }
  }

  ngOnInit() {
    if (!isValidId(this.hotelId)) {
      this.notify.error('Mã khách sạn không hợp lệ');
      this.router.navigate(['/hotels']);
      return;
    }
    this.hotelService.getHotel(this.hotelId).subscribe(this.notify.handle(
      res => this.hotel.set(res),
      () => this.router.navigate(['/hotels'])
    ));
    this.loadRooms(0);
  }

  loadRooms(page: number) {
    const request = (p: number) => this.onlyAvailable()
      ? this.roomService.getAvailableRoom(this.hotelId, this.searchedCheckIn(), this.searchedCheckOut(), p)
      : this.roomService.getAllRoom(this.hotelId, p);
    loadPage(request, page).subscribe(this.notify.handle(res => this.rooms.set(res)));
  }

  // Tải lại trang phòng đang xem (sau khi thêm/sửa/xóa phòng)
  private reloadRooms() {
    this.loadRooms(this.rooms()?.page.number ?? 0);
  }

  search() {
    const error = stayError(this.checkIn(), this.checkOut());
    if (error) {
      this.notify.error(error);
      return;
    }
    this.searchedCheckIn.set(this.checkIn());
    this.searchedCheckOut.set(this.checkOut());
    this.onlyAvailable.set(true);
    this.loadRooms(0);
  }

  showAll() {
    this.onlyAvailable.set(false);
    this.loadRooms(0);
  }

  book(room: Room) {
    const checkIn = this.checkIn();
    const checkOut = this.checkOut();
    const error = stayError(checkIn, checkOut);
    if (error) {
      this.notify.error(error);
      return;
    }
    // Danh sách đang hiện là phòng trống của khoảng ngày cũ, ngày đã đổi thì phải tìm lại
    if (this.onlyAvailable() && (checkIn !== this.searchedCheckIn() || checkOut !== this.searchedCheckOut())) {
      this.notify.error('Bạn đã đổi ngày, hãy bấm "Tìm phòng trống" lại trước khi đặt');
      return;
    }
    if (!this.auth.isLoggedIn()) {
      this.notify.error('Bạn cần đăng nhập để đặt phòng');
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    const total = (room.price * this.nights()).toLocaleString('vi-VN');
    if (!confirm(`Đặt phòng ${room.roomType} từ ${checkIn} đến ${checkOut} (${this.nights()} đêm, ${total} ₫)?`)) {
      return;
    }
    this.bookingService.createBooking({ roomId: room.roomId, checkInDate: checkIn, checkOutDate: checkOut })
      .subscribe(this.notify.handle(booking => {
        this.notify.success('Đặt phòng thành công');
        this.router.navigate(['/bookings', booking.bookingId]);
      }));
  }

  // Các hàm dưới chỉ admin dùng
  editRoom(room: Room) {
    this.editingRoomId.set(room.roomId);
    this.roomType.set(room.roomType);
    this.price.set(room.price);
  }

  cancelEditRoom() {
    this.editingRoomId.set(null);
    this.roomType.set('');
    this.price.set(null);
  }

  saveRoom() {
    const id = this.editingRoomId();
    const data = { roomType: this.roomType(), hotelId: this.hotelId, price: this.price() ?? 0 };
    const request = id ? this.roomService.updateRoom(id, data) : this.roomService.createRoom(data);
    request.subscribe(this.notify.handle(() => {
      this.notify.success(id ? 'Đã cập nhật phòng' : 'Đã thêm phòng');
      this.cancelEditRoom();
      this.reloadRooms();
    }));
  }

  removeRoom(room: Room) {
    if (!confirm(`Xóa phòng #${room.roomId} (${room.roomType})?`)) {
      return;
    }
    this.roomService.deleteRoom(room.roomId).subscribe(this.notify.handle(() => {
      this.notify.success('Đã xóa phòng');
      this.reloadRooms();
    }));
  }
}
