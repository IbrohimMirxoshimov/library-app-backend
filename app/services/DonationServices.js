const { sequelize } = require("../database/models");
const { QueryTypes } = require("sequelize");

// donations.type
const INCOME = 1;
const EXPENSE = 0;

function query(sql, replacements) {
	return sequelize.query(sql, { replacements, type: QueryTypes.SELECT });
}

// BIGINT / count pg dan string bo'lib keladi
const num = (v) => (v === null || v === undefined ? null : Number(v));

function rangeWhere({ locationId, from, to, type, amountMin, amountMax }) {
	const where = [
		`"locationId" = :locationId`,
		`"paidAt" >= :from`,
		`"paidAt" < :to`,
	];
	const params = { locationId, from, to };

	if (type !== undefined) {
		where.push(`type = :type`);
		params.type = type;
	}
	if (amountMin !== undefined) {
		where.push(`amount >= :amountMin`);
		params.amountMin = amountMin;
	}
	if (amountMax !== undefined) {
		where.push(`amount <= :amountMax`);
		params.amountMax = amountMax;
	}

	return { sql: where.join(" AND "), params };
}

const DonationServices = {
	/** Donati bor kutubxonalar (tanlov uchun) */
	getLocations() {
		return query(
			`SELECT l.id, l.name, count(d.id)::int AS count
			FROM locations l
			INNER JOIN donations d ON d."locationId" = l.id
			GROUP BY l.id
			ORDER BY l.id`,
		);
	},

	/**
	 * Tanlangan davr KPI lari + kartadagi joriy balans
	 * @param {{ locationId: number, from: Date, to: Date }} params
	 */
	async getStats({ locationId, from, to }) {
		const [[range], [last]] = await Promise.all([
			query(
				`SELECT
					coalesce(sum(amount) FILTER (WHERE type = :income), 0) AS "incomeSum",
					count(*) FILTER (WHERE type = :income) AS "incomeCount",
					round(avg(amount) FILTER (WHERE type = :income)) AS "incomeAvg",
					max(amount) FILTER (WHERE type = :income) AS "incomeMax",
					coalesce(sum(amount) FILTER (WHERE type = :expense), 0) AS "expenseSum",
					count(*) FILTER (WHERE type = :expense) AS "expenseCount"
				FROM donations
				WHERE "locationId" = :locationId AND "paidAt" >= :from AND "paidAt" < :to`,
				{ locationId, from, to, income: INCOME, expense: EXPENSE },
			),
			// joriy balans: oxirgi HUMO xabaridagi qoldiq (davrga bog'liq emas)
			query(
				`SELECT balance, "paidAt"
				FROM donations
				WHERE "locationId" = :locationId AND balance IS NOT NULL
				ORDER BY "paidAt" DESC, id DESC
				LIMIT 1`,
				{ locationId },
			),
		]);

		return {
			incomeSum: num(range.incomeSum),
			incomeCount: num(range.incomeCount),
			incomeAvg: num(range.incomeAvg),
			incomeMax: num(range.incomeMax),
			expenseSum: num(range.expenseSum),
			expenseCount: num(range.expenseCount),
			balance: last ? num(last.balance) : null,
			balanceAt: last ? last.paidAt : null,
		};
	},

	/**
	 * To'lovlar ro'yxati, eng yangisi tepada
	 * @param {{ locationId: number, from: Date, to: Date, type?: number, amountMin?: number, amountMax?: number, page: number, size: number }} params
	 */
	async getList({ page, size, ...filter }) {
		const where = rangeWhere(filter);
		const params = {
			...where.params,
			limit: size,
			offset: (page - 1) * size,
		};

		const [rows, [{ count }]] = await Promise.all([
			query(
				`SELECT id, type, amount, balance, source, "cardLast4", "paidAt", "rawDate"
				FROM donations
				WHERE ${where.sql}
				ORDER BY "paidAt" DESC, id DESC
				LIMIT :limit OFFSET :offset`,
				params,
			),
			query(
				`SELECT count(*) AS count FROM donations WHERE ${where.sql}`,
				where.params,
			),
		]);

		return {
			count: num(count),
			rows: rows.map((r) => ({
				...r,
				amount: num(r.amount),
				balance: num(r.balance),
			})),
		};
	},
};

module.exports = DonationServices;
