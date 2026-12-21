import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { forkJoin } from 'rxjs';
import { Page } from '../../shared/page';
import { StateComponent } from '../../shared/components/state.component';
import { CustomersApi } from '../../core/api/customers.api';
import { SitesApi } from '../../core/api/sites.api';
import { CustomerDto, SiteLookup } from '../../core/models';
@Component({
  imports: [StateComponent, RouterLink, MatButtonModule],
  template: ` <ff-state [loading]="loading()" [error]="error()" (retry)="reload()">
    @if (customer(); as c) {
      <div class="ff-stack ff-page">
        <a routerLink="/office/customers">← Customers</a>
        <div class="ff-split">
          <h1>{{ c.name }}</h1>
          <a routerLink="edit" mat-stroked-button>Edit customer</a>
        </div>
        <section class="ff-card ff-stack">
          <h2>{{ c.contactName || 'No contact listed' }}</h2>
          <p>{{ c.email }} {{ c.phone }}</p>
          <p>{{ c.notes }}</p>
        </section>
        <div class="ff-split">
          <h2>Sites ({{ sites().length }})</h2>
          <a mat-flat-button routerLink="/office/sites/new" [queryParams]="{ customerId: id }">+ Add site</a>
        </div>
        <div class="ff-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Site</th>
                <th>Address</th>
              </tr>
            </thead>
            <tbody>
              @for (s of sites(); track s.id) {
                <tr>
                  <td>
                    <a [routerLink]="['/office/sites', s.id, 'edit']">{{ s.name }}</a>
                  </td>
                  <td>{{ s.address }}</td>
                </tr>
              } @empty {
                <tr>
                  <td>No sites yet</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  </ff-state>`,
  styles: 'td,th{text-align:left;padding:14px}',
})
export class CustomerDetailPage extends Page {
  api = inject(CustomersApi);
  locations = inject(SitesApi);
  customer = signal<CustomerDto | null>(null);
  sites = signal<SiteLookup[]>([]);
  ngOnInit() {
    this.reload();
  }
  reload() {
    this.load(forkJoin({ c: this.api.get(this.id), s: this.locations.lookup(this.id) }), (r) => {
      this.customer.set(r.c);
      this.sites.set(r.s);
    });
  }
}
