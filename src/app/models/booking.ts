export const BOOKING_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Chờ thanh toán',
  CONFIRMED: 'Đã thanh toán',
  CANCELLED: 'Đã hủy',
  COMPLETED: 'Hoàn thành'
};

export interface Booking {
  bookingId: number;
  customerId: number;
  roomId: number;
  checkInDate: string;
  checkOutDate: string;
  totalPrice: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookingRequest {
  roomId: number;
  checkInDate: string;
  checkOutDate: string;
}

export interface BookingServiceDetail {
  bookingServiceId: number;
  bookingId: number;
  serviceId: number;
  quantity: number;
  price: number;
  createdAt: string;
}
