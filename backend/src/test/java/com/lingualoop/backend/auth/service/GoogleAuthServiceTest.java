package com.lingualoop.backend.auth.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import com.lingualoop.backend.auth.google.GoogleCodeExchanger;
import com.lingualoop.backend.auth.google.GoogleIdentity;
import com.lingualoop.backend.auth.exception.GoogleUnavailableException;
import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;
import com.lingualoop.backend.security.Role;
import com.lingualoop.backend.user.dto.UserAccountView;
import com.lingualoop.backend.user.service.UserAccountService;

class GoogleAuthServiceTest {

    private static final String SUB = "google-sub-1";
    private static final GoogleIdentity IDENTITY = new GoogleIdentity(SUB, "minh@gmail.com", "Minh", "https://img/m.png");

    private GoogleCodeExchanger exchanger;
    private UserAccountService users;
    private RefreshTokenService refreshTokens;
    private AuthService authService;
    private GoogleAuthService service;
    private final AuthSession session = new AuthSession(null, "raw-refresh");

    @BeforeEach
    void setUp() {
        exchanger = mock(GoogleCodeExchanger.class);
        users = mock(UserAccountService.class);
        refreshTokens = mock(RefreshTokenService.class);
        authService = mock(AuthService.class);
        service = new GoogleAuthService(exchanger, users, refreshTokens, authService);
        when(exchanger.exchange("id-token")).thenReturn(IDENTITY);
        when(authService.openSession(any(UserAccountView.class))).thenReturn(session);
    }

    private static UserAccountView account(boolean verified, boolean locked, boolean hasPassword, boolean googleLinked) {
        return new UserAccountView(UUID.randomUUID(), "minh@gmail.com", "Minh", null, hasPassword ? "hash" : null,
                Role.STUDENT, "vi", verified, locked, false, googleLinked, 15, "Asia/Ho_Chi_Minh", false, null, null, false);
    }

    @Test
    void login_knownSub_opensSessionWithoutTouchingAccount_AC_TK_16() {
        UserAccountView existing = account(true, false, false, true);
        when(users.findByGoogleSub(SUB)).thenReturn(Optional.of(existing));

        AuthSession result = service.login("id-token");

        assertThat(result).isSameAs(session);
        verify(authService).openSession(existing);
        verify(users, never()).createFromGoogle(anyString(), anyString(), any(), any());
        verify(users, never()).linkGoogle(any(), anyString());
    }

    @Test
    void login_unknownEmail_createsAccount_AC_TK_17() {
        UserAccountView created = account(true, false, false, true);
        when(users.findByGoogleSub(SUB)).thenReturn(Optional.empty());
        when(users.findByEmail("minh@gmail.com")).thenReturn(Optional.empty());
        when(users.createFromGoogle(SUB, "minh@gmail.com", "Minh", "https://img/m.png")).thenReturn(created);

        service.login("id-token");

        verify(authService).openSession(created);
    }

    @Test
    void login_emailOfVerifiedLocalAccount_linksWithoutRevokingSessions_AC_TK_18() {
        UserAccountView local = account(true, false, true, false);
        UserAccountView linked = account(true, false, true, true);
        when(users.findByGoogleSub(SUB)).thenReturn(Optional.empty());
        when(users.findByEmail("minh@gmail.com")).thenReturn(Optional.of(local));
        when(users.linkGoogle(local.id(), SUB)).thenReturn(false);
        when(users.findById(local.id())).thenReturn(Optional.of(linked));

        service.login("id-token");

        verify(refreshTokens, never()).revokeAllForUser(any());
        verify(authService).openSession(linked);
    }

    @Test
    void login_emailOfUnverifiedLocalAccount_linksAndRevokesAllSessions_AC_TK_19() {
        UserAccountView local = account(false, false, true, false);
        UserAccountView linked = account(true, false, false, true);
        when(users.findByGoogleSub(SUB)).thenReturn(Optional.empty());
        when(users.findByEmail("minh@gmail.com")).thenReturn(Optional.of(local));
        when(users.linkGoogle(local.id(), SUB)).thenReturn(true);
        when(users.findById(local.id())).thenReturn(Optional.of(linked));

        service.login("id-token");

        verify(refreshTokens).revokeAllForUser(local.id());
        verify(authService).openSession(linked);
    }

    @Test
    void login_emailAlreadyLinkedToOtherGoogleAccount_conflict_AC_TK_24() {
        when(users.findByGoogleSub(SUB)).thenReturn(Optional.empty());
        when(users.findByEmail("minh@gmail.com")).thenReturn(Optional.of(account(true, false, false, true)));

        assertThatThrownBy(() -> service.login("id-token"))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.AUTH_GOOGLE_LINK_CONFLICT));
        verify(users, never()).linkGoogle(any(), anyString());
    }

    @Test
    void login_disabledAccountFoundBySub_isRejected_AC_TK_23() {
        when(users.findByGoogleSub(SUB)).thenReturn(Optional.of(account(true, true, false, true)));

        assertThatThrownBy(() -> service.login("id-token"))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.AUTH_ACCOUNT_DISABLED));
        verify(authService, never()).openSession(any());
    }

    @Test
    void login_disabledLocalAccountByEmail_isRejectedBeforeLinking_AC_TK_23() {
        when(users.findByGoogleSub(SUB)).thenReturn(Optional.empty());
        when(users.findByEmail("minh@gmail.com")).thenReturn(Optional.of(account(false, true, true, false)));

        assertThatThrownBy(() -> service.login("id-token"))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.AUTH_ACCOUNT_DISABLED));
        verify(users, never()).linkGoogle(any(), anyString());
        verify(refreshTokens, never()).revokeAllForUser(any());
    }

    @Test
    void login_concurrentCreate_picksUpTheAccountTheOtherRequestCreated_AC_TK_17() {
        UserAccountView created = account(true, false, false, true);
        when(users.findByGoogleSub(SUB)).thenReturn(Optional.empty(), Optional.of(created));
        when(users.findByEmail("minh@gmail.com")).thenReturn(Optional.empty());
        when(users.createFromGoogle(eq(SUB), anyString(), any(), any())).thenThrow(new DataIntegrityViolationException("dup"));

        service.login("id-token");

        verify(authService).openSession(created);
    }

    @Test
    void login_concurrentCreateButNothingFoundAfterwards_rethrows_AC_TK_17() {
        when(users.findByGoogleSub(SUB)).thenReturn(Optional.empty());
        when(users.findByEmail("minh@gmail.com")).thenReturn(Optional.empty());
        when(users.createFromGoogle(eq(SUB), anyString(), any(), any())).thenThrow(new DataIntegrityViolationException("dup"));

        assertThatThrownBy(() -> service.login("id-token")).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void login_exchangerRejectsCode_propagatesAndTouchesNothing_AC_TK_21() {
        when(exchanger.exchange("bad")).thenThrow(new BusinessException(ErrorCode.AUTH_GOOGLE_TOKEN_INVALID));

        assertThatThrownBy(() -> service.login("bad")).isInstanceOf(BusinessException.class);
        verify(users, never()).findByGoogleSub(anyString());
    }

    @Test
    void login_googleUnavailable_propagates_AC_TK_22() {
        when(exchanger.exchange("id-token")).thenThrow(new GoogleUnavailableException("down"));

        assertThatThrownBy(() -> service.login("id-token")).isInstanceOf(GoogleUnavailableException.class);
    }
}
