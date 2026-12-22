/**
 * The legacy Risk demonstration module was retired in favour of Lumina R at
 * /app/risk-studio. Old addresses redirect to the page that now does the job.
 */
export const legacyRiskRedirects: Record<string, string> = {
  '': '/app/risk-studio',
  register: '/app/risk-studio/register',
  alerts: '/app/risk-studio/indicators',
  analytics: '/app/risk-studio/quantitative',
  'data-analysis': '/app/risk-studio/quantitative',
  reports: '/app/reporting-studio',
  frameworks: '/app/frameworks/risk',
  integrations: '/app/risk-studio/integrations',
  'api-gateway': '/app/risk-studio/integrations',
  team: '/app/collaboration',
  settings: '/app/collaboration',
  admin: '/app/collaboration',
}

export function legacyRiskTarget(pathname: string): string {
  const seg = pathname.replace(/^\/app\/risk\/?/, '').split('/')[0] ?? ''
  return legacyRiskRedirects[seg] ?? '/app/risk-studio'
}
