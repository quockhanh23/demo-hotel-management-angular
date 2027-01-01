import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Hotel } from '../models/hotel';
import { Page } from '../models/page';

@Injectable({ providedIn: 'root' })
export class HotelService {
  private http = inject(HttpClient);

  getAllHotel(page: number, size = 10) {
    return this.http.get<Page<Hotel>>('/api/hotels/getAllHotel', { params: { page, size } });
  }

  getHotel(hotelId: number) {
    return this.http.get<Hotel>('/api/hotels/getHotel', { params: { hotelId } });
  }

  createHotel(hotel: Partial<Hotel>) {
    return this.http.post<Hotel>('/api/hotels/createHotel', hotel);
  }

  updateHotel(hotelId: number, hotel: Partial<Hotel>) {
    return this.http.post<Hotel>('/api/hotels/updateHotel', hotel, { params: { hotelId } });
  }

  deleteHotel(hotelId: number) {
    return this.http.delete<boolean>('/api/hotels/deleteHotel', { params: { hotelId } });
  }
}
