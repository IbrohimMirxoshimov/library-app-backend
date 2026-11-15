const { Router } = require("express");
const { Joi, celebrate } = require("celebrate");
const middlewares = require("../middlewares");
const { isOwner } = require("../middlewares/permissions");
const DonationServices = require("../../services/DonationServices");
const HttpError = require("../../utils/HttpError");
const route = Router();

const DAY_MS = 24 * 60 * 60 * 1000;
const isoDay = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);

const rangeQuery = {
	locationId: Joi.number().integer().positive().required(),
	from: isoDay.required(),
	to: isoDay.required(),
};

// "YYYY-MM-DD" - Toshkent kuni (UTC+5, yozgi vaqt yo'q); to - shu kun ham kiradi
function parseRange(query) {
	const from = new Date(`${query.from}T00:00:00+05:00`);
	const to = new Date(
		new Date(`${query.to}T00:00:00+05:00`).getTime() + DAY_MS,
	);

	if (isNaN(from) || isNaN(to) || from >= to) {
		throw HttpError(400, "Noto'g'ri sana oralig'i");
	}
	return { locationId: Number(query.locationId), from, to };
}

// kutubxona kartasiga tushgan hissalar (HUMOcardbot -> mtcute-nestjs -> donations); faqat owner
module.exports = (app) => {
	app.use("/donations", middlewares.isAuth, isOwner, route);

	route.get("/locations", async (req, res, next) => {
		try {
			res.status(200).json(await DonationServices.getLocations());
		} catch (e) {
			next(e);
		}
	});

	route.get(
		"/stats",
		celebrate({ query: Joi.object(rangeQuery) }),
		async (req, res, next) => {
			try {
				res.status(200).json(
					await DonationServices.getStats(parseRange(req.query)),
				);
			} catch (e) {
				next(e);
			}
		},
	);

	route.get(
		"/",
		celebrate({
			query: Joi.object({
				...rangeQuery,
				type: Joi.number().valid(0, 1),
				amountMin: Joi.number().integer().min(0),
				amountMax: Joi.number().integer().min(0),
				page: Joi.number().integer().min(1).default(1),
				size: Joi.number().integer().min(1).max(100).default(20),
			}),
		}),
		async (req, res, next) => {
			try {
				const { type, amountMin, amountMax, page, size } = req.query;
				res.status(200).json(
					await DonationServices.getList({
						...parseRange(req.query),
						type: type === undefined ? undefined : Number(type),
						amountMin:
							amountMin === undefined
								? undefined
								: Number(amountMin),
						amountMax:
							amountMax === undefined
								? undefined
								: Number(amountMax),
						page: Number(page) || 1,
						size: Number(size) || 20,
					}),
				);
			} catch (e) {
				next(e);
			}
		},
	);
};
