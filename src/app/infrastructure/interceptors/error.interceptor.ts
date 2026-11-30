import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { UiErrorService } from '../services/ui-error.service';
import { uiErrorForStatus } from '../http/http-status-ui-error';

export const BYPASS_GLOBAL_ERROR = new HttpContextToken<boolean>(() => false);

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(BYPASS_GLOBAL_ERROR)) {
    return next(req);
  }

  const uiError = inject(UiErrorService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      uiError.showError(uiErrorForStatus(error.status));
      return throwError(() => error);
    })
  );
};
