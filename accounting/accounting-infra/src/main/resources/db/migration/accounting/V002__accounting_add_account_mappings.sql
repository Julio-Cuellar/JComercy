CREATE TABLE accounting.account_mapping (
 id UUID PRIMARY KEY,
 company_id VARCHAR(100) NOT NULL,
 purpose VARCHAR(40) NOT NULL,
 account_code VARCHAR(20) NOT NULL,
 updated_by VARCHAR(100) NOT NULL,
 updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT uq_accounting_mapping UNIQUE(company_id,purpose),
 CONSTRAINT fk_accounting_mapping_account FOREIGN KEY(company_id,account_code) REFERENCES accounting.account(company_id,code)
);
