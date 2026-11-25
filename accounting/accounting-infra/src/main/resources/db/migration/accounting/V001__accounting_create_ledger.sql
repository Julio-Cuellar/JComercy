CREATE SCHEMA IF NOT EXISTS accounting;
CREATE TABLE accounting.account (
 id UUID PRIMARY KEY, company_id VARCHAR(100) NOT NULL, code VARCHAR(20) NOT NULL, name VARCHAR(160) NOT NULL,
 type VARCHAR(20) NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT uq_accounting_company_code UNIQUE(company_id, code));
CREATE TABLE accounting.period (
 id UUID PRIMARY KEY, company_id VARCHAR(100) NOT NULL, name VARCHAR(100) NOT NULL, start_date DATE NOT NULL, end_date DATE NOT NULL,
 closed BOOLEAN NOT NULL DEFAULT FALSE, CONSTRAINT ck_accounting_period_dates CHECK(end_date >= start_date),
 CONSTRAINT uq_accounting_period UNIQUE(company_id, start_date, end_date));
CREATE TABLE accounting.journal_entry (
 id UUID PRIMARY KEY, company_id VARCHAR(100) NOT NULL, folio VARCHAR(30) NOT NULL, description VARCHAR(240) NOT NULL,
 entry_date DATE NOT NULL, currency CHAR(3) NOT NULL, status VARCHAR(20) NOT NULL, source_key VARCHAR(120),
 actor_id VARCHAR(100) NOT NULL, created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT uq_accounting_entry_folio UNIQUE(company_id, folio), CONSTRAINT uq_accounting_entry_source UNIQUE(company_id, source_key));
CREATE TABLE accounting.journal_line (
 id UUID PRIMARY KEY, entry_id UUID NOT NULL, company_id VARCHAR(100) NOT NULL, account_code VARCHAR(20) NOT NULL,
 branch_id VARCHAR(100), debit DECIMAL(19,2) NOT NULL DEFAULT 0, credit DECIMAL(19,2) NOT NULL DEFAULT 0,
 CONSTRAINT fk_accounting_line_entry FOREIGN KEY(entry_id) REFERENCES accounting.journal_entry(id),
 CONSTRAINT ck_accounting_line_amount CHECK((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0)));
CREATE INDEX ix_accounting_line_company_account ON accounting.journal_line(company_id, account_code);
CREATE INDEX ix_accounting_entry_company_date ON accounting.journal_entry(company_id, entry_date, status);
