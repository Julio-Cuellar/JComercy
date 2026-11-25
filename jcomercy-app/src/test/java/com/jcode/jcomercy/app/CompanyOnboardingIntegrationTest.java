package com.jcode.jcomercy.app;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jcode.jcomercy.resourcesecurity.JwtTokenService;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class CompanyOnboardingIntegrationTest {
    private static final AtomicInteger SEQUENCE = new AtomicInteger(1_100_000);

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JwtTokenService jwtTokenService;

    @Test
    @DisplayName("La dueña puede consultar y actualizar la empresa y la matriz")
    void ownerCanReadAndUpdateCompanyAndHeadOfficeSettings() throws Exception {
        Owner owner = registerOwner();
        JsonNode onboarding = createCompany(owner, false);
        String companyId = onboarding.path("company").path("publicCompanyId").asText();
        String branchId = onboarding.path("headOffice").path("publicBranchId").asText();
        mockMvc.perform(post("/api/v1/accounts/{accountId}/companies/{companyId}/activation", owner.accountId(), companyId)
                .header("Authorization", bearer(owner.accountToken()))
                .header("Idempotency-Key", UUID.randomUUID().toString()))
            .andExpect(status().isOk());
        String companyToken = enterCompany(owner, companyId);

        mockMvc.perform(patch("/api/v1/companies/{companyId}", companyId)
                .header("Authorization", bearer(companyToken))
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"legalName":"Comercio Editado SA","tradeName":"Comercio Editado","rfc":"EDIT123456AB1",
                     "taxRegime":"601","incorporationDate":"2020-01-15","phone":"3311112222",
                     "email":"nuevo@ejemplo.com","website":"https://ejemplo.com","logoUrl":"",
                     "fiscalAddress":{"calle":"Calle Nueva","numeroExterior":"20","numeroInterior":"",
                       "colonia":"Centro","codigoPostal":"44100","municipioAlcaldia":"Guadalajara","estado":"Jalisco","pais":"México"}}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.tradeName").value("Comercio Editado"))
            .andExpect(jsonPath("$.fiscalAddress.calle").value("Calle Nueva"));

        mockMvc.perform(patch("/api/v1/companies/{companyId}/branches/{branchId}", companyId, branchId)
                .header("Authorization", bearer(companyToken))
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Matriz Centro","phoneNumber":"3322223333","timeZone":"America/Mexico_City",
                     "domicilio":{"calle":"Av. Central","numeroExterior":"50","numeroInterior":"",
                       "colonia":"Centro","codigoPostal":"44100","municipioAlcaldia":"Guadalajara","estado":"Jalisco","pais":"México"}}
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("Matriz Centro"))
            .andExpect(jsonPath("$.domicilio.calle").value("Av. Central"));
    }

    @Test
    @DisplayName("El alta crea la matriz activa y el dueño entra con su sucursal y todos los permisos")
    void createsHeadOfficeAndGivesOwnerItsFullCompanySession() throws Exception {
        Owner owner = registerOwner();

        JsonNode onboarding = createCompany(owner, false);
        String companyId = onboarding.path("company").path("publicCompanyId").asText();
        String branchId = onboarding.path("headOffice").path("publicBranchId").asText();

        assertThat(companyId).startsWith("com_");
        assertThat(branchId).startsWith("brn_");
        assertThat(onboarding.path("headOffice").path("type").asText()).isEqualTo("MATRIZ");
        assertThat(onboarding.path("headOffice").path("status").asText()).isEqualTo("ACTIVE");
        assertThat(onboarding.path("headOffice").path("domicilio").path("calle").asText()).isEqualTo("Av. Matriz 100");
        assertThat(onboarding.path("warehouse").isNull()).isTrue();

        mockMvc.perform(post("/api/v1/accounts/{accountId}/companies/{companyId}/activation", owner.accountId(), companyId)
                .header("Authorization", bearer(owner.accountToken()))
                .header("Idempotency-Key", UUID.randomUUID().toString()))
            .andExpect(status().isOk());

        String companyToken = enterCompany(owner, companyId);
        Claims claims = jwtTokenService.parse(companyToken);
        assertThat(claims.get("branchIds", java.util.List.class)).contains(branchId);
        assertThat((String) claims.get("permissions")).contains("*");

        mockMvc.perform(get("/api/v1/branches/{branchId}/warehouses", branchId)
                .header("Authorization", bearer(companyToken)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$").isArray())
            .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    @DisplayName("El alta solo crea almacén propio cuando la persona lo solicita")
    void createsAndActivatesOwnedWarehouseWhenSelected() throws Exception {
        Owner owner = registerOwner();

        JsonNode onboarding = createCompany(owner, true);
        String companyId = onboarding.path("company").path("publicCompanyId").asText();
        String branchId = onboarding.path("headOffice").path("publicBranchId").asText();
        JsonNode warehouse = onboarding.path("warehouse");

        assertThat(warehouse.path("publicWarehouseId").asText()).isNotBlank();
        assertThat(warehouse.path("scope").asText()).isEqualTo("BRANCH_OWNED");
        assertThat(warehouse.path("branchId").asText()).isEqualTo(branchId);
        assertThat(warehouse.path("status").asText()).isEqualTo("ACTIVE");

        mockMvc.perform(post("/api/v1/accounts/{accountId}/companies/{companyId}/activation", owner.accountId(), companyId)
                .header("Authorization", bearer(owner.accountToken()))
                .header("Idempotency-Key", UUID.randomUUID().toString()))
            .andExpect(status().isOk());
        String companyToken = enterCompany(owner, companyId);

        mockMvc.perform(get("/api/v1/branches/{branchId}/warehouses", branchId)
                .header("Authorization", bearer(companyToken)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].publicWarehouseId").value(warehouse.path("publicWarehouseId").asText()))
            .andExpect(jsonPath("$[0].status").value("ACTIVE"));
    }

    private Owner registerOwner() throws Exception {
        int n = SEQUENCE.incrementAndGet();
        String email = "matriz-owner-%d@example.com".formatted(n);
        String response = mockMvc.perform(post("/api/v1/accounts/registration")
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"name":"Cuenta Matriz %d","owner":{"firstName":"Dueña","lastName":"Matriz",
                    "birthDate":"1985-04-12","rfc":"ACC%010d","phoneNumber":"5512345678",
                    "email":"%s","password":"MatrizPassword123!","state":"Jalisco","address":"Av. Matriz 100"}}
                    """.formatted(n, n, email)))
            .andExpect(status().isCreated())
            .andReturn().getResponse().getContentAsString();
        String accountId = objectMapper.readTree(response).path("publicAccountId").asText();
        String login = mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"MatrizPassword123!\"}".formatted(email)))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        return new Owner(accountId, email, objectMapper.readTree(login).path("accessToken").asText());
    }

    private JsonNode createCompany(Owner owner, boolean hasOwnWarehouse) throws Exception {
        String request = """
            {
              "company": {
                "legalName":"Comercio Matriz %d, S.A. de C.V.","tradeName":"Comercio Matriz %d",
                "rfc":"EMP%010d","taxRegime":"601","incorporationDate":"2020-01-15",
                "phone":"3312345678","email":"empresa-matriz-%d@example.com",
                "fiscalAddress":{"calle":"Av. Matriz 100","numeroExterior":"100","numeroInterior":"",
                  "colonia":"Centro","codigoPostal":"44100","municipioAlcaldia":"Guadalajara",
                  "estado":"Jalisco","pais":"México"}
              },
              "headOffice":{"name":"Matriz","phoneNumber":"3312345678",
                "address":{"calle":"Av. Matriz 100","numeroExterior":"100","numeroInterior":"",
                  "colonia":"Centro","codigoPostal":"44100","municipioAlcaldia":"Guadalajara",
                  "estado":"Jalisco","pais":"México"}},
              "hasOwnWarehouse":%s
            }
            """.formatted(SEQUENCE.get(), SEQUENCE.get(), SEQUENCE.get(), SEQUENCE.get(), hasOwnWarehouse);
        String response = mockMvc.perform(post("/api/v1/accounts/{accountId}/company-onboarding", owner.accountId())
                .header("Authorization", bearer(owner.accountToken()))
                .header("Idempotency-Key", UUID.randomUUID().toString())
                .contentType(MediaType.APPLICATION_JSON)
                .content(request))
            .andExpect(status().isCreated())
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response);
    }

    private String enterCompany(Owner owner, String companyId) throws Exception {
        String response = mockMvc.perform(post("/api/v1/accounts/{accountId}/company-accesses/{companyId}/session",
                    owner.accountId(), companyId)
                .header("Authorization", bearer(owner.accountToken()))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isOk())
            .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response).path("accessToken").asText();
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private record Owner(String accountId, String email, String accountToken) { }
}
