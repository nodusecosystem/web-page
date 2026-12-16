import Script from 'next/script'
import { GA_MEASUREMENT_ID } from '@/lib/constants/site'
import {
  AD_SIGNALS_DENIED,
  CONSENT_STORAGE_KEY,
  INTERNAL_TRAFFIC_STORAGE_KEY,
  OPT_IN_REGIONS,
} from '@/lib/consent'

const ads = JSON.stringify(AD_SIGNALS_DENIED)
const optInRegions = JSON.stringify(OPT_IN_REGIONS)

export function GoogleAnalytics() {
  if (process.env.NODE_ENV !== 'production') return null

  // gtag.js (~180 KB) se carga tras el load para no competir con la página;
  // el init es mínimo y va antes: deja consentimiento y eventos en dataLayer.
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="lazyOnload"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
var ads = ${ads};
function consentDefaults(analytics, region) {
  var settings = { analytics_storage: analytics };
  for (var key in ads) settings[key] = ads[key];
  if (region) settings.region = region;
  return settings;
}
var stored = null;
try {
  stored = window.localStorage.getItem('${CONSENT_STORAGE_KEY}');
} catch (error) {
  stored = null;
}
if (stored === 'granted' || stored === 'denied') {
  gtag('consent', 'default', consentDefaults(stored));
} else {
  gtag('consent', 'default', consentDefaults('denied', ${optInRegions}));
  gtag('consent', 'default', consentDefaults('granted'));
}
var internal = false;
try {
  var flag = new URLSearchParams(window.location.search).get('traffic_type');
  if (flag === 'internal') window.localStorage.setItem('${INTERNAL_TRAFFIC_STORAGE_KEY}', '1');
  if (flag === 'external') window.localStorage.removeItem('${INTERNAL_TRAFFIC_STORAGE_KEY}');
  internal = window.localStorage.getItem('${INTERNAL_TRAFFIC_STORAGE_KEY}') === '1';
} catch (error) {
  internal = false;
}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}', internal ? { traffic_type: 'internal' } : {});`}
      </Script>
    </>
  )
}
