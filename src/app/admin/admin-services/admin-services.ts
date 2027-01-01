import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ServicesService } from '../../service/services.service';
import { NotifyService } from '../../shared/notify.service';
import { ServiceItem } from '../../models/service-item';

@Component({
  selector: 'app-admin-services',
  imports: [FormsModule, CurrencyPipe],
  templateUrl: './admin-services.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminServices implements OnInit {
  private servicesService = inject(ServicesService);
  private notify = inject(NotifyService);

  readonly services = signal<ServiceItem[]>([]);
  readonly editingId = signal<number | null>(null);
  readonly serviceName = signal('');
  readonly price = signal<number | null>(null);

  ngOnInit() {
    this.load();
  }

  // Thêm/sửa/xóa đã xóa bộ nhớ đệm trong ServicesService nên gọi lại là lấy danh sách mới
  load() {
    this.servicesService.getAllServices().subscribe(this.notify.handle(res => this.services.set(res)));
  }

  edit(item: ServiceItem) {
    this.editingId.set(item.serviceId);
    this.serviceName.set(item.serviceName);
    this.price.set(item.price);
  }

  cancelEdit() {
    this.editingId.set(null);
    this.serviceName.set('');
    this.price.set(null);
  }

  save() {
    const id = this.editingId();
    const data = { serviceName: this.serviceName(), price: this.price() ?? 0 };
    const request = id ? this.servicesService.updateServices(id, data) : this.servicesService.createServices(data);
    request.subscribe(this.notify.handle(() => {
      this.notify.success(id ? 'Đã cập nhật dịch vụ' : 'Đã thêm dịch vụ');
      this.cancelEdit();
      this.load();
    }));
  }

  // Xóa mềm: ẩn dịch vụ; xóa hẳn: chỉ được khi chưa đơn nào dùng
  remove(item: ServiceItem, isHardDelete: boolean) {
    const action = isHardDelete ? 'Xóa hẳn' : 'Ngừng cung cấp';
    if (!confirm(`${action} dịch vụ "${item.serviceName}"?`)) {
      return;
    }
    this.servicesService.deleteServices(item.serviceId, isHardDelete).subscribe(this.notify.handle(() => {
      this.notify.success(isHardDelete ? 'Đã xóa dịch vụ' : 'Đã ngừng cung cấp dịch vụ');
      this.load();
    }));
  }
}
