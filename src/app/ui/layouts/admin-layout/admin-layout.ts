import {Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { UpperCasePipe, TitleCasePipe } from '@angular/common';
import { RouterOutlet, RouterLink } from '@angular/router';
import { AdminFacade } from '../../../application/facades/admin.facade';
import { NavigationState } from '../../../application/state/navigation.state';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'website-admin-layout',
  imports: [RouterOutlet, RouterLink, UpperCasePipe, TitleCasePipe],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss'
})
export class AdminLayout {
  public readonly admin = inject(AdminFacade);

  constructor() {
    inject(NavigationState);
  }
}
