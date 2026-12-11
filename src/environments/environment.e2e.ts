export const environment: {
  readonly production: boolean;
  readonly contentMode: 'static' | 'api';
  readonly apiBaseUrl: string;
  readonly recaptchaSiteKey: string;
  readonly analyticsMeasurementId: string;
} = {
  production: false,
  contentMode: 'static',
  apiBaseUrl: '',
  recaptchaSiteKey: '',
  analyticsMeasurementId: ''
};
