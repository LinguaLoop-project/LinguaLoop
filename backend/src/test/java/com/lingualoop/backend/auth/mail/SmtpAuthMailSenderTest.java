package com.lingualoop.backend.auth.mail;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.util.Properties;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.context.MessageSource;
import org.springframework.mail.javamail.JavaMailSender;

import com.lingualoop.backend.config.AuthProperties;
import com.lingualoop.backend.config.MessageConfig;

import jakarta.mail.BodyPart;
import jakarta.mail.Message;
import jakarta.mail.Multipart;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;

class SmtpAuthMailSenderTest {

    private JavaMailSender javaMailSender;
    private SmtpAuthMailSender sender;

    @BeforeEach
    void setUp() {
        javaMailSender = mock(JavaMailSender.class);
        when(javaMailSender.createMimeMessage()).thenAnswer(i -> new MimeMessage(Session.getInstance(new Properties())));

        MessageSource messages = new MessageConfig().messageSource();

        AuthProperties props = new AuthProperties("http://localhost:5173", "no-reply@lingualoop.test", 5,
                Duration.ofMinutes(15), Duration.ofHours(24), Duration.ofMinutes(30), Duration.ofSeconds(60), Duration.ofDays(30),
                Duration.ofSeconds(10), new AuthProperties.Cookie("Lax", false));
        sender = new SmtpAuthMailSender(javaMailSender, messages, props);
    }

    private MimeMessage sentMessage() {
        ArgumentCaptor<MimeMessage> captor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(javaMailSender).send(captor.capture());
        return captor.getValue();
    }

    private static String extractPart(Object content, String mimePrefix) throws Exception {
        if (content instanceof Multipart mp) {
            for (int i = 0; i < mp.getCount(); i++) {
                BodyPart part = mp.getBodyPart(i);
                Object partContent = part.getContent();
                if (partContent instanceof Multipart nested) {
                    String found = extractPart(nested, mimePrefix);
                    if (found != null) {
                        return found;
                    }
                } else if (part.isMimeType(mimePrefix)) {
                    return String.valueOf(partContent);
                }
            }
        }
        return null;
    }

    private static String plainText(MimeMessage message) throws Exception {
        message.saveChanges();
        return extractPart(message.getContent(), "text/plain");
    }

    private static String htmlBody(MimeMessage message) throws Exception {
        message.saveChanges();
        return extractPart(message.getContent(), "text/html");
    }

    @Test
    void sendVerifyEmail_vi_hasRecipientVerifyLinkAndVietnameseHtmlButton() throws Exception {
        sender.sendVerifyEmail("minh@x.com", "vi", "tok_en-123");

        MimeMessage message = sentMessage();
        assertThat(message.getRecipients(Message.RecipientType.TO))
                .extracting(a -> ((InternetAddress) a).getAddress()).containsExactly("minh@x.com");
        assertThat(((InternetAddress) message.getFrom()[0]).getAddress()).isEqualTo("no-reply@lingualoop.test");
        assertThat(message.getSubject()).isEqualTo("Xác thực email LinguaLoop của bạn");
        assertThat(plainText(message))
                .contains("http://localhost:5173/verify-email?token=tok_en-123")
                .contains("24 giờ");
        assertThat(htmlBody(message))
                .contains("href=\"http://localhost:5173/verify-email?token=tok_en-123\"")
                .contains("Xác thực email");
    }

    @Test
    void sendVerifyEmail_en_usesEnglishTextAndHtmlButton() throws Exception {
        sender.sendVerifyEmail("minh@x.com", "en", "tok123");

        MimeMessage message = sentMessage();
        assertThat(message.getSubject()).isEqualTo("Verify your LinguaLoop email");
        assertThat(plainText(message))
                .contains("http://localhost:5173/verify-email?token=tok123")
                .contains("24 hours");
        assertThat(htmlBody(message))
                .contains("href=\"http://localhost:5173/verify-email?token=tok123\"")
                .contains("Verify email");
    }

