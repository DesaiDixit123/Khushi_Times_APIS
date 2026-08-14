exports.onSuccess = (message, result, res) => {
	res.status(200).json({
		Message: message,
		Data: result,
		Status: 200,
		IsSuccess: true
	});
};
exports.onError = (error, res) => {
	console.log(error.message);
	let errorMessage = error.message;
	if (error.code === 11000) {
		const keys = Object.keys(error.keyValue);
		errorMessage = `Duplicate value found for ${keys.join(', ')}. Please use a unique value.`;
	}
	res.status(500).json({
		Message: errorMessage,
		Data: 0,
		Status: 500,
		IsSuccess: false
	});
};
exports.unauthorisedRequest = (res) => {
	res.status(401).json({
		Message: "Unauthorized Request!",
		Data: 0,
		Status: 401,
		IsSuccess: false
	});
};
exports.forbiddenRequest = (res) => {
	res.status(403).json({
		Message: "Access to the requested resource is forbidden! Contact Administrator.",
		Data: 0,
		Status: 403,
		IsSuccess: false
	});
};
exports.badrequest = (error, res) => {
	console.log(error.message);
	res.status(400).json({
		Message: error.message,
		Data: 0,
		Status: 400,
		IsSuccess: false
	});
};
exports.accessDenied = (res) => {
	res.status(403).json({
		Message: 'You don`t have permission to access',
		Data: 0,
		Status: 403,
		IsSuccess: false
	});
};
exports.joiBadRequest = (err, res) => {
	res.status(400).json({
		Message: err.message,
		Data: 0,
		Status: 400,
		IsSuccess: false
	});
};

exports.forbidden = (error, res) => {
	res.status(403).json({
		Message: error.message,
		Data: 0,
		Status: 403,
		IsSuccess: false
	});
};