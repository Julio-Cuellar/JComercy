package com.jcode.jcomercy.accounting.infra;

import com.jcode.jcomercy.resourcesecurity.JwtContext;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import java.util.List;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup;

class AccountingControllerTest {
 private AccountingLedgerService service;
 private MockMvc mvc;
 private UsernamePasswordAuthenticationToken owner;
 @BeforeEach void setUp() {
  service = mock(AccountingLedgerService.class);
  mvc = standaloneSetup(new AccountingController(service)).build();
  owner = new UsernamePasswordAuthenticationToken("owner-1", "", List.of(new SimpleGrantedAuthority("PERM_accounting.manage")));
  owner.setDetails(new JwtContext("owner-1", List.of("company-1"), List.of("branch-1")));
 }
 @Test void aCompanyCannotPostAnEntryWithUnbalancedAmounts() throws Exception {
  mvc.perform(post("/api/v1/companies/company-1/accounting/entries").principal(owner).header("Idempotency-Key", "entry-1")
   .contentType("application/json").content("""
    {"description":"Compra","date":"2026-11-25","currency":"MXN","lines":[
     {"accountCode":"1100","branchId":"branch-1","debit":20,"credit":0},
     {"accountCode":"2100","branchId":"branch-1","debit":0,"credit":19}]}
    """))
   .andExpect(status().isBadRequest());
 }
 @Test void anotherCompanyCannotPostAccountingEntries() throws Exception {
  mvc.perform(post("/api/v1/companies/company-2/accounting/entries").principal(owner).header("Idempotency-Key", "entry-2")
   .contentType("application/json").content("""
    {"description":"Compra","date":"2026-11-25","currency":"MXN","lines":[
     {"accountCode":"1100","branchId":"branch-1","debit":20,"credit":0},
     {"accountCode":"2100","branchId":"branch-1","debit":0,"credit":20}]}
    """))
   .andExpect(status().isForbidden());
 }
}
