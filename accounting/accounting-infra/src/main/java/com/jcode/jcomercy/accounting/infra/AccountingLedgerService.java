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
 public List<Map<String,Object>> mappings(String companyId) {
  return jdbc.query("select m.purpose,m.account_code,a.name,m.updated_at from accounting.account_mapping m join accounting.account a on a.company_id=m.company_id and a.code=m.account_code where m.company_id=? order by m.purpose",
   (rs,row) -> Map.<String,Object>of("purpose",rs.getString("purpose"),"accountCode",rs.getString("account_code"),"accountName",rs.getString("name"),"updatedAt",rs.getTimestamp("updated_at").toInstant()), companyId);
 }
 @Transactional public void mapAccount(String companyId, String purpose, String accountCode, String actorId) {
  Integer exists = jdbc.queryForObject("select count(*) from accounting.account where company_id=? and code=? and active=true",Integer.class,companyId,accountCode);
  if (exists == null || exists == 0) throw new IllegalArgumentException("Elige una cuenta activa de esta empresa.");
  int updated = jdbc.update("update accounting.account_mapping set account_code=?,updated_by=?,updated_at=current_timestamp where company_id=? and purpose=?",
   accountCode,actorId,companyId,purpose);
  if (updated == 0) jdbc.update("insert into accounting.account_mapping(id,company_id,purpose,account_code,updated_by) values(?,?,?,?,?)",UUID.randomUUID(),companyId,purpose,accountCode,actorId);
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
  Integer overlaps = jdbc.queryForObject("select count(*) from accounting.period where company_id=? and start_date<=? and end_date>=?",
   Integer.class,period.companyId(),period.endDate(),period.startDate());
  if (overlaps != null && overlaps > 0) throw new IllegalArgumentException("Este período se cruza con otro que ya existe.");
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

 @Transactional public Map<String,Object> reverse(String companyId, String actorId, String sourceKey, UUID originalId, LocalDate reversalDate) {
  var original = jdbc.queryForMap("select description,entry_date,currency,status,folio from accounting.journal_entry where company_id=? and id=? for update", companyId, originalId);
  if (!"POSTED".equals(original.get("STATUS"))) throw new IllegalArgumentException("Solo se puede revertir un asiento publicado.");
  var inverseLines = jdbc.query("select account_code,branch_id,debit,credit from accounting.journal_line where company_id=? and entry_id=?",
   (rs,row) -> new JournalLine(rs.getString("account_code"), rs.getString("branch_id"), rs.getBigDecimal("credit"), rs.getBigDecimal("debit")), companyId, originalId);
  var reversal = post(companyId, actorId, sourceKey, "Reverso de " + original.get("DESCRIPTION"), reversalDate,
   String.valueOf(original.get("CURRENCY")), inverseLines);
  jdbc.update("update accounting.journal_entry set status='REVERSED' where company_id=? and id=? and status='POSTED'", companyId, originalId);
  return reversal;
 }

 public Map<String,Object> balanceSheet(String companyId, LocalDate asOf) {
  var rows = jdbc.query("select a.type,coalesce(sum(case when e.id is not null then l.debit else 0 end),0) debit,coalesce(sum(case when e.id is not null then l.credit else 0 end),0) credit " +
   "from accounting.account a left join accounting.journal_line l on l.company_id=a.company_id and l.account_code=a.code " +
   "left join accounting.journal_entry e on e.id=l.entry_id and e.status in ('POSTED','REVERSED') and e.entry_date<=? " +
   "where a.company_id=? and a.active=true group by a.type", (rs,row) -> new Object[]{rs.getString("type"),rs.getBigDecimal("debit"),rs.getBigDecimal("credit")}, asOf, companyId);
  BigDecimal assets=BigDecimal.ZERO, liabilities=BigDecimal.ZERO, equity=BigDecimal.ZERO;
  for (Object[] row : rows) {
   String type=(String)row[0]; BigDecimal debit=(BigDecimal)row[1], credit=(BigDecimal)row[2];
   switch (type) { case "ASSET" -> assets=assets.add(debit.subtract(credit)); case "LIABILITY" -> liabilities=liabilities.add(credit.subtract(debit)); case "EQUITY" -> equity=equity.add(credit.subtract(debit)); default -> { } }
  }
  return Map.of("asOf",asOf,"assets",assets,"liabilities",liabilities,"equity",equity,"liabilitiesAndEquity",liabilities.add(equity));
 }

 public Map<String,Object> incomeStatement(String companyId, LocalDate from, LocalDate to) {
  if (to.isBefore(from)) throw new IllegalArgumentException("La fecha final debe ser igual o posterior a la inicial.");
  var rows = jdbc.query("select a.type,coalesce(sum(case when e.id is not null then l.debit else 0 end),0) debit,coalesce(sum(case when e.id is not null then l.credit else 0 end),0) credit " +
   "from accounting.account a left join accounting.journal_line l on l.company_id=a.company_id and l.account_code=a.code " +
   "left join accounting.journal_entry e on e.id=l.entry_id and e.status in ('POSTED','REVERSED') and e.entry_date between ? and ? " +
   "where a.company_id=? and a.active=true and a.type in ('INCOME','EXPENSE') group by a.type", (rs,row) -> new Object[]{rs.getString("type"),rs.getBigDecimal("debit"),rs.getBigDecimal("credit")}, from,to,companyId);
  BigDecimal income=BigDecimal.ZERO, expenses=BigDecimal.ZERO;
  for (Object[] row : rows) { if ("INCOME".equals(row[0])) income=((BigDecimal)row[2]).subtract((BigDecimal)row[1]); else expenses=((BigDecimal)row[1]).subtract((BigDecimal)row[2]); }
  return Map.of("from",from,"to",to,"income",income,"expenses",expenses,"netResult",income.subtract(expenses));
 }
 public List<Map<String,Object>> generalLedger(String companyId, String accountCode, LocalDate from, LocalDate to) {
  if (to.isBefore(from)) throw new IllegalArgumentException("La fecha final debe ser igual o posterior a la inicial.");
  List<Map<String,Object>> rows = jdbc.query("select e.entry_date,e.folio,e.description,l.branch_id,l.debit,l.credit from accounting.journal_line l join accounting.journal_entry e on e.id=l.entry_id and e.company_id=l.company_id where l.company_id=? and l.account_code=? and e.status in ('POSTED','REVERSED') and e.entry_date between ? and ? order by e.entry_date,e.folio,l.id",
   (rs,row) -> { Map<String,Object> item = new java.util.LinkedHashMap<>(); item.put("date",rs.getDate("entry_date").toLocalDate()); item.put("folio",rs.getString("folio")); item.put("description",rs.getString("description")); item.put("branchId",rs.getString("branch_id")); item.put("debit",rs.getBigDecimal("debit")); item.put("credit",rs.getBigDecimal("credit")); return item; },companyId,accountCode,from,to);
  BigDecimal running=BigDecimal.ZERO;
  var type=jdbc.queryForObject("select type from accounting.account where company_id=? and code=?",String.class,companyId,accountCode);
  for (var row : rows) {
   var debit=(BigDecimal)row.get("debit"); var credit=(BigDecimal)row.get("credit");
   running=running.add(("LIABILITY".equals(type)||"EQUITY".equals(type)||"INCOME".equals(type))?credit.subtract(debit):debit.subtract(credit));
   row.put("balance",running);
  }
  return rows;
 }
 private Map<String,Object> entry(String companyId, UUID id) {
  var head = jdbc.queryForMap("select id,folio,description,entry_date,currency,status from accounting.journal_entry where company_id=? and id=?", companyId, id);
  var lines = jdbc.query("select account_code,branch_id,debit,credit from accounting.journal_line where company_id=? and entry_id=? order by id",
   (rs, row) -> Map.<String,Object>of("accountCode", rs.getString("account_code"),
    "branchId", rs.getString("branch_id") == null ? "" : rs.getString("branch_id"),
    "debit", rs.getBigDecimal("debit"), "credit", rs.getBigDecimal("credit")), companyId,id);
  return Map.of("id", head.get("ID"), "folio", head.get("FOLIO"), "description", head.get("DESCRIPTION"),
   "date", head.get("ENTRY_DATE"), "currency", head.get("CURRENCY"), "status", head.get("STATUS"), "lines", lines);
 }
 public List<Map<String,Object>> trialBalance(String companyId, LocalDate from, LocalDate to) {
  if (to.isBefore(from)) throw new IllegalArgumentException("La fecha final debe ser igual o posterior a la inicial.");
  return jdbc.query("select a.code,a.name,a.type,coalesce(sum(case when e.id is not null then l.debit else 0 end),0) as debit,coalesce(sum(case when e.id is not null then l.credit else 0 end),0) as credit " +
   "from accounting.account a left join accounting.journal_line l on l.company_id=a.company_id and l.account_code=a.code " +
   "left join accounting.journal_entry e on e.id=l.entry_id and e.status in ('POSTED','REVERSED') and e.entry_date between ? and ? " +
   "where a.company_id=? and a.active=true group by a.code,a.name,a.type order by a.code", (rs,row) -> Map.<String,Object>of(
    "accountCode",rs.getString("code"), "name",rs.getString("name"), "type",rs.getString("type"),
    "debit",rs.getBigDecimal("debit"), "credit",rs.getBigDecimal("credit")), from,to,companyId);
 }
}