    @Test
    void sendVerifyEmail_unknownLanguage_fallsBackToVietnamese() throws Exception {
        sender.sendVerifyEmail("minh@x.com", "fr", "tok123");

        assertThat(sentMessage().getSubject()).isEqualTo("Xác thực email LinguaLoop của bạn");
    }

    @Test
    void sendVerifyEmail_frontendUrlWithTrailingSlash_doesNotDoubleSlash() throws Exception {
        AuthProperties props = new AuthProperties("http://localhost:5173/", "no-reply@lingualoop.test", 5,
                Duration.ofMinutes(15), Duration.ofHours(24), Duration.ofMinutes(30), Duration.ofSeconds(60), Duration.ofDays(30),
                Duration.ofSeconds(10), new AuthProperties.Cookie("Lax", false));
        new SmtpAuthMailSender(javaMailSender, new MessageConfig().messageSource(), props).sendVerifyEmail("a@x.com", "vi", "t");

        MimeMessage msg = sentMessage();
        assertThat(plainText(msg)).contains("http://localhost:5173/verify-email?token=t");
        assertThat(htmlBody(msg)).contains("href=\"http://localhost:5173/verify-email?token=t\"");
    }

    @Test
    void sendResetPassword_vi_hasResetLinkMinutesAndVietnameseHtmlButton() throws Exception {
        sender.sendResetPassword("minh@x.com", "vi", "tok_en-123", true);

        MimeMessage message = sentMessage();
        assertThat(message.getRecipients(Message.RecipientType.TO))
                .extracting(a -> ((InternetAddress) a).getAddress()).containsExactly("minh@x.com");
        assertThat(message.getSubject()).isEqualTo("Đặt lại mật khẩu LinguaLoop");
        assertThat(plainText(message))
                .contains("http://localhost:5173/reset-password?token=tok_en-123")
                .contains("30 phút");
        assertThat(htmlBody(message))
                .contains("href=\"http://localhost:5173/reset-password?token=tok_en-123\"")
                .contains("Đặt lại mật khẩu");
    }

    @Test
    void sendResetPassword_en_usesEnglishTextAndHtmlButton() throws Exception {
        sender.sendResetPassword("minh@x.com", "en", "tok123", true);

        MimeMessage message = sentMessage();
        assertThat(message.getSubject()).isEqualTo("Reset your LinguaLoop password");
        assertThat(plainText(message))
                .contains("http://localhost:5173/reset-password?token=tok123")
                .contains("30 minutes");
        assertThat(htmlBody(message))
                .contains("href=\"http://localhost:5173/reset-password?token=tok123\"")
                .contains("Reset password");
    }

    @Test
    void sendResetPassword_googleOnlyAccount_usesSetPasswordTemplate_AC_TK_36() throws Exception {
        sender.sendResetPassword("gia@x.com", "vi", "tok123", false);

        MimeMessage message = sentMessage();
        assertThat(message.getSubject()).isEqualTo("Đặt mật khẩu cho tài khoản LinguaLoop");
        assertThat(plainText(message))
                .contains("http://localhost:5173/reset-password?token=tok123")
                .contains("Google");
        assertThat(htmlBody(message))
                .contains("href=\"http://localhost:5173/reset-password?token=tok123\"")
                .contains("Đặt mật khẩu");
    }

    @Test
    void sendResetPassword_googleOnlyAccountEn_usesSetPasswordTemplate_AC_TK_36() throws Exception {
        sender.sendResetPassword("gia@x.com", "en", "tok123", false);

        MimeMessage msg = sentMessage();
        assertThat(msg.getSubject()).isEqualTo("Set a password for your LinguaLoop account");
        assertThat(htmlBody(msg)).contains("Set password");
    }

    @Test
    void sendResetPassword_unknownLanguage_fallsBackToVietnamese() throws Exception {
        sender.sendResetPassword("minh@x.com", "fr", "tok123", true);

        assertThat(sentMessage().getSubject()).isEqualTo("Đặt lại mật khẩu LinguaLoop");
    }
}
