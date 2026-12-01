const HOSTILE_JOB_TITLE = '</script><script>alert(1)</script>';

export const SHARE_TEXT_FIXTURES = {
  hostileJobTitle: HOSTILE_JOB_TITLE,
  hostileHomeTitle: `Fake home — ${HOSTILE_JOB_TITLE}`
} as const;
