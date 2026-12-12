export interface AdminLanguageStoragePort {
  read(): string;
  write(language: string): void;
}
