'use strict';
// root Bilingual EN <-> Malayalam (മലയാളം) i18n & Auto-Translation helper.

(() => {
  const LANG_KEY = 'root_lang';

  const DICT = {
    en: {
      home: 'Home',
      market: 'Marketplace',
      community: 'Community',
      learn: 'Learn Hub',
      create_post: 'Create Post',
      notifications: 'Notifications',
      hub: 'Seller & Work Hub',
      orders: 'My Orders',
      profile: 'Profile',
      admin_panel: 'Admin Control Panel',
      kb_dashboard: 'Krishi Bhavan Dashboard',
      signin_join: 'Sign in / Join',
      account_signin: 'Account / Sign In',
      switch_btn: 'Switch',
      buy_now: 'Buy Now',
      add_to_cart: 'Add to Cart',
      add_short: 'Add',
      cancel_order: 'Cancel Order',
      keep_order: 'Keep Order',
      confirm_cancel: 'Yes, Cancel Order',
      farm_work: 'Farm Work & Labor',
      my_listings: 'My Listings',
      incoming_orders: 'Incoming Orders',
      farmland_lease: 'Farmland / Lease',
      land_available: 'Land Available',
      need_land: 'Need Land',
      post_land: 'Post Land / Request',
      sell_product: 'Sell Product',
      add_product: 'Add Product',
      post_job: 'Post Farm Job / Service',
      chat_seller: 'Chat with Seller',
      chat_discuss: 'Chat to Discuss',
      cart: 'Cart',
      edit: 'Edit',
      delete: 'Delete',
      save: 'Save Changes',
      close: 'Close',
      back_market: 'Back to Marketplace',
      related_products: 'Related Products',
      in_stock: 'In Stock',
      out_of_stock: 'Out of Stock',
      low_stock: 'Low Stock',
      organic: 'Organic',
      seed_seller: 'Seed Seller',
      verified_seller: 'Verified Seller',
      available: 'Available',
      closed: 'Closed',
      search_placeholder: 'Search posts, crops, farmers...',
      market_title: 'Direct-to-Farmer Marketplace',
      market_sub: 'Fresh produce, native seeds, agri-rentals, and farmland lease opportunities.',
      market_search: 'Search fruits, vegetables, seeds, tractors, or farmer…',
      hub_sub: 'Your business workspace to sell produce & seeds on the Marketplace, fulfill buyer orders, and post or find farm labor.',
      all: 'All',
      fruits: 'Fruits',
      vegetables: 'Vegetables',
      grains: 'Grains',
      seeds: 'Seeds',
      rentals: 'Agri-Rentals',
      seeds_corner: 'Seed Sellers Corner',
      show_ml: 'മലയാളം കാണുക',
      show_en: 'Show English',
      auto_translate: 'Auto-translate to മലയാളം',
      translating: 'Translating…',
      translated_ok: 'Translated — review & edit if needed',
      ml_title_lbl: 'Title in Malayalam (മലയാളം)',
      ml_desc_lbl: 'Description in Malayalam (മലയാളം)',
      no_listings: 'No listings match yet.',
      no_orders: 'No orders yet.',
      no_work: 'No farm jobs or labor crews listed yet',
      no_farmland: 'No farmland lease posts or requests match yet',
      pending: 'Pending',
      confirmed: 'Confirmed',
      packed: 'Packed',
      shipped: 'Shipped',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
      escrow_protected: 'Escrow Protected',
      cod_available: 'Cash on Delivery Available',
      direct_from_farm: 'Direct from Farm',
      messages: 'Messages',
      views_word: 'views',
      view_word: 'view',
      new_word: 'New',
      because_watched: 'Because you watched',
      watch_youtube: 'Watch on YouTube',
      video_label: 'YouTube Video',
      add_youtube_video: 'Add YouTube Video',
      learn_sub: 'Full-length agriculture video tutorials, high-yield & native seed varieties, and offline-capable planting guides.',
      video_library: 'Agriculture Video Library',
      all_languages: 'All languages',
      lang_ml_opt: 'Malayalam',
      lang_en_opt: 'English',
      video_search_ph: 'Search video titles, channels, topics…',
      loading_videos: 'Loading videos…',
      no_videos: 'No videos match your filter.',
      load_more_videos: 'Load more videos',
      seed_guides_heading: 'Seed Varieties & Planting Guides',
      guides_search_ph: 'Search rice, SRI, drip, IPM, native seeds…',
      seed_varieties: 'Seed Varieties',
      planting_methods: 'Planting Methods',
      related_videos: 'Related Videos',
      related_videos_sub: 'Matched by topic, language, district & creator.',
      full_video_lh: 'Full Video · Learn Hub',
      back_home: 'Back to Home',
      resumed_from: 'Resumed from',
      guide_badge: 'Guide',
      short_badge: 'Short',
      inbox_title: 'Notifications & Inbox',
      inbox_sub: 'Official updates from Krishi Bhavan',
      schemes: 'Schemes',
      alerts: 'Alerts',
      updates: 'Updates',
      scheme: 'Scheme',
      alert: 'Alert',
      update: 'Update',
      pinned: 'Pinned',
      statewide: 'Statewide',
      mark_read: 'Mark as read',
      apply_by: 'Apply by',
      details: 'Details',
      no_notices: 'No messages from your Krishi Bhavan yet.',
      no_notices_officer: 'You have not published any notices yet.',
      total_sales: 'Total Sales',
      escrow_cod: 'Escrow & COD',
      active_listings: 'Active Listings',
      live_market: 'Live on Marketplace',
      pending_orders: 'Pending Orders',
      needs_action: 'Needs action',
      completed_orders: 'Completed Orders',
      work_search_ph: 'Search tractor crews, harvesters, spraying, labor…',
      all_services: 'All services',
      all_districts: 'All districts',
      all_panchayaths: 'All panchayaths',
      call: 'Call',
      message: 'Message',
      worker: 'worker',
      workers: 'workers',
      start_selling_title: 'Start selling or hiring in minutes',
      start_selling_sub: 'Choose what you want to do first — you can update or pause anytime.',
      sell_produce_title: 'Sell Produce or Seeds',
      sell_produce_sub: 'List mangoes, paddy, vegetables, or packets on the Marketplace.',
      offer_rental_title: 'Offer Agri-Rental',
      offer_rental_sub: 'Rent out a power tiller, drone sprayer, or tractor by day or acre.',
      list_rental: 'List Rental',
      post_work_title: 'Post Farm Work',
      post_work_sub: 'Hire local workers for harvesting, planting, or weeding.',
      post_job_short: 'Post Job',
      step_list: 'List your item',
      step_buyers: 'Buyers order via Marketplace',
      step_paid: 'Accept, pack & get paid',
      update_stock: 'Update Stock',
      view_in_market: 'View in Market',
      hide: 'Hide',
      relist: 'Relist',
      live: 'Live',
      hidden_lbl: 'Hidden',
      wallet_escrow: 'Wallet & escrow earnings',
      demo_wallet: 'Demo wallet balance',
      lang_label: 'Language',
      public_profile_saved: 'Public profile & saved posts',
      comm_chats_groups: 'Community Chats & Groups',
      edit_profile_loc: 'Edit profile & location',
      blockchain_wallet: 'Blockchain wallet',
      ledger_explorer: 'Ledger explorer',
      sign_out: 'Sign out',
      sign_out_all: 'Sign out of all accounts',
      switched_to: 'Switched to',
      signed_out_of: 'Signed out of',
      confirm_sign_out_all: 'Sign out of all saved accounts on this device?',
      posts_tab: 'Posts',
      saved_tab: 'Saved',
      new_video_post: 'New Video / Post',
      interested_fields: 'Interested Fields',
      interests_sub: 'Personalizes your video & feed recommendations.',
      selected_word: 'selected',
      install_app: 'Install App',
      sort_newest: 'Sort: Newest',
      price_low: 'Price: Low to High',
      price_high: 'Price: High to Low',
      no_work_sub: 'Need help harvesting paddy or want to offer your spraying/tiller crew? Post the first listing in your area.',
      no_farmland_sub: 'Have idle farmable land or looking to expand your farm? Post the first listing or request in your area.',
      area_lbl: 'Area:',
      rent_lbl: 'Rent:',
      budget_lbl: 'Budget:',
      soil_water_lbl: 'Soil/Water:',
      orders_sub: 'Click any order to view full details, timeline, and seller info.',
      your_listing: 'Your listing',
      left_word: 'left',
      browse_market: 'Browse Market',
      recent_notices: 'Recent Notices / Cancelled Orders',
      paddy: 'Paddy',
      banana: 'Banana',
      coconut: 'Coconut',
      spices: 'Spices',
      organic_cat: 'Organic',
      drip_irrigation: 'Drip Irrigation',
      soil_testing: 'Soil Testing',
      pest_control: 'Pest Control',
      polyhouse: 'Polyhouse',
      dairy: 'Dairy',
      machinery: 'Machinery',
      rental_tag: 'Rental',
      shared_tag: 'Shared',
      general_farm_labor: 'General Farm Labor',
      harvesting: 'Harvesting',
      planting: 'Planting',
      land_prep: 'Land Prep',
      spraying_drone: 'Spraying & Drone',
      irrigation: 'Irrigation',
      see_all: 'See all →',
      forgot_password: 'Forgot password?',
      send_otp: 'Send OTP Code',
      sending_otp: 'Sending OTP…',
      enter_otp: 'Enter 6-digit OTP',
      new_password: 'New Password',
      confirm_password: 'Confirm Password',
      show_password: 'Show password',
      hide_password: 'Hide password',
      reset_password: 'Reset Password',
      resetting_pw: 'Updating password…',
      resend_otp: 'Resend OTP',
      back_to_signin: '← Back to Sign In',
      otp_sent_to: 'We sent a 6-digit code to',
      pw_updated_ok: 'Password updated! You can now sign in.',
      pw_mismatch: 'Passwords do not match.',
      pw_min6: 'Password must be at least 6 characters.',
      otp_6digits: 'Enter a valid 6-digit OTP code.',
      reset_pw_title: 'Reset Password',
      reset_step1_sub: 'Enter your registered email address and we will send a 6-digit OTP code.',
      dev_otp_hint: 'Test OTP (local mode):',
      email_lbl: 'Email',
      password_lbl: 'Password',
      signin_btn: 'Sign In',
    },
    ml: {
      home: 'ഹോം',
      market: 'വിപണി',
      community: 'കമ്യൂണിറ്റി',
      learn: 'പഠന കേന്ദ്രം',
      create_post: 'പോസ്റ്റ് ഇടുക',
      notifications: 'അറിയിപ്പുകൾ',
      hub: 'വിൽപ്പന & തൊഴിൽ കേന്ദ്രം',
      orders: 'എന്റെ ഓർഡറുകൾ',
      profile: 'പ്രൊഫൈൽ',
      admin_panel: 'അഡ്മിൻ കൺട്രോൾ പാനൽ',
      kb_dashboard: 'കൃഷിഭവൻ ഡാഷ്‌ബോർഡ്',
      signin_join: 'ലോഗിൻ / ചേരുക',
      account_signin: 'അക്കൗണ്ട് / ലോഗിൻ',
      switch_btn: 'മാറ്റുക',
      buy_now: 'ഇപ്പോൾ വാങ്ങുക',
      add_to_cart: 'കാർട്ടിലേക്ക് ചേർക്കുക',
      add_short: 'ചേർക്കുക',
      cancel_order: 'ഓർഡർ റദ്ദാക്കുക',
      keep_order: 'ഓർഡർ തുടരുക',
      confirm_cancel: 'അതെ, റദ്ദാക്കുക',
      farm_work: 'കൃഷിപ്പണിയും തൊഴിലാളികളും',
      my_listings: 'എന്റെ ലിസ്റ്റിംഗുകൾ',
      incoming_orders: 'വന്ന ഓർഡറുകൾ',
      farmland_lease: 'കൃഷിഭൂമി / പാട്ടം',
      land_available: 'ഭൂമി ലഭ്യമാണ്',
      need_land: 'ഭൂമി ആവശ്യമാണ്',
      post_land: 'ഭൂമി ഇടുക / ആവശ്യപ്പെടുക',
      sell_product: 'ഉൽപ്പന്നം വിൽക്കുക',
      add_product: 'ഉൽപ്പന്നം ചേർക്കുക',
      post_job: 'കൃഷിപ്പണി / സേവനം ഇടുക',
      chat_seller: 'വിൽപ്പനക്കാരനുമായി സംസാരിക്കുക',
      chat_discuss: 'സംസാരിച്ച് തീരുമാനിക്കുക',
      cart: 'കാർട്ട്',
      edit: 'തിരുത്തുക',
      delete: 'നീക്കം ചെയ്യുക',
      save: 'മാറ്റങ്ങൾ സേവ് ചെയ്യുക',
      close: 'അടയ്ക്കുക',
      back_market: 'വിപണിയിലേക്ക് മടങ്ങുക',
      related_products: 'ബന്ധപ്പെട്ട ഉൽപ്പന്നങ്ങൾ',
      in_stock: 'സ്റ്റോക്കുണ്ട്',
      out_of_stock: 'സ്റ്റോക്കില്ല',
      low_stock: 'കുറഞ്ഞ സ്റ്റോക്ക്',
      organic: 'ജൈവ',
      seed_seller: 'വിത്ത് വിൽപ്പനക്കാരൻ',
      verified_seller: 'സ്ഥിരീകരിച്ച വിൽപ്പനക്കാരൻ',
      available: 'ലഭ്യമാണ്',
      closed: 'നിർത്തിവച്ചു',
      search_placeholder: 'പോസ്റ്റുകൾ, വിളകൾ, കർഷകരെ തിരയുക...',
      market_title: 'കർഷകരിൽ നിന്ന് നേരിട്ടുള്ള വിപണി',
      market_sub: 'ശുദ്ധമായ ഉൽപ്പന്നങ്ങൾ, നാടൻ വിത്തുകൾ, കാർഷിക വാടക സേവനങ്ങൾ, കൃഷിഭൂമി പാട്ടം.',
      market_search: 'പഴങ്ങൾ, പച്ചക്കറികൾ, വിത്തുകൾ, ട്രാക്ടർ തിരയുക…',
      hub_sub: 'വിപണിയിൽ ഉൽപ്പന്നങ്ങളും വിത്തുകളും വിൽക്കാനും, ഓർഡറുകൾ നൽകാനും, കൃഷിപ്പണിക്കാരെ കണ്ടെത്താനുമുള്ള കേന്ദ്രം.',
      all: 'എല്ലാം',
      fruits: 'പഴങ്ങൾ',
      vegetables: 'പച്ചക്കറികൾ',
      grains: 'ധാന്യങ്ങൾ',
      seeds: 'വിത്തുകൾ',
      rentals: 'കാർഷിക വാടക',
      seeds_corner: 'വിത്ത് വിൽപ്പന കേന്ദ്രം',
      show_ml: 'മലയാളം കാണുക',
      show_en: 'Show English',
      auto_translate: 'മലയാളത്തിലേക്ക് മാറ്റുക',
      translating: 'വിവർത്തനം ചെയ്യുന്നു…',
      translated_ok: 'വിവർത്തനം പൂർത്തിയായി — വേണമെങ്കിൽ തിരുത്താം',
      ml_title_lbl: 'തലക്കെട്ട് (മലയാളം)',
      ml_desc_lbl: 'വിവരണം (മലയാളം)',
      no_listings: 'ഉൽപ്പന്നങ്ങൾ ഒന്നും ലഭ്യമല്ല.',
      no_orders: 'ഇതുവരെ ഓർഡറുകളൊന്നുമില്ല.',
      no_work: 'കൃഷിപ്പണികളോ തൊഴിലാളികളോ ഇതുവരെ ലിസ്റ്റ് ചെയ്തിട്ടില്ല',
      no_farmland: 'കൃഷിഭൂമി പാട്ട പോസ്റ്റുകളോ ആവശ്യങ്ങളോ ഇല്ല',
      pending: 'തീരുമാനിക്കേണ്ടത്',
      confirmed: 'സ്ഥിരീകരിച്ചു',
      packed: 'പാക്ക് ചെയ്തു',
      shipped: 'അയച്ചു',
      delivered: 'ലഭിച്ചു',
      cancelled: 'റദ്ദാക്കി',
      escrow_protected: 'എസ്ക്രോ സുരക്ഷിതം',
      cod_available: 'ക്യാഷ് ഓൺ ഡെലിവറി ലഭ്യമാണ്',
      direct_from_farm: 'കൃഷിയിടത്തിൽ നിന്ന് നേരിട്ട്',
      messages: 'സന്ദേശങ്ങൾ',
      views_word: 'കാഴ്ചകൾ',
      view_word: 'കാഴ്ച',
      new_word: 'പുതിയത്',
      because_watched: 'നിങ്ങൾ കണ്ടത് പ്രകാരം',
      watch_youtube: 'YouTube-ൽ കാണുക',
      video_label: 'YouTube വീഡിയോ',
      add_youtube_video: 'വീഡിയോ ചേർക്കുക',
      learn_sub: 'കൃഷി പഠന വീഡിയോകളും മികച്ച വിത്തിനങ്ങളും നടീൽ രീതികളും ഇവിടെ കാണാം.',
      video_library: 'കൃഷി വീഡിയോ ശേഖരം',
      all_languages: 'എല്ലാ ഭാഷകളും',
      lang_ml_opt: 'മലയാളം',
      lang_en_opt: 'ഇംഗ്ലീഷ്',
      video_search_ph: 'വീഡിയോകൾ, ചാനലുകൾ, വിഷയങ്ങൾ തിരയുക...',
      loading_videos: 'വീഡിയോകൾ ലോഡ് ചെയ്യുന്നു…',
      no_videos: 'ഈ തിരയലിൽ വീഡിയോകളൊന്നുമില്ല.',
      load_more_videos: 'കൂടുതൽ വീഡിയോകൾ',
      seed_guides_heading: 'വിത്തിനങ്ങളും നടീൽ രീതികളും',
      guides_search_ph: 'നെല്ല്, തുള്ളിനന, ജൈവകൃഷി, വിത്തുകൾ തിരയുക…',
      seed_varieties: 'വിത്തിനങ്ങൾ',
      planting_methods: 'നടീൽ രീതികൾ',
      related_videos: 'ബന്ധപ്പെട്ട വീഡിയോകൾ',
      related_videos_sub: 'നിങ്ങളുടെ താല്പര്യത്തിനും സ്ഥലത്തിനും അനുസരിച്ചുള്ളവ.',
      full_video_lh: 'പൂർണ്ണ വീഡിയോ · പഠന കേന്ദ്രം',
      back_home: 'ഹോമിലേക്ക് മടങ്ങുക',
      resumed_from: 'തുടരുന്നത്',
      guide_badge: 'പഠനം',
      short_badge: 'ഷോർട്ട്',
      inbox_title: 'അറിയിപ്പുകളും സന്ദേശങ്ങളും',
      inbox_sub: 'കൃഷിഭവനിൽ നിന്നുള്ള ഔദ്യോഗിക വിവരങ്ങൾ',
      schemes: 'പദ്ധതികൾ',
      alerts: 'മുന്നറിയിപ്പുകൾ',
      updates: 'പുതിയ വിവരങ്ങൾ',
      scheme: 'പദ്ധതി',
      alert: 'മുന്നറിയിപ്പ്',
      update: 'പുതിയ വിവരം',
      pinned: 'പ്രധാനം',
      statewide: 'സംസ്ഥാനതലം',
      mark_read: 'വായിച്ചതായി അടയാളപ്പെടുത്തുക',
      apply_by: 'അവസാന തീയതി',
      details: 'വിശദമായി',
      no_notices: 'കൃഷിഭവനിൽ നിന്നുള്ള സന്ദേശങ്ങളൊന്നും ഇതുവരെ ഇല്ല.',
      no_notices_officer: 'നിങ്ങൾ ഇതുവരെ അറിയിപ്പുകളൊന്നും പ്രസിദ്ധീകരിച്ചിട്ടില്ല.',
      total_sales: 'ആകെ വിൽപ്പന',
      escrow_cod: 'ഓൺലൈൻ & ക്യാഷ് ഓൺ ഡെലിവറി',
      active_listings: 'വിൽപ്പനയിലുള്ളവ',
      live_market: 'വിപണിയിൽ ലഭ്യമാണ്',
      pending_orders: 'പുതിയ ഓർഡറുകൾ',
      needs_action: 'നടപടി ആവശ്യമാണ്',
      completed_orders: 'പൂർത്തിയായ ഓർഡറുകൾ',
      work_search_ph: 'ട്രാക്ടർ, കൊയ്ത്ത്, തൊഴിലാളികൾ എന്നിവ തിരയുക...',
      all_services: 'എല്ലാ സേവനങ്ങളും',
      all_districts: 'എല്ലാ ജില്ലകളും',
      all_panchayaths: 'എല്ലാ പഞ്ചായത്തുകളും',
      call: 'വിളിക്കുക',
      message: 'സന്ദേശം',
      worker: 'തൊഴിലാളി',
      workers: 'തൊഴിലാളികൾ',
      start_selling_title: 'മിനിറ്റുകൾക്കുള്ളിൽ വിൽപ്പനയോ ജോലി പരസ്യമോ തുടങ്ങാം',
      start_selling_sub: 'ആദ്യം ചെയ്യേണ്ടത് തിരഞ്ഞെടുക്കൂ — എപ്പോൾ വേണമെങ്കിലും മാറ്റാം.',
      sell_produce_title: 'ഉൽപ്പന്നങ്ങളോ വിത്തുകളോ വിൽക്കുക',
      sell_produce_sub: 'മാങ്ങ, നെല്ല്, പച്ചക്കറികൾ, വിത്തുകൾ എന്നിവ വിപണിയിൽ ചേർക്കാം.',
      offer_rental_title: 'യന്ത്രങ്ങൾ വാടകയ്ക്ക് നൽകുക',
      offer_rental_sub: 'പവർ ടില്ലർ, ഡ്രോൺ സ്പ്രേയർ, ട്രാക്ടർ എന്നിവ വാടകയ്ക്ക് നൽകാം.',
      list_rental: 'വാടക ലിസ്റ്റ് ചെയ്യുക',
      post_work_title: 'കൃഷിപ്പണി പരസ്യം ചെയ്യുക',
      post_work_sub: 'കൊയ്ത്ത്, നടീൽ, കളപറിക്കൽ എന്നിവയ്ക്ക് നാട്ടിലെ തൊഴിലാളികളെ വിളിക്കാം.',
      post_job_short: 'ജോലി ഇടുക',
      step_list: 'ഉൽപ്പന്നം ചേർക്കുക',
      step_buyers: 'ആളുകൾ വിപണിയിൽ നിന്ന് ഓർഡർ ചെയ്യും',
      step_paid: 'പാക്ക് ചെയ്ത് നൽകാം, പണം ലഭിക്കും',
      update_stock: 'സ്റ്റോക്ക് മാറ്റുക',
      view_in_market: 'വിപണിയിൽ കാണുക',
      hide: 'മറയ്ക്കുക',
      relist: 'വീണ്ടും കാണിക്കുക',
      live: 'ലഭ്യമാണ്',
      hidden_lbl: 'മറച്ചു',
      wallet_escrow: 'വാലറ്റും വരുമാനവും',
      demo_wallet: 'ഡെമോ വാലറ്റ് ബാലൻസ്',
      lang_label: 'ഭാഷ',
      public_profile_saved: 'പ്രൊഫൈലും സേവ് ചെയ്ത പോസ്റ്റുകളും',
      comm_chats_groups: 'ചാറ്റുകളും ഗ്രൂപ്പുകളും',
      edit_profile_loc: 'പ്രൊഫൈലും സ്ഥലവും മാറ്റുക',
      blockchain_wallet: 'ബ്ലോക്ക്ചെയിൻ വാലറ്റ്',
      ledger_explorer: 'ലെഡ്ജർ വിവരങ്ങൾ',
      sign_out: 'ലോഗ് ഔട്ട് ചെയ്യുക',
      sign_out_all: 'എല്ലാ അക്കൗണ്ടുകളിൽ നിന്നും ലോഗ് ഔട്ട്',
      switched_to: 'അക്കൗണ്ടിലേക്ക് മാറി',
      signed_out_of: 'ലോഗ് ഔട്ട് ചെയ്തു:',
      confirm_sign_out_all: 'ഈ ഉപകരണത്തിലെ എല്ലാ അക്കൗണ്ടുകളിൽ നിന്നും ലോഗ് ഔട്ട് ചെയ്യണോ?',
      posts_tab: 'പോസ്റ്റുകൾ',
      saved_tab: 'സേവ് ചെയ്തവ',
      new_video_post: 'പുതിയ വീഡിയോ / പോസ്റ്റ്',
      interested_fields: 'താല്പര്യമുള്ള കൃഷി മേഖലകൾ',
      interests_sub: 'നിങ്ങൾക്ക് ഇഷ്ടമുള്ള വീഡിയോകളും പോസ്റ്റുകളും ആദ്യം കാണിക്കും.',
      selected_word: 'തിരഞ്ഞെടുത്തു',
      install_app: 'ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക',
      sort_newest: 'പുതിയത് ആദ്യം',
      price_low: 'വില: കുറഞ്ഞത് ആദ്യം',
      price_high: 'വില: കൂടിയത് ആദ്യം',
      no_work_sub: 'കൊയ്ത്തിനോ മരുന്ന് തളിക്കാനോ ആളെ വേണോ? ആദ്യത്തെ പരസ്യം ഇവിടെ ഇടാം.',
      no_farmland_sub: 'പാട്ടത്തിന് കൃഷിഭൂമിയുണ്ടോ അതോ കൃഷി ചെയ്യാൻ സ്ഥലം വേണോ? ഇവിടെ ഇടാം.',
      area_lbl: 'വിസ്തീർണ്ണം:',
      rent_lbl: 'പാട്ടം:',
      budget_lbl: 'ബജറ്റ്:',
      soil_water_lbl: 'മണ്ണും വെള്ളവും:',
      orders_sub: 'വിശദവിവരങ്ങൾ കാണാൻ ഓർഡറിൽ ക്ലിക്ക് ചെയ്യുക.',
      your_listing: 'നിങ്ങളുടെ ഉൽപ്പന്നം',
      left_word: 'ബാക്കി',
      browse_market: 'വിപണി കാണുക',
      recent_notices: 'പഴയ അറിയിപ്പുകൾ / റദ്ദാക്കിയ ഓർഡറുകൾ',
      paddy: 'നെല്ല്',
      banana: 'വാഴ',
      coconut: 'തെങ്ങ്',
      spices: 'സുഗന്ധവ്യഞ്ജനങ്ങൾ',
      organic_cat: 'ജൈവകൃഷി',
      drip_irrigation: 'തുള്ളിനന',
      soil_testing: 'മണ്ണ് പരിശോധന',
      pest_control: 'കീടനിയന്ത്രണം',
      polyhouse: 'പോളിഹൗസ്',
      dairy: 'ക്ഷീരകൃഷി',
      machinery: 'യന്ത്രങ്ങൾ',
      rental_tag: 'വാടക',
      shared_tag: 'പങ്കുവച്ചത്',
      general_farm_labor: 'കൃഷിപ്പണി',
      harvesting: 'കൊയ്ത്ത്',
      planting: 'നടീൽ',
      land_prep: 'നിലമൊരുക്കൽ',
      spraying_drone: 'മരുന്ന് തളിക്കൽ / ഡ്രോൺ',
      irrigation: 'ജലസേചനം',
      see_all: 'എല്ലാം കാണുക →',
      forgot_password: 'പാസ്‌വേഡ് മറന്നോ?',
      send_otp: 'ഒ.ടി.പി അയക്കുക',
      sending_otp: 'ഒ.ടി.പി അയക്കുന്നു…',
      enter_otp: '6 അക്ക ഒ.ടി.പി നൽകുക',
      new_password: 'പുതിയ പാസ്‌വേഡ്',
      confirm_password: 'പാസ്‌വേഡ് ഉറപ്പാക്കുക',
      show_password: 'പാസ്‌വേഡ് കാണുക',
      hide_password: 'പാസ്‌വേഡ് മറയ്ക്കുക',
      reset_password: 'പാസ്‌വേഡ് മാറ്റുക',
      resetting_pw: 'പാസ്‌വേഡ് മാറ്റുന്നു…',
      resend_otp: 'വീണ്ടും അയക്കുക',
      back_to_signin: '← ലോഗിനിലേക്ക് മടങ്ങുക',
      otp_sent_to: '6 അക്ക കോഡ് അയച്ചിട്ടുണ്ട്:',
      pw_updated_ok: 'പാസ്‌വേഡ് മാറ്റി! ഇനി ലോഗിൻ ചെയ്യാം.',
      pw_mismatch: 'പാസ്‌വേഡുകൾ തമ്മിൽ പൊരുത്തപ്പെടുന്നില്ല',
      pw_min6: 'പാസ്‌വേഡ് കുറഞ്ഞത് 6 അക്ഷരങ്ങളെങ്കിലും വേണം.',
      otp_6digits: '6 അക്ക ഒ.ടി.പി ശരിയായി നൽകുക.',
      reset_pw_title: 'പാസ്‌വേഡ് മാറ്റുക',
      reset_step1_sub: 'രജിസ്റ്റർ ചെയ്ത ഇമെയിൽ നൽകൂ — 6 അക്ക ഒ.ടി.പി കോഡ് അയച്ചുതരാം.',
      dev_otp_hint: 'ടെസ്റ്റ് ഒ.ടി.പി (ലോക്കൽ മോഡ്):',
      email_lbl: 'ഇമെയിൽ',
      password_lbl: 'പാസ്‌വേഡ്',
      signin_btn: 'ലോഗിൻ',
    },
  };

  const KERALA_ML = {
    Thiruvananthapuram: 'തിരുവനന്തപുരം',
    Kollam: 'കൊല്ലം',
    Pathanamthitta: 'പത്തനംതിട്ട',
    Alappuzha: 'ആലപ്പുഴ',
    Kottayam: 'കോട്ടയം',
    Idukki: 'ഇടുക്കി',
    Ernakulam: 'എറണാകുളം',
    Thrissur: 'തൃശ്ശൂർ',
    Palakkad: 'പാലക്കാട്',
    Malappuram: 'മലപ്പുറം',
    Kozhikode: 'കോഴിക്കോട്',
    Wayanad: 'വയനാട്',
    Kannur: 'കണ്ണൂർ',
    Kasaragod: 'കാസർഗോഡ്',
    Kondotty: 'കൊണ്ടോട്ടി',
    Chalakudy: 'ചാലക്കുടി',
    Kuttanad: 'കുട്ടനാട്',
    Kochi: 'കൊച്ചി',
    Aluva: 'ആലുവ',
    Perinthalmanna: 'പെരിന്തൽമണ്ണ',
    Nilambur: 'നിലമ്പൂർ',
    Tirur: 'തിരൂർ',
    Ponnani: 'പൊന്നാനി',
    Vadakara: 'വടകര',
    Koyilandy: 'കൊയിലാണ്ടി',
    Thamarassery: 'താമരശ്ശേരി',
    'Sulthan Bathery': 'സുൽത്താൻ ബത്തേരി',
    Mananthavady: 'മാനന്തവാടി',
    Mukundapuram: 'മുകുന്ദപുരം',
    Chavakkad: 'ചാവക്കാട്',
    Kodungallur: 'കൊടുങ്ങല്ലൂർ',
    Kunnamkulam: 'കുന്നംകുളം',
  };

  const ML_RE = /[\u0D00-\u0D7F]/;

  function getLang() {
    try {
      const v = localStorage.getItem(LANG_KEY);
      return v === 'ml' ? 'ml' : 'en';
    } catch { return 'en'; }
  }

  function setLang(lang) {
    const next = lang === 'ml' ? 'ml' : 'en';
    try { localStorage.setItem(LANG_KEY, next); } catch { /* ignore */ }
    document.documentElement.lang = next;
    document.body.classList.toggle('lang-ml', next === 'ml');
    window.dispatchEvent(new CustomEvent('root-lang-change', { detail: { lang: next } }));
    return next;
  }

  function t(key, fallback = '') {
    const lang = getLang();
    return DICT[lang]?.[key] ?? DICT.en[key] ?? fallback ?? key;
  }

  function locLabel(name) {
    const s = String(name || '').trim();
    if (!s) return '';
    if (getLang() === 'ml' && KERALA_ML[s]) return `${s} (${KERALA_ML[s]})`;
    return s;
  }

  function locJoin(subDistrict, district) {
    return [locLabel(subDistrict), locLabel(district)].filter(Boolean).join(', ');
  }

  function catLabel(cat) {
    const map = {
      Fruits: 'fruits', Vegetables: 'vegetables', Grains: 'grains', Seeds: 'seeds', 'Agri-Rentals': 'rentals',
      Paddy: 'paddy', Banana: 'banana', Coconut: 'coconut', Spices: 'spices', Organic: 'organic_cat',
      'Drip Irrigation': 'drip_irrigation', 'Soil Testing': 'soil_testing', 'Pest Control': 'pest_control',
      Polyhouse: 'polyhouse', Dairy: 'dairy', Machinery: 'machinery',
    };
    return map[cat] ? t(map[cat], cat) : cat;
  }

  function skillLabel(s) {
    const map = {
      'General Farm Labor': 'general_farm_labor', Harvesting: 'harvesting', Planting: 'planting',
      'Land Prep': 'land_prep', 'Spraying & Drone': 'spraying_drone', Irrigation: 'irrigation',
    };
    return map[s] ? t(map[s], s) : s;
  }

  function unitLabel(u) {
    if (getLang() !== 'ml') return u;
    const map = { day: 'ദിവസം', acre: 'ഏക്കർ', hour: 'മണിക്കൂർ', kg: 'കിലോ', packet: 'പാക്കറ്റ്', piece: 'എണ്ണം', litre: 'ലിറ്റർ', bunch: 'കുല', year: 'വർഷം', month: 'മാസം' };
    return map[String(u || '').toLowerCase()] || u;
  }

  function reasonLabel(r) {
    const str = String(r || '');
    if (getLang() !== 'ml') return str;
    const m = str.match(/^Because you watched\s+(.+)$/i);
    if (m) return `${t('because_watched')} · ${catLabel(m[1])}`;
    return str;
  }

  function pickText(obj, field, fallbackField = '') {
    if (!obj) return '';
    const lang = getLang();
    const mlKey = `${field}_ml`;
    if (lang === 'ml' && obj[mlKey] && String(obj[mlKey]).trim()) return String(obj[mlKey]);
    if (obj[field] !== undefined && obj[field] !== null && String(obj[field]).trim()) return String(obj[field]);
    if (fallbackField && obj[fallbackField]) return String(obj[fallbackField]);
    return '';
  }

  async function autoTranslate(text, from = 'en', to = 'ml') {
    const clean = String(text || '').trim();
    if (!clean) return { translatedText: '', source: 'empty' };
    if (to === 'ml' && ML_RE.test(clean) && !/[A-Za-z]{3,}/.test(clean)) {
      return { translatedText: clean, source: 'passthrough' };
    }
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, from, to }),
      });
      if (!res.ok) return { translatedText: '', source: 'error' };
      return await res.json();
    } catch {
      return { translatedText: '', source: 'offline' };
    }
  }

  function bindBilingualField(srcEl, mlEl, btnEl, statusEl) {
    if (!srcEl || !mlEl) return;
    let busy = false;
    const run = async (force = false) => {
      const txt = srcEl.value.trim();
      if (!txt || busy) return;
      if (!force && mlEl.value.trim()) return;
      if (!force && ML_RE.test(txt) && !/[A-Za-z]{3,}/.test(txt)) {
        mlEl.value = txt;
        return;
      }
      busy = true;
      if (btnEl) btnEl.disabled = true;
      if (statusEl) { statusEl.textContent = t('translating'); statusEl.hidden = false; }
      const out = await autoTranslate(txt, 'en', 'ml');
      busy = false;
      if (btnEl) btnEl.disabled = false;
      if (out?.translatedText) {
        mlEl.value = out.translatedText;
        if (statusEl) {
          statusEl.textContent = `${t('translated_ok')}${out.source === 'dictionary' ? ' (offline dictionary)' : ''}`;
          statusEl.hidden = false;
        }
      } else if (statusEl) {
        statusEl.textContent = 'Type Malayalam text manually';
        statusEl.hidden = false;
      }
    };
    srcEl.addEventListener('blur', () => run(false));
    btnEl?.addEventListener('click', () => run(true));
  }

  function bilingualInputHtml({ label, name, mlName, value = '', mlValue = '', placeholder = '', mlPlaceholder = 'മലയാളത്തിൽ എഴുതുക അല്ലെങ്കിൽ Auto-translate അമർത്തുക', required = false, maxlength = 120, textarea = false }) {
    const idBase = `bi-${name}-${Math.random().toString(36).slice(2, 7)}`;
    return `<div class="bi-group" data-bi-group="${idBase}">
      <label for="${idBase}-src">${label}</label>
      ${textarea
        ? `<textarea id="${idBase}-src" name="${name}" ${required ? 'required' : ''} maxlength="${maxlength}" style="min-height:68px" placeholder="${placeholder}">${String(value).replace(/</g, '&lt;')}</textarea>`
        : `<input id="${idBase}-src" name="${name}" ${required ? 'required' : ''} maxlength="${maxlength}" value="${String(value).replace(/"/g, '&quot;')}" placeholder="${placeholder}">`}
      <div class="bi-ml-row">
        <div class="bi-ml-head">
          <label for="${idBase}-ml" class="bi-ml-lbl">${label} · മലയാളം</label>
          <button type="button" class="bi-tr-btn" id="${idBase}-btn">${t('auto_translate')}</button>
        </div>
        ${textarea
          ? `<textarea id="${idBase}-ml" name="${mlName}" lang="ml" maxlength="${maxlength}" style="min-height:60px" placeholder="${mlPlaceholder}">${String(mlValue).replace(/</g, '&lt;')}</textarea>`
          : `<input id="${idBase}-ml" name="${mlName}" lang="ml" maxlength="${maxlength}" value="${String(mlValue).replace(/"/g, '&quot;')}" placeholder="${mlPlaceholder}">`}
        <div class="bi-status muted small" id="${idBase}-st" hidden></div>
      </div>
    </div>`;
  }

  function bindAllBilingualGroups(root) {
    if (!root) return;
    root.querySelectorAll('[data-bi-group]').forEach((grp) => {
      const id = grp.dataset.biGroup;
      bindBilingualField(
        root.querySelector(`#${id}-src`),
        root.querySelector(`#${id}-ml`),
        root.querySelector(`#${id}-btn`),
        root.querySelector(`#${id}-st`),
      );
    });
  }

  function langToggleHtml(id = 'lang-toggle') {
    const lang = getLang();
    return `<div class="lang-toggle" id="${id}" role="group" aria-label="Language switcher">
      <button type="button" data-set-lang="en" class="${lang === 'en' ? 'active' : ''}">EN</button>
      <button type="button" data-set-lang="ml" class="${lang === 'ml' ? 'active' : ''}" lang="ml">മലയാളം</button>
    </div>`;
  }

  // Initialize document lang immediately
  const initLang = getLang();
  document.documentElement.lang = initLang;
  if (document.body) document.body.classList.toggle('lang-ml', initLang === 'ml');
  window.rootI18n = {
    getLang, setLang, t, locLabel, locJoin, catLabel, skillLabel, unitLabel, reasonLabel, pickText,
    autoTranslate, bindBilingualField, bilingualInputHtml, bindAllBilingualGroups, langToggleHtml,
  };
})();
