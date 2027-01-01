export const PAYMENT_METHODS = ['CASH', 'CARD', 'TRANSFER'];
export const PAYMENT_METHOD_LABEL: Record<string, string | undefined> = {
  CASH: 'Tiền mặt',
  CARD: 'Thẻ',
  TRANSFER: 'Chuyển khoản'
};

export interface Payment {
  paymentId: number;
  bookingId: number;
  amount: number;
  method: string;
  paymentDate: string;
}
