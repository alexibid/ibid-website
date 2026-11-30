import type { ErrorType } from '../services/ui-error.service';
import { NETWORK_FAILURE_STATUS } from './http-request.errors';

const NOT_FOUND_STATUS = 404;
const FIRST_SERVER_ERROR_STATUS = 500;

export function uiErrorForStatus(status: number): ErrorType {
  if (status === NETWORK_FAILURE_STATUS) {
    return 'error-network';
  }
  if (status >= FIRST_SERVER_ERROR_STATUS) {
    return 'error-server';
  }
  return status === NOT_FOUND_STATUS ? 'not-found' : 'error-generic';
}
