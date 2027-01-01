import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Room } from '../models/room';
import { Page } from '../models/page';

@Injectable({ providedIn: 'root' })
export class RoomService {
  private http = inject(HttpClient);

  getAllRoom(hotelId: number, page: number, size = 10) {
    return this.http.get<Page<Room>>('/api/rooms/getAllRoom', { params: { hotelId, page, size } });
  }

  // checkIn, checkOut dạng yyyy-MM-dd
  getAvailableRoom(hotelId: number, checkIn: string, checkOut: string, page: number, size = 10) {
    return this.http.get<Page<Room>>('/api/rooms/getAvailableRoom', {
      params: { hotelId, checkIn, checkOut, page, size }
    });
  }

  getRoom(roomId: number) {
    return this.http.get<Room>('/api/rooms/getRoom', { params: { roomId } });
  }

  createRoom(room: Partial<Room>) {
    return this.http.post<Room>('/api/rooms/createRoom', room);
  }

  updateRoom(roomId: number, room: Partial<Room>) {
    return this.http.post<Room>('/api/rooms/updateRoom', room, { params: { roomId } });
  }

  deleteRoom(roomId: number) {
    return this.http.delete<boolean>('/api/rooms/deleteRoom', { params: { roomId } });
  }
}
