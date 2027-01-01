import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ChangePasswordRequest, UserInfo } from '../models/user';
import { Page } from '../models/page';

// Interceptor dùng để nhận ra request lấy thông tin người dùng
export const USER_INFO_URL = '/api/users/getInformation';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);

  getInformation(idUser: number) {
    return this.http.get<UserInfo>(USER_INFO_URL, { params: { idUser } });
  }

  updateInformation(idUser: number, data: Partial<UserInfo>) {
    return this.http.post<UserInfo>('/api/users/updateInformation', data, { params: { idUser } });
  }

  changePassword(data: ChangePasswordRequest) {
    return this.http.post<boolean>('/api/users/changePassword', data);
  }

  // Các API dưới đây chỉ dành cho admin
  getAllUser(page: number, size = 10) {
    return this.http.get<Page<UserInfo>>('/api/admins/getAllUser', { params: { page, size } });
  }

  changeStatus(idUser: number, status: string) {
    return this.http.post('/api/users/changeStatus', null, { params: { idUser, status } });
  }

  changeRole(idUser: number, role: string) {
    return this.http.post('/api/admins/changeRole', null, { params: { idUser, role } });
  }

  deleteUser(idUser: number, isHardDelete: boolean) {
    return this.http.delete<boolean>('/api/admins/deleteUser', { params: { idUser, isHardDelete } });
  }
}
