package com.jcode.jcomercy.accounting.infra;

import com.jcode.jcomercy.accounting.domain.model.Account;
import com.jcode.jcomercy.accounting.domain.model.AccountingPeriod;
import com.jcode.jcomercy.accounting.domain.model.JournalEntry;
import com.jcode.jcomercy.accounting.domain.model.JournalLine;
import com.jcode.jcomercy.accounting.domain.model.AccountType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AccountingLedgerService {
 private final JdbcTemplate jdbc;
 public AccountingLedgerService(JdbcTemplate jdbc) { this.jdbc = jdbc; }

 public List<Map<String,Object>> accounts(String companyId) {
  return jdbc.queryForList("select code,name,type,active from accounting.account where company_id=? order by code", companyId);
 }
 @Transactional public Account createAccount(Account account) {
  jdbc.update("insert into accounting.account(id,company_id,code,name,type,active) values(?,?,?,?,?,?)",
   UUID.randomUUID(), account.companyId(), account.code(), account.name(), account.type().name(), account.active());
  return account;
 }
 public List<Map<String,Object>> periods(String companyId) {
  return jdbc.queryForList("select id,name,start_date as \"startDate\",end_date as \"endDate\",closed from accounting.period where company_id=? order by start_date desc", companyId);
 }
 @Transactional public AccountingPeriod createPeriod(AccountingPeriod period) {
  jdbc.update("insert into accounting.period(id,company_id,name,start_date,end_date,closed) values(?,?,?,?,?,?)",
   UUID.randomUUID(), period.companyId(), period.name(), period.startDate(), period.endDate(), false);
  return period;
 }
 @Transactional public void closePeriod(String companyId, UUID periodId) {
  int changed = jdbc.update("update accounting.period set closed=true where company_id=? and id=? and closed=false", companyId, periodId);
  if (changed == 0) throw new IllegalArgumentException("No encontramos un período abierto para cerrar.");
 }

 @Transactional public Map<String,Object> post(String companyId, String actorId, String idempotencyKey,
                                                 String description, LocalDate date, String currency,
                                                 List<JournalLine> lines) {
  if (idempotencyKey != null) {
   var prior = jdbc.query("select id from accounting.journal_entry where company_id=? and source_key=?", (rs, n) -> rs.getObject(1, UUID.class), companyId, idempotencyKey);
   if (!prior.isEmpty()) return entry(companyId, prior.getFirst());
  }
  var draft = JournalEntry.post(companyId, description, date, currency, lines);
  Integer periodCount = jdbc.queryForObject("select count(*) from accounting.period where company_id=? and closed=false and start_date<=? and end_date>=?", Integer.class, companyId, date, date);
  if (periodCount == null || periodCount == 0) throw new IllegalArgumentException("La fecha debe estar dentro de un período contable abierto.");
  for (JournalLine line : draft.lines()) {
   Integer accounts = jdbc.queryForObject("select count(*) from accounting.account where company_id=? and code=? and active=true", Integer.class, companyId, line.accountCode().trim().toUpperCase());
   if (accounts == null || accounts == 0) throw new IllegalArgumentException("La cuenta " + line.accountCode() + " no existe o está inactiva.");
  }
  UUID id = UUID.randomUUID();
  String folio = "ASI-" + date.toString().replace("-", "") + "-" + id.toString().substring(0, 6).toUpperCase();
  jdbc.update("insert into accounting.journal_entry(id,company_id,folio,description,entry_date,currency,status,source_key,actor_id) values(?,?,?,?,?,?,?,?,?)",
   id, companyId, folio, draft.description(), date, currency.toUpperCase(), "POSTED", idempotencyKey, actorId);
  for (JournalLine line : draft.lines()) jdbc.update("insert into accounting.journal_line(id,entry_id,company_id,account_code,branch_id,debit,credit) values(?,?,?,?,?,?,?)",
   UUID.randomUUID(), id, companyId, line.accountCode().trim().toUpperCase(), line.branchId(), line.debit(), line.credit());
  return entry(companyId, id);
 }
 public List<Map<String,Object>> entries(String companyId) {
  return jdbc.query("select id from accounting.journal_entry where company_id=? order by entry_date desc,folio desc", (rs,n)->rs.getObject(1,UUID.class), companyId)
    .stream().map(id -> entry(companyId,id)).toList();
 }
 private Map<String,Object> entry(String companyId, UUID id) {
  var head = jdbc.queryForMap("select id,folio,description,entry_date as \"date\",currency,status from accounting.journal_entry where company_id=? and id=?", companyId, id);
  head.put("lines", jdbc.queryForList("select account_code as \"accountCode\",branch_id as \"branchId\",debit,credit from accounting.journal_line where company_id=? and entry_id=? order by id", companyId,id));
  return head;
 }
 public List<Map<String,Object>> trialBalance(String companyId, LocalDate from, LocalDate to) {
  if (to.isBefore(from)) throw new IllegalArgumentException("La fecha final debe ser igual o posterior a la inicial.");
  return jdbc.queryForList("select a.code as \"accountCode\",a.name,a.type,coalesce(sum(case when e.id is not null then l.debit else 0 end),0) as debit,coalesce(sum(case when e.id is not null then l.credit else 0 end),0) as credit " +
   "from accounting.account a left join accounting.journal_line l on l.company_id=a.company_id and l.account_code=a.code " +
   "left join accounting.journal_entry e on e.id=l.entry_id and e.status='POSTED' and e.entry_date between ? and ? " +
   "where a.company_id=? and a.active=true group by a.code,a.name,a.type order by a.code", from,to,companyId);
 }
}
