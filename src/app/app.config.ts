import {
  ApplicationConfig,
  EnvironmentProviders,
  ErrorHandler,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { RoutingService } from './infrastructure/services/routing.service';
import { MetaService } from './infrastructure/services/meta.service';
import { GlobalErrorHandler } from './infrastructure/handlers/global-error.handler';
import {
  ANTI_SPAM_PRODUCTION,
  ANTI_SPAM_TOKEN_PORT,
  RECAPTCHA_SITE_KEY,
  createLazyRecaptchaAntiSpamPort
} from './infrastructure/tokens/contact.tokens';
import { provideContentAccess } from './app.content.providers';
import { provideServiceWorkerRegistration } from './infrastructure/services/service-worker-registration';

export function provideContactAntiSpam(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: RECAPTCHA_SITE_KEY, useFactory: () => environment.recaptchaSiteKey },
    { provide: ANTI_SPAM_PRODUCTION, useFactory: () => environment.production },
    { provide: ANTI_SPAM_TOKEN_PORT, useFactory: createLazyRecaptchaAntiSpamPort }
  ]);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideBrowserGlobalErrorListeners(),
    provideContentAccess(),
    provideContactAntiSpam(),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideRouter(routes, withComponentInputBinding()),
    provideClientHydration(withEventReplay()),
    provideServiceWorkerRegistration(),
    provideAppInitializer(() => {
      const routingService = inject(RoutingService);
      const metaService = inject(MetaService);
      metaService.init();
      return routingService.loadRoutes();
    })
  ]
};
