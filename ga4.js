// NomNom Gemstone — Google Analytics 4 + E-commerce Tracking
// Replace G-XXXXXXXXXX below with your real Measurement ID

(function() {
  'use strict';

  // ⚠️ REPLACE THIS WITH YOUR GA4 MEASUREMENT ID (looks like G-XXXXXXXXXX)
  const GA_MEASUREMENT_ID = 'G-XW7X2VFE66';

  // Skip on admin page
  if (window.location.pathname.includes('admin')) return;

  // Skip if not configured yet
  if (GA_MEASUREMENT_ID === 'G-XXXXXXXXXX') {
    console.warn('[GA4] Measurement ID not configured — edit /ga4.js to enable');
    return;
  }

  // Load gtag.js
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  function gtag(){ dataLayer.push(arguments); }
  window.gtag = gtag;

  gtag('js', new Date());
  gtag('config', GA_MEASUREMENT_ID, {
    // Privacy-friendly defaults
    anonymize_ip: true,
    allow_google_signals: true,
    allow_ad_personalization_signals: false,
    cookie_flags: 'SameSite=None;Secure',

    // Enhanced measurement
    send_page_view: true,
    page_title: document.title,
    page_location: window.location.href,
    page_path: window.location.pathname,
  });

  // ── E-COMMERCE EVENT HELPERS ──
  // Make these globally available for buttons to call

  window.trackStoneView = function(stone) {
    gtag('event', 'view_item', {
      currency: 'EUR',
      value: stone.price || 0,
      items: [{
        item_id: stone.cert || ('stone-' + stone.id),
        item_name: `${stone.ct}ct ${stone.color} ${stone.type}`,
        item_brand: 'NomNom Gemstone',
        item_category: stone.type,
        item_variant: stone.origin,
        item_list_name: 'Stone Detail Page',
        price: stone.price || 0,
        quantity: 1
      }]
    });
  };

  window.trackInquiry = function(stone) {
    gtag('event', 'generate_lead', {
      currency: 'EUR',
      value: stone?.price || 0,
      lead_type: 'stone_inquiry',
      stone_id: stone?.cert || 'unknown',
      stone_name: stone ? `${stone.ct}ct ${stone.color} ${stone.type}` : 'unknown'
    });
  };

  window.trackContactFormSubmit = function() {
    gtag('event', 'generate_lead', {
      lead_type: 'contact_form'
    });
  };

  window.trackBuyClick = function(stone) {
    gtag('event', 'begin_checkout', {
      currency: 'EUR',
      value: stone.price || 0,
      items: [{
        item_id: stone.cert || ('stone-' + stone.id),
        item_name: `${stone.ct}ct ${stone.color} ${stone.type}`,
        item_brand: 'NomNom Gemstone',
        item_category: stone.type,
        item_variant: stone.origin,
        price: stone.price || 0,
        quantity: 1
      }]
    });
  };

  window.trackStoneListView = function(stones, listName) {
    gtag('event', 'view_item_list', {
      item_list_name: listName || 'Stone Inventory',
      items: stones.slice(0, 10).map((s, i) => ({
        item_id: s.cert || ('stone-' + s.id),
        item_name: `${s.ct}ct ${s.color} ${s.type}`,
        item_brand: 'NomNom Gemstone',
        item_category: s.type,
        item_variant: s.origin,
        price: s.price || 0,
        index: i
      }))
    });
  };

  window.trackSearch = function(query) {
    gtag('event', 'search', { search_term: query });
  };

  window.trackLanguageChange = function(lang) {
    gtag('event', 'language_change', { selected_language: lang });
  };

  window.trackFilter = function(filterType, value) {
    gtag('event', 'filter_use', {
      filter_type: filterType,
      filter_value: value
    });
  };

  window.trackShareClick = function(platform, stone) {
    gtag('event', 'share', {
      method: platform,
      content_type: 'stone',
      item_id: stone?.cert || 'unknown'
    });
  };

  // ── AUTO-TRACK SCROLL DEPTH (engagement signal) ──
  const scrollMarks = [25, 50, 75, 100];
  const tracked = new Set();
  window.addEventListener('scroll', () => {
    const pct = Math.round((window.scrollY + window.innerHeight) / document.documentElement.scrollHeight * 100);
    scrollMarks.forEach(mark => {
      if (pct >= mark && !tracked.has(mark)) {
        tracked.add(mark);
        gtag('event', 'scroll', { percent_scrolled: mark });
      }
    });
  }, { passive: true });

  // ── AUTO-TRACK OUTBOUND LINKS (Stripe checkouts, social shares) ──
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || !a.href) return;
    try {
      const url = new URL(a.href);
      if (url.hostname && url.hostname !== window.location.hostname) {
        gtag('event', 'click', {
          event_category: 'outbound',
          event_label: url.hostname,
          link_url: a.href
        });
      }
    } catch(err) {}
  });

})();
