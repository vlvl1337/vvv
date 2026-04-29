// NomNom Gemstone — Lightweight Analytics Tracker
// Records page views, location, device, browser, language to localStorage
// Admin reads this data via the Analytics dashboard

(function() {
  'use strict';

  // Skip tracking on admin page
  if (window.location.pathname.includes('admin')) return;

  // Get or create persistent visitor ID
  function getVisitorId() {
    let id = localStorage.getItem('nn_visitor_id');
    if (!id) {
      id = 'v_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('nn_visitor_id', id);
    }
    return id;
  }

  // Get or create session ID (resets after 30min of inactivity)
  function getSessionId() {
    const last = parseInt(sessionStorage.getItem('nn_session_last') || '0');
    let session = sessionStorage.getItem('nn_session_id');
    if (!session || Date.now() - last > 30 * 60 * 1000) {
      session = 's_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
      sessionStorage.setItem('nn_session_id', session);
    }
    sessionStorage.setItem('nn_session_last', String(Date.now()));
    return session;
  }

  // Detect device type
  function getDevice() {
    const ua = navigator.userAgent.toLowerCase();
    if (/ipad|tablet|kindle/.test(ua)) return 'tablet';
    if (/mobile|android|iphone|ipod|blackberry|opera mini|iemobile/.test(ua)) return 'mobile';
    return 'desktop';
  }

  // Detect browser
  function getBrowser() {
    const ua = navigator.userAgent;
    if (/edg/i.test(ua)) return 'Edge';
    if (/chrome|chromium|crios/i.test(ua)) return 'Chrome';
    if (/firefox|fxios/i.test(ua)) return 'Firefox';
    if (/safari/i.test(ua)) return 'Safari';
    if (/opr|opera/i.test(ua)) return 'Opera';
    return 'Other';
  }

  // Get language preference
  function getLang() {
    return (navigator.language || 'en').slice(0, 2).toLowerCase();
  }

  // Get referrer (cleaned)
  function getReferrer() {
    const ref = document.referrer;
    if (!ref) return 'direct';
    try {
      const url = new URL(ref);
      // Skip own domain
      if (url.hostname === window.location.hostname) return 'direct';
      return url.hostname;
    } catch(e) {
      return 'direct';
    }
  }

  // Get current page (clean path)
  function getPage() {
    let path = window.location.pathname || '/';
    if (path.endsWith('/index.html')) path = path.replace('/index.html', '/');
    return path;
  }

  // Detect country via cached IP lookup
  function getCountry() {
    return new Promise((resolve) => {
      // Cache country for 24h to avoid repeated API calls
      const cached = localStorage.getItem('nn_country');
      const cachedTime = parseInt(localStorage.getItem('nn_country_time') || '0');
      if (cached && Date.now() - cachedTime < 24 * 60 * 60 * 1000) {
        resolve(cached);
        return;
      }

      // Free IP geolocation — no API key needed
      fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(3000) })
        .then(r => r.json())
        .then(data => {
          const country = (data.country_code || 'UNKNOWN').toUpperCase();
          localStorage.setItem('nn_country', country);
          localStorage.setItem('nn_country_time', String(Date.now()));
          resolve(country);
        })
        .catch(() => resolve(localStorage.getItem('nn_country') || 'UNKNOWN'));
    });
  }

  // Record the visit
  async function recordVisit() {
    const country = await getCountry();
    const visit = {
      t: Date.now(),
      id: getVisitorId(),
      session: getSessionId(),
      page: getPage(),
      country: country,
      device: getDevice(),
      browser: getBrowser(),
      lang: getLang(),
      referrer: getReferrer(),
    };

    try {
      const data = JSON.parse(localStorage.getItem('nn_analytics') || '{"visits":[]}');
      data.visits.push(visit);

      // Cap at 5000 visits to prevent storage overflow
      if (data.visits.length > 5000) {
        data.visits = data.visits.slice(-5000);
      }

      localStorage.setItem('nn_analytics', JSON.stringify(data));

      // Notify admin if open
      try {
        const ch = new BroadcastChannel('nn_sync');
        ch.postMessage({ type: 'NEW_VISIT', data: visit });
      } catch(e) {}
    } catch(e) {
      // Storage full — drop oldest 50% and retry
      try {
        const data = JSON.parse(localStorage.getItem('nn_analytics') || '{"visits":[]}');
        data.visits = data.visits.slice(-2500);
        data.visits.push(visit);
        localStorage.setItem('nn_analytics', JSON.stringify(data));
      } catch(e2) {}
    }
  }

  // Wait until DOM is ready before recording
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', recordVisit);
  } else {
    recordVisit();
  }
})();
