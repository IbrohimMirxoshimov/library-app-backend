-- donations: kutubxona kartasiga tushgan pullar (HUMOcardbot xabarlaridan).
-- Yozuvchi: mtcute-nestjs DonationsMonitoringService (avval Upstash Redis lib_donations / lib_ds2 da edi).
-- type: 1 = kirim (hissa), 0 = chiqim. paidAt - haqiqiy vaqt (HUMO Toshkent vaqtida beradi).
BEGIN;

CREATE TABLE IF NOT EXISTS donations (
	id SERIAL PRIMARY KEY,
	"locationId" INTEGER NOT NULL REFERENCES locations (id) ON UPDATE CASCADE,
	type SMALLINT NOT NULL CHECK (type IN (0, 1)),
	amount BIGINT NOT NULL,
	balance BIGINT,
	"cardLast4" VARCHAR(4) NOT NULL,
	source VARCHAR(255),
	"paidAt" TIMESTAMPTZ NOT NULL,
	"rawDate" VARCHAR(32),
	"humoMessageId" BIGINT UNIQUE,
	"channelMessageId" INTEGER,
	"importedFrom" VARCHAR(32),
	"createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
	"updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- bir to'lov ikki marta yozilmasin (Upstash import + HUMO tarixi bir-birini qoplaydi)
CREATE UNIQUE INDEX IF NOT EXISTS donations_payment_key
	ON donations ("cardLast4", "paidAt", type, amount, balance);

-- kunlik hisobot / kutubxona bo'yicha ro'yxat
CREATE INDEX IF NOT EXISTS donations_location_paid_at
	ON donations ("locationId", "paidAt");

COMMIT;
