let constants = {
  DEFAULT_DB: 'khushitimes',
  MODELS: {
    admins: 'admins',
    roles: 'roles',
   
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
