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
        let country_code = req.body?.country_code || req.query?.country_code;

        if (!country_code) {
            return responseManager.badrequest({ message: 'Country code is required!' }, res);
        }
        const states = State.getStatesOfCountry(country_code);
        const formattedStates = states.map(state => ({
            label: state.name,
            value: state.isoCode,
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
        let country_code = req.body?.country_code || req.query?.country_code;
        let state_code = req.body?.state_code || req.query?.state_code;

        if (!country_code || !state_code) {
            return responseManager.badrequest({ message: 'Country code and State code are required!' }, res);
        }
        const cities = City.getCitiesOfState(country_code, state_code);
        const formattedCities = cities.map(city => ({
            label: city.name,
            value: city.name,
            latitude: city.latitude,
            longitude: city.longitude
        }));
        return responseManager.onSuccess('Cities fetched successfully!', formattedCities, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
