import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './guard/auth.guard';
import { HotelList } from './hotel/hotel-list/hotel-list';

// Trang chủ (danh sách khách sạn) tải ngay, các trang khác chỉ tải khi mở tới
export const routes: Routes = [
  { path: '', redirectTo: 'hotels', pathMatch: 'full' },
  { path: 'login', loadComponent: () => import('./auth/login/login').then(m => m.Login) },
  { path: 'register', loadComponent: () => import('./auth/register/register').then(m => m.Register) },
  {
    path: 'reset-password',
    loadComponent: () => import('./auth/reset-password/reset-password').then(m => m.ResetPassword)
  },
  { path: 'hotels', component: HotelList },
  {
    path: 'hotels/:id',
    loadComponent: () => import('./hotel/hotel-detail/hotel-detail').then(m => m.HotelDetail)
  },
  {
    path: 'bookings',
    loadComponent: () => import('./booking/booking-list/booking-list').then(m => m.BookingList),
    canActivate: [authGuard]
  },
  {
    path: 'bookings/:id',
    loadComponent: () => import('./booking/booking-detail/booking-detail').then(m => m.BookingDetail),
    canActivate: [authGuard]
  },
  {
    path: 'profile',
    loadComponent: () => import('./profile/profile').then(m => m.Profile),
    canActivate: [authGuard]
  },
  {
    path: 'admin/services',
    loadComponent: () => import('./admin/admin-services/admin-services').then(m => m.AdminServices),
    canActivate: [adminGuard]
  },
  {
    path: 'admin/users',
    loadComponent: () => import('./admin/admin-users/admin-users').then(m => m.AdminUsers),
    canActivate: [adminGuard]
  },
  { path: '**', redirectTo: 'hotels' }
];
