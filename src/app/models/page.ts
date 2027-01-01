// Spring Data trả trang dữ liệu theo dạng VIA_DTO
export interface Page<T> {
  content: T[];
  page: {
    size: number;
    number: number;
    totalElements: number;
    totalPages: number;
  };
}
