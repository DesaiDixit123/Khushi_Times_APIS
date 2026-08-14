let constants = {
  DEFAULT_DB: 'khushitimes',
  MODELS: {
    admins: 'admins',
    roles: 'roles',
    publisher_types: 'publisher_types',
    organization_types: 'organization_types',
    languages: 'languages',
    news_categories: 'news_categories',
    coverage_types: 'coverage_types',
    designations: 'designations',
    package_features: 'package_features',
    publishers: 'publishers',
    packages: 'packages',
    package_purchases: 'package_purchases',
    users: 'users',
    news: 'news',
    news_likes: 'news_likes',
    news_comments: 'news_comments',
    news_shares: 'news_shares',
    news_saves: 'news_saves',
    news_reads: 'news_reads',
    epapers: 'epapers',
    epaper_purchases: 'epaper_purchases',
    epaper_downloads: 'epaper_downloads'
  },


  YATRA_ROUTE_CONFIG: {
    ROUTE_BUFFER_DEGREE: 0.04,        
    WALKING_SPEED_KMH: 5.0,           
    MAX_DISTANCE_FROM_ROUTE_KM: 2.0,  
    PLACES_WAYPOINT_INTERVAL_KM: 30,  
    PLACES_SEARCH_RADIUS_METERS: 20000 
  },

  
  SAMPLE_DOCS: {
    RENT_AGREEMENT: "vehicles/sample/sample_rent_agreement.pdf"
  }
};
module.exports = constants;
