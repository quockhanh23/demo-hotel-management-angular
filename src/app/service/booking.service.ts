import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Booking, BookingRequest, BookingServiceDetail } from '../models/booking';
import { Page } from '../models/page';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private http = inject(HttpClient);

  // Người dùng thường chỉ nhận được đơn của mình, admin nhận tất cả hoặc lọc theo khách
  getAllBooking(page: number, customerId?: number | null, size = 10) {
    return this.http.get<Page<Booking>>('/api/bookings/getAllBooking', {
      params: { page, size, ...(customerId ? { customerId } : {}) }
    });
  }

  getBooking(bookingId: number) {
    return this.http.get<Booking>('/api/bookings/getBooking', { params: { bookingId } });
  }

  createBooking(data: BookingRequest) {
    return this.http.post<Booking>('/api/bookings/createBooking', data);
  }

  updateBooking(bookingId: number, data: BookingRequest) {
    return this.http.post<Booking>('/api/bookings/updateBooking', data, { params: { bookingId } });
  }

  cancelBooking(bookingId: number) {
    return this.http.post<Booking>('/api/bookings/cancelBooking', null, { params: { bookingId } });
  }

  completeBooking(bookingId: number) {
    return this.http.post<Booking>('/api/bookings/completeBooking', null, { params: { bookingId } });
  }

  getServices(bookingId: number) {
    return this.http.get<BookingServiceDetail[]>('/api/bookings/getServices', { params: { bookingId } });
  }

  addService(bookingId: number, serviceId: number, quantity: number) {
    return this.http.post<Booking>('/api/bookings/addService', null, { params: { bookingId, serviceId, quantity } });
  }

  removeService(bookingServiceId: number) {
    return this.http.post<Booking>('/api/bookings/removeService', null, { params: { bookingServiceId } });
  }
}
