package com.lingualoop.backend.stats.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.lingualoop.backend.TestcontainersConfiguration;
import com.lingualoop.backend.security.Role;
import com.lingualoop.backend.user.AdminUserTestData;

/** Quản trị viên đánh dấu ngày sự cố (UC-NK-04, BR-TH-24). */
@SpringBootTest
@AutoConfigureMockMvc
@Import({TestcontainersConfiguration.class, AdminUserTestData.class})
class StreakIncidentApiIntegrationTest {

    private static final String URL = "/api/v1/admin/streak-incidents";
    /** Ngày xa trong quá khứ để không đụng test chuỗi dùng ngày gần đây. */
    private static final LocalDate DAY = LocalDate.of(2026, 1, 15);

    @Autowired private MockMvc mockMvc;
    @Autowired private AdminUserTestData data;
    @Autowired private JdbcTemplate jdbc;

    private UUID admin;

    @BeforeEach
    void setUp() {
        admin = data.admin();
        jdbc.update("DELETE FROM streak_incident_days WHERE day = ?", DAY);
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM streak_incident_days WHERE day = ?", DAY);
    }

    private ResultActions asAdmin(MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header(HttpHeaders.AUTHORIZATION, data.bearer(admin, Role.ADMIN)));
    }

    private ResultActions add(String day, String note) throws Exception {
        String body = "{\"day\":\"" + day + "\"" + (note == null ? "" : ",\"note\":\"" + note + "\"") + "}";
        return asAdmin(post(URL).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void admin_marksListsAndRemovesAnIncidentDay_AC_NK_28() throws Exception {
        add(DAY.toString(), "Máy chủ ngừng hoạt động").andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.day").value(DAY.toString()));

        asAdmin(get(URL)).andExpect(status().isOk())
                .andExpect(jsonPath("$.data[?(@.day == '" + DAY + "')].note").value("Máy chủ ngừng hoạt động"));

        asAdmin(delete(URL + "/" + DAY)).andExpect(status().isOk());
        asAdmin(get(URL)).andExpect(jsonPath("$.data[?(@.day == '" + DAY + "')]").isEmpty());
    }

    @Test
    void markIncident_sameDayTwice_isRejected_AC_NK_29() throws Exception {
        add(DAY.toString(), null).andExpect(status().isCreated());

        add(DAY.toString(), "lần hai").andExpect(status().isConflict());
    }

    @Test
    void markIncident_futureDayOrLongNote_isRejected_AC_NK_29() throws Exception {
        add(LocalDate.now().plusDays(10).toString(), null).andExpect(status().isBadRequest());
        add(DAY.toString(), "x".repeat(201)).andExpect(status().isBadRequest());
    }

    @Test
    void removeIncident_unmarkedDay_isNotFound_AC_NK_29() throws Exception {
        asAdmin(delete(URL + "/" + DAY)).andExpect(status().isNotFound());
    }

    @Test
    void incidents_nonAdmin_isForbidden_AC_NK_30() throws Exception {
        UUID learner = data.user(Role.STUDENT, "Học viên");

        mockMvc.perform(get(URL).header(HttpHeaders.AUTHORIZATION, data.bearer(learner, Role.STUDENT)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }
}
