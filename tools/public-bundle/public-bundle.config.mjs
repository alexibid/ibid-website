export default {
  forbiddenPathSegments: ['admin'],
  forbiddenCodeMarkers: [
    { marker: '/api/v1/pages', reason: 'content editing endpoint' },
    { marker: '/api/v1/urls', reason: 'content editing endpoint' },
    { marker: '/api/v1/media', reason: 'media upload endpoint' },
    { marker: '/api/v1/publish', reason: 'site publishing endpoint' },
    { marker: 'ADMIN_CONTENT_REPOSITORY', reason: 'editor repository token' },
    { marker: 'SITE_PUBLISHER', reason: 'site publisher token' },
    { marker: 'website-admin', reason: 'editor screen' },
    { marker: 'ql-editor', reason: 'rich text editor' },
    { marker: 'ql-toolbar', reason: 'rich text editor' },
    { marker: 'XSRF-TOKEN', reason: 'Angular HTTP client' },
    { marker: 'reportDownloadProgress', reason: 'Angular HTTP client' }
  ],
  requiredCodeMarkers: [{ marker: '/api/v1/contact', reason: 'contact form endpoint' }],
  forbiddenPackages: ['ngx-quill', 'quill', 'quill-delta', 'parchment']
};
