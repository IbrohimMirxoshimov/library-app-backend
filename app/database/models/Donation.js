const sequelize = require("./sequelize");
const { DataTypes } = require("sequelize");

// kutubxona kartasiga tushgan/chiqqan pullar (HUMOcardbot xabarlaridan).
// mtcute-nestjs (DonationsMonitoringService) to'g'ridan-to'g'ri yozadi; jadval: sql/2026-11-15-donations.sql
const Donation = sequelize.define(
	"donations",
	{
		locationId: {
			type: DataTypes.INTEGER,
			allowNull: false,
		},
		// 1 = kirim (hissa), 0 = chiqim
		type: {
			type: DataTypes.SMALLINT,
			allowNull: false,
			validate: { isIn: [[0, 1]] },
		},
		amount: {
			type: DataTypes.BIGINT,
			allowNull: false,
		},
		balance: {
			type: DataTypes.BIGINT,
		},
		cardLast4: {
			type: DataTypes.STRING(4),
			allowNull: false,
		},
		// HUMO xabaridagi joy, masalan "PAYME P2P H2H>TASHKE"
		source: {
			type: DataTypes.STRING,
		},
		paidAt: {
			type: DataTypes.DATE,
			allowNull: false,
		},
		// HUMO dagi asl vaqt matni, masalan "23:18 23.12.2025" (Toshkent vaqti)
		rawDate: {
			type: DataTypes.STRING(32),
		},
		humoMessageId: {
			type: DataTypes.BIGINT,
			unique: true,
		},
		channelMessageId: {
			type: DataTypes.INTEGER,
		},
		importedFrom: {
			type: DataTypes.STRING(32),
		},
	},
	{
		indexes: [
			{
				name: "donations_payment_key",
				unique: true,
				fields: ["cardLast4", "paidAt", "type", "amount", "balance"],
			},
			{ name: "donations_location_paid_at", fields: ["locationId", "paidAt"] },
		],
	}
);

module.exports = Donation;
