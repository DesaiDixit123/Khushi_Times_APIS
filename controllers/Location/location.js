const { Country, State, City } = require('country-state-city');
const responseManager = require('../../utilities/response.manager');

exports.getCountries = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        const countries = Country.getAllCountries();
        const formattedCountries = countries.map(country => ({
            label: country.name,
            value: country.isoCode,
            flag: country.flag,
            phonecode: country.phonecode,
            currency: country.currency
        }));
        return responseManager.onSuccess('Countries fetched successfully!', formattedCountries, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};

exports.getStates = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let country_code = req.body?.country_code || req.query?.country_code || 'IN';
        const states = State.getStatesOfCountry(country_code);
        const formattedStates = states.map(state => ({
            label: state.name,
            value: state.name,
            isoCode: state.isoCode,
            countryCode: state.countryCode
        }));
        return responseManager.onSuccess('States fetched successfully!', formattedStates, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};

exports.getCities = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let country_code = req.body?.country_code || req.query?.country_code || 'IN';
        let state_param = req.body?.state_code || req.query?.state_code || req.body?.state || req.query?.state;

        const allStates = State.getStatesOfCountry(country_code);
        const stateMap = {};
        const isoMap = {};
        allStates.forEach(st => {
            stateMap[st.isoCode] = st.name;
            isoMap[st.name.toLowerCase()] = st.isoCode;
        });

        let targetIsoCode = null;
        if (state_param) {
            if (stateMap[state_param]) {
                targetIsoCode = state_param;
            } else if (isoMap[state_param.toLowerCase()]) {
                targetIsoCode = isoMap[state_param.toLowerCase()];
            }
        }

        let cities = [];
        if (targetIsoCode) {
            cities = City.getCitiesOfState(country_code, targetIsoCode);
        } else {
            cities = City.getCitiesOfCountry(country_code);
        }

        const formattedCities = cities.map(city => ({
            label: city.name,
            value: city.name,
            stateCode: city.stateCode,
            stateName: stateMap[city.stateCode] || '',
            latitude: city.latitude,
            longitude: city.longitude
        }));
        return responseManager.onSuccess('Cities fetched successfully!', formattedCities, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
