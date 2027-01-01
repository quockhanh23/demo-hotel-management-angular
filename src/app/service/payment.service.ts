import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Payment } from '../models/payment';

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private http = inject(HttpClient);

  getPayments(bookingId: number) {
    return this.http.get<Payment[]>('/api/payments/getPayments', { params: { bookingId } });
  }

  createPayment(payment: Partial<Payment>) {
    return this.http.post<Payment>('/api/payments/createPayment', payment);
  }

  updatePayment(paymentId: number, payment: Partial<Payment>) {
    return this.http.post<Payment>('/api/payments/updatePayment', payment, { params: { paymentId } });
  }
}
