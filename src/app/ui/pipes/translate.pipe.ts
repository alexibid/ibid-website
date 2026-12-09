import { Pipe, PipeTransform } from '@angular/core';
import { isRecord } from '../../domain/models/static-routes.model';

@Pipe({
  name: 'translate'
})
export class TranslatePipe implements PipeTransform {
  transform(path: string, table: unknown): string {
    let entry = table;

    for (const key of path.split('.')) {
      if (!isRecord(entry) || !(key in entry)) return path;
      entry = entry[key];
    }

    return typeof entry === 'string' ? entry : path;
  }
}
