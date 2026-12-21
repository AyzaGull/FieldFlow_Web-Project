import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { JobPriority, JobStatus } from '../../core/models';

const STATUS_ICON: Record<JobStatus, string> = {
  Created: 'fiber_new', Assigned: 'person', Started: 'play_circle', Completed: 'check_circle', Failed: 'cancel',
};
const PRIORITY_ICON: Record<JobPriority, string> = {
  Low: 'arrow_downward', Normal: 'drag_handle', High: 'arrow_upward', Urgent: 'priority_high',
};

/** The ONE way to show a job status: <ff-status-chip [status]="job.status" />. Colour + icon + text (never colour alone). FROZEN. */
@Component({
  selector: 'ff-status-chip',
  imports: [MatIconModule],
  template: `<span class="ff-chip" [class]="'ff-status-' + status().toLowerCase()"><mat-icon>{{ icon() }}</mat-icon>{{ status() }}</span>`,
})
export class StatusChipComponent {
  readonly status = input.required<JobStatus>();
  protected readonly icon = computed(() => STATUS_ICON[this.status()]);
}

/** <ff-priority-chip [priority]="job.priority" />. FROZEN. */
@Component({
  selector: 'ff-priority-chip',
  imports: [MatIconModule],
  template: `<span class="ff-chip" [class]="'ff-priority-' + priority().toLowerCase()"><mat-icon>{{ icon() }}</mat-icon>{{ priority() }}</span>`,
})
export class PriorityChipComponent {
  readonly priority = input.required<JobPriority>();
  protected readonly icon = computed(() => PRIORITY_ICON[this.priority()]);
}
