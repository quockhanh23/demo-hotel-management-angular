import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class UploadService {
  private http = inject(HttpClient);

  // Trả về đường dẫn xem ảnh, ví dụ /api/uploads/images/2026_12_30_101010_ab12cd34.png
  uploadImage(file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ fileName: string; url: string }>('/api/uploads/uploadInDriveStorage', form);
  }
}
