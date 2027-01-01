import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, shareReplay, tap } from 'rxjs';
import { ServiceItem } from '../models/service-item';

@Injectable({ providedIn: 'root' })
export class ServicesService {
  private http = inject(HttpClient);
  // Danh sách dịch vụ ít đổi: tải một lần rồi dùng lại, thêm/sửa/xóa thì tải lại
  private cache: Observable<ServiceItem[]> | null = null;

  getAllServices() {
    this.cache ??= this.http.get<ServiceItem[]>('/api/services/getAllServices').pipe(shareReplay(1));
    return this.cache;
  }

  createServices(item: Partial<ServiceItem>) {
    return this.http.post<ServiceItem>('/api/services/createServices', item).pipe(
      tap(() => this.clearCache())
    );
  }

  updateServices(serviceId: number, item: Partial<ServiceItem>) {
    return this.http.post<ServiceItem>('/api/services/updateServices', item, { params: { serviceId } }).pipe(
      tap(() => this.clearCache())
    );
  }

  deleteServices(serviceId: number, isHardDelete: boolean) {
    return this.http.delete<boolean>('/api/services/deleteServices', { params: { serviceId, isHardDelete } }).pipe(
      tap(() => this.clearCache())
    );
  }

  private clearCache() {
    this.cache = null;
  }
}
