import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ChapterPageCountsState {
  public readonly countsByViewportKey = new Map<string, Map<string, number>>();
  public readonly domMeasuredKeys = new Set<string>();
  public syncEpoch = 0;
  public inFlightKey = '';
  public inFlightPromise: Promise<void> | undefined;
}
