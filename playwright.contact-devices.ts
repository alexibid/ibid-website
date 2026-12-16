import { devices, type PlaywrightTestConfig } from '@playwright/test';

export const CONTACT_DEVICES_SPEC = '**/{contact-devices,book-sizing-devices}.spec.ts';

type ProjectList = NonNullable<PlaywrightTestConfig['projects']>;

const deviceProject = (name: string, device: keyof typeof devices): ProjectList[number] => ({
  name,
  testMatch: CONTACT_DEVICES_SPEC,
  use: { ...devices[device] }
});

export const CONTACT_DEVICE_PROJECTS: ProjectList = [
  deviceProject('contact-iphone-se', 'iPhone SE'),
  deviceProject('contact-iphone-15', 'iPhone 15'),
  deviceProject('contact-iphone-15-pro-max', 'iPhone 15 Pro Max'),
  deviceProject('contact-pixel-7', 'Pixel 7'),
  {
    name: 'contact-pixel-9-toolbar',
    testMatch: CONTACT_DEVICES_SPEC,
    use: { ...devices['Pixel 7'], viewport: { width: 412, height: 722 } }
  },
  {
    name: 'contact-pixel-9-full',
    testMatch: CONTACT_DEVICES_SPEC,
    use: { ...devices['Pixel 7'], viewport: { width: 412, height: 778 } }
  },
  deviceProject('contact-galaxy-s8', 'Galaxy S8'),
  deviceProject('contact-ipad-mini', 'iPad Mini'),
  {
    name: 'contact-desktop-chrome',
    testMatch: CONTACT_DEVICES_SPEC,
    use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }
  }
];
