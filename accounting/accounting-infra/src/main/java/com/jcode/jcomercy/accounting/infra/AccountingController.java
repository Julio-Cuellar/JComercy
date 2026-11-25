package com.jcode.jcomercy.accounting.infra;

import com.jcode.jcomercy.accounting.domain.model.Account;
import com.jcode.jcomercy.accounting.domain.model.AccountType;
import com.jcode.jcomercy.accounting.domain.model.AccountingPeriod;
import com.jcode.jcomercy.accounting.domain.model.JournalEntry;
import com.jcode.jcomercy.accounting.domain.model.JournalLine;
import com.jcode.jcomercy.resourcesecurity.JwtContext;
import com.jcode.jcomercy.core.authorization.Permissions;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/companies/{companyId}/accounting")
public class AccountingController {
 private final AccountingLedgerService service;
 public AccountingController(AccountingLedgerService service) { this.service = service; }

 @GetMapping("/accounts") public ResponseEntity<?> accounts(@PathVariable String companyId, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.read"); if (denied != null) return denied;
  return ResponseEntity.ok(service.accounts(companyId));
 }
 @PostMapping("/accounts") public ResponseEntity<?> createAccount(@PathVariable String companyId, @Valid @RequestBody AccountRequest request, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.manage"); if (denied != null) return denied;
  try { return ResponseEntity.status(HttpStatus.CREATED).body(service.createAccount(new Account(companyId, request.code(), request.name(), request.type(), true))); }
  catch (DataIntegrityViolationException e) { return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Ya existe una cuenta con ese código.")); }
  catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("message", e.getMessage())); }
 }
 @GetMapping("/account-mappings") public ResponseEntity<?> mappings(@PathVariable String companyId, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.read"); if (denied != null) return denied;
  return ResponseEntity.ok(service.mappings(companyId));
 }
 @PutMapping("/account-mappings") public ResponseEntity<?> mapAccount(@PathVariable String companyId, @Valid @RequestBody MappingRequest request, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.manage"); if (denied != null) return denied;
  try { service.mapAccount(companyId,request.purpose(),request.accountCode(),JwtContext.from(auth).accountId()); return ResponseEntity.noContent().build(); }
  catch (DataIntegrityViolationException e) { return ResponseEntity.badRequest().body(Map.of("message","Elige una cuenta activa de esta empresa.")); }
  catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("message",e.getMessage())); }
 }
 @GetMapping("/periods") public ResponseEntity<?> periods(@PathVariable String companyId, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.read"); if (denied != null) return denied;
  return ResponseEntity.ok(service.periods(companyId));
 }
 @PostMapping("/periods") public ResponseEntity<?> createPeriod(@PathVariable String companyId, @Valid @RequestBody PeriodRequest request, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.manage"); if (denied != null) return denied;
  try { return ResponseEntity.status(HttpStatus.CREATED).body(service.createPeriod(new AccountingPeriod(companyId, request.name(), request.startDate(), request.endDate(), false))); }
  catch (DataIntegrityViolationException e) { return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Ya existe un período con esas fechas.")); }
  catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("message", e.getMessage())); }
 }
 @PostMapping("/periods/{periodId}/close") public ResponseEntity<?> closePeriod(@PathVariable String companyId, @PathVariable UUID periodId, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.manage"); if (denied != null) return denied;
  try { service.closePeriod(companyId, periodId); return ResponseEntity.noContent().build(); }
  catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("message", e.getMessage())); }
 }
 @GetMapping("/entries") public ResponseEntity<?> entries(@PathVariable String companyId, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.read"); if (denied != null) return denied;
  return ResponseEntity.ok(service.entries(companyId));
 }
 @PostMapping("/entries") public ResponseEntity<?> postEntry(@PathVariable String companyId,
     @RequestHeader("Idempotency-Key") String idempotencyKey, @Valid @RequestBody EntryRequest request, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.manage"); if (denied != null) return denied;
  var context = JwtContext.from(auth);
  if (request.lines().stream().anyMatch(line -> line.branchId() != null && !context.canAccessBranch(line.branchId())))
   return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "No tienes acceso a una de las sucursales indicadas."));
  try {
   var lines = request.lines().stream().map(line -> new JournalLine(line.accountCode(), line.branchId(), line.debit(), line.credit())).toList();
   JournalEntry.post(companyId, request.description(), request.date(), request.currency(), lines);
   return ResponseEntity.status(HttpStatus.CREATED).body(service.post(companyId, context.accountId(), idempotencyKey,
     request.description(), request.date(), request.currency(), lines));
  } catch (DataIntegrityViolationException e) { return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "El asiento ya existe o contiene una cuenta duplicada.")); }
    catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("message", e.getMessage())); }
 }
 @GetMapping("/reports/trial-balance") public ResponseEntity<?> trialBalance(@PathVariable String companyId, @RequestParam LocalDate from, @RequestParam LocalDate to, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.read"); if (denied != null) return denied;
  try { return ResponseEntity.ok(service.trialBalance(companyId, from, to)); }
  catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("message", e.getMessage())); }
 }
 @GetMapping("/reports/balance-sheet") public ResponseEntity<?> balanceSheet(@PathVariable String companyId, @RequestParam LocalDate asOf, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.read"); if (denied != null) return denied;
  return ResponseEntity.ok(service.balanceSheet(companyId, asOf));
 }
 @GetMapping("/reports/income-statement") public ResponseEntity<?> incomeStatement(@PathVariable String companyId, @RequestParam LocalDate from, @RequestParam LocalDate to, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.read"); if (denied != null) return denied;
  try { return ResponseEntity.ok(service.incomeStatement(companyId, from, to)); }
  catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("message", e.getMessage())); }
 }
 @GetMapping("/reports/general-ledger") public ResponseEntity<?> generalLedger(@PathVariable String companyId, @RequestParam String accountCode,
     @RequestParam LocalDate from, @RequestParam LocalDate to, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.read"); if (denied != null) return denied;
  try { return ResponseEntity.ok(service.generalLedger(companyId,accountCode,from,to)); }
  catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("message",e.getMessage())); }
 }
 @PostMapping("/entries/{entryId}/reverse") public ResponseEntity<?> reverse(@PathVariable String companyId, @PathVariable UUID entryId,
     @RequestHeader("Idempotency-Key") String key, @Valid @RequestBody ReverseRequest request, Authentication auth) {
  var denied = authorize(companyId, auth, "accounting.manage"); if (denied != null) return denied;
  try { return ResponseEntity.status(HttpStatus.CREATED).body(service.reverse(companyId, JwtContext.from(auth).accountId(), key, entryId, request.date())); }
  catch (IllegalArgumentException e) { return ResponseEntity.badRequest().body(Map.of("message", e.getMessage())); }
 }

 private ResponseEntity<?> authorize(String companyId, Authentication auth, String permission) {
  var context = JwtContext.from(auth);
  if (!context.canAccessCompany(companyId) || !allowed(auth, permission)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
  return null;
 }
 private boolean allowed(Authentication auth, String permission) {
  if (auth == null) return false;
  return auth.getAuthorities().stream().anyMatch(granted -> {
   String authority = granted.getAuthority();
   if (!authority.startsWith("PERM_")) return false;
   String grantedPermission = authority.substring("PERM_".length()).toLowerCase();
   return Permissions.matches(grantedPermission, permission)
      || (permission.endsWith(".read") && Permissions.matches(grantedPermission, "accounting.manage"));
  });
 }

 public record AccountRequest(@NotBlank @Size(max=20) @Pattern(regexp="[0-9A-Za-z.-]{2,20}") String code,
                              @NotBlank @Size(max=160) String name, @NotNull AccountType type) { }
 public record PeriodRequest(@NotBlank @Size(max=100) String name, @NotNull LocalDate startDate, @NotNull LocalDate endDate) { }
 public record EntryRequest(@NotBlank @Size(max=240) String description, @NotNull LocalDate date,
    @NotBlank @Pattern(regexp="[A-Z]{3}") String currency, @NotNull @Size(min=2) List<@Valid LineRequest> lines) { }
 public record LineRequest(@NotBlank String accountCode, @Size(max=100) String branchId,
                           @NotNull BigDecimal debit, @NotNull BigDecimal credit) { }
 public record ReverseRequest(@NotNull LocalDate date) { }
 public record MappingRequest(@NotBlank @Pattern(regexp="CASH|SALES_INCOME|INVENTORY_ASSET|COGS|ACCOUNTS_RECEIVABLE|ACCOUNTS_PAYABLE|EQUITY") String purpose,
                              @NotBlank String accountCode) { }
}
