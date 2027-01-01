import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HotelService } from '../../service/hotel.service';
import { AuthService } from '../../service/auth.service';
import { NotifyService } from '../../shared/notify.service';
import { Pagination } from '../../shared/pagination/pagination';
import { loadPage } from '../../shared/utils';
import { Hotel } from '../../models/hotel';
import { Page } from '../../models/page';

@Component({
  selector: 'app-hotel-list',
  imports: [FormsModule, RouterLink, Pagination],
  templateUrl: './hotel-list.html',
  styleUrl: './hotel-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HotelList implements OnInit {
  private hotelService = inject(HotelService);
  private notify = inject(NotifyService);
  protected auth = inject(AuthService);

  readonly hotels = signal<Page<Hotel> | null>(null);
  readonly editingId = signal<number | null>(null);
  readonly hotelName = signal('');
  readonly address = signal('');

  ngOnInit() {
    this.load(0);
  }

  // Xóa khách sạn cuối của trang cuối thì lùi về trang trước (loadPage lo việc này)
  load(page: number) {
    loadPage(p => this.hotelService.getAllHotel(p, 9), page)
      .subscribe(this.notify.handle(res => this.hotels.set(res)));
  }

  private reload() {
    this.load(this.hotels()?.page.number ?? 0);
  }

  // Các hàm dưới chỉ admin dùng
  edit(hotel: Hotel) {
    this.editingId.set(hotel.hotelId);
    this.hotelName.set(hotel.hotelName);
    this.address.set(hotel.address);
  }

  cancelEdit() {
    this.editingId.set(null);
    this.hotelName.set('');
    this.address.set('');
  }

  save() {
    const id = this.editingId();
    const data = { hotelName: this.hotelName(), address: this.address() };
    const request = id ? this.hotelService.updateHotel(id, data) : this.hotelService.createHotel(data);
    request.subscribe(this.notify.handle(() => {
      this.notify.success(id ? 'Đã cập nhật khách sạn' : 'Đã thêm khách sạn');
      this.cancelEdit();
      this.reload();
    }));
  }

  remove(hotel: Hotel) {
    if (!confirm(`Xóa khách sạn "${hotel.hotelName}"?`)) {
      return;
    }
    this.hotelService.deleteHotel(hotel.hotelId).subscribe(this.notify.handle(() => {
      this.notify.success('Đã xóa khách sạn');
      this.reload();
    }));
  }
}
