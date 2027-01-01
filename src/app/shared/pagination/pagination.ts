import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Page } from '../../models/page';

@Component({
  selector: 'app-pagination',
  templateUrl: './pagination.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Pagination {
  readonly page = input.required<Page<unknown>>();
  readonly pageChange = output<number>();

  readonly pages = computed(() => Array.from({ length: this.page().page.totalPages }, (_, i) => i));
}
