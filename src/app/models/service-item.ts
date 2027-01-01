// Dịch vụ của khách sạn (spa, ăn sáng...), bên backend là entity Services
export interface ServiceItem {
  serviceId: number;
  serviceName: string;
  price: number;
  status: string;
}
