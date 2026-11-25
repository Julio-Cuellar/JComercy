package com.jcode.jcomercy.app;

import com.jcode.jcomercy.app.JcomercyApplication;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;
import java.util.UUID;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = JcomercyApplication.class)
@AutoConfigureMockMvc
class AccountingLedgerIntegrationTest {
 private static final String COMPANY = "cmp_accounting_journey";
 private static final String SECRET = "local-only-change-me-012345678901234567890123456789";
 @Autowired private MockMvc mvc;

 @Test void createsAnAccountAndPeriodPostsBalancedEntryAndReportsIt() throws Exception {
  String token = token();
  createAccount(token, "1100", "Caja", "ASSET");
  createAccount(token, "2100", "Proveedores", "LIABILITY");
  mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/v1/companies/{company}/accounting/account-mappings", COMPANY)
    .header("Authorization", token).contentType(MediaType.APPLICATION_JSON).content("{\"purpose\":\"CASH\",\"accountCode\":\"1100\"}"))
    .andExpect(status().isNoContent());
  mvc.perform(post("/api/v1/companies/{company}/accounting/periods", COMPANY).header("Authorization", token)
    .contentType(MediaType.APPLICATION_JSON).content("""
     {"name":"Noviembre 2026","startDate":"2026-11-01","endDate":"2026-11-30"}
     """))
    .andExpect(status().isCreated());
  mvc.perform(post("/api/v1/companies/{company}/accounting/periods", COMPANY).header("Authorization", token)
    .contentType(MediaType.APPLICATION_JSON).content("""
     {"name":"Período traslapado","startDate":"2026-11-15","endDate":"2026-12-15"}
     """))
    .andExpect(status().isBadRequest());
  var posted = mvc.perform(post("/api/v1/companies/{company}/accounting/entries", COMPANY).header("Authorization", token)
    .header("Idempotency-Key", UUID.randomUUID().toString()).contentType(MediaType.APPLICATION_JSON).content("""
     {"description":"Compra de insumos","date":"2026-11-25","currency":"MXN","lines":[
      {"accountCode":"1100","branchId":"branch-accounting","debit":1250.00,"credit":0},
      {"accountCode":"2100","branchId":"branch-accounting","debit":0,"credit":1250.00}]}
     """))
    .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("POSTED")).andReturn();
  String entryId = JsonPath.read(posted.getResponse().getContentAsString(), "$.id");
  mvc.perform(get("/api/v1/companies/{company}/accounting/reports/trial-balance?from=2026-11-01&to=2026-11-30", COMPANY)
    .header("Authorization", token))
    .andExpect(status().isOk()).andExpect(jsonPath("$[0].debit").value(1250.0))
    .andExpect(jsonPath("$[1].credit").value(1250.0));
  mvc.perform(get("/api/v1/companies/{company}/accounting/reports/balance-sheet?asOf=2026-11-30", COMPANY)
    .header("Authorization", token)).andExpect(status().isOk()).andExpect(jsonPath("$.assets").value(1250.0))
    .andExpect(jsonPath("$.liabilities").value(1250.0));
  mvc.perform(post("/api/v1/companies/{company}/accounting/entries/{entryId}/reverse", COMPANY, entryId)
    .header("Authorization", token).header("Idempotency-Key", UUID.randomUUID().toString())
    .contentType(MediaType.APPLICATION_JSON).content("{\"date\":\"2026-11-25\"}"))
    .andExpect(status().isCreated()).andExpect(jsonPath("$.description").value("Reverso de Compra de insumos"));
  mvc.perform(get("/api/v1/companies/{company}/accounting/entries", COMPANY).header("Authorization", token))
    .andExpect(status().isOk()).andExpect(jsonPath("$[?(@.id == '%s')].status".formatted(entryId)).value("REVERSED"));
  mvc.perform(get("/api/v1/companies/{company}/accounting/reports/trial-balance?from=2026-11-01&to=2026-11-30", COMPANY)
    .header("Authorization", token)).andExpect(status().isOk()).andExpect(jsonPath("$[0].debit").value(1250.0))
    .andExpect(jsonPath("$[0].credit").value(1250.0)).andExpect(jsonPath("$[1].debit").value(1250.0))
    .andExpect(jsonPath("$[1].credit").value(1250.0));
  mvc.perform(get("/api/v1/companies/{company}/accounting/reports/balance-sheet?asOf=2026-11-30", COMPANY)
    .header("Authorization", token)).andExpect(status().isOk()).andExpect(jsonPath("$.assets").value(0.0))
    .andExpect(jsonPath("$.liabilities").value(0.0));
  mvc.perform(get("/api/v1/companies/{company}/accounting/account-mappings", COMPANY).header("Authorization", token))
    .andExpect(status().isOk()).andExpect(jsonPath("$[0].accountCode").value("1100"));
  mvc.perform(get("/api/v1/companies/{company}/accounting/reports/general-ledger?accountCode=1100&from=2026-11-01&to=2026-11-30", COMPANY)
    .header("Authorization", token)).andExpect(status().isOk()).andExpect(jsonPath("$", org.hamcrest.Matchers.hasSize(2)))
    .andExpect(jsonPath("$[1].balance").value(0.0));
 }

 private void createAccount(String token, String code, String name, String type) throws Exception {
  mvc.perform(post("/api/v1/companies/{company}/accounting/accounts", COMPANY).header("Authorization", token)
    .contentType(MediaType.APPLICATION_JSON).content("""
     {"code":"%s","name":"%s","type":"%s"}
     """.formatted(code,name,type))).andExpect(status().isCreated());
 }
 private String token() {
  SecretKey key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
  return "Bearer " + Jwts.builder().subject("accounting-owner").issuer("jcomercy")
    .claim("companyIds", List.of(COMPANY)).claim("branchIds", List.of("branch-accounting"))
    .claim("permissions", "*").expiration(new Date(System.currentTimeMillis()+3600_000)).signWith(key).compact();
 }
}
